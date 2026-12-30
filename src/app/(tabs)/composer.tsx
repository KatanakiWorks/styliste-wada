import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Glow, Lay } from '@/components/lay';
import { Chip, Chips, Group, Pill, Round, Sheet, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { contextTips, getWeather, OCCASIONS, type Occasion, type Weather } from '@/lib/advice';
import { basicColorName, lightOf, outfitsFor, outfitsOfTheDay, outfitTitle, rankByTaste, SLOT_LABELS, SLOTS, styleNote, type Outfit, type Slot } from '@/lib/color';
import { NO_KEY, stylingTips } from '@/lib/gemini';
import { getHowTo, getLooks, getTaste, howToKey, keepLook, recordSwipe, saveHowTo, useCloset, useProfile } from '@/lib/store';
import { colorOf, COMBOS, hexOf, NEUTRALS } from '@/lib/wada';

/** Search words for an outfit, e.g. "chemise col cubain terracotta pantalon fluide kaki sabots marron tenue". */
const inspirationQuery = (o: Outfit) =>
  SLOTS.filter((s) => s !== 'accessory' && o.pick[s])
    .map((s) => `${o.pick[s]!.type} ${basicColorName(hexOf(o.pick[s]!.color))}`)
    .concat('tenue')
    .join(' ');

const idsOf = (o: Outfit) => Object.values(o.pick).map((i) => i!.id);

export default function OutfitsScreen() {
  const items = useCloset();
  const { anchor: anchorParam } = useLocalSearchParams<{ anchor?: string }>();
  const [anchorId, setAnchorId] = useState(anchorParam);
  // no starting piece (or it was deleted): outfits of the day across the whole closet
  const anchor = items.find((i) => i.id === anchorId);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [idx, setIdx] = useState(0);
  const [sheet, setSheet] = useState<'choose' | 'details'>();
  // a new ?anchor= (from the closet) restarts the deck around that piece
  const [lastParam, setLastParam] = useState(anchorParam);
  if (anchorParam !== lastParam) {
    setLastParam(anchorParam);
    setAnchorId(anchorParam);
    setIdx(0);
  }

  const { weather: useWeather } = useProfile();
  const empty = !items.length;
  useEffect(() => {
    if (empty) return; // don't ask for the location before there is anything to dress
    let live = true;
    // turned off in the settings: no location request, and any previous reading is cleared
    (useWeather ? getWeather() : Promise.resolve(null)).then((w) => live && setWeather(w));
    return () => {
      live = false;
    };
  }, [useWeather, empty]);

  // pieces kept in the last 3 days count as recently worn
  const [since] = useState(() => Date.now() - 3 * 24 * 3600 * 1000);
  // taste and looks are read once per deck (not subscribed), so outfits don't reshuffle while swiping
  const deck = useMemo(() => {
    const opts = { neutrals: NEUTRALS, hexOf: (n: string) => colorOf(n)?.hex };
    if (anchor) return rankByTaste(outfitsFor(anchor, items, COMBOS, { ...opts, limit: 50 }), getTaste()).slice(0, 10);
    const recent = new Set(getLooks().filter((l) => l.at > since).flatMap((l) => l.ids));
    return outfitsOfTheDay(items, COMBOS, opts, getTaste(), { temp: weather?.temp, rain: weather?.rain }, recent);
  }, [anchor, items, weather, since]);
  const missing = (['top', 'bottom'] as Slot[]).filter((s) => !items.some((i) => i.slot === s)).map((s) => SLOT_LABELS[s].toLowerCase());
  const current = deck[idx];

  function pickAnchor(id: string | undefined) {
    Haptics.selectionAsync();
    setAnchorId(id);
    setIdx(0);
    setSheet(undefined);
  }
  function decide(dir: 1 | -1) {
    if (!current) return;
    if (dir > 0) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    recordSwipe(current, dir > 0);
    if (dir > 0) keepLook({ ids: idsOf(current), combo: current.combo, occasion: occasion ?? '', at: Date.now() });
    setIdx((i) => i + 1);
  }

  const light = current ? lightOf(current, hexOf) : C.line;
  const label = anchor ? anchor.type : OCCASIONS.find(([k]) => k === occasion)?.[1] ?? 'Aujourd’hui';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {current ? <Glow color={light} /> : null}
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => setSheet('choose')} disabled={!items.length} accessibilityRole="button" accessibilityLabel={`${label}. Changer`} hitSlop={12} style={styles.choose}>
            <T strong numberOfLines={1} style={styles.label}>
              {label}
            </T>
            {items.length ? <Icon name="down" size={18} color={C.text} /> : null}
          </Pressable>
          {weather ? <T strong>{`${weather.temp}°`}</T> : null}
        </View>

        {current ? (
          <>
            <Swipe key={`${anchor?.id}-${idx}`} onDecide={decide}>
              <Lay pick={current.pick} />
            </Swipe>
            <Pressable onPress={() => setSheet('details')} accessibilityRole="button" accessibilityLabel="Détails de la tenue" style={styles.caption}>
              <T v="heading" style={{ fontSize: 25, lineHeight: 30 }} numberOfLines={2}>
                {outfitTitle(current, hexOf)}
              </T>
              <T dim>Pourquoi ça marche</T>
            </Pressable>
          </>
        ) : (
          <View style={styles.message}>
            {deck.length ? (
              <>
                <T v="title">C’est tout pour l’instant</T>
                <T dim>{`Tu as vu ${deck.length > 1 ? `les ${deck.length} tenues` : 'la tenue'}. Change de pièce de départ pour en voir d’autres.`}</T>
                <Pill kind="main" label="Voir mes looks" onPress={() => router.navigate('/looks')} />
                <Pill label="Revoir les tenues" onPress={() => setIdx(0)} />
              </>
            ) : (
              <>
                <T v="title">{items.length ? 'Il manque une pièce' : 'Tes tenues arriveront ici'}</T>
                <T dim>
                  {missing.length
                    ? `Ajoute au moins un ${missing.join(' et un ')} pour recevoir ta première tenue.`
                    : anchor
                      ? `Rien dans ton placard ne s’accorde avec cette pièce. Essaie une autre pièce, ou ajoute un basique noir, blanc ou denim.`
                      : 'Ajoute un basique noir, blanc ou denim : il va avec tout.'}
                </T>
                <Pill kind="main" icon="camera" label="Ajouter une pièce" onPress={() => router.navigate('/')} />
              </>
            )}
          </View>
        )}

        {current ? (
          <View style={styles.actions}>
            <Round icon="close" label="Passer cette tenue" onPress={() => decide(-1)} />
            <Round icon="heart" label="Garder cette tenue" main size={84} onPress={() => decide(1)} />
            <Round icon="mirror" label="Essayer devant le miroir" onPress={() => router.push({ pathname: '/mirror', params: { look: idsOf(current).join(',') } })} />
          </View>
        ) : null}
      </SafeAreaView>

      <Sheet open={sheet === 'choose'} onClose={() => setSheet(undefined)}>
        <Group title="Pour quelle occasion ?">
          <Chips>
            <Chip label="Tous les jours" selected={!occasion} onPress={() => setOccasion(null)} />
            {OCCASIONS.map(([k, l]) => (
              <Chip key={k} label={l} selected={occasion === k} onPress={() => setOccasion(k)} />
            ))}
          </Chips>
        </Group>
        <Group title="Partir d’une pièce">
          <Pill label="Tout mon placard" kind={anchor ? 'raised' : 'main'} onPress={() => pickAnchor(undefined)} />
          <View style={styles.pieces}>
            {items.map((i) => (
              <Pressable
                key={i.id}
                onPress={() => pickAnchor(i.id)}
                accessibilityRole="button"
                accessibilityLabel={i.type}
                accessibilityState={{ selected: i.id === anchor?.id }}
                style={[styles.piece, i.id === anchor?.id && { borderColor: C.text }]}>
                <Image source={{ uri: i.photo }} style={{ flex: 1, margin: i.cut ? 8 : 0, borderRadius: i.cut ? 0 : 14 }} contentFit={i.cut ? 'contain' : 'cover'} />
              </Pressable>
            ))}
          </View>
        </Group>
      </Sheet>

      <Sheet open={sheet === 'details' && !!current} onClose={() => setSheet(undefined)}>
        {current ? <Details key={idsOf(current).join()} outfit={current} occasion={occasion} weather={weather} close={() => setSheet(undefined)} /> : null}
      </Sheet>
    </View>
  );
}

