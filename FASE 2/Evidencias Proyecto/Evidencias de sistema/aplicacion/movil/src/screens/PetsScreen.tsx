import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PetsScreenProps } from '../navigation/types';
import { resetTo } from '../navigation/reset';
import { getSession, AuthUser } from '../services/auth';
import { useOnReconnect } from '../services/network';
import {
  Pet,
  ReceivedInvitation,
  answerInvitation,
  fetchPets,
  fetchReceivedInvitations,
  formatPetAge,
} from '../services/pets';
import { usePhoto } from '../services/photos';
import { loadInbox } from '../services/inbox';
import { demoPet, isDemoMode, setDemoMode } from '../services/onboarding';
import { getReminderPermission, remindersSupported, syncReminders } from '../services/reminders';
import { syncCare } from '../services/care';
import { syncFood } from '../services/food';
import { closeFirstSteps, isFirstStepsClosed, wasVisited } from '../services/tour';
import { fetchCalendar } from '../services/treatments';
import {
  Avatar,
  Banner,
  GhostButton,
  IconBell,
  IconButton,
  ErrorState,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconClose,
  IconPlus,
  SkeletonList,
  StateView,
  PrimaryButton,
  TextButton,
  TourTip,
} from '../components';
import { colors, floatingShadow, fonts, radii, type as t } from '../theme';

function PetAvatar({ pet, size }: { pet: Pet; size: number }) {
  const uri = usePhoto('mascota', pet.id);
  return <Avatar name={pet.nombre} size={size} uri={uri} />;
}

