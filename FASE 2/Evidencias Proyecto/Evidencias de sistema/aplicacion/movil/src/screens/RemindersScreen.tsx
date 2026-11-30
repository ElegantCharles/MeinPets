import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { RemindersScreenProps } from '../navigation/types';
import {
  DAYS_BEFORE_OPTIONS,
  HOUR_OPTIONS,
  ReminderPermission,
  ReminderSettings,
  getReminderPermission,
  getReminderSettings,
  hourLabel,
  remindersSupported,
  requestReminderPermission,
  saveReminderSettings,
} from '../services/reminders';
import { Chip, Chispa, GhostButton, OptionList, PrimaryButton, ScreenBody, TextButton, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

function Frame({ onBack, footer, children }: { onBack: () => void; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Avisos" onBack={onBack} />
        <ScreenBody footer={footer}>{children}</ScreenBody>
      </View>
    </View>
  );
}

export default function RemindersScreen({ navigation }: RemindersScreenProps) {
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [permission, setPermission] = useState<ReminderPermission>('undetermined');
  const [asking, setAsking] = useState(false);

  const refresh = useCallback(async () => {
    setSettings(await getReminderSettings());
    setPermission(await getReminderPermission());
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const update = async (patch: Partial<ReminderSettings>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveReminderSettings(next);
  };

  const ask = async () => {
    setAsking(true);
    setPermission(await requestReminderPermission());
    setAsking(false);
  };

  if (!remindersSupported) {
    return (
      <Frame onBack={() => navigation.goBack()}>
        <View style={styles.center}>
          <Chispa pose="calendario" size={150} />
          <Text style={[t.cardTitle, styles.centerText]}>Los avisos llegan al teléfono</Text>
          <Text style={[t.body, styles.centerSoft]}>
            Instala MeinPets en tu Android para recibir un aviso antes de cada refuerzo.
          </Text>
        </View>
      </Frame>
    );
  }

  if (!settings) {
    return (
      <Frame onBack={() => navigation.goBack()}>
        <ActivityIndicator color={colors.teal} accessibilityLabel="Cargando…" />
      </Frame>
    );
  }

  if (permission === 'undetermined') {
    return (
      <Frame onBack={() => navigation.goBack()}
        footer={
          <>
            <PrimaryButton label="Permitir avisos" onPress={ask} loading={asking} />
            <TextButton label="Ahora no" onPress={() => navigation.goBack()} style={{ alignSelf: 'center' }} />
          </>
        }
      >
        <View style={styles.center}>
          <Chispa pose="calendario" size={160} />
          <Text accessibilityRole="header" style={[t.screenTitle, styles.centerText]}>
            Avisos a tiempo
          </Text>
          <Text style={[t.body, styles.centerSoft]}>
            Te avisamos unos días antes de cada refuerzo. Solo eso, sin publicidad.
          </Text>
        </View>
      </Frame>
    );
  }

  return (
    <Frame onBack={() => navigation.goBack()}>
      {permission === 'denied' ? (
        <View style={styles.warning}>
          <Text style={[t.rowTitle, { color: colors.ink }]}>Los avisos están apagados</Text>
          <Text style={[t.small, { color: colors.inkSoft }]}>
            Actívalos en los ajustes del teléfono. Tus refuerzos siguen en el calendario.
          </Text>
          <GhostButton label="Abrir ajustes" onPress={() => Linking.openSettings()} style={{ marginTop: 8 }} />
        </View>
      ) : null}

      <OptionList
        label="Avisarme de los refuerzos"
        options={[
          { key: 'si', label: 'Avisarme de los refuerzos', detail: 'Vencidos y próximos' },
          { key: 'no', label: 'No avisarme' },
        ]}
        selected={settings.enabled ? 'si' : 'no'}
        onSelect={(key) => update({ enabled: key === 'si' })}
      />

      {settings.enabled ? (
        <>
          <Text style={[t.label, styles.group]}>Cuántos días antes</Text>
          <View style={styles.chips}>
            {DAYS_BEFORE_OPTIONS.map((days) => (
              <Chip
                key={days}
                label={days === 1 ? '1 día' : `${days} días`}
                selected={settings.daysBefore === days}
                onPress={() => update({ daysBefore: days })}
              />
            ))}
          </View>

          <Text style={[t.label, styles.group]}>Hora del aviso</Text>
          <View style={styles.chips}>
            {HOUR_OPTIONS.map((hour) => (
              <Chip
                key={hour}
                label={`${hour}:00`}
                selected={settings.hour === hour}
                onPress={() => update({ hour })}
              />
            ))}
          </View>
          <Text style={[t.small, { color: colors.inkSoft }]}>
            Te avisamos a las {hourLabel(settings.hour)}. Los cambios se guardan solos.
          </Text>
        </>
      ) : null}
    </Frame>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  centerText: {
    color: colors.ink,
    textAlign: 'center',
  },
  centerSoft: {
    color: colors.inkSoft,
    textAlign: 'center',
    maxWidth: 320,
  },
  warning: {
    backgroundColor: colors.surface,
    borderRadius: radii.tile,
    padding: 16,
    gap: 4,
  },
  group: {
    color: colors.inkLabel,
    marginBottom: -6,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
