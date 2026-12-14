import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DoseCalendarOutcome, DoseSavedScreenProps } from '../navigation/types';
import { syncReminders, remindersSupported } from '../services/reminders';
import { Chispa, GhostButton, IconBell, IconCalendar, PrimaryButton, TextButton } from '../components';
import { colors, daysFromToday, formatDateLong, formatRelativeDays, radii, type as t } from '../theme';

const CALENDAR_NOTES: Record<DoseCalendarOutcome, string | null> = {
  created: 'Ya está en el calendario de tu teléfono',
  exists: 'Ya estaba en el calendario de tu teléfono',
  denied: 'No lo agregamos al calendario: falta el permiso',
  failed: 'No pudimos agregarlo al calendario de tu teléfono',
  skipped: null,
};

export default function DoseSavedScreen({ navigation, route }: DoseSavedScreenProps) {
  const { petId, petName, especieId, treatmentName, boosterDate, first, calendar } = route.params;
  const insets = useSafeAreaInsets();
  const days = boosterDate ? daysFromToday(boosterDate) : null;
  const [scheduled, setScheduled] = useState<number | null>(null);
  const calendarNote = CALENDAR_NOTES[calendar];
  const calendarOk = calendar === 'created' || calendar === 'exists';

  useEffect(() => {
    let alive = true;
    syncReminders().then((count) => {
      if (alive) setScheduled(count);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.column, { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <View style={styles.body}>
          <Chispa pose="tranquila" size={170} />
          <Text accessibilityRole="header" style={[t.screenTitle, styles.title]}>
            {first ? '¡Primera dosis registrada!' : 'Dosis guardada'}
          </Text>
          <Text style={[t.body, styles.soft]}>
            {petName} ya tiene su {treatmentName.toLowerCase()} al día.
          </Text>

          {boosterDate ? (
            <View style={styles.card}>
              <Text style={[t.label, { color: colors.ballInk }]}>Próximo refuerzo</Text>
              <Text style={[t.midDate, { color: colors.ink }]}>{formatDateLong(boosterDate)}</Text>
              {days !== null ? <Text style={[t.small, { color: colors.ballInk }]}>{formatRelativeDays(days)}</Text> : null}
            </View>
          ) : null}

          {boosterDate ? (
            <View style={styles.notes}>
              {remindersSupported && scheduled !== null ? (
                <View style={styles.note}>
                  <IconBell size={18} color={scheduled > 0 ? colors.teal : colors.inkSoft} />
                  <Text style={[t.small, { color: scheduled > 0 ? colors.ink : colors.inkSoft }]}>
                    {scheduled > 0 ? 'Te avisaremos antes de la fecha' : 'Los avisos están apagados'}
                  </Text>
                  {scheduled > 0 ? null : (
                    <TextButton label="Activar" onPress={() => navigation.navigate('Reminders')} />
                  )}
                </View>
              ) : null}
              {calendarNote ? (
                <View style={styles.note}>
                  <IconCalendar size={18} color={calendarOk ? colors.teal : colors.inkSoft} />
                  <Text style={[t.small, { color: calendarOk ? colors.ink : colors.inkSoft }]}>{calendarNote}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <PrimaryButton
            label={`Ver la ficha de ${petName}`}
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.replace('PetDetail', { petId }))}
          />
          <GhostButton
            label="Registrar otra dosis"
            onPress={() => navigation.replace('TreatmentForm', { petId, petName, especieId })}
          />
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
    paddingHorizontal: 20,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  title: {
    color: colors.ink,
    textAlign: 'center',
  },
  soft: {
    color: colors.inkSoft,
    textAlign: 'center',
  },
  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.ball,
    borderRadius: radii.card,
    padding: 20,
    gap: 2,
    marginTop: 8,
  },
  notes: {
    alignSelf: 'stretch',
    gap: 8,
    marginTop: 4,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footer: {
    gap: 8,
  },
});
