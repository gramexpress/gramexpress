import { DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import { MD3LightTheme } from 'react-native-paper';

export const palette = {
  primary: '#E07B39',
  secondary: '#2D6A4F',
  background: '#FDF6EC',
  card: '#FFFFFF',
  text: '#1C1C1C',
  textSecondary: '#6B6B6B',
  border: '#E9DEC9',
  success: '#DFF3E5',
  warning: '#FFF0CF',
  danger: '#FCE3DE',
  info: '#DDEBFF',
};

export const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.primary,
    secondary: palette.secondary,
    background: palette.background,
    surface: palette.card,
  },
};

export const navigationTheme = {
  ...NavigationDefaultTheme,
  colors: {
    ...NavigationDefaultTheme.colors,
    background: palette.background,
    card: palette.card,
    text: palette.text,
    border: palette.border,
    primary: palette.primary,
  },
};
