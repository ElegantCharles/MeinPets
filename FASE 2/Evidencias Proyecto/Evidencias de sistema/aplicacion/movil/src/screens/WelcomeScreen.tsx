import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { WelcomeScreenProps } from '../navigation/types';
import { markWelcomeSeen } from '../services/onboarding';
import { Chispa, ChispaPose, PrimaryButton, TextButton, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

const SLIDES: { pose: ChispaPose; title: string; text: string }[] = [
  {
    pose: 'tranquila',
    title: 'Su carnet, contigo',
    text: 'Guarda sus vacunas y desparasitaciones, con la fecha del próximo refuerzo.',
  },
  {
    pose: 'calendario',
    title: 'Avisos a tiempo',
    text: 'Te avisamos antes de cada refuerzo y lo dejas en el calendario de tu teléfono.',
  },
  {
    pose: 'buscando',
    title: 'Lugares cerca',
    text: 'Veterinarias, laboratorios, peluquerías y tiendas de la Región de Valparaíso en un solo mapa.',
  },
];

export default function WelcomeScreen({ navigation, route }: WelcomeScreenProps) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  const finish = async () => {
    await markWelcomeSeen();
    if (route.params?.replay && navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Login');
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.column, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <TopBar right={<TextButton label="Saltar" onPress={finish} />} />
        <View style={styles.body}>
          <Chispa pose={slide.pose} size={200} />
          <Text accessibilityRole="header" style={[t.petName, styles.title]}>
            {slide.title}
          </Text>
          <Text style={[t.body, styles.text]}>{slide.text}</Text>
        </View>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={`Paso ${index + 1} de ${SLIDES.length}`}
        >
          {SLIDES.map((item, i) => (
            <View key={item.title} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        <View style={styles.footer}>
          <PrimaryButton
            label={last ? 'Empezar' : 'Siguiente'}
            onPress={() => (last ? finish() : setIndex(index + 1))}
          />
        </View>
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
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  title: {
    color: colors.ink,
    textAlign: 'center',
    marginTop: 12,
  },
  text: {
    color: colors.inkSoft,
    textAlign: 'center',
    maxWidth: 320,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.small,
    backgroundColor: colors.line,
  },
  dotOn: {
    width: 24,
    backgroundColor: colors.teal,
  },
  footer: {
    paddingHorizontal: 20,
  },
});
