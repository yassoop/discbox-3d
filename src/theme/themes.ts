export type CaseStyle = 'xbox360' | 'jewel' | 'vinyl';
export type PlayerStyle = 'xbox_cd' | 'turntable';
export type RoomScene = 'studio' | 'lofi_desk' | 'retro_2006';
export type ColorMode = 'light' | 'dark';
export type BackdropTheme = 'nxe' | 'sunset' | 'ocean' | 'gold' | 'neon';

export interface ScenePalette {
  bg: string;
  fog: string;
  floor: string;
  floorMirror: number;
  ribbon: string;
  horizonArc: string;
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyLightColor: string;
  keyLightIntensity: number;
  rimLightColor: string;
  backGlowColor: string;
  deckBody: string;
  deckTrim: string;
  deckWell: string;
  accent: string;
  accentBright: string;
  accentDark: string;
  lightformerTintA: string;
  lightformerTintB: string;
}

export interface BackdropOption {
  id: BackdropTheme;
  label: string;
  swatchLight: string;
  swatchDark: string;
}

export const BACKDROP_OPTIONS: BackdropOption[] = [
  {
    id: 'nxe',
    label: 'Lime Studio',
    swatchLight: 'linear-gradient(135deg, #f0f6fa, #7de31e)',
    swatchDark: 'linear-gradient(135deg, #0d1612, #6ee016)',
  },
  {
    id: 'sunset',
    label: 'Vapor Sunset',
    swatchLight: 'linear-gradient(135deg, #ffe5d9, #f43f5e)',
    swatchDark: 'linear-gradient(135deg, #1b0d1f, #fb7185)',
  },
  {
    id: 'ocean',
    label: 'Arctic Chrome',
    swatchLight: 'linear-gradient(135deg, #e0f2fe, #0284c7)',
    swatchDark: 'linear-gradient(135deg, #081826, #38bdf8)',
  },
  {
    id: 'gold',
    label: 'Vinyl Lounge',
    swatchLight: 'linear-gradient(135deg, #fef3c7, #d97706)',
    swatchDark: 'linear-gradient(135deg, #1c1712, #f59e0b)',
  },
  {
    id: 'neon',
    label: 'Cyber Prism',
    swatchLight: 'linear-gradient(135deg, #ede9fe, #a855f7)',
    swatchDark: 'linear-gradient(135deg, #100921, #c084fc)',
  },
];

export const CASE_STYLE_OPTIONS: Array<{
  id: CaseStyle;
  label: string;
  description: string;
}> = [
  { id: 'xbox360', label: '2006 Lime Case', description: 'Glossy lime-green retro disc case & CD' },
  { id: 'jewel', label: 'Classic CD Jewel', description: 'Clear crystal jewel box & silver CD' },
  { id: 'vinyl', label: 'Classic Vinyl LP', description: 'Cardboard record sleeve & 12" LP' },
];

export const PLAYER_STYLE_OPTIONS: Array<{
  id: PlayerStyle;
  label: string;
  description: string;
}> = [
  { id: 'xbox_cd', label: 'Orbit Disc Deck', description: 'Glossy disc player & 3D spectrum ring' },
  {
    id: 'turntable',
    label: 'Classic Turntable',
    description: 'Movie-style record player with needle arm',
  },
];

export const ROOM_SCENE_OPTIONS: Array<{
  id: RoomScene;
  label: string;
  description: string;
}> = [
  { id: 'studio', label: 'Studio Stage', description: 'Clean reflective gallery' },
  { id: 'lofi_desk', label: 'Rainy Lo-Fi Desk', description: 'Walnut desk, lamp & falling rain' },
  { id: 'retro_2006', label: '2006 CRT Lounge', description: 'Retro CRT TV & 2006 white tower' },
];

export interface ThemePreset {
  id: string;
  label: string;
  caseStyle: CaseStyle;
  playerStyle: PlayerStyle;
  colorMode: ColorMode;
  backdropTheme: BackdropTheme;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'classic-nxe',
    label: '2006 Classic Lime',
    caseStyle: 'xbox360',
    playerStyle: 'xbox_cd',
    colorMode: 'light',
    backdropTheme: 'nxe',
  },
  {
    id: 'midnight-360',
    label: 'Midnight Lime',
    caseStyle: 'xbox360',
    playerStyle: 'xbox_cd',
    colorMode: 'dark',
    backdropTheme: 'nxe',
  },
  {
    id: 'classic-cd',
    label: 'Classic CD Hi-Fi',
    caseStyle: 'jewel',
    playerStyle: 'xbox_cd',
    colorMode: 'light',
    backdropTheme: 'ocean',
  },
  {
    id: 'vinyl-lounge',
    label: 'Classic Movie Vinyl',
    caseStyle: 'vinyl',
    playerStyle: 'turntable',
    colorMode: 'dark',
    backdropTheme: 'gold',
  },
  {
    id: 'daylight-turntable',
    label: 'Warm Studio Turntable',
    caseStyle: 'vinyl',
    playerStyle: 'turntable',
    colorMode: 'light',
    backdropTheme: 'gold',
  },
  {
    id: 'cyber-prism',
    label: 'Cyber Prism',
    caseStyle: 'xbox360',
    playerStyle: 'xbox_cd',
    colorMode: 'dark',
    backdropTheme: 'neon',
  },
];

