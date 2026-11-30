import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, todayIso, type as t } from '../theme';
import { IconBack, IconChevronRight } from './Icons';
import { IconButton } from './Primitives';

export const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function isoOf(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function monthTitle(year: number, month: number): string {
  const name = MONTHS[month];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
}

export function MonthCalendar({
  year,
  month,
  selected,
  dots,
  onSelect,
  onChangeMonth,
  maxIso,
}: {
  year: number;
  month: number;
  selected: string | null;
  dots?: Record<string, string[]>;
  onSelect: (iso: string) => void;
  onChangeMonth: (year: number, month: number) => void;
  maxIso?: string;
}) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const today = todayIso();
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const move = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    onChangeMonth(next.getFullYear(), next.getMonth());
  };
  const nextDisabled = maxIso !== undefined && isoOf(year, month, 1).slice(0, 7) >= maxIso.slice(0, 7);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <IconButton label="Mes anterior" onPress={() => move(-1)}>
          <IconBack color={colors.ink} />
        </IconButton>
        <Text accessibilityRole="header" style={[t.cardTitle, { color: colors.ink, flex: 1, textAlign: 'center' }]}>
          {monthTitle(year, month)}
        </Text>
        <IconButton label="Mes siguiente" onPress={() => (nextDisabled ? undefined : move(1))}>
          <IconChevronRight color={nextDisabled ? colors.line : colors.ink} />
        </IconButton>
      </View>
      <View style={styles.row}>
        {WEEKDAYS.map((day, index) => (
          <Text key={`${day}${index}`} style={[t.tiny, styles.weekday]}>
            {day}
          </Text>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.row}>
          {week.map((day, d) => {
            if (day === null) return <View key={`e${d}`} style={styles.cell} />;
            const iso = isoOf(year, month, day);
            const marks = dots?.[iso] ?? [];
            const isSelected = selected === iso;
            const disabled = maxIso !== undefined && iso > maxIso;
            return (
              <Pressable
                key={iso}
                onPress={() => onSelect(iso)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`${iso === today ? 'Hoy, ' : ''}${day} de ${MONTHS[month]}${marks.length ? `, ${marks.length} refuerzo${marks.length > 1 ? 's' : ''}` : ''}`}
                accessibilityState={{ selected: isSelected, disabled }}
                style={({ pressed }) => [styles.cell, pressed && !disabled && { opacity: 0.7 }]}
              >
                <View style={[styles.day, iso === today && styles.dayToday, isSelected && styles.daySelected]}>
                  <Text
                    style={[
                      t.label,
                      { color: disabled ? colors.line : isSelected ? colors.onTeal : colors.ink },
                    ]}
                  >
                    {day}
                  </Text>
                </View>
                <View style={styles.dots}>
                  {marks.slice(0, 3).map((color, i) => (
                    <View key={i} style={[styles.dot, { backgroundColor: color }]} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 12,
    gap: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: colors.inkSoft,
    paddingVertical: 4,
  },
  cell: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 34,
    height: 34,
    borderRadius: radii.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: colors.teal,
  },
  daySelected: {
    backgroundColor: colors.teal,
  },
  dots: {
    flexDirection: 'row',
    gap: 2,
    height: 6,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: radii.small,
  },
});