/** Drag right to keep, left to pass. The next outfit settles into place instead of popping in. */
function Swipe({ children, onDecide }: { children: React.ReactNode; onDecide: (dir: 1 | -1) => void }) {
  const [x] = useState(() => new Animated.Value(0));
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    // JS driver like the swipe: native and JS animations can't share one transform
    Animated.spring(enter, { toValue: 1, friction: 8, tension: 60, useNativeDriver: false }).start();
  }, [enter]);
  const [gone, setGone] = useState<0 | 1 | -1>(0);
  const fired = useRef(false);
  useEffect(() => {
    if (gone && !fired.current) {
      fired.current = true;
      onDecide(gone);
    }
  }, [gone, onDecide]);
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => x.setValue(g.dx),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 100) {
          const dir = g.dx > 0 ? 1 : -1;
          Animated.timing(x, { toValue: dir * 560, duration: 190, useNativeDriver: false }).start(() => setGone(dir));
        } else Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
      },
      onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
    }),
  );
  return (
    <Animated.View
      {...responder.panHandlers}
      style={{
        flex: 1,
        marginHorizontal: 24,
        opacity: enter,
        transform: [
          { translateX: x },
          { rotate: x.interpolate({ inputRange: [-200, 0, 200], outputRange: ['-9deg', '0deg', '9deg'] }) },
          { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.93, 1] }) },
        ],
      }}>
      {children}
    </Animated.View>
  );
}

