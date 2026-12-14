import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { TipsScreenProps } from '../navigation/types';
import { TIPS, TIPS_DISCLAIMER, TIPS_SOURCES_NOTE } from '../config/tips';
import { GhostButton, IconChevronRight, ScreenBody, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

export default function TipsScreen({ navigation }: TipsScreenProps) {
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Aprende con Chispa" onBack={() => navigation.goBack()} />
        <ScreenBody>
          <Text style={[t.body, { color: colors.inkSoft }]}>Elige un tema. Son lecturas de un minuto.</Text>
          <View style={styles.card}>
            {TIPS.map((tip, index) => (
              <Pressable
                key={tip.id}
                onPress={() => navigation.navigate('Tip', { tipId: tip.id })}
                accessibilityRole="button"
                accessibilityLabel={`${tip.title}, ${tip.steps.length} pasos`}
                style={({ pressed }) => [styles.row, index > 0 && styles.divided, pressed && { backgroundColor: colors.mintSelected }]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[t.rowTitle, { color: colors.ink }]}>{tip.title}</Text>
                  <Text style={[t.small, { color: colors.inkSoft }]}>{tip.steps.length} pasos</Text>
                </View>
                <IconChevronRight size={20} color={colors.inkSoft} />
              </Pressable>
            ))}
          </View>
          <View style={styles.notice}>
            <Text accessibilityRole="header" style={[t.rowTitle, { color: colors.ink }]}>
              No somos veterinarios
            </Text>
            <Text style={[t.small, { color: colors.inkSoft }]}>{TIPS_DISCLAIMER}</Text>
            <Text style={[t.small, { color: colors.inkSoft }]}>{TIPS_SOURCES_NOTE}</Text>
            <GhostButton
              label="Ver centros veterinarios cerca"
              onPress={() => navigation.navigate('Tabs', { screen: 'Map' })}
            />
          </View>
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
  notice: {
    backgroundColor: colors.mint,
    borderRadius: radii.card,
    padding: 20,
    gap: 8,
    alignItems: 'flex-start',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    overflow: 'hidden',
  },
  row: {
    minHeight: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
});
