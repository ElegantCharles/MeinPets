import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DoseSavedScreenProps } from '../navigation/types';
import { syncReminders, remindersSupported } from '../services/reminders';
import { Chispa, GhostButton, IconBell, IconCalendar, PrimaryButton } from '../components';
import { colors, daysFromToday, formatDateLong, formatRelativeDays, radii, type as t } from '../theme';

export default function DoseSavedScreen({ navigation, route }: DoseSavedScreenProps) {
  const { petId, petName, especieId, treatmentName, boosterDate, first } = route.params;
  const insets = useSafeAreaInsets();
  const days = boosterDate ? daysFromToday(boosterDate) : null;

  useEffect(() => {
    syncReminders();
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
              {remindersSupported ? (
                <View style={styles.note}>
                  <IconBell size={18} color={colors.teal} />
                  <Text style={[t.small, { color: colors.ink }]}>Te avisaremos antes de la fecha</Text>
                </View>
              ) : null}
              <View style={styles.note}>
                <IconCalendar size={18} color={colors.teal} />
                <Text style={[t.small, { color: colors.ink }]}>Ya está en el calendario de MeinPets</Text>
              </View>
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
