import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import type { PetDataScreenProps } from '../navigation/types';
import { Pet, fetchPetById, formatKg, formatPetAge } from '../services/pets';
import { usePhoto } from '../services/photos';
import { Avatar, ErrorState, IconChevronRight, PrimaryButton, ScreenBody, TopBar } from '../components';
import { colors, formatDateLong, radii, type as t } from '../theme';

function Row({ label, value, onPress, first }: { label: string; value: string; onPress?: () => void; first?: boolean }) {
  const content = (
    <>
      <Text style={[t.body, { color: colors.inkSoft, flex: 1 }]}>{label}</Text>
      <Text style={[t.rowTitle, { color: colors.ink, flexShrink: 1, textAlign: 'right' }]}>{value}</Text>
      {onPress ? <IconChevronRight size={18} color={colors.inkSoft} /> : null}
    </>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Ver historial`}
      style={({ pressed }) => [styles.row, !first && styles.divided, pressed && { backgroundColor: colors.mintSelected }]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={[styles.row, !first && styles.divided]}>{content}</View>
  );
}

export default function PetDataScreen({ navigation, route }: PetDataScreenProps) {
  const { petId } = route.params;
  const [pet, setPet] = useState<Pet | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const photo = usePhoto('mascota', petId);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setPet(await fetchPetById(petId));
    } catch (err) {
      setLoadError(err);
    }
  }, [petId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title={pet ? `Datos de ${pet.nombre}` : 'Datos'} onBack={() => navigation.goBack()} />
        {!pet ? (
          loadError ? (
            <View style={{ paddingHorizontal: 20 }}>
              <ErrorState error={loadError} title="No pudimos cargar sus datos" onRetry={load} />
            </View>
          ) : (
            <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
          )
        ) : (
          <ScreenBody
            footer={<PrimaryButton label="Editar" onPress={() => navigation.navigate('PetForm', { petId })} />}
          >
            <View style={styles.head}>
              <Avatar name={pet.nombre} size={84} uri={photo} />
              <Text style={[t.petName, { color: colors.ink }]}>{pet.nombre}</Text>
            </View>
            <View style={styles.card}>
              <Row first label="Especie" value={pet.especie_nombre} />
              <Row label="Raza" value={pet.raza_nombre || `${pet.especie_nombre} mestizo`} />
              <Row label="Nacimiento" value={formatDateLong(pet.fecha_nacimiento)} />
              <Row label="Edad" value={formatPetAge(pet.fecha_nacimiento)} />
              <Row label="Sexo" value={pet.sexo === 'macho' ? 'Macho' : 'Hembra'} />
              <Row
                label={pet.sexo === 'macho' ? 'Esterilizado' : 'Esterilizada'}
                value={pet.esterilizado ? 'Sí' : 'No'}
              />
              <Row
                label="Peso"
                value={pet.peso_kg ? formatKg(pet.peso_kg) : 'Sin registrar'}
                onPress={() => navigation.navigate('Weights', { petId, petName: pet.nombre })}
              />
              <Row label="Microchip" value={pet.numero_chip || 'Sin chip'} />
            </View>
            {pet.peso_kg && pet.peso_fecha ? (
              <Text style={[t.small, { color: colors.inkSoft }]}>
                Peso registrado el {formatDateLong(pet.peso_fecha)}. Toca «Peso» para ver el historial.
              </Text>
            ) : null}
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
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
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
});
