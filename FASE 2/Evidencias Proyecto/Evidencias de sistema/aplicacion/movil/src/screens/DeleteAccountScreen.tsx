import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DeleteAccountScreenProps } from '../navigation/types';
import { resetTo } from '../navigation/reset';
import { deleteAccountRequest } from '../services/auth';
import { clearReminders } from '../services/reminders';
import { Pet, fetchPets } from '../services/pets';
import {
  ErrorBox,
  GhostButton,
  IconPaw,
  IconSyringe,
  IconUser,
  PrimaryButton,
  StateView,
  TextButton,
  TextField,
  TopBar,
} from '../components';
import { colors, radii, type as t } from '../theme';

type Step = 'info' | 'confirm' | 'done';

const CONFIRM_WORD = 'eliminar';

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

function LossRow({ icon, title, detail, first }: { icon: React.ReactNode; title: string; detail: string; first?: boolean }) {
  return (
    <View style={[styles.lossRow, !first && styles.divided]}>
      <View style={styles.lossIcon}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[t.rowTitle, { color: colors.ink }]}>{title}</Text>
        <Text style={[t.small, { color: colors.inkSoft }]}>{detail}</Text>
      </View>
    </View>
  );
}

export default function DeleteAccountScreen({ navigation }: DeleteAccountScreenProps) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('info');
  const [pets, setPets] = useState<Pet[] | null>(null);
  const [password, setPassword] = useState('');
  const [word, setWord] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPets()
      .then(setPets)
      .catch(() => setPets([]));
  }, []);

  const own = (pets ?? []).filter((pet) => (pet.tutores?.length ?? 1) <= 1);
  const shared = (pets ?? []).length - own.length;
  const ready = password.length > 0 && word.trim().toLowerCase() === CONFIRM_WORD;

  const keep = () => navigation.goBack();

  const confirm = async () => {
    setError(null);
    if (!ready) {
      setError('Escribe tu contraseña y la palabra eliminar para continuar.');
      return;
    }
    setLoading(true);
    try {
      await deleteAccountRequest(password);
      await clearReminders();
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la cuenta. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'done') {
    return (
      <View style={[styles.screen, styles.center, { paddingBottom: insets.bottom }]}>
        <StatusBar style="dark" />
        <View style={styles.doneColumn}>
          <StateView
            pose="tranquila"
            title="Tu cuenta se eliminó"
            message="Gracias por cuidar a tus mascotas con MeinPets. Si vuelves, aquí estaremos."
            actionLabel="Salir"
            onAction={() => resetTo(navigation, 'Login')}
          />
        </View>
      </View>
    );
  }

  const petsDetail = `${listNames(own.map((pet) => pet.nombre))}, con sus fichas`;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar
          title={step === 'info' ? 'Eliminar mi cuenta' : 'Confirma con tu contraseña'}
          onBack={step === 'info' ? keep : () => setStep('info')}
        />
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 'info' ? (
            <>
              <Text style={[t.body, { color: colors.ink }]}>Si eliminas tu cuenta, esto se borra para siempre:</Text>
              {pets === null ? (
                <ActivityIndicator color={colors.teal} accessibilityLabel="Cargando…" />
              ) : (
                <View style={styles.card}>
                  {own.length > 0 ? (
                    <>
                      <LossRow
                        first
                        icon={<IconPaw size={20} color={colors.ink} />}
                        title={own.length === 1 ? 'Tu mascota' : `Tus ${own.length} mascotas`}
                        detail={petsDetail}
                      />
                      <LossRow
                        icon={<IconSyringe size={20} color={colors.ink} />}
                        title="Sus carnets de salud"
                        detail="Todas las dosis y refuerzos"
                      />
                    </>
                  ) : null}
                  <LossRow
                    first={own.length === 0}
                    icon={<IconUser size={20} color={colors.ink} />}
                    title="Tu cuenta"
                    detail="Tu nombre y tu correo"
                  />
                </View>
              )}
              {shared > 0 ? (
                <Text style={[t.small, { color: colors.inkSoft }]}>
                  Las mascotas que compartes siguen disponibles para sus otros cotutores.
                </Text>
              ) : null}
              <Text style={[t.small, { color: colors.inkSoft }]}>
                Los recordatorios que ya están en el calendario de tu teléfono no se borran solos.
              </Text>
            </>
          ) : (
            <>
              <View style={styles.warning}>
                <Text style={[t.rowTitle, { color: colors.danger }]}>Esto no se puede deshacer</Text>
                <Text style={[t.small, { color: colors.danger }]}>
                  Se borran tus mascotas, sus carnets y tu cuenta.
                </Text>
              </View>
              {error ? <ErrorBox message={error} /> : null}
              <TextField
                label="Tu contraseña"
                placeholder="Tu contraseña"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                editable={!loading}
                autoComplete="current-password"
              />
              <TextField
                label="Escribe la palabra eliminar"
                placeholder="Escríbela aquí"
                autoCapitalize="none"
                autoCorrect={false}
                value={word}
                onChangeText={setWord}
                editable={!loading}
              />
              <Text style={[t.small, { color: colors.inkSoft, marginTop: -12 }]}>
                Así sabemos que no fue un toque por error.
              </Text>
            </>
          )}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
          <PrimaryButton label="Conservar mi cuenta" onPress={keep} disabled={loading} />
          {step === 'info' ? (
            <TextButton
              label="Seguir con la eliminación"
              color={colors.danger}
              onPress={() => setStep('confirm')}
              disabled={pets === null}
              style={{ alignSelf: 'center' }}
            />
          ) : (
            <GhostButton
              label={loading ? 'Eliminando…' : 'Eliminar mi cuenta para siempre'}
              tone="danger"
              onPress={confirm}
              disabled={loading || !ready}
            />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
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
  doneColumn: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 16,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
  },
  lossRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    paddingVertical: 12,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  lossIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.small,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warning: {
    backgroundColor: colors.dangerBg,
    borderRadius: radii.tile,
    padding: 16,
    gap: 4,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 8,
    backgroundColor: colors.ground,
  },
});
