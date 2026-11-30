import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { ContactScreenProps } from '../navigation/types';
import { CONTACT_TOPICS, sendContact } from '../services/feedback';
import { getSession } from '../services/session';
import {
  BottomSheet,
  ErrorBox,
  OptionList,
  PrimaryButton,
  ScreenBody,
  SelectField,
  StateView,
  TextField,
  TopBar,
} from '../components';
import { colors, type as t } from '../theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactScreen({ navigation, route }: ContactScreenProps) {
  const [topic, setTopic] = useState(route.params?.topic ?? CONTACT_TOPICS[0]);
  const [picking, setPicking] = useState(false);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  useEffect(() => {
    getSession().then((session) => {
      if (session?.user.email) setEmail((current) => current || session.user.email);
    });
  }, []);

  const send = async () => {
    setError(null);
    if (!message.trim()) {
      setError('Cuéntanos qué pasó para poder ayudarte.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Escribe un correo donde podamos responderte.');
      return;
    }
    setLoading(true);
    try {
      await sendContact(topic, message.trim(), email.trim().toLowerCase());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar tu mensaje. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <View style={[styles.screen, styles.center]}>
        <StatusBar style="dark" />
        <View style={styles.column}>
          <StateView
            pose="tranquila"
            title="Mensaje enviado"
            message={`Gracias. Te responderemos a ${email.trim()} lo antes posible.`}
            actionLabel="Volver"
            onAction={() => navigation.goBack()}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.column, { flex: 1 }]}>
        <TopBar title="Contáctanos" onBack={() => navigation.goBack()} />
        <ScreenBody ref={scrollRef} footer={<PrimaryButton label="Enviar mensaje" onPress={send} loading={loading} />}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Somos un equipo de tres. Te respondemos lo antes posible.
          </Text>
          {error ? <ErrorBox message={error} /> : null}
          <View style={{ gap: 8 }}>
            <Text style={[t.label, { color: colors.inkLabel }]}>Tema</Text>
            <SelectField label="Tema" title={topic} onPress={() => setPicking(true)} />
          </View>
          <TextField
            label="Cuéntanos qué pasó"
            placeholder="Escribe aquí tu mensaje"
            multiline
            maxLength={1000}
            value={message}
            onChangeText={setMessage}
            editable={!loading}
          />
          <TextField
            label="Te respondemos a"
            placeholder="correo@ejemplo.cl"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />
        </ScreenBody>
      </View>

      <BottomSheet visible={picking} onClose={() => setPicking(false)} title="Tema">
        <OptionList
          label="Tema"
          options={CONTACT_TOPICS.map((item) => ({ key: item, label: item }))}
          selected={topic}
          onSelect={(key) => {
            setTopic(key);
            setPicking(false);
          }}
        />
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
});
