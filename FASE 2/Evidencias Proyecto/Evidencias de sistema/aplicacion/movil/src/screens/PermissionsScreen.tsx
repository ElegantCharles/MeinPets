import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import * as Calendar from 'expo-calendar';
import type { PermissionsScreenProps } from '../navigation/types';
import { getReminderPermission } from '../services/reminders';
import { PrimaryButton, ScreenBody, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

type State = 'granted' | 'denied' | 'undetermined';

const isWeb = Platform.OS === 'web';

const LABEL: Record<State, string> = {
  granted: 'Permitido',
  denied: 'No permitido',
  undetermined: 'Sin pedir',
};

async function locationState(): Promise<State> {
  const res = await Location.getForegroundPermissionsAsync();
  return res.granted ? 'granted' : res.canAskAgain ? 'undetermined' : 'denied';
}

async function calendarState(): Promise<State> {
  const res = await Calendar.getCalendarPermissions();
  return res.granted ? 'granted' : res.canAskAgain ? 'undetermined' : 'denied';
}

const ROWS: { key: 'location' | 'calendar' | 'notifications'; title: string; why: string }[] = [
  { key: 'location', title: 'Ubicación', why: 'Para ordenar los lugares del mapa por distancia. Sin ella, igual puedes buscar por comuna.' },
  { key: 'calendar', title: 'Calendario', why: 'Para dejar cada refuerzo en el calendario de tu teléfono.' },
  { key: 'notifications', title: 'Notificaciones', why: 'Para avisarte unos días antes de cada refuerzo.' },
];

export default function PermissionsScreen({ navigation }: PermissionsScreenProps) {
  const [states, setStates] = useState<Record<string, State>>({});

  const refresh = useCallback(async () => {
    if (isWeb) return;
    const [location, calendar, notifications] = await Promise.all([
      locationState().catch(() => 'undetermined' as State),
      calendarState().catch(() => 'undetermined' as State),
      getReminderPermission().catch(() => 'undetermined' as State),
    ]);
    setStates({ location, calendar, notifications });
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Permisos del teléfono" onBack={() => navigation.goBack()} />
        <ScreenBody
          footer={isWeb ? undefined : <PrimaryButton label="Abrir ajustes del teléfono" onPress={() => Linking.openSettings()} />}
        >
          <View style={styles.card}>
            {ROWS.map((row, index) => {
              const state = states[row.key];
              return (
                <View key={row.key} style={[styles.row, index > 0 && styles.divided]}>
                  <View style={styles.rowTop}>
                    <Text style={[t.rowTitle, { color: colors.ink, flex: 1 }]}>{row.title}</Text>
                    <View style={[styles.pill, state === 'granted' && styles.pillOn]}>
                      <Text style={[t.tiny, { color: state === 'granted' ? colors.onTeal : colors.inkSoft }]}>
                        {isWeb ? 'Solo en el teléfono' : state ? LABEL[state] : '…'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[t.small, { color: colors.inkSoft }]}>{row.why}</Text>
                </View>
              );
            })}
          </View>
          <Text style={[t.small, { color: colors.inkSoft }]}>
            Para cambiarlos: Ajustes del teléfono, Aplicaciones, MeinPets, Permisos.
          </Text>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
  },
  row: {
    paddingVertical: 14,
    gap: 4,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  pill: {
    borderRadius: radii.small,
    backgroundColor: colors.divider,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillOn: {
    backgroundColor: colors.teal,
  },
});
