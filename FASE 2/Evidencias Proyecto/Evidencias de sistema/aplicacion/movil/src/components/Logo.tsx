import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

export function Logo({ size = 72, tile = false }: { size?: number; tile?: boolean }) {
  const ink = colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 108 108" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {tile ? <Rect width={108} height={108} rx={30} fill={colors.teal} /> : null}
      <Circle cx={54} cy={54} r={31} fill={colors.mint} />
      <G transform="translate(9.6 24.6) scale(0.4)">
        <Path d="M62 62Q50 32 60 10Q86 20 94 44Z" fill={colors.teal} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
        <Path
          d="M126 44Q160 32 174 66Q176 94 154 88Q150 64 130 58Z"
          fill={colors.teal}
          stroke={ink}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Ellipse cx={100} cy={78} rx={48} ry={42} fill={colors.surface} stroke={ink} strokeWidth={4} />
        <Ellipse cx={121} cy={71} rx={17} ry={19} fill={colors.mint} />
        <Ellipse cx={100} cy={100} rx={27} ry={17} fill={colors.surface} />
        <Path d="M89 87Q100 81 111 87Q109 98 100 98Q91 98 89 87Z" fill={ink} />
        <Circle cx={80} cy={100} r={1.7} fill={ink} />
        <Circle cx={84} cy={106} r={1.7} fill={ink} />
        <Circle cx={120} cy={100} r={1.7} fill={ink} />
        <Circle cx={116} cy={106} r={1.7} fill={ink} />
        <Ellipse cx={80} cy={72} rx={6} ry={8} fill={ink} />
        <Circle cx={82} cy={69} r={2.2} fill={colors.surface} />
        <Ellipse cx={121} cy={72} rx={6} ry={8} fill={ink} />
        <Circle cx={123} cy={69} r={2.2} fill={colors.surface} />
        <Path d="M100 97V102" fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
        <Path d="M88 103Q100 114 112 103" fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
      </G>
      <G transform="translate(72 74) scale(0.5)">
        <Circle r={15} fill={colors.ball} stroke={ink} strokeWidth={4} />
        <Path d="M-9 -10Q-1 0 -8 11" fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
        <Path d="M9 -10Q1 0 8 11" fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
