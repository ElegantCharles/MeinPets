import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { FoodScreenProps } from '../navigation/types';
import {
  FOOD_DAYS_OPTIONS,
  FOOD_DEFAULT_DAYS,
  FOOD_WARNING_DAYS,
  FoodPlan,
  daysLabel,
  daysLeft,
  foodSupported,
  getFoodPlan,
  markFoodBought,
  nextPurchaseIso,
  parseDays,
  setFoodPlan,
  syncFood,
  warningIso,
} from '../services/food';
import { getReminderPermission, requestReminderPermission, ReminderPermission } from '../services/reminders';
import {
  BottomSheet,
  Chip,
  Chispa,
  ErrorBox,
  GhostButton,
  IconBag,
  IconChevronRight,
  OptionList,
  PrimaryButton,
  ScreenBody,
  TextButton,
  TextField,
  TopBar,
  useToast,
} from '../components';
import { addDaysIso, colors, fonts, formatDateLong, parseIso, radii, todayIso, type as t } from '../theme';

const DATE_SHORTCUTS = [
  { label: 'Hoy', ago: 0 },
  { label: 'Ayer', ago: 1 },
];

export default function FoodScreen({ navigation, route }: FoodScreenProps) {
  const { petId, petName } = route.params;
  const toast = useToast();
  const [plan, setPlan] = useState<FoodPlan | null>(null);
  const [ready, setReady] = useState(false);
  const [permission, setPermission] = useState<ReminderPermission>('undetermined');
  const [working, setWorking] = useState(false);
  const [editing, setEditing] = useState<'cada' | 'ultima' | null>(null);
  const [customDays, setCustomDays] = useState<string | null>(null);
  const [otherDate, setOtherDate] = useState(false);
  const [dateDraft, setDateDraft] = useState(todayIso());
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setPlan(await getFoodPlan(petId));
    setPermission(await getReminderPermission());
    setReady(true);
  }, [petId]);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const apply = async (next: FoodPlan | null) => {
    setPlan(next);
    await setFoodPlan(petId, next);
    await syncFood(petId, petName);
  };

  const close = () => {
    setEditing(null);
    setCustomDays(null);
    setError(null);
  };

  const start = async () => {
    setWorking(true);
    let granted = permission === 'granted';
    if (permission === 'undetermined') {
      const result = await requestReminderPermission();
      setPermission(result);
      granted = result === 'granted';
    }
    await apply({ everyDays: FOOD_DEFAULT_DAYS, lastIso: todayIso() });
    setWorking(false);
    if (!granted) toast.show('Activa los avisos para que te llegue el recordatorio');
  };

  const bought = async () => {
    setWorking(true);
    setPlan(await markFoodBought(petId, petName));
    setWorking(false);
    toast.show('Anotado. Te avisamos cuando se vaya acabando.');
  };

  const chooseDays = async (days: number) => {
    close();
    await apply({ everyDays: days, lastIso: plan?.lastIso ?? todayIso() });
  };

  const chooseDate = async (iso: string) => {
    if (!parseIso(iso) || iso > todayIso()) {
      setError('Revisa la fecha: escríbela como AAAA-MM-DD y que no sea futura.');
      return;
    }
    close();
    await apply({ everyDays: plan?.everyDays ?? FOOD_DEFAULT_DAYS, lastIso: iso });
  };

  const goToShops = () => navigation.navigate('Tabs', { screen: 'Map', params: { categoria: 'pet_shop' } });

  const frame = (footer: React.ReactNode, children: React.ReactNode) => (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Compra de comida" onBack={() => navigation.goBack()} />
        <ScreenBody footer={footer}>{children}</ScreenBody>
      </View>
    </View>
  );

  if (!foodSupported) {
    return frame(
      undefined,
      <View style={styles.center}>
        <Chispa pose="tranquila" size={150} />
        <Text style={[t.cardTitle, styles.centerText]}>Los avisos llegan al teléfono</Text>
        <Text style={[t.body, styles.centerSoft]}>
          Instala MeinPets en tu Android para que te avisemos antes de que se acabe la comida.
        </Text>
      </View>
    );
  }

  if (!ready) {
    return frame(undefined, <ActivityIndicator color={colors.teal} accessibilityLabel="Cargando…" />);
  }

  if (!plan) {
    return frame(
      <>
        <PrimaryButton label="Sí, avísame" onPress={start} loading={working} />
        <TextButton label="Ahora no" onPress={() => navigation.goBack()} style={{ alignSelf: 'center' }} />
      </>,
      <View style={styles.center}>
        <Chispa pose="tranquila" size={160} />
        <Text accessibilityRole="header" style={[t.screenTitle, styles.centerText]}>
          ¿Te avisamos antes de que se acabe?
        </Text>
        <Text style={[t.body, styles.centerSoft]}>
          Tú nos dices cada cuántos días compras la comida de {petName} y te avisamos unos días antes, con las
          tiendas más cercanas a mano.
        </Text>
      </View>
    );
  }

  const faltan = daysLeft(plan);
  const toca = faltan !== null && faltan <= 0;
  const aviso = warningIso(plan);
  const avisoPasado = aviso <= todayIso();

  return (
    <>
      {frame(
        <>
          <PrimaryButton
            label="Ya compré comida"
            onPress={bought}
            loading={working}
            icon={<IconBag size={20} color={colors.onTeal} />}
          />
          <TextButton
            label="No recordarme esto"
            color={colors.inkSoft}
            onPress={() => apply(null)}
            style={{ alignSelf: 'center' }}
          />
        </>,
        <>
          {permission === 'denied' ? (
            <View style={styles.warning}>
              <Text style={[t.rowTitle, { color: colors.ink }]}>Los avisos están apagados</Text>
              <Text style={[t.small, { color: colors.inkSoft }]}>
                Actívalos en los ajustes del teléfono para que este recordatorio llegue.
              </Text>
              <GhostButton label="Abrir ajustes" onPress={() => Linking.openSettings()} style={{ marginTop: 8 }} />
            </View>
          ) : null}

          <View style={styles.notice}>
            <Text style={[t.cardTitle, { color: colors.ink }]}>
              {toca ? 'Ya toca comprar comida' : `Te alcanza hasta el ${formatDateLong(nextPurchaseIso(plan))}`}
            </Text>
            <Text style={[t.body, { color: colors.inkSoft }]}>
              {toca
                ? `Según lo que nos contaste, la comida de ${petName} ya se está acabando.`
                : avisoPasado
                  ? 'Te avisaremos muy pronto.'
                  : `Te avisamos el ${formatDateLong(aviso)}, ${FOOD_WARNING_DAYS} días antes.`}
            </Text>
            <GhostButton label="Ver tiendas cerca" onPress={goToShops} />
          </View>

          <View style={styles.card}>
            <Pressable
              onPress={() => setEditing('cada')}
              accessibilityRole="button"
              accessibilityLabel={`Cada cuánto compras: ${daysLabel(plan.everyDays).toLowerCase()}. Toca para cambiarlo`}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.mintSelected }]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[t.rowTitle, { color: colors.ink }]}>Cada cuánto compras</Text>
                <Text style={[t.small, { color: colors.teal, fontFamily: fonts.textMedium }]}>
                  {daysLabel(plan.everyDays)}
                </Text>
              </View>
              <IconChevronRight size={20} color={colors.inkSoft} />
            </Pressable>
            <Pressable
              onPress={() => {
                setDateDraft(plan.lastIso);
                setOtherDate(plan.lastIso !== todayIso() && plan.lastIso !== addDaysIso(todayIso(), -1));
                setEditing('ultima');
              }}
              accessibilityRole="button"
              accessibilityLabel={`Última compra: ${formatDateLong(plan.lastIso)}. Toca para cambiarlo`}
              style={({ pressed }) => [
                styles.row,
                styles.divided,
                pressed && { backgroundColor: colors.mintSelected },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[t.rowTitle, { color: colors.ink }]}>Última compra</Text>
                <Text style={[t.small, { color: colors.inkSoft }]}>{formatDateLong(plan.lastIso)}</Text>
              </View>
              <IconChevronRight size={20} color={colors.inkSoft} />
            </Pressable>
          </View>

          <Text style={[t.small, { color: colors.inkSoft }]}>
            Es solo un recordatorio de compra: cuánto y qué alimento le toca a {petName} lo indica su
            veterinario.
          </Text>
        </>
      )}

      <BottomSheet
        visible={editing !== null}
        onClose={close}
        title={editing === 'cada' ? 'Cada cuánto compras' : 'Última compra'}
      >
        {editing === 'cada' ? (
          customDays !== null ? (
            <View style={{ gap: 12 }}>
              {error ? <ErrorBox message={error} /> : null}
              <TextField
                label="Cada cuántos días"
                placeholder="Ej. 25"
                keyboardType="number-pad"
                value={customDays}
                onChangeText={setCustomDays}
              />
              <PrimaryButton
                label="Guardar"
                onPress={() => {
                  const days = parseDays(customDays);
                  if (days === null) {
                    setError('Escribe un número de días entre 3 y 120.');
                    return;
                  }
                  chooseDays(days);
                }}
              />
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <Text style={[t.body, { color: colors.inkSoft }]}>
                Cuánto te dura el saco o las latas que compras siempre.
              </Text>
              <OptionList
                label="Cada cuántos días compras"
                options={[
                  ...FOOD_DAYS_OPTIONS.map((days) => ({
                    key: String(days),
                    label: daysLabel(days),
                    detail: days === FOOD_DEFAULT_DAYS ? 'Lo más común' : undefined,
                  })),
                  { key: 'propio', label: 'Otra cantidad de días', detail: 'Tú escribes cuántos' },
                ]}
                selected={
                  FOOD_DAYS_OPTIONS.includes(plan.everyDays) ? String(plan.everyDays) : 'propio'
                }
                onSelect={(key) => {
                  if (key === 'propio') {
                    setError(null);
                    setCustomDays(String(plan.everyDays));
                    return;
                  }
                  chooseDays(Number(key));
                }}
              />
            </View>
          )
        ) : editing === 'ultima' ? (
          <View style={{ gap: 12 }}>
            {error ? <ErrorBox message={error} /> : null}
            <Text style={[t.body, { color: colors.inkSoft }]}>¿Cuándo compraste la última vez?</Text>
            <View style={styles.chips}>
              {DATE_SHORTCUTS.map((item) => (
                <Chip
                  key={item.label}
                  label={item.label}
                  selected={!otherDate && dateDraft === addDaysIso(todayIso(), -item.ago)}
                  onPress={() => {
                    setOtherDate(false);
                    setDateDraft(addDaysIso(todayIso(), -item.ago));
                  }}
                />
              ))}
              <Chip label="Otra fecha" selected={otherDate} onPress={() => setOtherDate(true)} />
            </View>
            {otherDate ? (
              <TextField
                label="Fecha (AAAA-MM-DD)"
                value={dateDraft}
                onChangeText={setDateDraft}
                autoCapitalize="none"
              />
            ) : null}
            <PrimaryButton label="Guardar" onPress={() => chooseDate(dateDraft)} />
          </View>
        ) : null}
      </BottomSheet>
    </>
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
  center: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 24,
  },
  centerText: {
    color: colors.ink,
    textAlign: 'center',
  },
  centerSoft: {
    color: colors.inkSoft,
    textAlign: 'center',
  },
  warning: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 16,
    gap: 4,
    alignItems: 'flex-start',
  },
  notice: {
    backgroundColor: colors.mint,
    borderRadius: radii.card,
    padding: 20,
    gap: 10,
    alignItems: 'flex-start',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    overflow: 'hidden',
  },
  row: {
    minHeight: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