/** Why the outfit works, how to wear it, and where to look for ideas. */
function Details({ outfit, occasion, weather, close }: { outfit: Outfit; occasion: Occasion | null; weather: Weather | null; close: () => void }) {
  const pieces = SLOTS.flatMap((s) => (outfit.pick[s] ? [outfit.pick[s]!] : []));
  const context = [OCCASIONS.find(([k]) => k === occasion)?.[1], weather && `${weather.temp} °C, ${weather.label}`].filter(Boolean).join(', ');
  const cacheKey = howToKey(idsOf(outfit), context);
  const [howTo, setHowTo] = useState(() => getHowTo(cacheKey));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function askHowTo() {
    setBusy(true);
    setError('');
    try {
      const tips = await stylingTips(
        pieces.map((i) => ({ ...i, colorWord: basicColorName(hexOf(i.color)) })),
        context,
      );
      saveHowTo(cacheKey, tips);
      setHowTo(tips);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg === NO_KEY ? 'Ajoute ta clé Gemini dans les paramètres pour recevoir des conseils.' : `Conseils indisponibles : ${msg}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        onPress={() => {
          close();
          router.push(`/palette/${outfit.combo}`);
        }}
        accessibilityRole="link"
        accessibilityLabel={`Voir la palette ${outfit.combo}`}
        style={{ gap: 12 }}>
        <View style={styles.palette}>
          {outfit.colors.map((c) => (
            <View key={c} style={{ flex: 1, backgroundColor: hexOf(c) }} />
          ))}
        </View>
        <T v="heading">{`Palette ${outfit.combo} de Sanzo Wada`}</T>
      </Pressable>
      <T>{styleNote(pieces.map((i) => ({ name: basicColorName(hexOf(i.color)), hex: hexOf(i.color) })))}</T>
      {contextTips(outfit, occasion, weather).map((tip) => (
        <T key={tip}>{tip}</T>
      ))}
      {howTo ? (
        <Group title="Comment la porter">
          {howTo.map((tip) => (
            <T key={tip}>{tip}</T>
          ))}
        </Group>
      ) : null}
      {error ? <T dim>{error}</T> : null}
      <View style={{ gap: 10 }}>
        {!howTo ? <Pill kind="main" label="Comment la porter ?" onPress={askHowTo} busy={busy} /> : null}
        <Pill
          label="Voir des idées"
          onPress={() => {
            close();
            router.push({ pathname: '/inspiration', params: { q: inspirationQuery(outfit), ids: idsOf(outfit).join(','), context } });
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, height: 52 },
  choose: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1, height: 44 },
  label: { fontSize: 18, flexShrink: 1 },
  caption: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16, minHeight: 78 },
  message: { flex: 1, justifyContent: 'center', padding: 24, gap: 14 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 16 },
  pieces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  piece: { width: 72, height: 84, borderRadius: 18, backgroundColor: C.raised, borderWidth: 2, borderColor: 'transparent' },
  palette: { height: 84, borderRadius: 24, overflow: 'hidden', flexDirection: 'row' },
});
