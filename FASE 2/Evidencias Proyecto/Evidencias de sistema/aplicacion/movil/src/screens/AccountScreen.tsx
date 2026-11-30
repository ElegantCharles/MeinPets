import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AccountScreenProps } from '../navigation/types';
import { resetTo } from '../navigation/reset';
import { AuthUser, clearSession, getSession } from '../services/auth';
import { ReminderSettings, clearReminders, getReminderSettings, settingsSummary } from '../services/reminders';
import { setDemoMode } from '../services/onboarding';
import { startTour } from '../services/tour';
import {
  ConfirmDialog,
  IconBell,
  IconBook,
  IconChat,
  IconCheck,
  IconChevronRight,
  IconUser,
  IconDoc,
  IconHelp,
  IconInfo,
  IconLock,
  IconLogout,
  IconMail,
  IconShield,
  IconSlides,
  TextButton,
  TourTip,
  IconPaw,
} from '../components';
import { colors, radii, type as t } from '../theme';

const AVATAR = 64;
const APP_VERSION = '1.0.0';

function AccountRow({
  icon,
  label,
  detail,
  onPress,
  first,
}: {
  icon: React.ReactNode;
  label: string;
  detail?: string;
  onPress: () => void;
  first?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, !first && styles.divided, pressed && { backgroundColor: colors.mintSelected }]}
    >
      <View style={styles.rowIcon}>{icon}</View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={[t.rowTitle, { color: colors.ink }]}>{label}</Text>
        {detail ? <Text style={[t.small, { color: colors.inkSoft }]}>{detail}</Text> : null}
      </View>
      <IconChevronRight size={20} color={colors.inkSoft} />
    </Pressable>
  );
}