export default function PetsScreen({ navigation }: PetsScreenProps) {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [demo, setDemo] = useState(false);
  const [steps, setSteps] = useState<{ label: string; done: boolean }[] | null>(null);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [memories, setMemories] = useState<Pet[]>([]);
  const [memoriesOpen, setMemoriesOpen] = useState(false);
  const [invites, setInvites] = useState<ReceivedInvitation[]>([]);
  const [answering, setAnswering] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const session = await getSession();
      if (!session?.token) {
        resetTo(navigation, 'Login');
        return;
      }
      setUser(session.user);
      const all = await fetchPets();
      const list = all.filter((pet) => !pet.archivada_en);
      setPets(list);
      setMemories(all.filter((pet) => pet.archivada_en));
      fetchReceivedInvitations()
        .then(setInvites)
        .catch(() => setInvites([]));
      if (list.length > 0) {
        loadInbox()
          .then((items) => setUnread(items.filter((item) => !item.read).length))
          .catch(() => setUnread(0));
      } else {
        setUnread(0);
      }
      const demoOn = await isDemoMode();
      if (demoOn && list.length > 0) await setDemoMode(false);
      setDemo(demoOn && list.length === 0);
      syncReminders();
      for (const pet of list) {
        syncCare(pet.id, pet.nombre);
        syncFood(pet.id, pet.nombre);
      }
      if (await isFirstStepsClosed()) {
        setSteps(null);
      } else {
        const [events, permission, mapSeen, calendarSeen] = await Promise.all([
          list.length > 0 ? fetchCalendar().catch(() => []) : Promise.resolve([]),
          remindersSupported ? getReminderPermission() : Promise.resolve('denied' as const),
          wasVisited('mapa'),
          wasVisited('calendario'),
        ]);
        setSteps([
          { label: 'Crear tu mascota', done: list.length > 0 },
          { label: 'Registrar una dosis', done: events.length > 0 },
          remindersSupported
            ? { label: 'Activar los avisos', done: permission === 'granted' }
            : { label: 'Revisar el calendario', done: calendarSeen },
          { label: 'Mirar el mapa', done: mapSeen },
        ]);
      }
    } catch (error) {
      setLoadError(error ?? new Error('No se pudieron cargar tus mascotas.'));
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useEffect(() => {
    loadData();
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation, loadData]);

  useOnReconnect(loadData);

  const firstName = (user?.nombre_completo ?? '').trim().split(/\s+/)[0] ?? '';
  const showSkeleton = loading && pets.length === 0 && !loadError;
  const showError = Boolean(loadError) && pets.length === 0;
  const showEmpty = !loading && !loadError && pets.length === 0 && !demo;
  const showDemo = !loading && !loadError && pets.length === 0 && demo;
  const sample = demoPet();

  const answer = async (invite: ReceivedInvitation, accept: boolean) => {
    setAnswering(invite.id);
    try {
      const petId = await answerInvitation(invite.id, accept);
      setInvites((current) => current.filter((item) => item.id !== invite.id));
      if (accept && petId) {
        await loadData();
        navigation.navigate('PetDetail', { petId });
      }
    } catch (err) {
      setInvites((current) => current.filter((item) => item.id !== invite.id));
      setLoadError(null);
    } finally {
      setAnswering(null);
    }
  };

  const addMine = async () => {
    await setDemoMode(false);
    setDemo(false);
    navigation.navigate('PetForm');
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.column}>
          <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
            <View style={styles.heroRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text accessibilityRole="header" numberOfLines={1} style={[t.petName, { color: colors.onTeal }]}>
                  {firstName ? `Hola, ${firstName}` : 'Mis mascotas'}
                </Text>
                {user ? (
                  <Text numberOfLines={1} style={[t.body, { color: colors.onTealSoft }]}>
                    {user.email}
                  </Text>
                ) : null}
              </View>
              <View>
                <IconButton
                  label={unread > 0 ? `Avisos, ${unread} sin leer` : 'Avisos'}
                  onPress={() => navigation.navigate('Inbox')}
                  onTeal
                >
                  <IconBell color={colors.onTeal} />
                </IconButton>
                {unread > 0 ? <View style={styles.bellDot} /> : null}
              </View>
            </View>
          </View>

          <View style={[styles.body, (showError || showEmpty) && styles.bodyState]}>
            {invites.map((invite) => (
              <View key={invite.id} style={styles.inviteCard} accessibilityRole="alert">
                <Text style={[t.rowTitle, { color: colors.ink }]}>Te invitaron a cuidar a {invite.mascota_nombre}</Text>
                <Text style={[t.small, { color: colors.inkSoft }]}>
                  {invite.invita_nombre} quiere compartir contigo la ficha y el carnet de {invite.mascota_nombre} (
                  {invite.especie_nombre.toLowerCase()}
                  {invite.raza_nombre ? `, ${invite.raza_nombre.toLowerCase()}` : ''}).
                </Text>
                <View style={styles.inviteActions}>
                  <PrimaryButton
                    label="Aceptar"
                    onPress={() => answer(invite, true)}
                    loading={answering === invite.id}
                    style={{ flex: 1, height: 48 }}
                  />
                  <GhostButton
                    label="Rechazar"
                    onPress={() => answer(invite, false)}
                    disabled={answering === invite.id}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ))}
            {steps && !steps.every((step) => step.done) && !showSkeleton && !showError ? (
              <View style={styles.stepsCard}>
                <Pressable
                  onPress={() => setStepsOpen((value) => !value)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: stepsOpen }}
                  accessibilityLabel={`Primeros pasos, ${steps.filter((step) => step.done).length} de ${steps.length} listos`}
                  style={styles.stepsHeader}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[t.rowTitle, { color: colors.ink }]}>Primeros pasos</Text>
                    <Text style={[t.small, { color: colors.inkSoft }]}>
                      {steps.filter((step) => step.done).length} de {steps.length} listos
                    </Text>
                  </View>
                  {stepsOpen ? (
                    <IconChevronDown size={20} color={colors.inkSoft} />
                  ) : (
                    <IconChevronRight size={20} color={colors.inkSoft} />
                  )}
                </Pressable>
                {stepsOpen ? (
                  <>
                    {steps.map((step) => (
                      <View key={step.label} style={styles.stepRow}>
                        <View style={[styles.stepMark, step.done && styles.stepMarkOn]}>
                          {step.done ? <IconCheck size={12} color={colors.onTeal} strokeWidth={3} /> : null}
                        </View>
                        <Text style={[t.body, { color: step.done ? colors.inkSoft : colors.ink }]}>
                          {step.label}
                          {step.done ? ' · listo' : ''}
                        </Text>
                      </View>
                    ))}
                    <TextButton
                      label="Ocultar"
                      color={colors.inkSoft}
                      icon={<IconClose size={16} color={colors.inkSoft} />}
                      onPress={() => {
                        closeFirstSteps();
                        setSteps(null);
                      }}
                      style={{ alignSelf: 'flex-start', marginLeft: -8 }}
                    />
                  </>
                ) : null}
              </View>
            ) : null}

            {loadError && pets.length > 0 ? (
              <Banner message="No pudimos actualizar tus mascotas." actionLabel="Reintentar" onAction={loadData} />
            ) : null}

            {showSkeleton ? (
              <View style={styles.floatCard}>
                <SkeletonList rows={3} label="Cargando tus mascotas" />
              </View>
            ) : showError ? (
              <ErrorState error={loadError} title="No pudimos cargar tus mascotas" onRetry={loadData} />
            ) : showDemo ? (
              <>
                <View style={styles.floatCard}>
                  <View style={styles.listHeader}>
                    <Text style={[t.cardTitle, { color: colors.ink, flex: 1 }]}>1 mascota de ejemplo</Text>
                  </View>
                  <Pressable
                    onPress={() => navigation.navigate('PetDetail', { petId: sample.id })}
                    accessibilityRole="button"
                    accessibilityLabel={`${sample.nombre}, mascota de ejemplo. Ver ficha`}
                    style={({ pressed }) => [styles.petRow, pressed && { backgroundColor: colors.mintSelected }]}
                  >
                    <Avatar name={sample.nombre} size={52} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text numberOfLines={1} style={[t.cardTitle, { color: colors.ink }]}>
                        {sample.nombre}
                      </Text>
                      <Text numberOfLines={1} style={[t.small, { color: colors.inkSoft }]}>
                        Ejemplo · {sample.raza_nombre} · {formatPetAge(sample.fecha_nacimiento)}
                      </Text>
                    </View>
                    <IconChevronRight color={colors.inkSoft} size={20} />
                  </Pressable>
                  <Text style={[t.small, { color: colors.inkSoft }]}>
                    Toca a {sample.nombre} para ver su ficha, su carnet y sus refuerzos. Nada de esto se guarda.
                  </Text>
                </View>
                <View style={styles.demoCard}>
                  <Text style={[t.rowTitle, { color: colors.ink }]}>Estás viendo una mascota de ejemplo</Text>
                  <PrimaryButton
                    label="Agregar la mía"
                    onPress={addMine}
                    icon={<IconPlus color={colors.onTeal} size={20} />}
                  />
                </View>
              </>
            ) : showEmpty ? (
              <StateView
                pose="vacio"
                title="Aquí vivirán tus mascotas"
                message="Agrega la primera para guardar su carnet de salud y recibir avisos de sus refuerzos."
                actionLabel="Registrar mascota"
                onAction={() => navigation.navigate('PetForm')}
                actionIcon={<IconPlus color={colors.onTeal} size={20} />}
              />
            ) : (
              <View style={styles.floatCard}>
                <View style={styles.listHeader}>
                  <Text style={[t.cardTitle, { color: colors.ink, flex: 1 }]}>Tus mascotas</Text>
                  <TextButton
                    label="Agregar"
                    onPress={() => navigation.navigate('PetForm')}
                    icon={<IconPlus color={colors.teal} size={18} />}
                  />
                </View>
                {pets.map((pet, index) => (
                  <Pressable
                    key={pet.id}
                    onPress={() => navigation.navigate('PetDetail', { petId: pet.id })}
                    accessibilityRole="button"
                    accessibilityLabel={`${pet.nombre}, ${pet.raza_nombre || 'Mestizo'}, ${formatPetAge(pet.fecha_nacimiento)}. Ver ficha`}
                    style={({ pressed }) => [
                      styles.petRow,
                      index > 0 && styles.petRowDivider,
                      pressed && { backgroundColor: colors.mintSelected },
                    ]}
                  >
                    <PetAvatar pet={pet} size={52} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text numberOfLines={1} style={{ fontFamily: fonts.displaySemi, fontSize: 19, color: colors.ink }}>
                        {pet.nombre}
                      </Text>
                      <Text numberOfLines={1} style={[t.small, { color: colors.inkSoft }]}>
                        {pet.raza_nombre || 'Mestizo'} · {pet.sexo === 'macho' ? 'Macho' : 'Hembra'} ·{' '}
                        {formatPetAge(pet.fecha_nacimiento)}
                      </Text>
                    </View>
                    <IconChevronRight color={colors.inkSoft} size={20} />
                  </Pressable>
                ))}
              </View>
            )}

            {memories.length > 0 && !showSkeleton ? (
              <View style={styles.memories}>
                <Pressable
                  onPress={() => setMemoriesOpen((value) => !value)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: memoriesOpen }}
                  accessibilityLabel={`Recuerdos, ${memories.length}`}
                  style={styles.stepsHeader}
                >
                  <Text style={[t.rowTitle, { color: colors.ink, flex: 1 }]}>
                    Recuerdos · {memories.length}
                  </Text>
                  {memoriesOpen ? (
                    <IconChevronDown size={20} color={colors.inkSoft} />
                  ) : (
                    <IconChevronRight size={20} color={colors.inkSoft} />
                  )}
                </Pressable>
                {memoriesOpen
                  ? memories.map((pet) => (
                      <Pressable
                        key={pet.id}
                        onPress={() => navigation.navigate('PetDetail', { petId: pet.id })}
                        accessibilityRole="button"
                        accessibilityLabel={`${pet.nombre}, guardada como recuerdo. Ver ficha`}
                        style={({ pressed }) => [styles.memoryRow, pressed && { backgroundColor: colors.mintSelected }]}
                      >
                        <PetAvatar pet={pet} size={40} />
                        <Text style={[t.body, { color: colors.ink, flex: 1 }]}>{pet.nombre}</Text>
                        <IconChevronRight size={18} color={colors.inkSoft} />
                      </Pressable>
                    ))
                  : null}
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
      <TourTip tab="Pets" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ground,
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
    paddingBottom: 56,
    paddingHorizontal: 20,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  body: {
    marginTop: -36,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 12,
  },
  bodyState: {
    marginTop: 0,
    paddingTop: 32,
  },
  floatCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 20,
    gap: 16,
    ...floatingShadow,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: -4,
  },
  petRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    borderRadius: 14,
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: radii.small,
    backgroundColor: colors.ball,
  },
  inviteCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 16,
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.teal,
  },
  inviteActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  memories: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 16,
    gap: 8,
  },
  memoryRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.item,
  },
  stepsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 16,
    gap: 10,
  },
  stepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepMark: {
    width: 20,
    height: 20,
    borderRadius: radii.small,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMarkOn: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  demoCard: {
    backgroundColor: colors.mint,
    borderRadius: radii.row,
    padding: 16,
    gap: 12,
  },
  petRowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
});
