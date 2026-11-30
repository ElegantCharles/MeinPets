import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TabParamList } from '../navigation/types';
import { navigationRef } from '../navigation/ref';
import { TOUR_STEPS, endTour, nextTourStep, useTourStep } from '../services/tour';
import { colors, menuShadow, radii, type as t } from '../theme';
import { Chispa } from './Chispa';
import { PrimaryButton, TextButton } from './Primitives';

export function TourTip({ tab, bottom = 96 }: { tab: keyof TabParamList; bottom?: number }) {
  const step = useTourStep();
  if (step === null || TOUR_STEPS[step].tab !== tab) return null;
  const last = step === TOUR_STEPS.length - 1;

  const next = () => {
    const upcoming = nextTourStep();
    if (upcoming && upcoming.tab !== tab && navigationRef.isReady()) {
      navigationRef.navigate('Tabs', { screen: upcoming.tab });
    }
  };

  return (
    <View style={[styles.wrap, { bottom }]} pointerEvents="box-none">
      <View style={styles.card} accessibilityRole="alert">
        <View style={styles.row}>
          <Chispa pose="tranquila" size={56} />
          <Text style={[t.body, { color: colors.ink, flex: 1 }]}>{TOUR_STEPS[step].text}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[t.small, { color: colors.inkSoft, flex: 1 }]}>
            {step + 1} de {TOUR_STEPS.length}
          </Text>
          {!last ? <TextButton label="Saltar" color={colors.inkSoft} onPress={endTour} /> : null}
          <PrimaryButton label={last ? 'Listo' : 'Siguiente'} onPress={last ? endTour : next} style={styles.button} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 448,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 16,
    gap: 10,
    ...menuShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  button: {
    height: 44,
    paddingHorizontal: 20,
  },
});