export default function AccountScreen({ navigation }: AccountScreenProps) {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reminders, setReminders] = useState<ReminderSettings | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getSession().then((session) => {
        if (!active) return;
        if (!session?.token) {
          resetTo(navigation, 'Login');
          return;
        }
        setUser(session.user);
      });
      getReminderSettings().then((value) => active && setReminders(value));
      return () => {
        active = false;
      };
    }, [navigation])
  );

  const logout = async () => {
    setConfirmOpen(false);
    await clearReminders();
    await setDemoMode(false);
    await clearSession();
    resetTo(navigation, 'Login');
  };

  const name = (user?.nombre_completo ?? '').trim();
  const initial = (name || user?.email || '?').charAt(0).toUpperCase();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" style={[t.screenTitle, { color: colors.onTeal }]}>
                Cuenta
              </Text>
            </View>
            <View style={styles.identity}>
              <View accessibilityElementsHidden style={styles.avatar}>
                <Text style={[t.avatarInitial, { color: colors.ballInk }]}>{initial}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[t.cardTitle, { color: colors.onTeal }]}>
                  {name || 'Tu cuenta'}
                </Text>
                <Text numberOfLines={1} style={[t.body, { color: colors.onTealSoft }]}>
                  {user?.email ?? ''}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.body}>
            <Text accessibilityRole="header" style={[t.label, styles.groupLabel]}>
              Tu cuenta
            </Text>
            <View style={styles.card}>
              <AccountRow
                first
                icon={<IconUser size={20} color={colors.ink} />}
                label="Editar perfil"
                onPress={() => navigation.navigate('EditProfile')}
              />
              <AccountRow
                icon={<IconLock size={20} color={colors.ink} />}
                label="Cambiar contraseña"
                onPress={() => navigation.navigate('ChangePassword')}
              />
              <AccountRow
                icon={<IconBell size={20} color={colors.ink} />}
                label="Avisos"
                detail={reminders ? settingsSummary(reminders) : undefined}
                onPress={() => navigation.navigate('Reminders')}
              />
              <AccountRow
                icon={<IconShield size={20} color={colors.ink} />}
                label="Permisos del teléfono"
                onPress={() => navigation.navigate('Permissions')}
              />
            </View>

            <Text accessibilityRole="header" style={[t.label, styles.groupLabel]}>
              Lo tuyo
            </Text>
            <View style={styles.card}>
              <AccountRow
                first
                icon={<IconCheck size={20} color={colors.ink} />}
                label="Logros"
                onPress={() => navigation.navigate('Achievements')}
              />
              <AccountRow
                icon={<IconBook size={20} color={colors.ink} />}
                label="Aprende con Chispa"
                detail="Consejos de un minuto"
                onPress={() => navigation.navigate('Tips')}
              />
              <AccountRow
                icon={<IconChat size={20} color={colors.ink} />}
                label="Danos tu opinión"
                detail="Encuesta de un minuto"
                onPress={() => navigation.navigate('Survey')}
              />
            </View>

            <Text accessibilityRole="header" style={[t.label, styles.groupLabel]}>
              Ayuda
            </Text>
            <View style={styles.card}>
              <AccountRow
                first
                icon={<IconSlides size={20} color={colors.ink} />}
                label="Ver la bienvenida otra vez"
                onPress={() => navigation.navigate('Welcome', { replay: true })}
              />
              <AccountRow
                icon={<IconPaw size={20} color={colors.ink} />}
                label="Repetir el recorrido"
                onPress={() => {
                  startTour();
                  navigation.navigate('Tabs', { screen: 'Pets' });
                }}
              />
              <AccountRow
                icon={<IconHelp size={20} color={colors.ink} />}
                label="Ayuda y preguntas"
                onPress={() => navigation.navigate('Help')}
              />
              <AccountRow
                icon={<IconMail size={20} color={colors.ink} />}
                label="Contáctanos"
                onPress={() => navigation.navigate('Contact')}
              />
            </View>

            <Text accessibilityRole="header" style={[t.label, styles.groupLabel]}>
              Sobre la app
            </Text>
            <View style={styles.card}>
              <AccountRow
                first
                icon={<IconDoc size={20} color={colors.ink} />}
                label="Términos de uso"
                onPress={() => navigation.navigate('Legal', { kind: 'terminos' })}
              />
              <AccountRow
                icon={<IconShield size={20} color={colors.ink} />}
                label="Política de privacidad"
                onPress={() => navigation.navigate('Legal', { kind: 'privacidad' })}
              />
              <AccountRow
                icon={<IconInfo size={20} color={colors.ink} />}
                label="Acerca de MeinPets"
                detail={`Versión ${APP_VERSION}`}
                onPress={() => navigation.navigate('About')}
              />
            </View>

            <Pressable
              onPress={() => setConfirmOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
              style={({ pressed }) => [styles.logout, pressed && { backgroundColor: colors.mintSelected }]}
            >
              <IconLogout size={22} color={colors.ink} />
              <Text style={[t.buttonLabel, { color: colors.ink }]}>Cerrar sesión</Text>
            </Pressable>
            <TextButton
              label="Eliminar mi cuenta"
              color={colors.danger}
              onPress={() => navigation.navigate('DeleteAccount')}
              style={{ alignSelf: 'center' }}
            />
          </View>
        </View>
      </ScrollView>

      <TourTip tab="Account" />

      <ConfirmDialog
        visible={confirmOpen}
        title="¿Cerrar sesión?"
        message="Tus mascotas quedan guardadas. Tendrás que iniciar sesión otra vez para verlas."
        confirmLabel="Cerrar sesión"
        icon={<IconLogout size={26} color={colors.teal} />}
        onConfirm={logout}
        onCancel={() => setConfirmOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  scroll: {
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
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  titleRow: {
    height: 44,
    justifyContent: 'center',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 16,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.ball,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 4,
  },
  groupLabel: {
    color: colors.inkLabel,
    marginTop: 12,
    marginBottom: 6,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    overflow: 'hidden',
  },
  row: {
    minHeight: 60,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.small,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logout: {
    marginTop: 24,
    height: 56,
    borderRadius: radii.button,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
