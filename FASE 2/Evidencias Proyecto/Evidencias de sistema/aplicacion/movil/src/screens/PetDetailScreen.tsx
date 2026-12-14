import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PetDetailScreenProps } from '../navigation/types';
import {
  Pet,
  fetchPetById,
  deletePet,
  formatPetAge,
  removePetTutor,
  PetTutor,
} from '../services/pets';
import { DEMO_PET_ID, demoPet, demoTreatments } from '../services/onboarding';
import { shareCarnet } from '../services/carnetPdf';
import { fetchNotes } from '../services/notes';
import { getSession } from '../services/session';
import { archivePet, formatKg } from '../services/pets';
import { pickPhoto, removePhoto, usePhoto } from '../services/photos';
import { syncReminders } from '../services/reminders';
import {
  PetTreatmentRecord,
  fetchPetTreatments,
  deletePetTreatment,
  getBoosterStatus,
} from '../services/treatments';
import { addBoosterToCalendar, calendarSupported } from '../services/calendar';
import { useOnReconnect } from '../services/network';
import {
  Avatar,
  Banner,
  BottomSheet,
  CategoryIcon,
  DetailLine,
  ErrorBox,
  ErrorState,
  PetDetailSkeleton,
  GhostButton,
  IconButton,
  IconBag,
  IconCalendar,
  IconClock,
  IconChevronRight,
  IconDoc,
  IconMore,
  IconPlus,
  IconSyringe,
  IconUser,
  PopoverMenu,
  PrimaryButton,
  StatusPill,
  TextButton,
  Tile,
  TopBar,
  useToast,
} from '../components';
import {
  StatusKey,
  colors,
  daysFromToday,
  floatingShadow,
  fonts,
  formatDateLong,
  formatRelativeDays,
  initials,
  radii,
  type as t,
} from '../theme';

/* ----------------------------------------------------------- helpers de UI */

function toStatusKey(value: string): StatusKey {
  return value === 'vencido' || value === 'proximo' || value === 'al_dia' ? value : 'sin_fecha';
}

function statusLabel(key: StatusKey, days: number | null): string {
  switch (key) {
    case 'vencido':
      return days === null ? 'Vencido' : `Vencido hace ${Math.abs(days)} d`;
    case 'proximo':
      return days === 0 ? 'Vence hoy' : days === null ? 'Próximo' : `En ${days} d`;
    case 'al_dia':
      return 'Al día';
    default:
      return 'Sin refuerzo';
  }
}

