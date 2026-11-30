import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import type { CarnetScreenProps } from '../navigation/types';
import { Pet, fetchPetById } from '../services/pets';
import { DEMO_PET_ID, demoPet, demoTreatments } from '../services/onboarding';
import {
  PetTreatmentRecord,
  TreatmentCatalogItem,
  fetchPetTreatments,
  fetchTreatmentCatalog,
  getBoosterStatus,
} from '../services/treatments';
import {
  CategoryIcon,
  Chip,
  ErrorState,
  IconChevronRight,
  IconPlus,
  PrimaryButton,
  ScreenBody,
  StatusPill,
  TopBar,
} from '../components';
import { StatusKey, colors, formatCadence, formatDateLong, radii, type as t } from '../theme';

type Tab = 'viene' | 'todo' | 'vacuna' | 'desparasitacion';

const TABS: { key: Tab; label: string }[] = [
  { key: 'viene', label: 'Lo que viene' },
  { key: 'todo', label: 'Todo' },
  { key: 'vacuna', label: 'Vacunas' },
  { key: 'desparasitacion', label: 'Desparasitaciones' },
];

function toKey(value: string): StatusKey {
  return value === 'vencido' || value === 'proximo' || value === 'al_dia' ? value : 'sin_fecha';
}

const STATUS_LABEL: Record<StatusKey, string> = {
  vencido: 'Vencido',
  proximo: 'Próximo',
  al_dia: 'Al día',
  sin_fecha: 'Sin fecha',
};

