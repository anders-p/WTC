import { Platform, type TextStyle } from 'react-native';

const light = {
  background: '#F5EDDB',
  surface: '#FCF6E9',
  ink: '#26291F',
  muted: '#585746',
  danger: '#9E3028',
  line: '#CFC0A2',
  accent: '#36523B',
  tint: '#E5E8D6',
  ornament: '#82653E',
  disabledFill: '#E2D9C5',
  disabledInk: '#655B4B',
  scrim: 'rgba(26, 30, 23, 0.45)',
  playerStatus: {
    alive: { fill: '#D9E9D7', ink: '#2B5033' },
    dead: { fill: '#F2D8D4', ink: '#822D31' },
  },
  roleCard: {
    cover: { fill: '#E7CFA3', ink: '#2E2417' },
    normie: { fill: '#D6E5EA', ink: '#213B4A' },
    psychopath: { fill: '#702D37', ink: '#F8E9DF' },
    minion: { fill: '#EBCBC7', ink: '#632A2D' },
  },
};

export const palettes = {
  light,
  dark: {
    background: '#15251E',
    surface: '#1D3027',
    ink: '#F6EEDB',
    muted: '#CEC8B4',
    danger: '#FFADA2',
    line: '#455746',
    accent: '#B9D1AA',
    tint: '#2E4637',
    ornament: '#CCAE77',
    disabledFill: '#2B3D31',
    disabledInk: '#9EA995',
    scrim: 'rgba(5, 13, 9, 0.60)',
    playerStatus: {
      alive: { fill: '#324E3D', ink: '#D5EAD5' },
      dead: { fill: '#5A3035', ink: '#FFD2CC' },
    },
    roleCard: {
      cover: { fill: '#BBCDA8', ink: '#233321' },
      normie: { fill: '#B7CEDA', ink: '#1A3240' },
      psychopath: { fill: '#873741', ink: '#F8E9DF' },
      minion: { fill: '#DBABA8', ink: '#53242B' },
    },
  },
} satisfies Record<'light' | 'dark', typeof light>;

export const space = { xs: 4, sm: 8, compact: 12, md: 16, lg: 24, xl: 32, xxl: 48 };
export const radius = { sm: 8, md: 12, full: 999 };
export const layout = { contentWidth: 560, touchTarget: 48 };
export const motion = { drawer: 240 };

const serif = Platform.select({ ios: 'Georgia', default: 'serif' });
export const type = {
  display: { fontFamily: serif, fontSize: 49, letterSpacing: -1.6 },
  title: { fontFamily: serif, fontSize: 32, letterSpacing: -0.5 },
  roleTitle: { fontSize: 32, letterSpacing: 1, textTransform: 'uppercase' },
  heading: { fontFamily: serif, fontSize: 24 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 16, fontWeight: '600' },
  caption: { fontSize: 14, lineHeight: 20 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 2.2, textTransform: 'uppercase' },
} satisfies Record<string, TextStyle>;
