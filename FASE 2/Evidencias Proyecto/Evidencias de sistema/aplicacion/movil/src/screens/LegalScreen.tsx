import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LegalScreenProps } from '../navigation/types';
import { LEGAL } from '../config/legal';
import { GhostButton, PrimaryButton, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

export default function LegalScreen({ navigation, route }: LegalScreenProps) {
  const insets = useSafeAreaInsets();
  const doc = LEGAL[route.params.kind];

  const close = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Login');
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title={doc.title} onBack={close} />
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={[t.small, { color: colors.inkSoft }]}>{doc.version}</Text>
          <View style={styles.notice}>
            <Text accessibilityRole="header" style={[t.rowTitle, { color: colors.ink }]}>
              No somos veterinarios
            </Text>
            <Text style={[t.body, { color: colors.inkSoft }]}>
              MeinPets guarda lo que tú anotas y te recuerda las fechas. No diagnostica, no receta y no
              reemplaza a un profesional. Ante cualquier duda o síntoma, consulta en un centro veterinario.
            </Text>
            <GhostButton
              label="Ver centros veterinarios cerca"
              onPress={() => navigation.navigate('Tabs', { screen: 'Map' })}
            />
          </View>
          <View style={styles.card}>
            {doc.sections.map((section, index) => (
              <View key={section.title} style={[styles.section, index > 0 && styles.divided]}>
                <Text accessibilityRole="header" style={[t.rowTitle, { color: colors.ink }]}>
                  {section.title}
                </Text>
                <Text style={[t.body, { color: colors.inkSoft }]}>{section.body}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
          <PrimaryButton label="Entendido" onPress={close} />
        </View>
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
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 12,
  },
  notice: {
    backgroundColor: colors.mint,
    borderRadius: radii.card,
    padding: 20,
    gap: 10,
    alignItems: 'flex-start',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    paddingHorizontal: 20,
  },
  section: {
    paddingVertical: 16,
    gap: 4,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.ground,
  },
});