export default function CarnetScreen({ navigation, route }: CarnetScreenProps) {
  const { petId } = route.params;
  const isDemo = petId === DEMO_PET_ID;
  const [pet, setPet] = useState<Pet | null>(null);
  const [records, setRecords] = useState<PetTreatmentRecord[]>([]);
  const [catalog, setCatalog] = useState<TreatmentCatalogItem[]>([]);
  const [tab, setTab] = useState<Tab>('todo');
  const [loadError, setLoadError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const data = isDemo ? demoPet() : await fetchPetById(petId);
      const [list, items] = await Promise.all([
        isDemo ? Promise.resolve(demoTreatments()) : fetchPetTreatments(petId),
        fetchTreatmentCatalog(data.especie_id).catch(() => [] as TreatmentCatalogItem[]),
      ]);
      setPet(data);
      setRecords(list);
      setCatalog(items);
    } catch (err) {
      setLoadError(err);
    }
  }, [petId, isDemo]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const sorted = useMemo(
    () => [...records].sort((a, b) => (a.fecha_aplicacion < b.fecha_aplicacion ? 1 : -1)),
    [records]
  );

  const latestByTreatment = useMemo(() => {
    const map = new Map<number, PetTreatmentRecord>();
    for (const rec of sorted) if (!map.has(rec.tratamiento_id)) map.set(rec.tratamiento_id, rec);
    return map;
  }, [sorted]);

  const filtered = sorted.filter((rec) =>
    tab === 'todo' || tab === 'viene'
      ? true
      : tab === 'vacuna'
        ? rec.tratamiento_categoria === 'vacuna'
        : rec.tratamiento_categoria !== 'vacuna'
  );

  const byYear = useMemo(() => {
    const groups: { year: string; items: PetTreatmentRecord[] }[] = [];
    for (const rec of filtered) {
      const year = rec.fecha_aplicacion.slice(0, 4);
      const group = groups.find((item) => item.year === year);
      if (group) group.items.push(rec);
      else groups.push({ year, items: [rec] });
    }
    return groups;
  }, [filtered]);

  const plan = useMemo(
    () =>
      catalog
        .map((item) => {
          const last = latestByTreatment.get(item.id);
          return { item, last };
        })
        .sort((a, b) => {
          const da = a.last?.fecha_proximo_refuerzo ?? '9999';
          const db = b.last?.fecha_proximo_refuerzo ?? '9999';
          return da < db ? -1 : da > db ? 1 : a.item.nombre.localeCompare(b.item.nombre);
        }),
    [catalog, latestByTreatment]
  );

  const register = () => {
    if (!pet || isDemo) return;
    navigation.navigate('TreatmentForm', { petId, petName: pet.nombre, especieId: pet.especie_id });
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title={pet ? `Carnet de ${pet.nombre}` : 'Carnet'} onBack={() => navigation.goBack()} />
        {!pet ? (
          loadError ? (
            <View style={{ paddingHorizontal: 20 }}>
              <ErrorState error={loadError} title="No pudimos cargar el carnet" onRetry={load} />
            </View>
          ) : (
            <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
          )
        ) : (
          <ScreenBody
            footer={
              isDemo ? undefined : (
                <PrimaryButton label="Registrar dosis" onPress={register} icon={<IconPlus size={20} color={colors.onTeal} />} />
              )
            }
          >
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {TABS.map((item) => (
                <Chip key={item.key} label={item.label} selected={tab === item.key} onPress={() => setTab(item.key)} />
              ))}
            </ScrollView>

            {tab === 'viene' ? (
              <>
                <Text style={[t.small, { color: colors.inkSoft }]}>
                  Esto es una guía general con los tratamientos del catálogo. No reemplaza a tu veterinario.
                </Text>
                <View style={styles.card}>
                  {plan.map(({ item, last }, index) => {
                    const statusKey = last
                      ? toKey(getBoosterStatus(last.fecha_proximo_refuerzo).status)
                      : ('sin_fecha' as StatusKey);
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() =>
                          navigation.navigate('TreatmentInfo', {
                            treatmentId: item.id,
                            especieId: pet.especie_id,
                            petName: pet.nombre,
                            petId: isDemo ? undefined : petId,
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`${item.nombre}. ${last?.fecha_proximo_refuerzo ? `Próximo ${formatDateLong(last.fecha_proximo_refuerzo)}` : 'Aún sin registrar'}. ¿Para qué sirve?`}
                        style={({ pressed }) => [styles.row, index > 0 && styles.divided, pressed && { backgroundColor: colors.mintSelected }]}
                      >
                        <CategoryIcon categoria={item.categoria} size={36} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[t.rowTitle, { color: colors.ink }]}>{item.nombre}</Text>
                          <Text style={[t.small, { color: colors.inkSoft }]}>
                            {last?.fecha_proximo_refuerzo
                              ? formatDateLong(last.fecha_proximo_refuerzo)
                              : last
                                ? 'Sin refuerzo'
                                : 'Aún sin registrar'}
                            {item.intervalo_refuerzo_dias ? ` · ${formatCadence(item.intervalo_refuerzo_dias).toLowerCase()}` : ''}
                          </Text>
                        </View>
                        {last ? <StatusPill status={statusKey} label={STATUS_LABEL[statusKey]} /> : null}
                        <IconChevronRight size={18} color={colors.inkSoft} />
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : byYear.length === 0 ? (
              <Text style={[t.body, { color: colors.inkSoft }]}>Aún no hay dosis de este tipo.</Text>
            ) : (
              byYear.map((group) => (
                <View key={group.year} style={{ gap: 6 }}>
                  <Text accessibilityRole="header" style={[t.label, { color: colors.inkLabel, marginLeft: 4 }]}>
                    {group.year}
                  </Text>
                  <View style={styles.card}>
                    {group.items.map((rec, index) => {
                      const isLatest = latestByTreatment.get(rec.tratamiento_id)?.id === rec.id;
                      const statusKey = isLatest ? toKey(getBoosterStatus(rec.fecha_proximo_refuerzo).status) : 'sin_fecha';
                      return (
                        <View key={rec.id} style={[styles.row, index > 0 && styles.divided]}>
                          <CategoryIcon categoria={rec.tratamiento_categoria} size={36} />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[t.rowTitle, { color: colors.ink }]}>{rec.tratamiento_nombre}</Text>
                            <Text style={[t.small, { color: colors.inkSoft }]}>
                              Aplicada el {formatDateLong(rec.fecha_aplicacion)}
                            </Text>
                          </View>
                          <StatusPill status={statusKey} label={isLatest ? STATUS_LABEL[statusKey] : 'Dosis anterior'} />
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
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
  tabs: {
    gap: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
  },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
});
