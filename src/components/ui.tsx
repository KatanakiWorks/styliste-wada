import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { C, F } from '@/constants/theme';

const SIZES = {
  title: { fontFamily: F.semibold, fontSize: 32, lineHeight: 37, letterSpacing: -0.9 },
  heading: { fontFamily: F.semibold, fontSize: 21, lineHeight: 26, letterSpacing: -0.4 },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: F.regular, fontSize: 14, lineHeight: 20 },
} satisfies Record<string, TextStyle>;

export function T({ v = 'body', dim, strong, style, ...rest }: TextProps & { v?: keyof typeof SIZES; dim?: boolean; strong?: boolean }) {
  return <Text {...rest} style={[SIZES[v], { color: dim ? C.dim : C.text }, strong && { fontFamily: F.semibold }, style]} />;
}

/** A screen with its title, and a back button when it was pushed on top of another. */
export function Screen({ title, back, right, children }: { title: string; back?: boolean; right?: ReactNode; children: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          {back ? <Round icon="back" label="Retour" size={44} onPress={goBack} /> : null}
          <T v="title" style={{ flex: 1 }} accessibilityRole="header">
            {title}
          </T>
          {right}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A page opened from its own address (web, shared link) has nothing to go back to. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/composer'));

export function Pill({ label, onPress, kind = 'raised', icon, busy, disabled, style }: {
  label: string;
  onPress: () => void;
  kind?: 'main' | 'raised' | 'plain';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const color = kind === 'main' ? '#000' : C.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
      style={({ pressed }) => [
        styles.pill,
        kind !== 'plain' && { backgroundColor: kind === 'main' ? C.text : C.raised },
        { opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        style,
      ]}>
      {busy ? <ActivityIndicator color={color} /> : icon ? <Icon name={icon} size={21} color={color} /> : null}
      <T numberOfLines={1} strong style={{ color, flexShrink: 1 }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Round({ icon, label, onPress, size = 62, main, disabled }: { icon: IconName; label: string; onPress: () => void; size?: number; main?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.center,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: main ? C.text : C.raised, opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? 0.92 : 1 }] },
      ]}>
      <Icon name={icon} size={size * 0.42} color={main ? '#000' : C.text} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[styles.chip, { backgroundColor: selected ? C.text : C.raised }]}>
      <T v="small" style={{ color: selected ? '#000' : C.text, fontFamily: F.medium }}>
        {label}
      </T>
    </Pressable>
  );
}

/** One line of chips that scrolls sideways, edge to edge. */
export const Chips = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
    {children}
  </ScrollView>
);

export const Input = ({ style, ...rest }: TextInputProps) => <TextInput placeholderTextColor={C.dim} selectionColor={C.text} {...rest} style={[styles.input, style]} />;

/** Titled group. The title names what the group is for. */
export const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ gap: 12 }}>
    <T v="heading">{title}</T>
    {children}
  </View>
);

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={styles.sheet}>
        <View style={styles.grab} />
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 12, paddingBottom: 24 + bottom, gap: 22 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40, gap: 26 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 },
  center: { alignItems: 'center', justifyContent: 'center' },
  pill: { height: 56, borderRadius: 28, paddingHorizontal: 22, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  chip: { height: 40, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center' },
  chips: { flexGrow: 0, marginHorizontal: -20 },
  input: { height: 54, borderRadius: 18, backgroundColor: C.raised, paddingHorizontal: 18, color: C.text, fontFamily: F.regular, fontSize: 16 },
  sheet: { maxHeight: '86%', width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: C.sheet, borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden' },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center', marginTop: 10 },
});
