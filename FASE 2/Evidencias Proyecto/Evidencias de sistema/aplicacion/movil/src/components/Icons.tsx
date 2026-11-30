import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

type IconProps = { size?: number; color?: string; strokeWidth?: number };

function Base({
  size = 22,
  color = colors.ink,
  strokeWidth = 2,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

export const IconBack = (p: IconProps) => (
  <Base {...p}>
    <Path d="M15 5l-7 7 7 7" />
  </Base>
);

export const IconChevronRight = (p: IconProps) => (
  <Base {...p}>
    <Path d="M9 5l7 7-7 7" />
  </Base>
);

export const IconChevronDown = (p: IconProps) => (
  <Base {...p}>
    <Path d="M6 9l6 6 6-6" />
  </Base>
);

export const IconClose = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Path d="M6 6l12 12M18 6L6 18" />
  </Base>
);

export const IconPlus = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Path d="M12 5v14M5 12h14" />
  </Base>
);

export const IconCheck = (p: IconProps) => (
  <Base strokeWidth={2.6} {...p}>
    <Path d="M5 12.5l4.5 4.5L19 7.5" />
  </Base>
);

export const IconMore = ({ size = 22, color = colors.ink }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Circle cx="5" cy="12" r="1.8" />
    <Circle cx="12" cy="12" r="1.8" />
    <Circle cx="19" cy="12" r="1.8" />
  </Svg>
);

export const IconCalendar = (p: IconProps) => (
  <Base strokeWidth={1.9} {...p}>
    <Rect x="3.5" y="5" width="17" height="15" rx="3" />
    <Path d="M3.5 10h17M8 3v4M16 3v4" />
  </Base>
);

export const IconPaw = ({ size = 22, color = colors.ink }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Circle cx="6" cy="10" r="2" />
    <Circle cx="10" cy="5.5" r="2" />
    <Circle cx="16" cy="5.5" r="2" />
    <Circle cx="20" cy="10" r="2" />
    <Path d="M12 11c-3 0-6 3.5-6 6 0 2 1.7 2.8 3.2 2.5 1-.2 1.8-.5 2.8-.5s1.8.3 2.8.5c1.5.3 3.2-.5 3.2-2.5 0-2.5-3-6-6-6z" />
  </Svg>
);

export const IconUser = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Circle cx="12" cy="8" r="3.6" />
    <Path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
  </Base>
);

export const IconLogout = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10M15 8l4 4-4 4M19 12H9" />
  </Base>
);

export const IconMapPin = (p: IconProps) => (
  <Base strokeWidth={1.9} {...p}>
    <Path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <Circle cx="12" cy="9.5" r="2.5" />
  </Base>
);

// Jeringa: vacuna
export const IconSyringe = (p: IconProps) => (
  <Base strokeWidth={1.8} {...p}>
    <Path d="M18 2l4 4M17 7l3-3M19 9l-8.5 8.5-4-4L15 5M6.5 13.5L3 17l4 4 3.5-3.5M9 11l4 4" />
  </Base>
);

// Insecto: desparasitante externo
export const IconBug = (p: IconProps) => (
  <Base strokeWidth={1.8} {...p}>
    <Ellipse cx="12" cy="13.5" rx="5" ry="6.5" />
    <Path d="M12 7v13M7 12H3M7 16H4M17 12h4M17 16h3M9 4l2 3M15 4l-2 3" />
  </Base>
);

// Cápsula: desparasitante interno
export const IconPill = (p: IconProps) => (
  <Base strokeWidth={1.8} {...p}>
    <Rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)" />
    <Path d="M9.2 15.2l5.6-6.4" />
  </Base>
);

export const IconGrid = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
  </Base>
);

export const IconClock = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M12 7.5V12l3 2" />
  </Base>
);

export const IconBook = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V19.5" />
  </Base>
);

