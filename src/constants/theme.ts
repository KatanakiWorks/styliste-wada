// "Nuit": true black, white controls. Colour only comes from the clothes and the light of their Wada palette.
export const C = {
  bg: '#000000',
  sheet: '#161618',
  raised: '#222225',
  line: '#323236',
  text: '#FFFFFF',
  dim: '#A6A6AD',
} as const;

// Loaded in app/_layout.tsx. Each weight is its own family (fontWeight is unreliable with custom fonts on Android).
export const F = { regular: 'Onest_400Regular', medium: 'Onest_500Medium', semibold: 'Onest_600SemiBold' } as const;