export default function PetDetailScreen({ navigation, route }: PetDetailScreenProps) {
  const { petId } = route.params;
  const isDemo = petId === DEMO_PET_ID;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [myId, setMyId] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);
  const [tutorToRemove, setTutorToRemove] = useState<PetTutor | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [attachNote, setAttachNote] = useState<string | null>(null);
  const photo = usePhoto('mascota', petId);
  const [removingTutor, setRemovingTutor] = useState(false);

  const [pet, setPet] = useState<Pet | null>(null);
  const [treatments, setTreatments] = useState<PetTreatmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDeletePet, setConfirmDeletePet] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [selectedRecord, setSelectedRecord] = useState<PetTreatmentRecord | null>(null);
  const attachment = usePhoto('adjunto', selectedRecord?.id);
  const [confirmingRecord, setConfirmingRecord] = useState(false);
  const [deletingRecordId, setDeletingRecordId] = useState<number | null>(null);
  const [addingToCalendar, setAddingToCalendar] = useState(false);
  const [calendarFeedback, setCalendarFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
    detail?: string;
    needsSettings?: boolean;
  } | null>(null);


  const loadPet = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    setLoadError(null);
    try {
      if (isDemo) {
        setPet(demoPet());
        setTreatments(demoTreatments());
        return;
      }
      const [data, records, session] = await Promise.all([
        fetchPetById(petId),
        fetchPetTreatments(petId),
        getSession(),
      ]);
      setPet(data);
      setTreatments(records);
      setMyId(session?.user.id ?? null);
    } catch (error) {
      setLoadError(error ?? new Error('No se pudo cargar la ficha de la mascota.'));
    } finally {
      setLoading(false);
    }
  }, [petId, isDemo]);

  useEffect(() => {
    loadPet();
    const unsubscribe = navigation.addListener('focus', () => {
      loadPet();
    });
    return unsubscribe;
  }, [navigation, loadPet]);

  useOnReconnect(loadPet);

  useEffect(() => {
    setCalendarFeedback(null);
  }, [selectedRecord?.id]);

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Tabs', { screen: 'Pets' });
    }
  };

  /* Dosis ordenadas de la más reciente a la más antigua, y la última de cada tratamiento. */
  const sortedTreatments = useMemo(
    () =>
      [...treatments].sort((a, b) =>
        a.fecha_aplicacion < b.fecha_aplicacion ? 1 : a.fecha_aplicacion > b.fecha_aplicacion ? -1 : 0
      ),
    [treatments]
  );

  const latestIds = useMemo(() => {
    const seen = new Set<number>();
    const ids = new Set<number>();
    sortedTreatments.forEach((rec) => {
      if (!seen.has(rec.tratamiento_id)) {
        seen.add(rec.tratamiento_id);
        ids.add(rec.id);
      }
    });
    return ids;
  }, [sortedTreatments]);

  /* Protagonista: el refuerzo más urgente (vencido primero) entre las últimas dosis. */
  const next = useMemo(() => {
    const candidates = sortedTreatments
      .filter((rec) => latestIds.has(rec.id) && rec.fecha_proximo_refuerzo)
      .map((rec) => ({ rec, days: daysFromToday(rec.fecha_proximo_refuerzo) }))
      .filter((x): x is { rec: PetTreatmentRecord; days: number } => x.days !== null)
      .sort((a, b) => a.days - b.days);
    return candidates.length > 0 ? candidates[0] : null;
  }, [sortedTreatments, latestIds]);

  const demoNotice = () => toast.show('Es una mascota de ejemplo. Agrega la tuya para registrar dosis.');

  const handleShare = async () => {
    if (!pet) return;
    setMenuOpen(false);
    setSharing(true);
    try {
      const notes = isDemo ? [] : await fetchNotes(pet.id).catch(() => []);
      await shareCarnet(pet, treatments, notes);
    } catch {
      toast.show('No pudimos preparar el carnet. Intenta de nuevo.');
    } finally {
      setSharing(false);
    }
  };

  const handleRemoveTutor = async () => {
    if (!tutorToRemove) return;
    setRemovingTutor(true);
    try {
      const updated = await removePetTutor(petId, tutorToRemove.id);
      if (updated) setPet(updated);
      toast.show(`${tutorToRemove.nombre_completo} ya no ve esta ficha.`);
      setTutorToRemove(null);
    } catch (error) {
      setTutorToRemove(null);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo quitar a esa persona.');
    } finally {
      setRemovingTutor(false);
    }
  };

  const handleLeave = async () => {
    if (myId === null) return;
    setRemovingTutor(true);
    try {
      await removePetTutor(petId, myId);
      navigation.replace('Tabs', { screen: 'Pets' });
    } catch (error) {
      setConfirmLeave(false);
      setRemovingTutor(false);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo dejar esta mascota.');
    }
  };

  const goToNewDose = () => {
    if (isDemo) {
      demoNotice();
      return;
    }
    if (!pet) return;
    navigation.navigate('TreatmentForm', {
      petId: pet.id,
      petName: pet.nombre,
      especieId: pet.especie_id,
    });
  };

  const goToEditDose = (rec: PetTreatmentRecord) => {
    if (isDemo) {
      setSelectedRecord(null);
      demoNotice();
      return;
    }
    if (!pet) return;
    setSelectedRecord(null);
    setConfirmingRecord(false);
    navigation.navigate('TreatmentForm', {
      petId: pet.id,
      petName: pet.nombre,
      especieId: pet.especie_id,
      recordId: rec.id,
    });
  };

  const handleDeleteTreatment = async (rec: PetTreatmentRecord) => {
    setDeletingRecordId(rec.id);
    setErrorMessage(null);
    try {
      await deletePetTreatment(petId, rec.id);
      setTreatments((prev) => prev.filter((item) => item.id !== rec.id));
      setSelectedRecord(null);
      setConfirmingRecord(false);
    } catch (error) {
      setSelectedRecord(null);
      setConfirmingRecord(false);
      setErrorMessage(
        error instanceof Error ? error.message : 'No se pudo eliminar el registro. Intenta de nuevo.'
      );
    } finally {
      setDeletingRecordId(null);
    }
  };

  const handleAddToCalendar = async (rec: PetTreatmentRecord) => {
    if (!pet || !rec.fecha_proximo_refuerzo) return;
    setCalendarFeedback(null);
    setAddingToCalendar(true);
    try {
      const result = await addBoosterToCalendar({
        petName: pet.nombre,
        treatmentName: rec.tratamiento_nombre,
        boosterDate: rec.fecha_proximo_refuerzo.slice(0, 10),
        intervalDays: rec.intervalo_refuerzo_dias,
      });
      if (result.status === 'denied') {
        setCalendarFeedback({
          type: 'err',
          text: result.canAskAgain
            ? 'Necesitamos el permiso de calendario para agregar el recordatorio. Toca de nuevo y acepta.'
            : 'El permiso de calendario está desactivado. Actívalo en los ajustes de tu teléfono.',
          needsSettings: !result.canAskAgain,
        });
      } else {
        setCalendarFeedback({
          type: 'ok',
          text: result.status === 'created' ? 'Listo, quedó en tu calendario.' : 'Ya estaba en tu calendario.',
          detail: result.calendarTitle,
        });
      }
    } catch (error) {
      setCalendarFeedback({
        type: 'err',
        text: error instanceof Error ? error.message : 'No se pudo agregar al calendario. Intenta de nuevo.',
      });
    } finally {
      setAddingToCalendar(false);
    }
  };

  const handleArchive = async (archivada: boolean) => {
    setArchiving(true);
    try {
      const updated = await archivePet(petId, archivada);
      syncReminders();
      if (archivada) {
        setConfirmArchive(false);
        navigation.replace('Tabs', { screen: 'Pets' });
      } else {
        setPet(updated);
        toast.show(`${updated.nombre} volvió a tu lista.`);
      }
    } catch (error) {
      setConfirmArchive(false);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo guardar el cambio.');
    } finally {
      setArchiving(false);
    }
  };

  const handleAttach = async (source: 'camera' | 'library') => {
    if (!selectedRecord) return;
    setAttachNote(null);
    const result = await pickPhoto('adjunto', selectedRecord.id, source);
    if (result.status === 'denied') {
      setAttachNote(
        result.canAskAgain
          ? 'Necesitamos el permiso para guardar la foto. Toca de nuevo y acepta.'
          : 'El permiso está desactivado. Actívalo en los ajustes del teléfono.'
      );
    }
  };

  const handleDeletePet = async () => {
    setDeleting(true);
    try {
      await deletePet(petId);
      navigation.replace('Tabs', { screen: 'Pets' });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'No se pudo eliminar la mascota. Intenta de nuevo.'
      );
      setDeleting(false);
      setConfirmDeletePet(false);
    }
  };

  /* ------------------------------------------------------------- estados */

  if (loading && !pet && !loadError) {
    return (
      <View style={styles.screen}>
        <StatusBar style="light" />
        <PetDetailSkeleton top={insets.top} onBack={goBack} />
      </View>
    );
  }

  if (!pet) {
    return (
      <View style={styles.screen}>
        <StatusBar style="dark" />
        <TopBar onBack={goBack} />
        <View style={styles.errorWrap}>
          <ErrorState
            error={loadError ?? new Error('No encontramos a esta mascota.')}
            title="No pudimos cargar la ficha"
            onRetry={loadPet}
            secondaryLabel="Volver a mis mascotas"
            onSecondary={() => navigation.replace('Tabs', { screen: 'Pets' })}
            style={{ paddingTop: 24 }}
          />
        </View>
      </View>
    );
  }

  const sexLabel = pet.sexo === 'macho' ? 'Macho' : 'Hembra';
  const breed = pet.raza_nombre || `${pet.especie_nombre} mestizo`;
  const sterilized = pet.sexo === 'macho' ? 'Esterilizado' : 'Esterilizada';
  const hasDoses = sortedTreatments.length > 0;
  const isPrincipal = pet.es_tutor_principal;
  const canAddToCalendar =
    !isDemo &&
    calendarSupported &&
    selectedRecord !== null &&
    latestIds.has(selectedRecord.id) &&
    (daysFromToday(selectedRecord.fecha_proximo_refuerzo) ?? -1) >= 0;

  /* -------------------------------------------------------------- pantalla */

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          {/* Cabecera */}
          <View style={styles.hero}>
            <TopBar
              onTeal
              onBack={goBack}
              right={
                isDemo ? undefined : (
                  <IconButton label="Más opciones" onPress={() => setMenuOpen(true)} onTeal>
                    <IconMore color={colors.onTeal} />
                  </IconButton>
                )
              }
            />
            <View style={styles.heroRow}>
              <Avatar name={pet.nombre} size={96} uri={photo} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text accessibilityRole="header" numberOfLines={2} style={[t.petName, { color: colors.onTeal }]}>
                  {pet.nombre}
                </Text>
                <Text style={[t.body, { color: colors.onTealSoft }]}>
                  {breed} · {sexLabel} · {formatPetAge(pet.fecha_nacimiento)}
                  {pet.peso_kg ? ` · ${formatKg(pet.peso_kg)}` : ''}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.body}>
            {errorMessage ? <ErrorBox message={errorMessage} /> : null}
            {sharing ? <Banner message="Preparando el carnet…" /> : null}
            {pet.archivada_en ? (
              <View style={styles.memoryCard}>
                <Text style={[t.rowTitle, { color: colors.ink }]}>
                  La ficha de {pet.nombre} está guardada como recuerdo.
                </Text>
                <Text style={[t.small, { color: colors.inkSoft }]}>No recibes sus avisos. No se borró nada.</Text>
                {isPrincipal ? (
                  <TextButton
                    label={archiving ? 'Activando…' : `Volver a activar a ${pet.nombre}`}
                    onPress={() => handleArchive(false)}
                    disabled={archiving}
                    style={{ alignSelf: 'flex-start', marginLeft: -8 }}
                  />
                ) : null}
              </View>
            ) : null}
            {loadError ? (
              <Banner message="No pudimos actualizar la ficha." actionLabel="Reintentar" onAction={loadPet} />
            ) : null}

            {/* Protagonista */}
            {hasDoses && next ? (
              <Pressable
                onPress={() => setSelectedRecord(next.rec)}
                accessibilityRole="button"
                accessibilityLabel={`${next.days < 0 ? 'Refuerzo vencido' : 'Próximo refuerzo'}: ${next.rec.tratamiento_nombre}, ${formatDateLong(next.rec.fecha_proximo_refuerzo)}`}
                style={({ pressed }) => [styles.floatCard, pressed && { opacity: 0.92 }]}
              >
                <View style={styles.nextTop}>
                  <Text style={[t.label, { color: colors.inkSoft, flex: 1 }]}>
                    {next.days < 0 ? 'Refuerzo vencido' : 'Próximo refuerzo'}
                  </Text>
                  <StatusPill
                    status={toStatusKey(getBoosterStatus(next.rec.fecha_proximo_refuerzo).status)}
                    label={statusLabel(
                      toStatusKey(getBoosterStatus(next.rec.fecha_proximo_refuerzo).status),
                      next.days
                    )}
                  />
                </View>
                <Text style={[t.midDate, { color: colors.ink }]}>
                  {formatDateLong(next.rec.fecha_proximo_refuerzo)}
                </Text>
                <View style={styles.nextBottom}>
                  <CategoryIcon categoria={next.rec.tratamiento_categoria} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[t.rowTitle, { color: colors.ink }]}>
                      {next.rec.tratamiento_nombre}
                    </Text>
                    <Text style={[t.small, { color: colors.inkSoft }]}>
                      {formatRelativeDays(next.days)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ) : (
              <View style={styles.floatCard}>
                <View style={styles.emptyRow}>
                  <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}>
                    <IconSyringe size={24} color={colors.teal} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[t.cardTitle, { color: colors.ink }]}>
                      {hasDoses ? 'Sin refuerzos pendientes' : 'Sin dosis registradas'}
                    </Text>
                    <Text style={[t.small, { color: colors.inkSoft }]}>
                      {hasDoses
                        ? 'Las dosis registradas no tienen fecha de refuerzo.'
                        : 'Anota la primera y te avisamos cuándo toca la siguiente.'}
                    </Text>
                  </View>
                </View>
                <PrimaryButton
                  label="Registrar dosis"
                  onPress={goToNewDose}
                  icon={<IconPlus color={colors.onTeal} size={20} />}
                  style={{ height: 52, borderRadius: 16 }}
                />
              </View>
            )}

            {/* Carnet con dosis */}
            {hasDoses ? (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={[t.cardTitle, { color: colors.ink, flex: 1 }]}>Carnet de salud</Text>
                  <TextButton label="Ver todo" onPress={() => navigation.navigate('Carnet', { petId: pet.id })} />
                  <TextButton
                    label="Registrar dosis"
                    onPress={goToNewDose}
                    icon={<IconPlus color={colors.teal} size={18} />}
                  />
                </View>
                {sortedTreatments.map((rec, index) => {
                  const isLatest = latestIds.has(rec.id);
                  const days = rec.fecha_proximo_refuerzo ? daysFromToday(rec.fecha_proximo_refuerzo) : null;
                  const key: StatusKey = isLatest
                    ? toStatusKey(getBoosterStatus(rec.fecha_proximo_refuerzo).status)
                    : 'sin_fecha';
                  const label = isLatest ? statusLabel(key, days) : 'Anterior';
                  return (
                    <Pressable
                      key={rec.id}
                      onPress={() => setSelectedRecord(rec)}
                      accessibilityRole="button"
                      accessibilityLabel={`${rec.tratamiento_nombre}, aplicada ${formatDateLong(rec.fecha_aplicacion)}, ${label}`}
                      style={({ pressed }) => [
                        styles.doseRow,
                        index > 0 && styles.doseRowDivider,
                        pressed && { backgroundColor: colors.mintSelected },
                      ]}
                    >
                      <CategoryIcon categoria={rec.tratamiento_categoria} size={40} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text numberOfLines={1} style={[t.rowTitle, { color: colors.ink }]}>
                          {rec.tratamiento_nombre}
                        </Text>
                        <Text style={[t.small, { color: colors.inkSoft }]}>
                          Aplicada {formatDateLong(rec.fecha_aplicacion)}
                        </Text>
                      </View>
                      <StatusPill status={key} label={label} />
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {/* Datos */}
            <View style={styles.tiles}>
              <Tile label="Nació" value={formatDateLong(pet.fecha_nacimiento)} />
              <Tile label={sterilized} value={pet.esterilizado ? 'Sí' : 'No'} />
              <Tile label="Microchip" value={pet.numero_chip ? 'Registrado' : 'Sin chip'} />
            </View>
            {pet.numero_chip ? (
              <Text style={[t.small, { color: colors.inkSoft, marginTop: -4, paddingHorizontal: 4 }]}>
                Número de chip: {pet.numero_chip}
              </Text>
            ) : null}

            {/* Calendario */}
            <Pressable
              onPress={() => navigation.navigate('Tabs', { screen: 'Calendar' })}
              accessibilityRole="button"
              accessibilityLabel="Calendario de refuerzos"
              style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.linkIcon}>
                <IconCalendar size={20} color={colors.ink} />
              </View>
              <Text style={[t.rowTitle, { color: colors.ink, flex: 1, fontFamily: fonts.textMedium }]}>
                Calendario de refuerzos
              </Text>
              <IconChevronRight color={colors.inkSoft} size={20} />
            </Pressable>

            {!isDemo ? (
              <Pressable
                onPress={() => navigation.navigate('Care', { petId: pet.id, petName: pet.nombre })}
                accessibilityRole="button"
                accessibilityLabel={`Cuidados diarios de ${pet.nombre}`}
                style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.linkIcon}>
                  <IconClock size={20} color={colors.ink} />
                </View>
                <Text style={[t.rowTitle, { color: colors.ink, flex: 1, fontFamily: fonts.textMedium }]}>
                  Cuidados diarios
                </Text>
                <IconChevronRight color={colors.inkSoft} size={20} />
              </Pressable>
            ) : null}

            {!isDemo ? (
              <Pressable
                onPress={() => navigation.navigate('Notes', { petId: pet.id, petName: pet.nombre })}
                accessibilityRole="button"
                accessibilityLabel={`Notas de las consultas de ${pet.nombre}`}
                style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.linkIcon}>
                  <IconDoc size={20} color={colors.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[t.rowTitle, { color: colors.ink, fontFamily: fonts.textMedium }]}>
                    Notas de la consulta
                  </Text>
                  <Text style={[t.small, { color: colors.inkSoft }]}>
                    Lo que te dijo el veterinario
                  </Text>
                </View>
                <IconChevronRight color={colors.inkSoft} size={20} />
              </Pressable>
            ) : null}

            {!isDemo ? (
              <Pressable
                onPress={() => navigation.navigate('Food', { petId: pet.id, petName: pet.nombre })}
                accessibilityRole="button"
                accessibilityLabel={`Compra de comida de ${pet.nombre}`}
                style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.linkIcon}>
                  <IconBag size={20} color={colors.ink} />
                </View>
                <Text style={[t.rowTitle, { color: colors.ink, flex: 1, fontFamily: fonts.textMedium }]}>
                  Compra de comida
                </Text>
                <IconChevronRight color={colors.inkSoft} size={20} />
              </Pressable>
            ) : null}

            {/* Familia */}
            {!isDemo ? (
              <Pressable
                onPress={() => navigation.navigate('Family', { petId: pet.id })}
                accessibilityRole="button"
                accessibilityLabel={`Familia de ${pet.nombre}: ${(pet.tutores ?? []).length} con acceso`}
                style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.85 }]}
              >
                <View style={[styles.linkIcon, { backgroundColor: colors.mint }]}>
                  <IconUser size={20} color={colors.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[t.rowTitle, { color: colors.ink, fontFamily: fonts.textMedium }]}>Familia</Text>
                  <Text style={[t.small, { color: colors.inkSoft }]}>
                    {(pet.tutores ?? []).length <= 1
                      ? isPrincipal
                        ? 'Invita a alguien a cuidarla contigo'
                        : 'Solo tú'
                      : `${(pet.tutores ?? []).length} personas la cuidan`}
                  </Text>
                </View>
                <IconChevronRight color={colors.inkSoft} size={20} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* Menú ⋯ */}
      <PopoverMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={[
          {
            label: 'Editar mascota',
            onPress: () => {
              setMenuOpen(false);
              navigation.navigate('PetForm', { petId: pet.id });
            },
          },
          {
            label: `Datos de ${pet.nombre}`,
            onPress: () => {
              setMenuOpen(false);
              navigation.navigate('PetData', { petId: pet.id });
            },
          },
          {
            label: 'Familia',
            onPress: () => {
              setMenuOpen(false);
              navigation.navigate('Family', { petId: pet.id });
            },
          },
          {
            label: 'Compartir carnet',
            onPress: handleShare,
          },
          ...(isPrincipal && !pet.archivada_en
            ? [
                {
                  label: 'Guardar como recuerdo',
                  onPress: () => {
                    setMenuOpen(false);
                    setTimeout(() => setConfirmArchive(true), 300);
                  },
                },
              ]
            : []),
          isPrincipal
            ? {
                label: 'Eliminar mascota',
                danger: true,
                onPress: () => {
                  setMenuOpen(false);
                  setTimeout(() => setConfirmDeletePet(true), 300);
                },
              }
            : {
                label: 'Dejar de compartir',
                danger: true,
                onPress: () => {
                  setMenuOpen(false);
                  setTimeout(() => setConfirmLeave(true), 300);
                },
              },
        ]}
      />

      <BottomSheet
        visible={confirmArchive}
        onClose={() => (archiving ? undefined : setConfirmArchive(false))}
        title={`Guardar a ${pet.nombre} como recuerdo`}
      >
        <View style={{ gap: 12, paddingTop: 4 }}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Si {pet.nombre} ya no está contigo, su ficha y su carnet quedan guardados. Dejarás de recibir sus avisos.
          </Text>
          <Text style={[t.small, { color: colors.inkSoft }]}>
            No se borra nada. Puedes volver a activarla cuando quieras.
          </Text>
          <PrimaryButton label="Guardar como recuerdo" onPress={() => handleArchive(true)} loading={archiving} />
          <GhostButton label="Ahora no" onPress={() => setConfirmArchive(false)} disabled={archiving} />
        </View>
      </BottomSheet>

      {/* Confirmar eliminar mascota */}
      <BottomSheet
        visible={confirmDeletePet}
        onClose={() => (deleting ? undefined : setConfirmDeletePet(false))}
        title={`¿Eliminar a ${pet.nombre}?`}
      >
        <View style={{ gap: 16, paddingTop: 4 }}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Se borra su ficha y todo su carnet sanitario. No se puede deshacer.
          </Text>
          <GhostButton
            label={deleting ? 'Eliminando…' : 'Sí, eliminar'}
            tone="danger"
            onPress={handleDeletePet}
            disabled={deleting}
            style={{ height: 52, borderRadius: radii.button }}
          />
          <GhostButton
            label="Cancelar"
            onPress={() => setConfirmDeletePet(false)}
            disabled={deleting}
            style={{ height: 52, borderRadius: radii.button, borderColor: colors.line }}
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={tutorToRemove !== null}
        onClose={() => (removingTutor ? undefined : setTutorToRemove(null))}
        title={tutorToRemove ? `¿Quitar a ${tutorToRemove.nombre_completo}?` : undefined}
      >
        <View style={{ gap: 16, paddingTop: 4 }}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Dejará de ver la ficha y el carnet de {pet.nombre}. Puedes invitarle otra vez cuando quieras.
          </Text>
          <GhostButton
            label={removingTutor ? 'Quitando…' : 'Sí, quitar'}
            tone="danger"
            onPress={handleRemoveTutor}
            disabled={removingTutor}
            style={{ height: 52, borderRadius: radii.button }}
          />
          <GhostButton
            label="Cancelar"
            onPress={() => setTutorToRemove(null)}
            disabled={removingTutor}
            style={{ height: 52, borderRadius: radii.button, borderColor: colors.line }}
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={confirmLeave}
        onClose={() => (removingTutor ? undefined : setConfirmLeave(false))}
        title={`¿Dejar de compartir a ${pet.nombre}?`}
      >
        <View style={{ gap: 16, paddingTop: 4 }}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Ya no verás su ficha ni su carnet. Su tutor principal conserva todo.
          </Text>
          <GhostButton
            label={removingTutor ? 'Saliendo…' : 'Sí, dejar de compartir'}
            tone="danger"
            onPress={handleLeave}
            disabled={removingTutor}
            style={{ height: 52, borderRadius: radii.button }}
          />
          <GhostButton
            label="Cancelar"
            onPress={() => setConfirmLeave(false)}
            disabled={removingTutor}
            style={{ height: 52, borderRadius: radii.button, borderColor: colors.line }}
          />
        </View>
      </BottomSheet>

      {/* Detalle de dosis */}
      <BottomSheet
        visible={selectedRecord !== null}
        onClose={() => {
          setSelectedRecord(null);
          setConfirmingRecord(false);
        }}
        title={
          selectedRecord
            ? confirmingRecord
              ? '¿Eliminar esta dosis?'
              : selectedRecord.tratamiento_nombre
            : undefined
        }
      >
        {selectedRecord ? (
          confirmingRecord ? (
            <View style={{ gap: 16, paddingTop: 4 }}>
              <Text style={[t.body, { color: colors.inkSoft }]}>
                {selectedRecord.tratamiento_nombre}, aplicada el{' '}
                {formatDateLong(selectedRecord.fecha_aplicacion)}. Se quita del carnet de {pet.nombre}.
              </Text>
              <GhostButton
                label={deletingRecordId === selectedRecord.id ? 'Eliminando…' : 'Sí, eliminar'}
                tone="danger"
                onPress={() => handleDeleteTreatment(selectedRecord)}
                disabled={deletingRecordId === selectedRecord.id}
                style={{ height: 52, borderRadius: radii.button }}
              />
              <GhostButton
                label="Cancelar"
                onPress={() => setConfirmingRecord(false)}
                style={{ height: 52, borderRadius: radii.button, borderColor: colors.line }}
              />
            </View>
          ) : (
            <View style={{ gap: 14, paddingTop: 4 }}>
              <DetailLine label="Aplicada" value={formatDateLong(selectedRecord.fecha_aplicacion)} />
              {selectedRecord.fecha_proximo_refuerzo ? (
                <DetailLine
                  label="Próximo refuerzo"
                  value={formatDateLong(selectedRecord.fecha_proximo_refuerzo)}
                />
              ) : null}
              {selectedRecord.veterinaria_nombre ? (
                <DetailLine label="Clínica" value={selectedRecord.veterinaria_nombre} />
              ) : null}
              {selectedRecord.lote_producto ? (
                <DetailLine label="Lote o marca" value={selectedRecord.lote_producto} />
              ) : null}
              {selectedRecord.notas ? <DetailLine label="Notas" value={selectedRecord.notas} /> : null}
              {!isDemo ? (
                <View style={styles.attach}>
                  <Text style={[t.label, { color: colors.inkLabel }]}>Foto del carnet</Text>
                  {attachment ? (
                    <>
                      <Image
                        source={{ uri: attachment }}
                        style={styles.attachImage}
                        resizeMode="cover"
                        accessibilityLabel={`Foto del carnet de ${selectedRecord.tratamiento_nombre}`}
                      />
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <TextButton label="Cambiar" onPress={() => handleAttach('library')} />
                        <TextButton
                          label="Quitar"
                          color={colors.danger}
                          onPress={() => removePhoto('adjunto', selectedRecord.id)}
                        />
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={[t.small, { color: colors.inkSoft }]}>
                        Guarda la página del carnet de papel o la etiqueta de la vacuna. Queda solo en este teléfono.
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
                        {Platform.OS !== 'web' ? (
                          <TextButton label="Tomar una foto" onPress={() => handleAttach('camera')} />
                        ) : null}
                        <TextButton label="Elegir de la galería" onPress={() => handleAttach('library')} />
                      </View>
                    </>
                  )}
                  {attachNote ? <ErrorBox message={attachNote} /> : null}
                </View>
              ) : null}
              {canAddToCalendar ? (
                <View style={{ gap: 10, paddingTop: 6 }}>
                  <PrimaryButton
                    label="Agregar al calendario"
                    onPress={() => handleAddToCalendar(selectedRecord)}
                    loading={addingToCalendar}
                    icon={<IconCalendar color={colors.onTeal} size={20} />}
                    style={{ height: 52, borderRadius: radii.button }}
                  />
                  {calendarFeedback?.type === 'err' ? (
                    <View style={{ gap: 4 }}>
                      <ErrorBox message={calendarFeedback.text} />
                      {calendarFeedback.needsSettings ? (
                        <TextButton label="Abrir ajustes" onPress={() => Linking.openSettings()} />
                      ) : null}
                    </View>
                  ) : null}
                  {calendarFeedback?.type === 'ok' ? (
                    <View accessibilityRole="alert" style={{ gap: 2 }}>
                      <Text style={[t.small, { fontFamily: fonts.textSemi, color: colors.teal }]}>
                        {calendarFeedback.text}
                      </Text>
                      {calendarFeedback.detail ? (
                        <Text numberOfLines={1} style={[t.tiny, { color: colors.inkSoft }]}>
                          {calendarFeedback.detail}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 10, paddingTop: 6 }}>
                <GhostButton
                  label="Editar"
                  onPress={() => goToEditDose(selectedRecord)}
                  style={{ flex: 1, height: 52, borderRadius: radii.button }}
                />
                <GhostButton
                  label="Eliminar"
                  tone="danger"
                  onPress={() => setConfirmingRecord(true)}
                  style={{ flex: 1, height: 52, borderRadius: radii.button }}
                />
              </View>
            </View>
          )
        ) : null}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  memoryCard: {
    backgroundColor: colors.mint,
    borderRadius: radii.tile,
    padding: 16,
    gap: 4,
  },
  attach: {
    gap: 8,
    paddingTop: 4,
  },
  attachImage: {
    width: '100%',
    height: 200,
    borderRadius: radii.tile,
    backgroundColor: colors.mint,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  center: {
    flex: 1,
    backgroundColor: colors.ground,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorWrap: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: colors.ground,
  },
  column: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  hero: {
    backgroundColor: colors.teal,
    borderBottomLeftRadius: radii.hero,
    borderBottomRightRadius: radii.hero,
    paddingBottom: 60,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  body: {
    marginTop: -40,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 12,
  },
  floatCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 20,
    gap: 16,
    ...floatingShadow,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nextTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nextBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },
  doseRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderRadius: 14,
  },
  doseRowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  tiles: {
    flexDirection: 'row',
    gap: 8,
  },
  linkRow: {
    minHeight: 60,
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  linkIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.ball,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tutorRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  tutorDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  tutorAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.divider,
    marginBottom: 8,
  },
  inviteRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingBottom: 4,
  },
  inviteInput: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    fontFamily: fonts.text,
    fontSize: 15,
    color: colors.ink,
  },
});
