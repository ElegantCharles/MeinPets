import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import * as Calendar from 'expo-calendar';
import type { PermissionsScreenProps } from '../navigation/types';
import { getReminderPermission, requestReminderPermission } from '../services/reminders';
import { IconChevronRight, PrimaryButton, ScreenBody, TopBar } from '../components';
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

const ACTION: Record<State, string> = {
  granted: 'Tocar para cambiarlo en los ajustes',
  denied: 'Tocar para abrir los ajustes',
  undetermined: 'Tocar para permitirlo',
};

type RowKey = 'location' | 'calendar' | 'notifications';

const ROWS: { key: RowKey; title: string; why: string }[] = [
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

  const ask = useCallback(
    async (key: RowKey, state: State | undefined) => {
      if (isWeb) return;
      if (state !== 'undetermined') {
        await Linking.openSettings();
        return;
      }
      try {
        if (key === 'location') await Location.requestForegroundPermissionsAsync();
        else if (key === 'calendar') await Calendar.requestCalendarPermissions();
        else await requestReminderPermission();
      } catch {
        await Linking.openSettings();
      }
      refresh();
    },
    [refresh]
  );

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
                <Pressable
                  key={row.key}
                  disabled={isWeb || !state}
                  onPress={() => ask(row.key, state)}
                  accessibilityRole="button"
                  accessibilityLabel={`${row.title}: ${state ? LABEL[state] : 'comprobando'}. ${state ? ACTION[state] : ''}`}
                  style={({ pressed }) => [
                    styles.row,
                    index > 0 && styles.divided,
                    pressed && { backgroundColor: colors.mintSelected },
                  ]}
                >
                  <View style={styles.rowTop}>
                    <Text style={[t.rowTitle, { color: colors.ink, flex: 1 }]}>{row.title}</Text>
                    <View style={[styles.pill, state === 'granted' && styles.pillOn]}>
                      <Text style={[t.tiny, { color: state === 'granted' ? colors.onTeal : colors.inkSoft }]}>
                        {isWeb ? 'Solo en el teléfono' : state ? LABEL[state] : '…'}
                      </Text>
                    </View>
                    {isWeb ? null : <IconChevronRight size={18} color={colors.inkSoft} />}
                  </View>
                  <Text style={[t.small, { color: colors.inkSoft }]}>{row.why}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[t.small, { color: colors.inkSoft }]}>
            {isWeb
              ? 'Estos permisos solo existen en la app del teléfono.'
              : 'Toca un permiso para activarlo aquí mismo. Si ya lo rechazaste antes, el teléfono solo deja cambiarlo desde sus ajustes.'}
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
    paddingHorizontal: 16,
    marginHorizontal: -16,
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