const LIGHT_PALETTES: Record<BackdropTheme, ScenePalette> = {
  nxe: {
    bg: '#dbe5ee',
    fog: '#d8e3ed',
    floor: '#cbd8e4',
    floorMirror: 0.45,
    ribbon: '#e8eff5',
    horizonArc: '#7ce31e',
    ambientColor: '#f6fbff',
    ambientIntensity: 0.75,
    hemiSky: '#ffffff',
    hemiGround: '#8fa5b8',
    hemiIntensity: 0.85,
    keyLightColor: '#ffffff',
    keyLightIntensity: 1.55,
    rimLightColor: '#d6f8c0',
    backGlowColor: '#9cf242',
    deckBody: '#f4f8fb',
    deckTrim: '#d8e3ec',
    deckWell: '#1f2a33',
    accent: '#62c810',
    accentBright: '#8ef22e',
    accentDark: '#2f7d06',
    lightformerTintA: '#e7ffd4',
    lightformerTintB: '#e4f2ff',
  },
  sunset: {
    bg: '#f6e2dc',
    fog: '#f4ddd7',
    floor: '#e8cbc6',
    floorMirror: 0.42,
    ribbon: '#fcece7',
    horizonArc: '#fb7185',
    ambientColor: '#fff6f2',
    ambientIntensity: 0.78,
    hemiSky: '#fff5f0',
    hemiGround: '#c48f9a',
    hemiIntensity: 0.85,
    keyLightColor: '#fff4eb',
    keyLightIntensity: 1.55,
    rimLightColor: '#ffd1dc',
    backGlowColor: '#fb7185',
    deckBody: '#fdf6f4',
    deckTrim: '#e5cfd2',
    deckWell: '#2a1d28',
    accent: '#e11d48',
    accentBright: '#fb7185',
    accentDark: '#9f1239',
    lightformerTintA: '#ffe4d6',
    lightformerTintB: '#ffd6e7',
  },
  ocean: {
    bg: '#d7eaf7',
    fog: '#d3e7f5',
    floor: '#c1dcef',
    floorMirror: 0.5,
    ribbon: '#e7f4fc',
    horizonArc: '#0ea5e9',
    ambientColor: '#f2faff',
    ambientIntensity: 0.76,
    hemiSky: '#ffffff',
    hemiGround: '#7da5c4',
    hemiIntensity: 0.88,
    keyLightColor: '#ffffff',
    keyLightIntensity: 1.55,
    rimLightColor: '#bae6fd',
    backGlowColor: '#38bdf8',
    deckBody: '#f2f8fc',
    deckTrim: '#cfe1ee',
    deckWell: '#172836',
    accent: '#0284c7',
    accentBright: '#38bdf8',
    accentDark: '#0369a1',
    lightformerTintA: '#d8f3ff',
    lightformerTintB: '#e0ecff',
  },
  gold: {
    bg: '#f2eadc',
    fog: '#eee5d5',
    floor: '#e0d3bd',
    floorMirror: 0.4,
    ribbon: '#f8f2e7',
    horizonArc: '#d97706',
    ambientColor: '#fffaf0',
    ambientIntensity: 0.76,
    hemiSky: '#fffdf7',
    hemiGround: '#b59d7a',
    hemiIntensity: 0.86,
    keyLightColor: '#fff8ea',
    keyLightIntensity: 1.55,
    rimLightColor: '#fde68a',
    backGlowColor: '#f59e0b',
    deckBody: '#faf5eb',
    deckTrim: '#e2cfa8',
    deckWell: '#26201a',
    accent: '#d97706',
    accentBright: '#fbbf24',
    accentDark: '#92400e',
    lightformerTintA: '#fef3c7',
    lightformerTintB: '#ffedd5',
  },
  neon: {
    bg: '#e6e0f8',
    fog: '#e2dbf5',
    floor: '#d2c9ec',
    floorMirror: 0.48,
    ribbon: '#f1ecfc',
    horizonArc: '#9333ea',
    ambientColor: '#faf7ff',
    ambientIntensity: 0.76,
    hemiSky: '#ffffff',
    hemiGround: '#9b8cc4',
    hemiIntensity: 0.85,
    keyLightColor: '#ffffff',
    keyLightIntensity: 1.55,
    rimLightColor: '#e9d5ff',
    backGlowColor: '#a855f7',
    deckBody: '#f6f3fc',
    deckTrim: '#d8cff0',
    deckWell: '#201833',
    accent: '#7e22ce',
    accentBright: '#c084fc',
    accentDark: '#581c87',
    lightformerTintA: '#f3e8ff',
    lightformerTintB: '#cffafe',
  },
};

