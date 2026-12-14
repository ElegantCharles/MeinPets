import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { TipScreenProps } from '../navigation/types';
import { TIPS, TIPS_DISCLAIMER } from '../config/tips';
import { Chispa, GhostButton, IconBook, LinkRow, PrimaryButton, ScreenBody, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

export default function TipScreen({ navigation, route }: TipScreenProps) {
  const tip = TIPS.find((item) => item.id === route.params.tipId) ?? TIPS[0];
  const [index, setIndex] = useState(0);
  const step = tip.steps[index];
  const source = tip.source;
  const last = index === tip.steps.length - 1;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title={tip.title} onBack={() => navigation.goBack()} />
        <ScreenBody
          footer={
            <View style={styles.buttons}>
              {index > 0 ? (
                <GhostButton block label="Atrás" onPress={() => setIndex(index - 1)} style={{ flex: 1 }} />
              ) : null}
              <PrimaryButton
                label={last ? 'Listo' : 'Siguiente'}
                onPress={() => (last ? navigation.goBack() : setIndex(index + 1))}
                style={{ flex: 1 }}
              />
            </View>
          }
        >
          <Text style={[t.small, { color: colors.inkSoft }]}>
            Paso {index + 1} de {tip.steps.length}
          </Text>
          <View style={styles.card} accessibilityLiveRegion="polite">
            <Chispa pose="tranquila" size={120} />
            <Text accessibilityRole="header" style={[t.screenTitle, { color: colors.ink, textAlign: 'center' }]}>
              {step.title}
            </Text>
            <Text style={[t.body, { color: colors.inkSoft, textAlign: 'center' }]}>{step.body}</Text>
          </View>
          {source ? (
            <View style={styles.source}>
              <Text style={[t.small, { color: colors.inkSoft }]}>Te recomendamos leer esta guía:</Text>
              <LinkRow
                icon={<IconBook size={20} color={colors.teal} />}
                label={source.label}
                onPress={() => Linking.openURL(source.url)}
              />
            </View>
          ) : null}
          <Text style={[t.small, { color: colors.inkSoft }]}>{TIPS_DISCLAIMER}</Text>
        </ScreenBody>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  source: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 24,
    gap: 10,
    alignItems: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: 8,
  },
});
