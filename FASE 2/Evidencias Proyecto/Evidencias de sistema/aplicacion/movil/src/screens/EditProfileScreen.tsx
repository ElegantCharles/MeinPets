import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { EditProfileScreenProps } from '../navigation/types';
import { getSession, updateProfileRequest } from '../services/auth';
import { ErrorBox, PrimaryButton, ScreenBody, TextField, TopBar, useToast } from '../components';
import { colors, type as t } from '../theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EditProfileScreen({ navigation }: EditProfileScreenProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  useEffect(() => {
    getSession().then((session) => {
      if (!session) return;
      setName(session.user.nombre_completo);
      setEmail(session.user.email);
      setOriginalEmail(session.user.email);
    });
  }, []);

  const emailChanged = email.trim().toLowerCase() !== originalEmail;

  const save = async () => {
    setError(null);
    if (!name.trim()) {
      setError('Escribe tu nombre para continuar.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('El correo no parece válido. Revisa que tenga @ y un dominio.');
      return;
    }
    if (emailChanged && !password) {
      setError('Para cambiar el correo, escribe tu contraseña.');
      return;
    }
    setLoading(true);
    try {
      await updateProfileRequest(name.trim(), email.trim().toLowerCase(), emailChanged ? password : undefined);
      toast.show('Cambios guardados');
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Editar perfil" onBack={() => navigation.goBack()} />
        <ScreenBody ref={scrollRef} footer={<PrimaryButton label="Guardar cambios" onPress={save} loading={loading} />}>
          {error ? <ErrorBox message={error} /> : null}
          <TextField
            label="Nombre completo"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoComplete="name"
            editable={!loading}
          />
          <TextField
            label="Correo"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            editable={!loading}
          />
          {emailChanged ? (
            <>
              <TextField
                label="Tu contraseña"
                placeholder="Para confirmar el cambio de correo"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                autoComplete="current-password"
                editable={!loading}
              />
              <Text style={[t.small, { color: colors.inkSoft, marginTop: -8 }]}>
                Desde ahora entrarás con el correo nuevo. Revisa que esté bien escrito.
              </Text>
            </>
          ) : null}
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
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
});
