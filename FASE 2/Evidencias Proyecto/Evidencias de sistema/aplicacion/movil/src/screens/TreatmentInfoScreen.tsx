import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { TreatmentInfoScreenProps } from '../navigation/types';
import { TreatmentCatalogItem, fetchTreatmentCatalog } from '../services/treatments';
import { CategoryIcon, DetailLine, ErrorBox, PrimaryButton, ScreenBody, TopBar } from '../components';
import { colors, formatCadence, radii, type as t } from '../theme';

const CATEGORY: Record<string, string> = {
  vacuna: 'Vacuna',
  desparasitacion_interna: 'Desparasitación interna',
  desparasitacion_externa: 'Desparasitación externa',
};

export default function TreatmentInfoScreen({ navigation, route }: TreatmentInfoScreenProps) {
  const { treatmentId, especieId, petName, petId } = route.params;
  const [item, setItem] = useState<TreatmentCatalogItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTreatmentCatalog(especieId)
      .then((items) => {
        const found = items.find((entry) => entry.id === treatmentId);
        if (found) setItem(found);
        else setError('No encontramos este tratamiento.');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar la información.'));
  }, [treatmentId, especieId]);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="¿Para qué sirve?" onBack={() => navigation.goBack()} />
        {error ? (
          <View style={{ paddingHorizontal: 20 }}>
            <ErrorBox message={error} />
          </View>
        ) : !item ? (
          <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
        ) : (
          <ScreenBody
            footer={
              petId ? (
                <PrimaryButton
                  label="Registrar esta dosis"
                  onPress={() => navigation.navigate('TreatmentForm', { petId, petName, especieId })}
                />
              ) : undefined
            }
          >
            <View style={styles.head}>
              <CategoryIcon categoria={item.categoria} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text accessibilityRole="header" style={[t.screenTitle, { color: colors.ink }]}>
                  {item.nombre}
                </Text>
                <Text style={[t.small, { color: colors.inkSoft }]}>{CATEGORY[item.categoria] ?? ''}</Text>
              </View>
            </View>
            <View style={styles.card}>
              <DetailLine label="¿Para qué sirve?" value={item.descripcion?.trim() || 'Pregúntale a tu veterinario.'} />
              <DetailLine
                label="Cada cuánto"
                value={item.intervalo_refuerzo_dias ? formatCadence(item.intervalo_refuerzo_dias) : 'Sin refuerzo programado'}
              />
            </View>
            <Text style={[t.small, { color: colors.inkSoft }]}>
              Esto es una guía general. No reemplaza a tu veterinario.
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
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 16,
    gap: 14,
  },
});
