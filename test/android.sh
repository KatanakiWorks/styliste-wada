#!/usr/bin/env bash
# Opens the built APK on an emulator, adds a piece from a photo, and checks that the background was removed.
# Usage: test/android.sh styliste.apk   (needs adb and a running emulator; screenshots go to shots/)
set -u
APP=com.katanakiworks.styliste
mkdir -p shots
shot() { adb exec-out screencap -p > "shots/$1.png"; }
dump() { adb exec-out uiautomator dump /dev/tty 2>/dev/null | tr '>' '>\n'; }
# centre of the first element whose text or label contains $1
find_ui() { dump | tr '<' '\n' | grep -F "$1" | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | head -1 | tr -c '0-9\n' ' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
wait_ui() { for _ in $(seq 1 "${2:-20}"); do [ -n "$(find_ui "$1")" ] && return 0; sleep 1; done; return 1; }
fail() { echo "ÉCHEC : $1"; shot fail; dump > shots/fail.xml; adb logcat -d > shots/logcat.txt; adb logcat -d -b crash | tail -60; grep -E "FATAL|AndroidRuntime|ReactNativeJS" shots/logcat.txt | tail -30; exit 1; }
tap() { wait_ui "$1" "${2:-20}" || fail "« $1 » introuvable"; adb shell input tap $(find_ui "$1"); sleep 2; }

# a slow emulator pops "Pixel Launcher is not responding" over the app; our own crashes and freezes are read from the log
adb shell settings put global hide_error_dialogs 1
adb install -r "$1" || exit 1
# right after boot the gallery may not be ready: push until the photo is listed
for _ in $(seq 1 20); do
  adb push test/shirt.jpg /sdcard/Pictures/shirt.jpg > /dev/null
  adb shell content call --uri content://media --method scan_volume --arg external_primary > /dev/null
  adb shell content query --uri content://media/external/images/media --projection _display_name | grep -q shirt && break
  sleep 3
done
adb shell content query --uri content://media/external/images/media --projection _display_name
adb shell pm grant $APP android.permission.CAMERA
adb shell pm grant $APP android.permission.ACCESS_COARSE_LOCATION
adb logcat -c
adb shell monkey -p $APP -c android.intent.category.LAUNCHER 1 > /dev/null
wait_ui "Commencer" 60 || fail "l'accueil ne s'ouvre pas"
shot 1-accueil
tap "Commencer"; sleep 10; shot 2-camera
tap "Choisir des photos"; sleep 4; shot 3-choix
# system photo picker: photos carry a "Photo taken on …" label
if wait_ui "Photo taken" 15; then adb shell input tap $(find_ui "Photo taken"); else adb shell input tap 177 817; fi
sleep 2; shot 3b-choisie; for b in "Add (" "Add" "Done"; do [ -n "$(find_ui "$b")" ] && { adb shell input tap $(find_ui "$b"); break; }; done
sleep 2; shot 3c-envoi
wait_ui "Nouvelle pi" 30 || fail "la photo n'arrive pas"
for _ in $(seq 1 40); do [ -z "$(find_ui 'efface le fond')" ] && break; sleep 1; done
sleep 1; shot 4-piece
# the colour comes from the cutout alone: no cutout, no suggestion
[ -n "$(find_ui 'La lumi')" ] || fail "le fond n'a pas été effacé"
tap "Haut"
adb shell input tap $(find_ui "Nom de la pi"); sleep 1; adb shell input text "chemise"; adb shell input keyevent 111; sleep 1
for _ in 1 2 3 4; do [ -n "$(find_ui 'Ajouter au placard')" ] && break; adb shell input swipe 540 1700 540 700 300; sleep 1; done
tap "Ajouter au placard"
wait_ui "Voir chemise" 15 || fail "la pièce n'est pas dans le placard"
shot 5-placard
# the closet must survive a restart
adb shell am force-stop $APP; adb shell monkey -p $APP -c android.intent.category.LAUNCHER 1 > /dev/null; sleep 6
tap "Placard"; wait_ui "Voir chemise" 15 || fail "le placard est vide après redémarrage"
adb logcat -d | grep -A2 "FATAL EXCEPTION" | grep -q "$APP" && fail "plantage dans le journal"
adb logcat -d | grep -q "ANR in $APP" && fail "l'app s'est figée"
echo "OK : l'APK s'ouvre, efface le fond et garde le placard"
