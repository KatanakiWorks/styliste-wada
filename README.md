# Styliste

Photographie ton placard, l'app compose tes tenues avec les 348 palettes de *A Dictionary of Color Combinations* de Sanzo Wada, apprend ce que tu aimes et note ton look devant le miroir.

## Utiliser l'app

- **Sur n'importe quel appareil** : https://katanakiworks.github.io/styliste-wada/ puis « Ajouter à l'écran d'accueil » (téléphone) ou l'icône d'installation du navigateur (ordinateur).
- **Sur Android** : télécharge `styliste.apk` depuis la [dernière version](https://github.com/KatanakiWorks/styliste-wada/releases/latest) et ouvre-le. Android demande d'autoriser l'installation depuis ton navigateur.

Le fond des photos est effacé et la couleur mesurée **sur l'appareil**, sans compte et gratuitement. Ton placard ne quitte pas l'appareil.

## Clé Gemini (facultative)

La reconnaissance automatique des pièces, les conseils et l'avis du miroir utilisent l'API Gemini. Chacun utilise sa propre clé : crée-la sur https://aistudio.google.com/apikey, puis colle-la dans **Placard › Paramètres**. Sans clé, tu nommes tes pièces à la main et tout le reste marche.

La clé est chiffrée par le téléphone dans l'app Android. Dans la web app, elle est gardée par le navigateur, sans chiffrement : ne l'enregistre pas sur un ordinateur partagé.

## Développer

```bash
npm install
npx expo start      # w ouvre la version web
npm test
```

Dans Expo Go, tout marche sauf l'effacement du fond, qui a besoin de l'APK ou de la web app. Une clé mise dans `.env` pour développer finirait dans une app compilée chez toi : laisse GitHub compiler, ou ajoute `EXPO_NO_DOTENV=1`.

- Chaque `git push` sur `main` met la web app à jour (`.github/workflows/release.yml`).
- Un tag de version publie l'APK : `git tag v2.0.1 && git push --tags`. Augmente aussi `version` et `android.versionCode` dans `app.json`.

| Dossier | Contenu |
| --- | --- |
| `src/app` | Écrans |
| `src/lib/color.ts` | Couleurs (Lab, CIEDE2000), choix des tenues, goûts. Testé. |
| `src/lib/kv.ts`, `kv.web.ts` | Stockage sur téléphone, dans le navigateur |
| `src/lib/cutout.web.ts`, `modules/cutout` | Effacement du fond, web et Android |
| `src/lib/gemini.ts` | Appels Gemini |

## Crédits

Palettes : Sanzo Wada, données numérisées par [Matt DesLauriers](https://github.com/mattdesl/dictionary-of-colour-combinations) (MIT). Effacement du fond : [U²-Net](https://github.com/xuebinqin/U-2-Net) (Apache 2.0), exécuté par [ONNX Runtime](https://onnxruntime.ai) (MIT). Police : Onest (OFL).
