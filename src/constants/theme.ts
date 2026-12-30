/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#141B16',
    background: '#F7F9F7',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E6F0E8',
    textSecondary: '#5A665D',
    border: '#DDE5DF',
    accent: '#2D6A4F',
    accentSoft: '#D8F3DC',
    accentText: '#FFFFFF',
    healthy: '#2D6A4F',
    healthySoft: '#D8F3DC',
    attention: '#B45309',
    attentionSoft: '#FEF3C7',
    critical: '#B91C1C',
    criticalSoft: '#FEE2E2',
    offlineBg: '#FEF3C7',
    offlineText: '#92400E',
    // Tokens semánticos de agua y luz (fácil de mantener en claro/oscuro)
    water: '#0284C7',
    waterWaveBack: '#7DD3FC',
    waterSoft: '#E0F2FE',
    waterMutedText: '#0369A1',
    sunBg: '#FEF9C3',
    sunFg: '#A16207',
    partialShadeBg: '#E2E8F0',
    partialShadeFg: '#475569',
    shadeBg: '#475569',
    shadeFg: '#F8FAFC',
  },
  dark: {
    text: '#F1F5F2',
    background: '#0E1310',
    backgroundElement: '#18201B',
    backgroundSelected: '#243229',
    textSecondary: '#9FB0A4',
    border: '#2A362E',
    accent: '#52B788',
    accentSoft: '#1B3A2B',
    accentText: '#081C15',
    healthy: '#52B788',
    healthySoft: '#1B3A2B',
    attention: '#F59E0B',
    attentionSoft: '#3B2608',
    critical: '#F87171',
    criticalSoft: '#3E1515',
    offlineBg: '#3B2608',
    offlineText: '#FCD34D',
    water: '#0EA5E9',
    waterWaveBack: '#7DD3FC',
    waterSoft: '#0C2D48',
    waterMutedText: '#7DD3FC',
    sunBg: '#42360A',
    sunFg: '#FDE047',
    partialShadeBg: '#3B4656',
    partialShadeFg: '#E2E8F0',
    shadeBg: '#0F172A',
    shadeFg: '#94A3B8',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