export const IconBell = (p: IconProps) => (
  <Base {...p}>
    <Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15L6 16.5zM10 20.5a2 2 0 0 0 4 0" />
  </Base>
);

export const IconHelp = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M9.6 9.5a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.1-2.4 3.5M12 17v.1" />
  </Base>
);

export const IconMail = (p: IconProps) => (
  <Base {...p}>
    <Rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
    <Path d="M4.5 7.5l7.5 6 7.5-6" />
  </Base>
);

export const IconInfo = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M12 11v5.5M12 7.8v.1" />
  </Base>
);

export const IconChat = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17.5H5A1.5 1.5 0 0 1 3.5 16V7A1.5 1.5 0 0 1 5 5.5z" />
  </Base>
);

export const IconSlides = (p: IconProps) => (
  <Base {...p}>
    <Rect x="4" y="4.5" width="16" height="15" rx="2.5" />
    <Path d="M10 9.5l4.5 2.5-4.5 2.5v-5z" />
  </Base>
);

export const IconBookmark = ({ size = 22, color = colors.ink, filled }: IconProps & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'} stroke={color} strokeWidth={2} strokeLinejoin="round">
    <Path d="M6.5 4h11v16.5L12 16.5l-5.5 4V4z" />
  </Svg>
);

export const IconLock = (p: IconProps) => (
  <Base {...p}>
    <Rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <Path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14.5v2.5" />
  </Base>
);

export const IconTrash = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />
  </Base>
);

export const IconDoc = (p: IconProps) => (
  <Base {...p}>
    <Path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5z" />
    <Path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5" />
  </Base>
);

export const IconShield = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 3.5l7 2.5v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6l7-2.5z" />
    <Path d="M9 12l2.2 2.2L15.5 10" />
  </Base>
);

export const IconFlask = (p: IconProps) => (
  <Base {...p}>
    <Path d="M9.5 3.5h5M10.5 3.5v5.5L5.2 18.2A1.6 1.6 0 0 0 6.6 20.5h10.8a1.6 1.6 0 0 0 1.4-2.3L13.5 9V3.5" />
    <Path d="M7.6 14.5h8.8" />
  </Base>
);

export const IconScissors = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="6.5" cy="17.5" r="2.8" />
    <Circle cx="17.5" cy="17.5" r="2.8" />
    <Path d="M8.6 15.6L18 4M15.4 15.6L6 4" />
  </Base>
);

export const IconBag = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 8h14l-1 12H6L5 8z" />
    <Path d="M9 8V7a3 3 0 0 1 6 0v1" />
  </Base>
);

export const IconNavigation = ({ size = 22, color = colors.ink }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 11l18-8-8 18-2-8-8-2z" />
  </Svg>
);

export const IconPhone = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </Base>
);

export const IconLocate = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="3.2" />
    <Circle cx="12" cy="12" r="7.2" />
    <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </Base>
);

export const IconCross = (p: IconProps) => (
  <Base strokeWidth={2.6} {...p}>
    <Path d="M12 5.5v13M5.5 12h13" />
  </Base>
);

export const IconWifiOff = (p: IconProps) => (
  <Base {...p}>
    <Path d="M3 3l18 18M5 12.5a10 10 0 0 1 3.4-2.2M19 12.5a10 10 0 0 0-5.2-2.9M8.5 16a5 5 0 0 1 4.6-1.4M12 19.4v.1" />
  </Base>
);

export const IconRefresh = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5" />
  </Base>
);

export const IconSearch = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Circle cx="11" cy="11" r="6.5" />
    <Path d="M16 16l4.5 4.5" />
  </Base>
);

export const IconFilter = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Path d="M4 5h16l-6 7.5V19l-4 2v-8.5L4 5z" />
  </Base>
);

export const IconAlert = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="M12 7.5v5.5M12 16.4v.1" />
  </Base>
);

export const IconList = (p: IconProps) => (
  <Base strokeWidth={2.2} {...p}>
    <Path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
  </Base>
);
