import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { passwordRules } from '../services/auth';
import { colors, radii, type as t } from '../theme';
import { IconCheck } from './Icons';

export function PasswordRules({ password }: { password: string }) {
  return (
    <View style={styles.list}>
      {passwordRules(password).map((rule) => (
        <View
          key={rule.label}
          style={styles.row}
          accessible
          accessibilityLabel={`${rule.label}: ${rule.ok ? 'listo' : 'falta'}`}
        >
          <View style={[styles.dot, rule.ok && styles.dotOk]}>
            {rule.ok ? <IconCheck size={12} color={colors.onTeal} strokeWidth={3} /> : null}
          </View>
          <Text style={[t.small, { color: rule.ok ? colors.ink : colors.inkSoft }]}>{rule.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 6,
    marginTop: -8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: radii.small,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOk: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
});
