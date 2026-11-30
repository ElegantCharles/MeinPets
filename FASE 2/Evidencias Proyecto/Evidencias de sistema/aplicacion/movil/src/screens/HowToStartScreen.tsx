import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { CommonActions } from '@react-navigation/native';
import type { HowToStartScreenProps } from '../navigation/types';
import { markHowToStartSeen, setDemoMode } from '../services/onboarding';
import { startTour } from '../services/tour';
import { Chispa, IconChevronRight, IconPaw, IconPlus, ScreenBody, TopBar } from '../components';
import { colors, radii, type as t } from '../theme';

function Option({
  icon,
  title,
  detail,
  onPress,
  strong,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  onPress: () => void;
  strong?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => [styles.option, strong && styles.optionStrong, pressed && { opacity: 0.88 }]}
    >
      <View style={[styles.optionIcon, strong && { backgroundColor: colors.onTealGlass }]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[t.rowTitle, { color: strong ? colors.onTeal : colors.ink }]}>{title}</Text>
        <Text style={[t.small, { color: strong ? colors.onTealSoft : colors.inkSoft }]}>{detail}</Text>
      </View>
      <IconChevronRight size={20} color={strong ? colors.onTeal : colors.inkSoft} />
    </Pressable>
  );
}

export default function HowToStartScreen({ navigation }: HowToStartScreenProps) {
  const addMine = async () => {
    await markHowToStartSeen();
    await setDemoMode(false);
    navigation.dispatch(CommonActions.reset({ index: 1, routes: [{ name: 'Tabs' }, { name: 'PetForm' }] }));
  };

  const tryDemo = async () => {
    await markHowToStartSeen();
    await setDemoMode(true);
    startTour();
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Tabs' }] }));
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar />
        <ScreenBody>
          <View style={styles.hello}>
            <Chispa pose="tranquila" size={150} />
            <Text accessibilityRole="header" style={[t.screenTitle, styles.center]}>
              ¿Cómo quieres empezar?
            </Text>
            <Text style={[t.body, styles.soft]}>Hola, soy Chispa. Elige por dónde partimos.</Text>
          </View>
          <Option
            strong
            icon={<IconPlus size={22} color={colors.onTeal} />}
            title="Agregar mi mascota"
            detail="Toma un minuto"
            onPress={addMine}
          />
          <Option
            icon={<IconPaw size={22} color={colors.teal} />}
            title="Explorar con una mascota de ejemplo"
            detail="Mira cómo funciona antes de empezar"
            onPress={tryDemo}
          />
          <Text style={[t.small, styles.soft]}>Puedes ver la bienvenida otra vez desde Cuenta.</Text>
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
  hello: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  center: {
    color: colors.ink,
    textAlign: 'center',
  },
  soft: {
    color: colors.inkSoft,
    textAlign: 'center',
  },
  option: {
    minHeight: 76,
    borderRadius: radii.row,
    backgroundColor: colors.surface,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  optionStrong: {
    backgroundColor: colors.teal,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.item,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
