import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { ForgotPasswordScreenProps } from '../navigation/types';
import { isStrongPassword, requestResetCode, resetPasswordRequest } from '../services/auth';
import {
  ErrorBox,
  PasswordRules,
  PrimaryButton,
  ScreenBody,
  StateView,
  TextButton,
  TextField,
  TopBar,
} from '../components';
import { colors, type as t } from '../theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = 'email' | 'code' | 'done';

export default function ForgotPasswordScreen({ navigation, route }: ForgotPasswordScreenProps) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [minutes, setMinutes] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  const back = () => {
    if (step === 'code') {
      setStep('email');
      setError(null);
    } else if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Login');
  };

  const sendCode = async () => {
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('El correo no parece válido. Revisa que tenga @ y un dominio.');
      return;
    }
    setLoading(true);
    try {
      setMinutes(await requestResetCode(trimmed));
      setEmail(trimmed);
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos enviar el código. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Escribe los 6 números del código que te llegó.');
      return;
    }
    if (!isStrongPassword(password)) {
      setError('La contraseña nueva necesita al menos 8 caracteres, con letras y números.');
      return;
    }
    if (password !== repeat) {
      setError('Las contraseñas no coinciden. Escríbelas de nuevo.');
      return;
    }
    setLoading(true);
    try {
      await resetPasswordRequest(email, code.trim(), password);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cambiar la contraseña. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'done') {
    return (
      <View style={[styles.screen, styles.center]}>
        <StatusBar style="dark" />
        <View style={styles.column}>
          <StateView
            pose="tranquila"
            title="Contraseña cambiada"
            message="Ya puedes entrar con tu contraseña nueva."
            actionLabel="Iniciar sesión"
            onAction={() => navigation.navigate('Login')}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.column, { flex: 1 }]}>
        <TopBar title={step === 'email' ? 'Olvidé mi contraseña' : 'Revisa tu correo'} onBack={back} />
        <ScreenBody
          ref={scrollRef}
          footer={
            step === 'email' ? (
              <PrimaryButton label="Enviar código" onPress={sendCode} loading={loading} />
            ) : (
              <>
                <PrimaryButton label="Guardar contraseña" onPress={save} loading={loading} />
                <TextButton
                  label="Enviar otro código"
                  onPress={sendCode}
                  disabled={loading}
                  style={{ alignSelf: 'center' }}
                />
              </>
            )
          }
        >
          {error ? <ErrorBox message={error} /> : null}
          {step === 'email' ? (
            <>
              <Text style={[t.body, { color: colors.inkSoft }]}>
                Escribe tu correo y te enviamos un código para crear una contraseña nueva.
              </Text>
              <TextField
                label="Correo"
                placeholder="correo@ejemplo.cl"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                value={email}
                onChangeText={setEmail}
                editable={!loading}
                returnKeyType="go"
                onSubmitEditing={sendCode}
              />
            </>
          ) : (
            <>
              <Text style={[t.body, { color: colors.inkSoft }]}>
                Si {email} tiene cuenta, le llegó un código de 6 números. Vence en {minutes} minutos. Si no
                lo ves, revisa el correo no deseado.
              </Text>
              <TextField
                label="Código"
                placeholder="000000"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChangeText={setCode}
                editable={!loading}
              />
              <TextField
                label="Nueva contraseña"
                placeholder="La que usarás desde ahora"
                secureTextEntry
                autoComplete="new-password"
                value={password}
                onChangeText={setPassword}
                editable={!loading}
              />
              <PasswordRules password={password} />
              <TextField
                label="Repite la contraseña"
                placeholder="La nueva otra vez"
                secureTextEntry
                value={repeat}
                onChangeText={setRepeat}
                editable={!loading}
                returnKeyType="go"
                onSubmitEditing={save}
              />
            </>
          )}
        </ScreenBody>
      </View>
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
});
