import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { AboutScreenProps } from '../navigation/types';
import { Logo, ScreenBody, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

const APP_VERSION = '1.0.0';

const TEAM = [
  { name: 'Javier Malhue', role: 'Líder de proyecto y base de datos' },
  { name: 'Carlos Echeverría', role: 'API, app móvil y despliegue' },
  { name: 'Sebastián Altamirano', role: 'Calidad y pruebas' },
];

const CREDITS: { title: string; detail: string; url?: string }[] = [
  { title: '© OpenStreetMap contributors', detail: 'Datos de lugares · licencia ODbL', url: 'https://www.openstreetmap.org/copyright' },
  { title: '© OpenMapTiles', detail: 'Esquema de las teselas', url: 'https://openmaptiles.org' },
  { title: 'OpenFreeMap', detail: 'Servicio de mapas', url: 'https://openfreemap.org' },
  { title: 'Bricolage Grotesque y Figtree', detail: 'Tipografías · SIL Open Font License' },
  { title: 'Expo, React Native y MapLibre', detail: 'Software libre · licencias MIT y BSD' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={[t.label, styles.group]}>
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

export default function AboutScreen({ navigation }: AboutScreenProps) {
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Acerca de" onBack={() => navigation.goBack()} />
        <ScreenBody>
          <View style={styles.brand}>
            <Logo size={88} tile />
            <Text style={[t.petName, { color: colors.ink }]}>MeinPets</Text>
            <Text style={[t.small, { color: colors.inkSoft }]}>Versión {APP_VERSION}</Text>
          </View>

          <Section title="Equipo">
            {TEAM.map((person, index) => (
              <View key={person.name} style={[styles.row, index > 0 && styles.divided]}>
                <Text style={[t.rowTitle, { color: colors.ink }]}>{person.name}</Text>
                <Text style={[t.small, { color: colors.inkSoft }]}>{person.role}</Text>
              </View>
            ))}
          </Section>
          <Text style={[t.small, { color: colors.inkSoft, marginTop: -8, marginLeft: 4 }]}>
            Proyecto de título, Duoc UC, 2026.
          </Text>

          <Section title="Datos y licencias">
            {CREDITS.map((item, index) => {
              const content = (
                <>
                  <Text style={[t.rowTitle, { color: item.url ? colors.teal : colors.ink }]}>{item.title}</Text>
                  <Text style={[t.small, { color: colors.inkSoft }]}>{item.detail}</Text>
                </>
              );
              return item.url ? (
                <Pressable
                  key={item.title}
                  onPress={() => Linking.openURL(item.url as string)}
                  accessibilityRole="link"
                  accessibilityLabel={`${item.title}. ${item.detail}`}
                  style={({ pressed }) => [styles.row, index > 0 && styles.divided, pressed && { backgroundColor: colors.mintSelected }]}
                >
                  {content}
                </Pressable>
              ) : (
                <View key={item.title} style={[styles.row, index > 0 && styles.divided]}>
                  {content}
                </View>
              );
            })}
          </Section>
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
  brand: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  group: {
    color: colors.inkLabel,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    overflow: 'hidden',
  },
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 2,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
});
