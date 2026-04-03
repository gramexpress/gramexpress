import { DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

export const palette = {
  primary: '#E07B39',
  secondary: '#2D6A4F',
  background: '#FDF6EC',
  card: '#FFFFFF',
  surfaceMuted: '#F5EFE4',
  text: '#1C1C1C',
  textSecondary: '#6B6B6B',
  border: '#E8DAC6',
  accentGreen: '#DFF3E5',
  accentSaffron: '#F9E0CB',
  accentBlue: '#DDEBFF',
  success: '#1E9E61',
  warning: '#F39C12',
  danger: '#C0392B',
} as const;

export const appTheme = {
  colors: palette,
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 20,
    xl: 24,
  },
  radius: {
    card: 20,
    button: 14,
    pill: 999,
  },
  fonts: {
    display: 'Poppins_700Bold',
    displaySemiBold: 'Poppins_600SemiBold',
    body: 'NotoSansKannada_400Regular',
    bodyMedium: 'NotoSansKannada_500Medium',
    bodyBold: 'NotoSansKannada_700Bold',
  },
} as const;

export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: appTheme.radius.button,
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.primary,
    secondary: palette.secondary,
    background: palette.background,
    surface: palette.card,
    surfaceVariant: palette.surfaceMuted,
    outline: palette.border,
    error: palette.danger,
  },
};

export const navigationTheme = {
  ...NavigationDefaultTheme,
  colors: {
    ...NavigationDefaultTheme.colors,
    primary: palette.primary,
    background: palette.background,
    card: palette.card,
    text: palette.text,
    border: palette.border,
    notification: palette.primary,
  },
};
