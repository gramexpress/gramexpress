import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { appTheme, palette } from '../theme';

type Props = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
  onRightPress?: () => void;
};

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  rightIcon = 'bell-outline',
  onRightPress,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 8 }]}>
      <View style={styles.row}>
        <View style={styles.leftSection}>
          {showBack ? (
            <Pressable onPress={onBackPress} style={styles.iconButton}>
              <MaterialCommunityIcons color={palette.text} name="arrow-left" size={22} />
            </Pressable>
          ) : null}
          <View>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>
        <Pressable onPress={onRightPress} style={styles.iconButton}>
          <MaterialCommunityIcons color={palette.secondary} name={rightIcon} size={22} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingBottom: 12,
    paddingHorizontal: 20,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  leftSection: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 14,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  title: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 22,
  },
  subtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
});
