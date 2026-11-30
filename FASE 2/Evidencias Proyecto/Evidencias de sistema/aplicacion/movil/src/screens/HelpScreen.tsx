import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { HelpScreenProps } from '../navigation/types';
import { IconChevronDown, IconChevronRight, PrimaryButton, ScreenBody, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

interface Question {
  q: string;
  steps: string[];
}

const GROUPS: { title: string; topic: string; questions: Question[] }[] = [
  {
    title: 'Mascotas y carnet',
    topic: 'Mascotas y carnet',
    questions: [
      {
        q: '¿Cómo registro una dosis?',
        steps: [
          'Entra a la ficha de tu mascota.',
          'Toca «Registrar dosis».',
          'Elige el tratamiento y la fecha.',
          'Revisa el próximo refuerzo y guarda.',
        ],
      },
      {
        q: '¿Qué significa cada estado del refuerzo?',
        steps: [
          '«Vencido»: la fecha del refuerzo ya pasó.',
          '«En 12 d» o «Vence hoy»: falta poco.',
          '«Al día»: el refuerzo está lejos.',
          '«Sin refuerzo»: esa dosis no lleva otra.',
        ],
      },
      {
        q: '¿Cómo comparto el carnet con mi veterinario?',
        steps: [
          'Entra a la ficha de tu mascota.',
          'Toca «⋯» arriba a la derecha.',
          'Elige «Compartir carnet» y mándalo por WhatsApp o correo.',
        ],
      },
      {
        q: '¿Cómo comparto una mascota con mi familia?',
        steps: [
          'Tu familiar crea su cuenta en MeinPets.',
          'En la ficha, toca «Invitar a un familiar».',
          'Escribe su correo y toca «Asociar».',
        ],
      },
    ],
  },
  {
    title: 'Avisos y calendario',
    topic: 'Avisos y calendario',
    questions: [
      {
        q: 'No me llegan los avisos',
        steps: [
          'Ve a Cuenta y luego a «Avisos».',
          'Revisa que estén encendidos.',
          'Si dice que están apagados, toca «Abrir ajustes» y permite las notificaciones.',
        ],
      },
      {
        q: '¿Puedo cambiar la fecha de un refuerzo?',
        steps: [
          'Toca la dosis en el carnet.',
          'Toca «Editar».',
          'Cambia la fecha del próximo refuerzo y guarda.',
        ],
      },
    ],
  },
  {
    title: 'Mapa',
    topic: 'Mapa y lugares',
    questions: [
      {
        q: 'Un lugar tiene datos malos',
        steps: [
          'Toca el lugar en el mapa.',
          'Toca «Reportar un problema».',
          'Elige qué está mal y envíalo.',
        ],
      },
      {
        q: '¿Por qué no veo lugares cerca?',
        steps: [
          'Por ahora el mapa cubre la Región de Valparaíso.',
          'Toca el botón de ubicación y permite el acceso.',
          'Si tienes filtros, toca «Quitar filtros».',
        ],
      },
    ],
  },
];

export default function HelpScreen({ navigation }: HelpScreenProps) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Ayuda" onBack={() => navigation.goBack()} />
        <ScreenBody footer={<PrimaryButton label="Escríbenos" onPress={() => navigation.navigate('Contact')} />}>
          {GROUPS.map((group) => (
            <View key={group.title} style={{ gap: 6 }}>
              <Text accessibilityRole="header" style={[t.label, styles.group]}>
                {group.title}
              </Text>
              <View style={styles.card}>
                {group.questions.map((item, index) => {
                  const expanded = open === item.q;
                  return (
                    <View key={item.q} style={index > 0 ? styles.divided : undefined}>
                      <Pressable
                        onPress={() => setOpen(expanded ? null : item.q)}
                        accessibilityRole="button"
                        accessibilityState={{ expanded }}
                        accessibilityLabel={item.q}
                        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.mintSelected }]}
                      >
                        <Text style={[t.rowTitle, { color: colors.ink, flex: 1 }]}>{item.q}</Text>
                        {expanded ? (
                          <IconChevronDown size={20} color={colors.inkSoft} />
                        ) : (
                          <IconChevronRight size={20} color={colors.inkSoft} />
                        )}
                      </Pressable>
                      {expanded ? (
                        <View style={styles.answer}>
                          {item.steps.map((step, i) => (
                            <View key={step} style={styles.step}>
                              <View style={styles.stepNumber}>
                                <Text style={[t.label, { color: colors.teal }]}>{i + 1}</Text>
                              </View>
                              <Text style={[t.body, { color: colors.ink, flex: 1 }]}>{step}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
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
  group: {
    color: colors.inkLabel,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    overflow: 'hidden',
  },
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  answer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: radii.small,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
