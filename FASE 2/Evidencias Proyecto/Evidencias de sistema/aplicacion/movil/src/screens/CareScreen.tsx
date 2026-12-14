import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { CareScreenProps } from '../navigation/types';
import {
  CARE_DEFINITIONS,
  CARE_HOUR_OPTIONS,
  CareKind,
  careDefinition,
  careHours,
  careSupported,
  getCareRoutines,
  setCareRoutine,
  syncCare,
  timesLabel,
} from '../services/care';
import { getReminderPermission, requestReminderPermission, ReminderPermission } from '../services/reminders';
import {
  BottomSheet,
  Chip,
  Chispa,
  GhostButton,
  IconChevronRight,
  OptionList,
  PrimaryButton,
  ScreenBody,
  TextButton,
  TopBar,
} from '../components';
import { colors, radii, type as t } from '../theme';

function hoursLabel(hours: number[]): string {
  const textos = hours.map((hour) => `${hour}:00`);
  if (textos.length === 0) return 'Sin horarios';
  if (textos.length === 1) return `A las ${textos[0]}`;
  return `A las ${textos.slice(0, -1).join(', ')} y ${textos[textos.length - 1]}`;
}

export default function CareScreen({ navigation, route }: CareScreenProps) {
  const { petId, petName } = route.params;
  const [routines, setRoutines] = useState<Record<string, number[]> | null>(null);
  const [permission, setPermission] = useState<ReminderPermission>('undetermined');
  const [asking, setAsking] = useState(false);
  const [editing, setEditing] = useState<CareKind | null>(null);
  const [custom, setCustom] = useState<number[] | null>(null);

  const refresh = useCallback(async () => {
    const list = await getCareRoutines(petId);
    setRoutines(Object.fromEntries(list.map((item) => [item.kind, item.hours])));
    setPermission(await getReminderPermission());
  }, [petId]);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const close = () => {
    setEditing(null);
    setCustom(null);
  };

  const choose = async (kind: CareKind, hours: number[]) => {
    close();
    setRoutines((current) => {
      const next = { ...(current ?? {}) };
      if (hours.length > 0) next[kind] = hours;
      else delete next[kind];
      return next;
    });
    await setCareRoutine(petId, kind, hours);
    await syncCare(petId, petName);
  };

  const ask = async () => {
    setAsking(true);
    const result = await requestReminderPermission();
    setPermission(result);
    setAsking(false);
    if (result === 'granted') await syncCare(petId, petName);
  };

  const frame = (footer: React.ReactNode, children: React.ReactNode) => (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Cuidados diarios" onBack={() => navigation.goBack()} />
        <ScreenBody footer={footer}>{children}</ScreenBody>
      </View>
    </View>
  );

  if (!careSupported) {
    return frame(
      undefined,
      <View style={styles.center}>
        <Chispa pose="tranquila" size={150} />
        <Text style={[t.cardTitle, styles.centerText]}>Los recordatorios llegan al teléfono</Text>
        <Text style={[t.body, styles.centerSoft]}>
          Instala MeinPets en tu Android para que te recuerde el agua y los paseos.
        </Text>
      </View>
    );
  }

  if (!routines) {
    return frame(undefined, <ActivityIndicator color={colors.teal} accessibilityLabel="Cargando…" />);
  }

  if (permission === 'undetermined') {
    return frame(
      <>
        <PrimaryButton label="Permitir avisos" onPress={ask} loading={asking} />
        <TextButton label="Ahora no" onPress={() => navigation.goBack()} style={{ alignSelf: 'center' }} />
      </>,
      <View style={styles.center}>
        <Chispa pose="tranquila" size={160} />
        <Text accessibilityRole="header" style={[t.screenTitle, styles.centerText]}>
          ¿Te recordamos lo de cada día?
        </Text>
        <Text style={[t.body, styles.centerSoft]}>
          El agua, el paseo, la comida. Tú eliges cuáles y cuántas veces al día; puedes apagarlos cuando
          quieras.
        </Text>
      </View>
    );
  }

  const current = editing ? careDefinition(editing) : null;
  const currentHours = current ? routines[current.kind] ?? [] : [];
  const sugerido = current?.options.find((times) => hoursLabel(careHours(times)) === hoursLabel(currentHours));
  const selectedKey = currentHours.length === 0 ? '0' : sugerido ? String(sugerido) : 'propio';
  const perDay = CARE_DEFINITIONS.reduce((total, item) => total + (routines[item.kind]?.length ?? 0), 0);

  return (
    <>
      {frame(
        undefined,
        <>
          {permission === 'denied' ? (
            <View style={styles.warning}>
              <Text style={[t.rowTitle, { color: colors.ink }]}>Los avisos están apagados</Text>
              <Text style={[t.small, { color: colors.inkSoft }]}>
                Actívalos en los ajustes del teléfono para que estos recordatorios lleguen.
              </Text>
              <GhostButton label="Abrir ajustes" onPress={() => Linking.openSettings()} style={{ marginTop: 8 }} />
            </View>
          ) : null}

          <Text style={[t.body, { color: colors.inkSoft }]}>
            {perDay === 0
              ? `Elige qué quieres que te recordemos de ${petName}.`
              : `${petName} recibe ${perDay === 1 ? '1 aviso' : `${perDay} avisos`} al día.`}
          </Text>

          <View style={styles.card}>
            {CARE_DEFINITIONS.map((item, index) => {
              const hours = routines[item.kind] ?? [];
              return (
                <Pressable
                  key={item.kind}
                  onPress={() => setEditing(item.kind)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}: ${hours.length > 0 ? timesLabel(hours.length) : 'apagado'}. Toca para cambiarlo`}
                  style={({ pressed }) => [
                    styles.row,
                    index > 0 && styles.divided,
                    pressed && { backgroundColor: colors.mintSelected },
                  ]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[t.rowTitle, { color: colors.ink }]}>{item.title}</Text>
                    <Text style={[t.small, { color: hours.length > 0 ? colors.teal : colors.inkSoft }]}>
                      {hours.length > 0 ? `${timesLabel(hours.length)} · ${hoursLabel(hours)}` : 'Apagado'}
                    </Text>
                  </View>
                  <IconChevronRight size={20} color={colors.inkSoft} />
                </Pressable>
              );
            })}
          </View>

          <Text style={[t.small, { color: colors.inkSoft }]}>
            Son recordatorios generales de cuidado, no indicaciones veterinarias. Las cantidades y los
            horarios de tu mascota los decide su veterinario.
          </Text>
        </>
      )}

      <BottomSheet visible={current !== null} onClose={close} title={current?.title}>
        {current ? (
          custom ? (
            <View style={{ gap: 12 }}>
              <Text style={[t.body, { color: colors.inkSoft }]}>
                Marca las horas a las que quieres el aviso.
              </Text>
              <View style={styles.chips}>
                {CARE_HOUR_OPTIONS.map((hour) => (
                  <Chip
                    key={hour}
                    label={`${hour}:00`}
                    selected={custom.includes(hour)}
                    onPress={() =>
                      setCustom((value) =>
                        (value ?? []).includes(hour)
                          ? (value ?? []).filter((item) => item !== hour)
                          : [...(value ?? []), hour].sort((a, b) => a - b)
                      )
                    }
                  />
                ))}
              </View>
              <Text style={[t.small, { color: colors.inkSoft }]}>
                {custom.length > 0 ? hoursLabel(custom) : 'Elige al menos una hora.'}
              </Text>
              <PrimaryButton
                label="Guardar horarios"
                disabled={custom.length === 0}
                onPress={() => choose(current.kind, custom)}
              />
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <Text style={[t.body, { color: colors.inkSoft }]}>{current.why}</Text>
              <Text style={[t.small, { color: colors.ballInk, backgroundColor: colors.ball, borderRadius: radii.item, padding: 12 }]}>
                {current.suggestion}
              </Text>
              <OptionList
                label={`Cada cuánto recordarte ${current.title.toLowerCase()}`}
                options={[
                  ...current.options.map((times) => ({
                    key: String(times),
                    label: timesLabel(times),
                    detail: `${hoursLabel(careHours(times))}${times === current.suggested ? ' · sugerido' : ''}`,
                  })),
                  { key: 'propio', label: 'Elegir mis horarios', detail: 'A las horas que tú digas' },
                  { key: '0', label: 'No recordarme esto' },
                ]}
                selected={selectedKey}
                onSelect={(key) => {
                  if (key === 'propio') {
                    setCustom(routines[current.kind] ?? careHours(current.suggested));
                    return;
                  }
                  choose(current.kind, Number(key) > 0 ? careHours(Number(key)) : []);
                }}
              />
            </View>
          )
        ) : null}
      </BottomSheet>
    </>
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
    alignItems: 'center',
    gap: 10,
    paddingTop: 24,
  },
  centerText: {
    color: colors.ink,
    textAlign: 'center',
  },
  centerSoft: {
    color: colors.inkSoft,
    textAlign: 'center',
  },
  warning: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 16,
    gap: 4,
    alignItems: 'flex-start',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    overflow: 'hidden',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
