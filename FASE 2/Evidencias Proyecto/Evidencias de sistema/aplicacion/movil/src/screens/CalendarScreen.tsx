import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { CalendarScreenProps } from '../navigation/types';
import { CalendarEventItem, fetchCalendar } from '../services/treatments';
import { useOnReconnect } from '../services/network';
import { markVisited } from '../services/tour';
import {
  Banner,
  CategoryIcon,
  Chip,
  MONTHS,
  MonthCalendar,
  monthTitle,
  ErrorState,
  IconCalendar,
  Skeleton,
  SkeletonGroup,
  SkeletonList,
  StateView,
  StatusPill,
  TextButton,
  TopBar,
  TourTip,
} from '../components';
import {
  StatusKey,
  colors,
  parseIso,
  fonts,
  formatDateLong,
  radii,
  status as statusColors,
  type as t,
} from '../theme';

type Filter = 'all' | 'vencido' | 'proximo' | 'al_dia';
type CalendarView = 'mes' | 'lista';

const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function dayTitle(iso: string): string {
  const date = parseIso(iso);
  if (!date) return iso;
  return `${WEEKDAY_NAMES[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
}

function toKey(estado: string): StatusKey {
  return estado === 'vencido' || estado === 'proximo' || estado === 'al_dia' ? estado : 'sin_fecha';
}

function eventLabel(ev: CalendarEventItem): string {
  const key = toKey(ev.estado);
  if (key === 'vencido') return `Vencido hace ${Math.abs(ev.dias_restantes)} d`;
  if (key === 'proximo') return ev.dias_restantes === 0 ? 'Vence hoy' : `En ${ev.dias_restantes} d`;
  return 'Al día';
}

export default function CalendarScreen({ navigation }: CalendarScreenProps) {
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [view, setView] = useState<CalendarView>('mes');
  const today = new Date();
  const [shown, setShown] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await fetchCalendar();
      setEvents(list);
    } catch (error) {
      setLoadError(error ?? new Error('No se pudo cargar el calendario.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalendar();
    const unsubscribe = navigation.addListener('focus', () => {
      loadCalendar();
      markVisited('calendario');
    });
    return unsubscribe;
  }, [navigation, loadCalendar]);

  useOnReconnect(loadCalendar);

  const showSkeleton = loading && events.length === 0 && !loadError;
  const showError = Boolean(loadError) && events.length === 0;
  const showEmpty = !loading && !loadError && events.length === 0;

  const countVencidos = events.filter((e) => e.estado === 'vencido').length;
  const countProximos = events.filter((e) => e.estado === 'proximo').length;
  const countAlDia = events.filter((e) => e.estado === 'al_dia').length;

  const filteredEvents =
    statusFilter === 'all' ? events : events.filter((e) => e.estado === statusFilter);

  const byDay = useMemo(() => {
    const map: Record<string, CalendarEventItem[]> = {};
    for (const ev of events) {
      const iso = ev.fecha_proximo_refuerzo.slice(0, 10);
      (map[iso] ??= []).push(ev);
    }
    return map;
  }, [events]);

  const dots = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const [iso, list] of Object.entries(byDay)) {
      map[iso] = list.map((ev) => statusColors[toKey(ev.estado)].fg);
    }
    return map;
  }, [byDay]);

  const monthPrefix = `${shown.year}-${String(shown.month + 1).padStart(2, '0')}`;
  const monthEvents = events.filter((ev) => ev.fecha_proximo_refuerzo.startsWith(monthPrefix));
  const dayEvents = selectedDay ? byDay[selectedDay] ?? [] : [];
  const nextEvent = useMemo(() => {
    const now = new Date().toISOString().slice(0, 10);
    return [...events]
      .filter((ev) => ev.fecha_proximo_refuerzo.slice(0, 10) >= now)
      .sort((a, b) => (a.fecha_proximo_refuerzo < b.fecha_proximo_refuerzo ? -1 : 1))[0];
  }, [events]);

  const goToNext = () => {
    if (!nextEvent) return;
    const date = parseIso(nextEvent.fecha_proximo_refuerzo.slice(0, 10));
    if (!date) return;
    setShown({ year: date.getFullYear(), month: date.getMonth() });
    setSelectedDay(nextEvent.fecha_proximo_refuerzo.slice(0, 10));
  };

  const renderRows = (list: CalendarEventItem[]) => (
    <View style={styles.listCard}>
      {list.map((ev, index) => {
        const key = toKey(ev.estado);
        const label = eventLabel(ev);
        return (
          <Pressable
            key={ev.id}
            onPress={() => navigation.navigate('PetDetail', { petId: ev.mascota_id })}
            accessibilityRole="button"
            accessibilityLabel={`${ev.tratamiento_nombre} de ${ev.mascota_nombre}, refuerzo ${formatDateLong(ev.fecha_proximo_refuerzo)}, ${label}. Ver ficha`}
            style={({ pressed }) => [
              styles.eventRow,
              index > 0 && styles.eventDivider,
              pressed && { backgroundColor: colors.mintSelected },
            ]}
          >
            <CategoryIcon categoria={ev.tratamiento_categoria} size={40} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={[t.rowTitle, { color: colors.ink }]}>
                {ev.tratamiento_nombre}
              </Text>
              <Text numberOfLines={1} style={[t.small, { color: colors.inkSoft }]}>
                {ev.mascota_nombre} · {formatDateLong(ev.fecha_proximo_refuerzo)}
              </Text>
            </View>
            <StatusPill status={key} label={label} />
          </Pressable>
        );
      })}
    </View>
  );

  const summary: { key: Exclude<Filter, 'all'>; label: string; count: number }[] = [
    { key: 'vencido', label: 'Vencidos', count: countVencidos },
    { key: 'proximo', label: 'Próximos', count: countProximos },
    { key: 'al_dia', label: 'Al día', count: countAlDia },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title="Calendario" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {loadError && events.length > 0 ? (
            <Banner message="No pudimos actualizar el calendario." actionLabel="Reintentar" onAction={loadCalendar} />
          ) : null}

          {showSkeleton ? (
            <>
              <SkeletonGroup label="Cargando el calendario" style={styles.summaryRow}>
                {[0, 1, 2].map((index) => (
                  <Skeleton key={index} height={76} radius={radii.tile} style={{ flex: 1 }} />
                ))}
              </SkeletonGroup>
              <SkeletonList rows={4} label="Cargando refuerzos" boxed />
            </>
          ) : showError ? (
            <ErrorState
              error={loadError}
              title="No pudimos cargar el calendario"
              onRetry={loadCalendar}
              style={styles.stateTop}
            />
          ) : showEmpty ? (
            <StateView
              pose="calendario"
              title="Aún no hay refuerzos"
              message="Cuando registres una dosis, su próximo refuerzo aparecerá aquí."
              style={styles.stateTop}
            />
          ) : (
            <>
          <View style={styles.viewRow}>
            <Chip label="Mes" selected={view === 'mes'} onPress={() => setView('mes')} />
            <Chip label="Lista" selected={view === 'lista'} onPress={() => setView('lista')} />
          </View>
          {view === 'mes' ? (
            <>
              <MonthCalendar
                year={shown.year}
                month={shown.month}
                selected={selectedDay}
                dots={dots}
                onSelect={(iso) => setSelectedDay(iso === selectedDay ? null : iso)}
                onChangeMonth={(year, month) => {
                  setShown({ year, month });
                  setSelectedDay(null);
                }}
              />
              <View style={styles.legend}>
                {summary.map((s) => (
                  <View key={s.key} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: statusColors[s.key].fg }]} />
                    <Text style={[t.small, { color: colors.inkSoft }]}>{s.label}</Text>
                  </View>
                ))}
              </View>
              {selectedDay ? (
                <>
                  <Text accessibilityRole="header" style={[t.cardTitle, { color: colors.ink }]}>
                    {dayTitle(selectedDay)}
                  </Text>
                  {dayEvents.length > 0 ? (
                    renderRows(dayEvents)
                  ) : (
                    <Text style={[t.body, { color: colors.inkSoft }]}>Este día no hay refuerzos.</Text>
                  )}
                </>
              ) : monthEvents.length > 0 ? (
                <Text style={[t.body, { color: colors.inkSoft }]}>
                  {monthEvents.length === 1 ? '1 refuerzo' : `${monthEvents.length} refuerzos`} en {MONTHS[shown.month]}.
                  Toca un día marcado para verlos.
                </Text>
              ) : (
                <View style={styles.emptyBox}>
                  <Text style={[t.cardTitle, { color: colors.ink, textAlign: 'center' }]}>
                    {monthTitle(shown.year, shown.month).split(' ')[0]} está libre
                  </Text>
                  <Text style={[t.small, { color: colors.inkSoft, textAlign: 'center' }]}>
                    No hay refuerzos este mes.
                  </Text>
                  {nextEvent ? <TextButton label="Ir al próximo refuerzo" onPress={goToNext} /> : null}
                </View>
              )}
            </>
          ) : (
            <>
          <View style={styles.summaryRow}>
            {summary.map((s) => {
              const c = statusColors[s.key];
              const active = statusFilter === s.key;
              return (
                <Pressable
                  key={s.key}
                  onPress={() => setStatusFilter(active ? 'all' : s.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.label}: ${s.count}. ${active ? 'Quitar filtro' : 'Filtrar'}`}
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.summaryTile,
                    { backgroundColor: c.bg, borderColor: active ? colors.ink : 'transparent' },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: c.fg }}>
                    {s.count}
                  </Text>
                  <Text style={{ fontFamily: fonts.textSemi, fontSize: 13, color: c.fg }}>{s.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {statusFilter !== 'all' ? (
            <TextButton
              label={`Mostrar todos (${events.length})`}
              onPress={() => setStatusFilter('all')}
              style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: -8 }}
            />
          ) : null}

          {filteredEvents.length === 0 ? (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIcon}>
                <IconCalendar size={26} color={colors.teal} />
              </View>
              <Text style={[t.cardTitle, { color: colors.ink, textAlign: 'center' }]}>
                Nada con este estado
              </Text>
              <Text style={[t.small, { color: colors.inkSoft, textAlign: 'center' }]}>
                Quita el filtro para ver el resto de tus recordatorios.
              </Text>
            </View>
          ) : (
            renderRows(filteredEvents)
          )}
            </>
          )}
            </>
          )}
        </ScrollView>
      </View>
      <TourTip tab="Calendar" />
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
  },
  viewRow: {
    flexDirection: 'row',
    gap: 8,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: -4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: radii.small,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stateTop: {
    paddingTop: 24,
  },
  summaryTile: {
    flex: 1,
    minHeight: 76,
    borderRadius: radii.tile,
    borderWidth: 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    gap: 2,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  eventRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderRadius: 14,
  },
  eventDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
