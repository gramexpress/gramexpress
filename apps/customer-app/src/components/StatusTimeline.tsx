import { StyleSheet, Text, View } from 'react-native';

import { appTheme, palette } from '../theme';
import type { TrackingStep } from '../types/models';

type Props = {
  steps: TrackingStep[];
};

export function StatusTimeline({ steps }: Props) {
  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const isDone = step.status === 'done';
        const isLive = step.status === 'live';
        const lineColor = isDone || isLive ? palette.secondary : '#D9D9D9';

        return (
          <View key={step.id} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  isDone && styles.doneDot,
                  isLive && styles.liveDot,
                  step.status === 'pending' && styles.pendingDot,
                ]}
              />
              {index < steps.length - 1 ? (
                <View style={[styles.line, { backgroundColor: lineColor }]} />
              ) : null}
            </View>
            <View style={styles.copy}>
              <Text style={styles.title}>{step.title}</Text>
              <Text style={styles.description}>{step.description}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 14,
  },
  rail: {
    alignItems: 'center',
    width: 18,
  },
  dot: {
    backgroundColor: palette.secondary,
    borderRadius: 999,
    height: 14,
    marginTop: 4,
    width: 14,
  },
  doneDot: {
    backgroundColor: palette.secondary,
  },
  liveDot: {
    backgroundColor: palette.background,
    borderColor: palette.secondary,
    borderWidth: 3,
  },
  pendingDot: {
    backgroundColor: '#F1F1F1',
    borderColor: '#D9D9D9',
    borderWidth: 2,
  },
  line: {
    marginVertical: 2,
    minHeight: 38,
    width: 3,
  },
  copy: {
    flex: 1,
    paddingBottom: 18,
  },
  title: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 15,
  },
  description: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 3,
  },
});
