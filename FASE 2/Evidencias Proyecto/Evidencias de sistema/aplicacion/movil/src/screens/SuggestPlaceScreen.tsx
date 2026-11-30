import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { SuggestPlaceScreenProps } from '../navigation/types';
import { PLACE_CATEGORIES } from '../services/places';
import { COMUNAS } from '../services/mapSearch';
import { suggestPlace } from '../services/feedback';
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

const OTHER = 'Otra comuna de la región';

export default function SuggestPlaceScreen({ navigation }: SuggestPlaceScreenProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [comuna, setComuna] = useState(COMUNAS[0]);
  const [otherComuna, setOtherComuna] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [picker, setPicker] = useState<'categoria' | 'comuna' | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  const send = async () => {
    setError(null);
    const finalComuna = comuna === OTHER ? otherComuna.trim() : comuna;
    if (!name.trim()) return setError('Escribe el nombre del lugar.');
    if (!category) return setError('Elige qué tipo de lugar es.');
    if (!finalComuna) return setError('Escribe la comuna.');
    if (!address.trim()) return setError('Escribe la dirección para poder encontrarlo.');
    setLoading(true);
    try {
      await suggestPlace({
        nombre: name.trim(),
        categoria: category,
        comuna: finalComuna,
        direccion: address.trim(),
        telefono: phone.trim(),
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la sugerencia. Intenta de nuevo.');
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
            title="Sugerencia enviada"
            message="La revisaremos antes de sumarla al mapa. Gracias por ayudar."
            actionLabel="Volver al mapa"
            onAction={() => navigation.goBack()}
          />
        </View>
      </View>
    );
  }

  const categoryLabel = PLACE_CATEGORIES.find((item) => item.key === category)?.label;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.column, { flex: 1 }]}>
        <TopBar title="Sugerir un lugar" onBack={() => navigation.goBack()} />
        <ScreenBody ref={scrollRef} footer={<PrimaryButton label="Enviar sugerencia" onPress={send} loading={loading} />}>
          <Text style={[t.body, { color: colors.inkSoft }]}>¿Falta una veterinaria, peluquería o tienda? Cuéntanos.</Text>
          {error ? <ErrorBox message={error} /> : null}
          <TextField label="Nombre del lugar" value={name} onChangeText={setName} editable={!loading} />
          <View style={{ gap: 8 }}>
            <Text style={[t.label, { color: colors.inkLabel }]}>Categoría</Text>
            <SelectField label="Categoría" title={categoryLabel ?? 'Elige una categoría'} onPress={() => setPicker('categoria')} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={[t.label, { color: colors.inkLabel }]}>Comuna</Text>
            <SelectField label="Comuna" title={comuna} onPress={() => setPicker('comuna')} />
          </View>
          {comuna === OTHER ? (
            <TextField label="¿Qué comuna?" value={otherComuna} onChangeText={setOtherComuna} editable={!loading} />
          ) : null}
          <TextField label="Dirección" placeholder="Calle y número" value={address} onChangeText={setAddress} editable={!loading} />
          <TextField
            label="Teléfono (opcional)"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            editable={!loading}
          />
        </ScreenBody>
      </View>

      <BottomSheet
        visible={picker !== null}
        onClose={() => setPicker(null)}
        title={picker === 'categoria' ? 'Categoría' : 'Comuna'}
      >
        {picker === 'categoria' ? (
          <OptionList
            label="Categoría"
            options={PLACE_CATEGORIES.map((item) => ({ key: item.key as string, label: item.label }))}
            selected={category}
            onSelect={(key) => {
              setCategory(key);
              setPicker(null);
            }}
          />
        ) : (
          <OptionList
            label="Comuna"
            options={[...COMUNAS, OTHER].map((item) => ({ key: item, label: item }))}
            selected={comuna}
            onSelect={(key) => {
              setComuna(key);
              setPicker(null);
            }}
          />
        )}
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
