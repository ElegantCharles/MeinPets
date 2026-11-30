import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import type { InboxScreenProps } from '../navigation/types';
import { InboxItem, loadInbox, markRead } from '../services/inbox';
import { ErrorState, ScreenBody, StateView, TextButton, TopBar } from '../components';
import { colors, formatDateLong, radii, type as t } from '../theme';

export default function InboxScreen({ navigation }: InboxScreenProps) {
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setItems(await loadInbox());
    } catch (err) {
      setLoadError(err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const unread = (items ?? []).filter((item) => !item.read);

  const markAll = async () => {
    await markRead(unread.map((item) => item.id));
    setItems((current) => (current ?? []).map((item) => ({ ...item, read: true })));
  };

  const open = async (item: InboxItem) => {
    await markRead([item.id]);
    navigation.navigate('PetDetail', { petId: item.petId });
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Avisos" onBack={() => navigation.goBack()} />
        {items === null ? (
          loadError ? (
            <View style={{ paddingHorizontal: 20 }}>
              <ErrorState error={loadError} title="No pudimos cargar tus avisos" onRetry={load} />
            </View>
          ) : (
            <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
          )
        ) : items.length === 0 ? (
          <View style={{ paddingHorizontal: 20 }}>
            <StateView
              pose="calendario"
              title="Sin avisos por ahora"
              message="Cuando se acerque un refuerzo, te lo contamos aquí."
              actionLabel="Ver el calendario"
              onAction={() => navigation.navigate('Tabs', { screen: 'Calendar' })}
            />
          </View>
        ) : (
          <ScreenBody>
            <View style={styles.head}>
              <Text style={[t.label, { color: colors.inkLabel, flex: 1 }]}>
                {unread.length === 0 ? 'Todo leído' : unread.length === 1 ? '1 sin leer' : `${unread.length} sin leer`}
              </Text>
              {unread.length > 0 ? <TextButton label="Marcar todo como leído" onPress={markAll} /> : null}
            </View>
            <View style={styles.card}>
              {items.map((item, index) => (
                <Pressable
                  key={item.id}
                  onPress={() => open(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${item.detail}${item.read ? '' : '. Sin leer'}. Ver ficha`}
                  style={({ pressed }) => [styles.row, index > 0 && styles.divided, pressed && { backgroundColor: colors.mintSelected }]}
                >
                  <View style={[styles.dot, { backgroundColor: item.read ? colors.surface : item.overdue ? colors.danger : colors.teal }]} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[item.read ? t.body : t.rowTitle, { color: colors.ink }]}>{item.title}</Text>
                    <Text style={[t.small, { color: colors.inkSoft }]}>
                      {item.detail} · {formatDateLong(item.date)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </ScreenBody>
        )}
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
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: -8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingHorizontal: 16,
  },
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.small,
  },
});
