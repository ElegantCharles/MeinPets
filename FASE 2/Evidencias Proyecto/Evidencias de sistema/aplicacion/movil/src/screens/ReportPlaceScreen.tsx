import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { ReportPlaceScreenProps } from '../navigation/types';
import { PLACE_ISSUES, PlaceIssue, reportPlace } from '../services/feedback';
import { ErrorBox, OptionList, PrimaryButton, ScreenBody, StateView, TextField, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

export default function ReportPlaceScreen({ navigation, route }: ReportPlaceScreenProps) {
  const { placeId, name, address } = route.params;
  const [issue, setIssue] = useState<PlaceIssue | null>(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  const send = async () => {
    setError(null);
    if (!issue) {
      setError('Elige qué está mal para enviar el reporte.');
      return;
    }
    setLoading(true);
    try {
      await reportPlace(placeId, issue, comment.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el reporte. Intenta de nuevo.');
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
            pose="buscando"
            title="Gracias por avisar"
            message="Revisaremos el dato. Mientras tanto, el lugar sigue en el mapa."
            actionLabel="Volver al mapa"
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
        <TopBar title="Reportar un problema" onBack={() => navigation.goBack()} />
        <ScreenBody ref={scrollRef} footer={<PrimaryButton label="Enviar reporte" onPress={send} loading={loading} />}>
          <View style={styles.place}>
            <Text style={[t.rowTitle, { color: colors.ink }]}>{name}</Text>
            <Text style={[t.small, { color: colors.inkSoft }]}>{address}</Text>
          </View>
          {error ? <ErrorBox message={error} /> : null}
          <Text style={[t.label, { color: colors.inkLabel, marginBottom: -8 }]}>¿Qué está mal?</Text>
          <OptionList label="¿Qué está mal?" options={PLACE_ISSUES} selected={issue} onSelect={setIssue} />
          <TextField
            label="Cuéntanos más (opcional)"
            placeholder="Por ejemplo, el número correcto"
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
  place: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 16,
    gap: 2,
  },
});
