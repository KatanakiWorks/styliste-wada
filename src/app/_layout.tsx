import { Onest_400Regular } from '@expo-google-fonts/onest/400Regular';
import { Onest_500Medium } from '@expo-google-fonts/onest/500Medium';
import { Onest_600SemiBold } from '@expo-google-fonts/onest/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { C } from '@/constants/theme';
import { ready } from '@/lib/kv';

SplashScreen.preventAutoHideAsync();

const THEME = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, text: C.text, border: C.bg, primary: C.text } };

export default function RootLayout() {
  const [fonts, error] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_600SemiBold });
  const [stored, setStored] = useState(false);
  // a font that fails to load falls back to the system font rather than blocking the app
  const go = stored && (fonts || !!error);

  useEffect(() => {
    ready.then(() => setStored(true));
  }, []);
  useEffect(() => {
    if (go) SplashScreen.hideAsync();
  }, [go]);
  if (!go) return null;

  return (
    <ThemeProvider value={THEME}>
      {/* on a computer the web app keeps a phone's width */}
      <View style={{ flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: C.bg }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack>
      </View>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
