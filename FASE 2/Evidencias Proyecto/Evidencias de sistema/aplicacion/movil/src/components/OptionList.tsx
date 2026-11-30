import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, type as t } from '../theme';
import { IconCheck } from './Icons';

export function OptionList<K extends string>({
  options,
  selected,
  onSelect,
  label,
}: {
  options: { key: K; label: string; detail?: string }[];
  selected: K | null;
  onSelect: (key: K) => void;
  label: string;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.card}>
      {options.map((option, index) => {
        const on = option.key === selected;
        return (
          <Pressable
            key={option.key}
            onPress={() => onSelect(option.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={option.label}
            style={({ pressed }) => [
              styles.row,
              index > 0 && styles.divided,
              (on || pressed) && { backgroundColor: colors.mintSelected },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[t.rowTitle, { color: colors.ink }]}>{option.label}</Text>
              {option.detail ? <Text style={[t.small, { color: colors.inkSoft }]}>{option.detail}</Text> : null}
            </View>
            <View style={[styles.mark, on && styles.markOn]}>
              {on ? <IconCheck size={14} color={colors.onTeal} strokeWidth={3} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    overflow: 'hidden',
  },
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  mark: {
    width: 24,
    height: 24,
    borderRadius: radii.small,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markOn: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
});
