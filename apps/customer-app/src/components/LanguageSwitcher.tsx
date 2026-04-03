import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AppLanguage } from '../store/preferencesStore';
import { appTheme, palette } from '../theme';

type Props = {
  language: AppLanguage;
  onChange: (language: AppLanguage) => void;
  englishLabel: string;
  kannadaLabel: string;
};

export function LanguageSwitcher({
  language,
  onChange,
  englishLabel,
  kannadaLabel,
}: Props) {
  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => onChange('en')}
        style={[styles.option, language === 'en' && styles.optionActive]}
      >
        <Text style={[styles.label, language === 'en' && styles.labelActive]}>{englishLabel}</Text>
      </Pressable>
      <Pressable
        onPress={() => onChange('kn')}
        style={[styles.option, language === 'kn' && styles.optionActive]}
      >
        <Text style={[styles.label, language === 'kn' && styles.labelActive]}>{kannadaLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.surfaceMuted,
    borderRadius: 999,
    flexDirection: 'row',
    padding: 4,
  },
  option: {
    borderRadius: 999,
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  optionActive: {
    backgroundColor: palette.secondary,
  },
  label: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 13,
    textAlign: 'center',
  },
  labelActive: {
    color: '#FFFFFF',
  },
});
