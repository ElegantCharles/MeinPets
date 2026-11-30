import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ChangePasswordScreenProps } from '../navigation/types';
import { changePasswordRequest, isStrongPassword } from '../services/auth';
import { ErrorBox, PasswordRules, PrimaryButton, TextField, TopBar, useToast } from '../components';
import { colors } from '../theme';

export default function ChangePasswordScreen({ navigation }: ChangePasswordScreenProps) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  const save = async () => {
    setError(null);
    if (!current) {
      setError('Escribe tu contraseña actual.');
      return;
    }
    if (!isStrongPassword(next)) {
      setError('La contraseña nueva necesita al menos 8 caracteres, con letras y números.');
      return;
    }
    if (next !== repeat) {
      setError('Las contraseñas nuevas no coinciden. Escríbelas de nuevo.');
      return;
    }
    if (next === current) {
      setError('La contraseña nueva debe ser distinta de la actual.');
      return;
    }
    setLoading(true);
    try {
      await changePasswordRequest(current, next);
      toast.show('Contraseña cambiada');
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Cambiar contraseña" onBack={() => navigation.goBack()} />
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? <ErrorBox message={error} /> : null}
          <TextField
            label="Contraseña actual"
            placeholder="Tu contraseña de hoy"
            secureTextEntry
            value={current}
            onChangeText={setCurrent}
            editable={!loading}
            autoComplete="current-password"
          />
          <TextField
            label="Nueva contraseña"
            placeholder="La que usarás desde ahora"
            secureTextEntry
            value={next}
            onChangeText={setNext}
            editable={!loading}
            autoComplete="new-password"
          />
          <PasswordRules password={next} />
          <TextField
            label="Repite la nueva contraseña"
            placeholder="La nueva otra vez"
            secureTextEntry
            value={repeat}
            onChangeText={setRepeat}
            editable={!loading}
            returnKeyType="go"
            onSubmitEditing={save}
          />
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
          <PrimaryButton label="Guardar contraseña" onPress={save} loading={loading} />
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
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.ground,
  },
});
