import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { WeightsScreenProps } from '../navigation/types';
import { PetWeight, addWeight, deleteWeight, fetchWeights, formatKg, parseKg } from '../services/pets';
import {
  BottomSheet,
  Chip,
  ErrorBox,
  ErrorState,
  IconPlus,
  PrimaryButton,
  ScreenBody,
  StateView,
  TextButton,
  TextField,
  TopBar,
  useToast,
} from '../components';
import { addDaysIso, colors, formatDateLong, parseIso, radii, todayIso, type as t } from '../theme';

const DATE_SHORTCUTS = [
  { label: 'Hoy', ago: 0 },
  { label: 'Ayer', ago: 1 },
];

export default function WeightsScreen({ navigation, route }: WeightsScreenProps) {
  const { petId, petName } = route.params;
  const toast = useToast();
  const [weights, setWeights] = useState<PetWeight[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [kg, setKg] = useState('');
  const [date, setDate] = useState(todayIso());
  const [otherDate, setOtherDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setWeights(await fetchWeights(petId));
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, [petId]);

  useEffect(() => {
    load();
  }, [load]);

  const open = () => {
    setKg('');
    setDate(todayIso());
    setOtherDate(false);
    setError(null);
    setFormOpen(true);
  };

  const save = async () => {
    setError(null);
    const value = parseKg(kg);
    if (value === null) {
      setError('Escribe el peso en kilos, por ejemplo 27,5.');
      return;
    }
    if (!parseIso(date) || date > todayIso()) {
      setError('Revisa la fecha: escríbela como AAAA-MM-DD y que no sea futura.');
      return;
    }
    setSaving(true);
    try {
      const created = await addWeight(petId, value, date);
      setWeights((current) =>
        [created, ...current].sort((a, b) => (a.fecha === b.fecha ? b.id - a.id : a.fecha < b.fecha ? 1 : -1))
      );
      setFormOpen(false);
      toast.show('Peso guardado');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el peso. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (weight: PetWeight) => {
    try {
      await deleteWeight(petId, weight.id);
      setWeights((current) => current.filter((item) => item.id !== weight.id));
      toast.show('Registro borrado');
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'No se pudo borrar el registro.');
    }
  };

  const latest = weights[0];
  const previous = weights[1];
  const diff = latest && previous ? Math.round((latest.peso_kg - previous.peso_kg) * 100) / 100 : null;
  const trend =
    diff === null
      ? null
      : diff === 0
        ? `Igual que el ${formatDateLong(previous.fecha)}`
        : `${diff > 0 ? 'Subió' : 'Bajó'} ${formatKg(Math.abs(diff))} desde el ${formatDateLong(previous.fecha)}`;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title={`Peso de ${petName}`} onBack={() => navigation.goBack()} />
        {loading && weights.length === 0 ? (
          <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
        ) : loadError && weights.length === 0 ? (
          <View style={{ paddingHorizontal: 20 }}>
            <ErrorState error={loadError} title="No pudimos cargar el peso" onRetry={load} />
          </View>
        ) : weights.length === 0 ? (
          <View style={{ paddingHorizontal: 20 }}>
            <StateView
              pose="vacio"
              title="Aún no hay pesos"
              message={`Registra el peso de ${petName} cada cierto tiempo y verás cómo cambia.`}
              actionLabel="Registrar peso"
              onAction={open}
              actionIcon={<IconPlus size={20} color={colors.onTeal} />}
            />
          </View>
        ) : (
          <ScreenBody
            footer={<PrimaryButton label="Registrar peso" onPress={open} icon={<IconPlus size={20} color={colors.onTeal} />} />}
          >
            <View style={styles.hero}>
              <Text style={[t.midDate, { color: colors.ink }]}>{formatKg(latest.peso_kg)}</Text>
              <Text style={[t.small, { color: colors.inkSoft }]}>
                {formatDateLong(latest.fecha)}
                {trend ? ` · ${trend}` : ''}
              </Text>
            </View>
            <Text style={[t.label, { color: colors.inkLabel, marginBottom: -8, marginLeft: 4 }]}>
              {weights.length === 1 ? '1 registro' : `${weights.length} registros`}
            </Text>
            <View style={styles.card}>
              {weights.map((weight, index) => (
                <View key={weight.id} style={[styles.row, index > 0 && styles.divided]}>
                  <Text style={[t.body, { color: colors.ink, flex: 1 }]}>{formatDateLong(weight.fecha)}</Text>
                  <Text style={[t.rowTitle, { color: colors.ink }]}>{formatKg(weight.peso_kg)}</Text>
                  <TextButton label="Borrar" color={colors.inkSoft} onPress={() => remove(weight)} />
                </View>
              ))}
            </View>
          </ScreenBody>
        )}
      </View>

      <BottomSheet visible={formOpen} onClose={() => (saving ? undefined : setFormOpen(false))} title="Registrar peso">
        <View style={{ gap: 14, paddingTop: 4 }}>
          {error ? <ErrorBox message={error} /> : null}
          <TextField
            label="Peso en kilos"
            placeholder="Ej. 27,5"
            keyboardType="decimal-pad"
            value={kg}
            onChangeText={setKg}
            editable={!saving}
          />
          <Text style={[t.small, { color: colors.inkSoft, marginTop: -8 }]}>
            Usa coma para los decimales, por ejemplo 27,5.
          </Text>
          <Text style={[t.label, { color: colors.inkLabel }]}>Fecha</Text>
          <View style={styles.chips}>
            {DATE_SHORTCUTS.map((item) => (
              <Chip
                key={item.label}
                label={item.label}
                selected={!otherDate && date === addDaysIso(todayIso(), -item.ago)}
                onPress={() => {
                  setOtherDate(false);
                  setDate(addDaysIso(todayIso(), -item.ago));
                }}
              />
            ))}
            <Chip label="Otra fecha" selected={otherDate} onPress={() => setOtherDate(true)} />
          </View>
          {otherDate ? (
            <TextField label="Fecha (AAAA-MM-DD)" value={date} onChangeText={setDate} autoCapitalize="none" />
          ) : null}
          <PrimaryButton label="Guardar peso" onPress={save} loading={saving} />
        </View>
      </BottomSheet>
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
  hero: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 20,
    gap: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
