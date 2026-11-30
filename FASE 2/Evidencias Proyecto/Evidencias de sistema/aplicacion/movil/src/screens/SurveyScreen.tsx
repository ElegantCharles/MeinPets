import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { SurveyScreenProps } from '../navigation/types';
import { SURVEY_QUESTIONS, sendSurvey } from '../services/feedback';
import { Chip, ErrorBox, PrimaryButton, ScreenBody, StateView, TextField, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

const SCALE = [1, 2, 3, 4, 5];

export default function SurveyScreen({ navigation }: SurveyScreenProps) {
  const [answers, setAnswers] = useState<(number | null)[]>(SURVEY_QUESTIONS.map(() => null));
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  const answer = (question: number, value: number) =>
    setAnswers((current) => current.map((item, i) => (i === question ? value : item)));

  const send = async () => {
    setError(null);
    if (answers.some((item) => item === null)) {
      setError('Responde las 5 preguntas, del 1 al 5.');
      return;
    }
    setLoading(true);
    try {
      await sendSurvey(answers as number[], comment.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron enviar tus respuestas. Intenta de nuevo.');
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
            title="Gracias por ayudar"
            message="Con tus respuestas mejoramos MeinPets antes de la entrega final."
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
        <TopBar title="Tu opinión" onBack={() => navigation.goBack()} />
        <ScreenBody ref={scrollRef} footer={<PrimaryButton label="Enviar respuestas" onPress={send} loading={loading} />}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Marca del 1 (nada de acuerdo) al 5 (muy de acuerdo). Toma un minuto y es anónima.
          </Text>
          {error ? <ErrorBox message={error} /> : null}
          {SURVEY_QUESTIONS.map((question, index) => (
            <View key={question} style={styles.card} accessibilityRole="radiogroup" accessibilityLabel={question}>
              <Text style={[t.rowTitle, { color: colors.ink }]}>
                {index + 1}. {question}
              </Text>
              <View style={styles.scale}>
                {SCALE.map((value) => (
                  <View key={value} style={{ flex: 1 }}>
                    <Chip
                      label={String(value)}
                      selected={answers[index] === value}
                      onPress={() => answer(index, value)}
                    />
                  </View>
                ))}
              </View>
            </View>
          ))}
          <TextField
            label="¿Qué mejorarías? (opcional)"
            placeholder="Cuéntanos en pocas palabras"
            multiline
            maxLength={1000}
            value={comment}
            onChangeText={setComment}
            editable={!loading}
          />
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 16,
    gap: 12,
  },
  scale: {
    flexDirection: 'row',
    gap: 6,
  },
});
