import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { FamilyScreenProps } from '../navigation/types';
import {
  Pet,
  PetInvitation,
  PetTutor,
  cancelInvitation,
  fetchPetById,
  fetchPetInvitations,
  invitePerson,
  removePetTutor,
} from '../services/pets';
import { getSession } from '../services/session';
import {
  BottomSheet,
  ErrorBox,
  ErrorState,
  GhostButton,
  IconCheck,
  IconClose,
  IconPlus,
  PrimaryButton,
  ScreenBody,
  StateView,
  TextButton,
  TextField,
  TopBar,
  useToast,
} from '../components';
import { colors, daysFromToday, initials, radii, type as t } from '../theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Mode = 'list' | 'invite' | 'sent';

function Person({ initialsText, title, detail, right }: { initialsText: string; title: string; detail: string; right?: React.ReactNode }) {
  return (
    <View style={styles.person}>
      <View style={styles.personAvatar}>
        <Text style={[t.label, { color: colors.teal }]}>{initialsText}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={[t.rowTitle, { color: colors.ink }]}>
          {title}
        </Text>
        <Text numberOfLines={1} style={[t.small, { color: colors.inkSoft }]}>
          {detail}
        </Text>
      </View>
      {right}
    </View>
  );
}

export default function FamilyScreen({ navigation, route }: FamilyScreenProps) {
  const { petId } = route.params;
  const toast = useToast();
  const [pet, setPet] = useState<Pet | null>(null);
  const [invitations, setInvitations] = useState<PetInvitation[]>([]);
  const [myId, setMyId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [mode, setMode] = useState<Mode>('list');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<{ email: string; mailSent: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<PetTutor | null>(null);
  const [removing, setRemoving] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, session] = await Promise.all([fetchPetById(petId), getSession()]);
      setPet(data);
      setMyId(session?.user.id ?? null);
      setInvitations(data.es_tutor_principal ? await fetchPetInvitations(petId) : []);
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, [petId]);

  useEffect(() => {
    load();
  }, [load]);

  const send = async () => {
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('El correo no parece válido. Revisa que tenga @ y un dominio.');
      return;
    }
    setSending(true);
    try {
      const { invitation, mailSent } = await invitePerson(petId, trimmed);
      setInvitations((current) => [invitation, ...current.filter((item) => item.email !== invitation.email)]);
      setSentTo({ email: trimmed, mailSent });
      setEmail('');
      setMode('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la invitación. Intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  const cancel = async (invitation: PetInvitation) => {
    try {
      await cancelInvitation(petId, invitation.id);
      setInvitations((current) => current.filter((item) => item.id !== invitation.id));
      toast.show('Invitación cancelada');
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'No se pudo cancelar la invitación.');
    }
  };

  const remove = async () => {
    if (!toRemove) return;
    setRemoving(true);
    try {
      const updated = await removePetTutor(petId, toRemove.id);
      if (updated) setPet(updated);
      setToRemove(null);
    } catch (err) {
      setToRemove(null);
      toast.show(err instanceof Error ? err.message : 'No se pudo quitar a esa persona.');
    } finally {
      setRemoving(false);
    }
  };

  const back = () => {
    if (mode !== 'list') {
      setMode('list');
      setError(null);
    } else navigation.goBack();
  };

  if (mode === 'sent' && sentTo && pet) {
    return (
      <View style={[styles.screen, styles.center]}>
        <StatusBar style="dark" />
        <View style={styles.column}>
          <StateView
            pose="tranquila"
            title="Invitación enviada"
            message={
              sentTo.mailSent
                ? `Le escribimos a ${sentTo.email}. Tiene 7 días para aceptarla desde Mis mascotas.`
                : `No pudimos mandar el correo, pero la invitación quedó lista: ${sentTo.email} la verá al entrar a MeinPets con ese correo.`
            }
            actionLabel="Volver a la familia"
            onAction={() => setMode('list')}
          />
        </View>
      </View>
    );
  }

  const principal = pet?.es_tutor_principal ?? false;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.column, { flex: 1 }]}>
        <TopBar title={mode === 'invite' ? 'Invitar a alguien' : pet ? `Familia de ${pet.nombre}` : 'Familia'} onBack={back} />
        {loading && !pet ? (
          <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
        ) : !pet ? (
          <View style={{ paddingHorizontal: 20 }}>
            <ErrorState error={loadError} title="No pudimos cargar la familia" onRetry={load} />
          </View>
        ) : mode === 'invite' ? (
          <ScreenBody ref={scrollRef} footer={<PrimaryButton label="Enviar invitación" onPress={send} loading={sending} />}>
            {error ? <ErrorBox message={error} /> : null}
            <TextField
              label="Correo de la persona"
              placeholder="correo@ejemplo.cl"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!sending}
            />
            <View style={styles.card}>
              <Text style={[t.label, { color: colors.inkLabel }]}>Qué podrá hacer</Text>
              {[
                { ok: true, text: `Ver la ficha y el carnet de ${pet.nombre}` },
                { ok: true, text: 'Registrar y editar dosis' },
                { ok: false, text: `No podrá eliminar a ${pet.nombre} ni invitar a otros` },
              ].map((item) => (
                <View key={item.text} style={styles.can}>
                  {item.ok ? <IconCheck size={18} color={colors.teal} /> : <IconClose size={18} color={colors.inkSoft} />}
                  <Text style={[t.body, { color: colors.ink, flex: 1 }]}>{item.text}</Text>
                </View>
              ))}
            </View>
          </ScreenBody>
        ) : (
          <ScreenBody
            footer={
              principal ? (
                <PrimaryButton
                  label="Invitar a alguien"
                  onPress={() => setMode('invite')}
                  icon={<IconPlus size={20} color={colors.onTeal} />}
                />
              ) : undefined
            }
          >
            <Text style={[t.body, { color: colors.inkSoft }]}>
              Quienes cuidan a {pet.nombre} contigo. Pueden ver su ficha y registrar dosis.
            </Text>
            <Text style={[t.label, styles.group]}>Con acceso</Text>
            <View style={styles.card}>
              {(pet.tutores ?? []).map((tutor, index) => (
                <View key={tutor.id} style={index > 0 ? styles.divided : undefined}>
                  <Person
                    initialsText={initials(tutor.nombre_completo)}
                    title={`${tutor.nombre_completo}${tutor.id === myId ? ' (tú)' : ''}`}
                    detail={tutor.es_tutor_principal ? 'Dueño' : tutor.email}
                    right={
                      principal && !tutor.es_tutor_principal ? (
                        <TextButton label="Quitar" color={colors.danger} onPress={() => setToRemove(tutor)} />
                      ) : null
                    }
                  />
                </View>
              ))}
            </View>
            {principal && invitations.length > 0 ? (
              <>
                <Text style={[t.label, styles.group]}>Invitaciones</Text>
                <View style={styles.card}>
                  {invitations.map((invitation, index) => {
                    const days = daysFromToday(invitation.expira_en.slice(0, 10)) ?? 0;
                    return (
                      <View key={invitation.id} style={index > 0 ? styles.divided : undefined}>
                        <Person
                          initialsText={invitation.email.charAt(0).toUpperCase()}
                          title={invitation.email}
                          detail={`Pendiente · vence en ${Math.max(days, 0)} d`}
                          right={<TextButton label="Cancelar" color={colors.inkSoft} onPress={() => cancel(invitation)} />}
                        />
                      </View>
                    );
                  })}
                </View>
              </>
            ) : null}
          </ScreenBody>
        )}
      </View>

      <BottomSheet
        visible={toRemove !== null}
        onClose={() => (removing ? undefined : setToRemove(null))}
        title={toRemove ? `¿Quitar a ${toRemove.nombre_completo}?` : undefined}
      >
        <View style={{ gap: 12, paddingTop: 4 }}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Ya no podrá ver la ficha de {pet?.nombre} ni registrar dosis.
          </Text>
          <PrimaryButton label="Conservar su acceso" onPress={() => setToRemove(null)} disabled={removing} />
          <GhostButton label={removing ? 'Quitando…' : 'Quitar acceso'} tone="danger" onPress={remove} disabled={removing} />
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
  center: {
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  column: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  group: {
    color: colors.inkLabel,
    marginBottom: -8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  person: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  personAvatar: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  can: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
