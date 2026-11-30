import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import type { AchievementsScreenProps } from '../navigation/types';
import { fetchPets } from '../services/pets';
import { fetchCalendar } from '../services/treatments';
import { useSavedPlaces } from '../services/savedPlaces';
import { ErrorState, IconCheck, ScreenBody, StateView, StatusPill, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

interface Achievement {
  id: string;
  title: string;
  done: boolean;
  detail: string;
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

export default function AchievementsScreen({ navigation }: AchievementsScreenProps) {
  const { saved } = useSavedPlaces();
  const [data, setData] = useState<{ names: string[]; events: number; overdue: number } | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [pets, events] = await Promise.all([fetchPets(), fetchCalendar()]);
      setData({
        names: pets.map((pet) => pet.nombre),
        events: events.length,
        overdue: events.filter((ev) => ev.estado === 'vencido').length,
      });
    } catch (err) {
      setLoadError(err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const achievements: Achievement[] = data
    ? [
        {
          id: 'primera-mascota',
          title: 'Primera mascota',
          done: data.names.length > 0,
          detail: data.names.length > 0 ? `Con ${data.names[0]}` : 'Registra a tu primera mascota',
        },
        {
          id: 'primer-refuerzo',
          title: 'Primer refuerzo agendado',
          done: data.events > 0,
          detail: data.events > 0 ? 'Ya está en tu calendario' : 'Registra una dosis con su próximo refuerzo',
        },
        {
          id: 'carnet-al-dia',
          title: 'Carnet al día',
          done: data.events > 0 && data.overdue === 0,
          detail:
            data.events === 0
              ? 'Necesitas al menos un refuerzo registrado'
              : data.overdue === 0
                ? 'Ningún refuerzo vencido'
                : `Ponte al día con ${data.overdue === 1 ? '1 refuerzo vencido' : `${data.overdue} refuerzos vencidos`}`,
        },
        {
          id: 'tres-mascotas',
          title: 'Tres mascotas',
          done: data.names.length >= 3,
          detail:
            data.names.length >= 3
              ? listNames(data.names.slice(0, 3))
              : `Te ${3 - data.names.length === 1 ? 'falta 1' : `faltan ${3 - data.names.length}`}`,
        },
        {
          id: 'explorador',
          title: 'Explorador del mapa',
          done: saved.length > 0,
          detail: saved.length > 0 ? `${saved.length} ${saved.length === 1 ? 'lugar guardado' : 'lugares guardados'}` : 'Guarda un lugar en el mapa',
        },
      ]
    : [];
  const doneCount = achievements.filter((item) => item.done).length;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Logros" onBack={() => navigation.goBack()} />
        {!data ? (
          loadError ? (
            <View style={{ paddingHorizontal: 20 }}>
              <ErrorState error={loadError} title="No pudimos cargar tus logros" onRetry={load} />
            </View>
          ) : (
            <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
          )
        ) : doneCount === 0 ? (
          <View style={{ paddingHorizontal: 20 }}>
            <StateView
              pose="vacio"
              title="Aquí verás tus logros"
              message="Registra a tu primera mascota y ganas el primero."
              actionLabel="Ir a mis mascotas"
              onAction={() => navigation.navigate('Tabs', { screen: 'Pets' })}
            />
          </View>
        ) : (
          <ScreenBody>
            <Text style={[t.body, { color: colors.inkSoft }]}>
              {doneCount} de {achievements.length} conseguidos
            </Text>
            <View style={styles.card}>
              {achievements.map((item, index) => (
                <View key={item.id} style={[styles.row, index > 0 && styles.divided]}>
                  <View style={[styles.mark, item.done && styles.markOn]}>
                    {item.done ? <IconCheck size={16} color={colors.onTeal} strokeWidth={3} /> : null}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[t.rowTitle, { color: colors.ink }]}>{item.title}</Text>
                    <Text style={[t.small, { color: colors.inkSoft }]}>{item.detail}</Text>
                  </View>
                  <StatusPill status={item.done ? 'al_dia' : 'sin_fecha'} label={item.done ? 'Logrado' : 'Por lograr'} />
                </View>
              ))}
            </View>
            <Text style={[t.small, { color: colors.inkSoft }]}>
              Si un refuerzo se vence, «Carnet al día» vuelve a quedar por lograr. No pasa nada.
            </Text>
          </ScreenBody>
        )}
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
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  mark: {
    width: 28,
    height: 28,
    borderRadius: radii.small,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markOn: {
    backgroundColor: colors.teal,
  },
});
