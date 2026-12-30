import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Line icons (24×24), drawn here to keep one consistent style.
const PATHS = {
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  camera: (
    <>
      <Path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </>
  ),
  closet: <Path d="M12 9V7.8a2 2 0 1 0-2-2M12 9l9 7.2c.8.7.4 1.8-.7 1.8H3.7c-1.1 0-1.5-1.1-.7-1.8z" />,
  compose: <Path d="M8 4h8a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM3.5 7v10M20.5 7v10" />,
  heart: <Path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
  image: (
    <>
      <Rect x={4} y={5} width={16} height={14} rx={1} />
      <Circle cx={9} cy={10} r={1.5} />
      <Path d="M4 17l5-5 4 4 2.5-2.5L20 17" />
    </>
  ),
  mirror: <Path d="M12 3c3.6 0 5.5 3 5.5 7s-1.9 7-5.5 7-5.5-3-5.5-7 1.9-7 5.5-7zM12 17v4M8.5 21h7" />,
  spark: <Path d="M12 4v4M12 16v4M4 12h4M16 12h4M7 7l2 2M15 15l2 2M17 7l-2 2M9 15l-2 2" />,
  arrow: <Path d="M5 12h14M13 6l6 6-6 6" />,
  settings: (
    <>
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <Circle cx={16} cy={7} r={2} />
      <Circle cx={10} cy={17} r={2} />
    </>
  ),
  back: <Path d="M14.5 5.5L8 12l6.5 6.5" />,
  down: <Path d="M6 9.5l6 6 6-6" />,
  plus: <Path d="M12 5v14M5 12h14" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </Svg>
  );
}
