import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glow } from '@/components/lay';
import { Pill, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { updateProfile } from '@/lib/store';
import { COMBOS, hexOf } from '@/lib/wada';

const SHOWN = [321, 207, 296];

/** First launch: one screen, lit in turn by three of Wada's palettes. */
export default function WelcomeScreen() {
  const [i, setI] = useState(0);
  const [fade] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const t = setInterval(() => {
      const to = (toValue: number) => Animated.timing(fade, { toValue, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: false });
      to(0).start(() => {
        setI((n) => (n + 1) % SHOWN.length);
        to(1).start();
      });
    }, 4200);
    return () => clearInterval(t);
  }, [fade]);
  const colors = COMBOS.get(SHOWN[i]) ?? [];

  function enter(to: '/' | '/settings') {
    Haptics.selectionAsync();
    updateProfile({ onboarded: true });
    router.replace('/');
    if (to === '/settings') router.push(to);
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1, padding: 24, gap: 14 }}>
        <Animated.View style={{ flex: 1, opacity: fade, alignItems: 'center', justifyContent: 'center' }} accessible={false}>
          <Glow color={hexOf(colors[0])} strength={0.9} />
          {/* a hanging palette, in the proportions Wada gives each colour */}
          <View style={{ width: '58%', height: '74%', borderRadius: 40, overflow: 'hidden' }}>
            {colors.map((c, k) => (
              <View key={c} style={{ flex: [5, 4, 2, 1.2][k], backgroundColor: hexOf(c) }} />
            ))}
          </View>
        </Animated.View>
        <T v="title">Tes vêtements, accordés par un maître des couleurs</T>
        <T dim>Photographie ton placard. L’app compose tes tenues avec les 348 palettes de Sanzo Wada et apprend ce que tu aimes.</T>
        <View style={{ gap: 10, marginTop: 8 }}>
          <Pill kind="main" label="Commencer" onPress={() => enter('/')} />
          <Pill label="J’ai déjà une clé Gemini" onPress={() => enter('/settings')} />
        </View>
      </SafeAreaView>
    </View>
  );
}