const DARK_PALETTES: Record<BackdropTheme, ScenePalette> = {
  nxe: {
    bg: '#0c1317',
    fog: '#0b1216',
    floor: '#141f24',
    floorMirror: 0.62,
    ribbon: '#152229',
    horizonArc: '#7ae822',
    ambientColor: '#d9f0ff',
    ambientIntensity: 0.45,
    hemiSky: '#56707f',
    hemiGround: '#0a1216',
    hemiIntensity: 0.65,
    keyLightColor: '#f2f9ff',
    keyLightIntensity: 1.45,
    rimLightColor: '#76e81c',
    backGlowColor: '#76e81c',
    deckBody: '#1e2830',
    deckTrim: '#8fa3b3',
    deckWell: '#0b1014',
    accent: '#6ee016',
    accentBright: '#9cf542',
    accentDark: '#3f9608',
    lightformerTintA: '#82f52a',
    lightformerTintB: '#85b8db',
  },
  sunset: {
    bg: '#160b18',
    fog: '#140a16',
    floor: '#221226',
    floorMirror: 0.6,
    ribbon: '#26142b',
    horizonArc: '#fb7185',
    ambientColor: '#ffd9e6',
    ambientIntensity: 0.45,
    hemiSky: '#7d4d6d',
    hemiGround: '#130815',
    hemiIntensity: 0.65,
    keyLightColor: '#fff0e6',
    keyLightIntensity: 1.45,
    rimLightColor: '#f43f5e',
    backGlowColor: '#fb923c',
    deckBody: '#241828',
    deckTrim: '#b3909e',
    deckWell: '#100912',
    accent: '#f43f5e',
    accentBright: '#fb7185',
    accentDark: '#be123c',
    lightformerTintA: '#fda4af',
    lightformerTintB: '#fdba74',
  },
  ocean: {
    bg: '#07131d',
    fog: '#06111a',
    floor: '#0e202f',
    floorMirror: 0.65,
    ribbon: '#102638',
    horizonArc: '#38bdf8',
    ambientColor: '#cceeff',
    ambientIntensity: 0.45,
    hemiSky: '#437596',
    hemiGround: '#07111a',
    hemiIntensity: 0.65,
    keyLightColor: '#f0faff',
    keyLightIntensity: 1.45,
    rimLightColor: '#38bdf8',
    backGlowColor: '#0ea5e9',
    deckBody: '#162736',
    deckTrim: '#8fb4cc',
    deckWell: '#081118',
    accent: '#0ea5e9',
    accentBright: '#38bdf8',
    accentDark: '#0369a1',
    lightformerTintA: '#7dd3fc',
    lightformerTintB: '#67e8f9',
  },
  gold: {
    bg: '#14110d',
    fog: '#120f0b',
    floor: '#211b14',
    floorMirror: 0.56,
    ribbon: '#261f17',
    horizonArc: '#f59e0b',
    ambientColor: '#fff2d6',
    ambientIntensity: 0.46,
    hemiSky: '#806948',
    hemiGround: '#120e0a',
    hemiIntensity: 0.68,
    keyLightColor: '#fff6e3',
    keyLightIntensity: 1.48,
    rimLightColor: '#fbbf24',
    backGlowColor: '#f59e0b',
    deckBody: '#241e18',
    deckTrim: '#bfa270',
    deckWell: '#0f0c09',
    accent: '#f59e0b',
    accentBright: '#fcd34d',
    accentDark: '#b45309',
    lightformerTintA: '#fde68a',
    lightformerTintB: '#fed7aa',
  },
  neon: {
    bg: '#0c081c',
    fog: '#0a0718',
    floor: '#16102e',
    floorMirror: 0.66,
    ribbon: '#1b1238',
    horizonArc: '#c084fc',
    ambientColor: '#e8d8ff',
    ambientIntensity: 0.45,
    hemiSky: '#634799',
    hemiGround: '#0a0617',
    hemiIntensity: 0.68,
    keyLightColor: '#f7f2ff',
    keyLightIntensity: 1.45,
    rimLightColor: '#22d3ee',
    backGlowColor: '#a855f7',
    deckBody: '#1c1530',
    deckTrim: '#a694cc',
    deckWell: '#0c0818',
    accent: '#a855f7',
    accentBright: '#d8b4fe',
    accentDark: '#7e22ce',
    lightformerTintA: '#c084fc',
    lightformerTintB: '#22d3ee',
  },
};

export function getScenePalette(backdrop: BackdropTheme, mode: ColorMode): ScenePalette {
  return mode === 'dark' ? DARK_PALETTES[backdrop] : LIGHT_PALETTES[backdrop];
}
