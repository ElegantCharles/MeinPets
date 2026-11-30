import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RegisterScreenProps } from '../navigation/types';
import { isStrongPassword, registerRequest, loginRequest } from '../services/auth';
import { hasSeenHowToStart } from '../services/onboarding';
import { ErrorBox, IconCheck, PasswordRules, PrimaryButton, TextButton, TextField, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen({ navigation }: RegisterScreenProps) {
  const insets = useSafeAreaInsets();
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (errorMessage) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [errorMessage]);

  const handleRegister = async () => {
    setErrorMessage(null);

    const trimmedName = nombreCompleto.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      setErrorMessage('Completa todos los campos para continuar.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage('El correo no parece válido. Revisa que tenga @ y un dominio.');
      return;
    }

    if (!isStrongPassword(password)) {
      setErrorMessage('La contraseña necesita al menos 8 caracteres, con letras y números.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden. Escríbelas de nuevo.');
      return;
    }

    if (!accepted) {
      setErrorMessage('Acepta los términos y la privacidad para crear tu cuenta.');
      return;
    }

    setLoading(true);
    try {
      await registerRequest(trimmedName, trimmedEmail, password);
      await loginRequest(trimmedEmail, password);
      navigation.replace(await hasSeenHowToStart() ? 'Tabs' : 'HowToStart');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'No se pudo crear la cuenta. Intenta de nuevo.'
      );
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Crear cuenta" onBack={goBack} />

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? <ErrorBox message={errorMessage} /> : null}

          <TextField
            label="Nombre completo"
            placeholder="Ej. Carlos Echeverría"
            value={nombreCompleto}
            onChangeText={setNombreCompleto}
            editable={!loading}
            autoCapitalize="words"
          />
          <TextField
            label="Correo"
            placeholder="correo@ejemplo.cl"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />
          <TextField
            label="Contraseña"
            placeholder="Tu contraseña"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            editable={!loading}
            autoComplete="new-password"
          />
          <PasswordRules password={password} />
          <TextField
            label="Repite la contraseña"
            placeholder="Tu contraseña otra vez"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            editable={!loading}
            returnKeyType="go"
            onSubmitEditing={handleRegister}
          />

          <View style={styles.terms}>
            <Pressable
              onPress={() => setAccepted((value) => !value)}
              disabled={loading}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted }}
              accessibilityLabel="Acepto los términos y la privacidad"
              style={({ pressed }) => [styles.checkRow, pressed && { opacity: 0.8 }]}
            >
              <View style={[styles.box, accepted && styles.boxOn]}>
                {accepted ? <IconCheck size={14} color={colors.onTeal} strokeWidth={3} /> : null}
              </View>
              <Text style={[t.body, { color: colors.ink, flex: 1 }]}>Acepto los términos y la privacidad</Text>
            </Pressable>
            <View style={styles.links}>
              <TextButton
                label="Leer los términos"
                underline
                onPress={() => navigation.navigate('Legal', { kind: 'terminos' })}
              />
              <TextButton
                label="Leer la privacidad"
                underline
                onPress={() => navigation.navigate('Legal', { kind: 'privacidad' })}
              />
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
          <PrimaryButton label="Crear cuenta" onPress={handleRegister} loading={loading} />
          <TextButton
            label="¿Ya tienes cuenta? Inicia sesión"
            onPress={() => navigation.navigate('Login')}
            disabled={loading}
            style={{ alignSelf: 'center' }}
          />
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
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 20,
  },
  terms: {
    gap: 4,
  },
  checkRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: radii.small,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    paddingLeft: 36,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 4,
    backgroundColor: colors.ground,
  },
});
