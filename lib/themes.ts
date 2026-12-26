// The colour combos the owner can choose from. tests/content.test.ts checks that text stays readable in each one.
export type Mode = 'auto' | 'light' | 'dark';
interface Shades { bg: string; card: string; s1: string; s2: string; s3: string; deep: string; ink: string; soft: string; line: string; mid: string; field: string }
export interface Theme { name: string; light: Shades; dark: Shades & { pit: string }; accent: string; accentDark: string; glow: string }

/** bg: page. card: cards and fields. s1 to s3: sections. deep: footer. mid: a hill. field: borders of fields. pit: the darkest shade. */
const light = (bg: string, card: string, s1: string, s2: string, s3: string, deep: string, ink: string, soft: string, line: string, mid: string, field: string): Shades => ({ bg, card, s1, s2, s3, deep, ink, soft, line, mid, field });
const dark = (bg: string, card: string, deep: string, soft: string, line: string, mid: string, field: string, pit: string) => ({ bg, card, s1: card, s2: card, s3: deep, deep, ink: '#ffffff', soft, line, mid, field, pit });

export const THEMES = {
  cream: { name: 'Cream and brown', accent: '#c4311d', accentDark: '#8f1f10', glow: '#f0b44c',
    light: light('#f5f0ea', '#ffffff', '#dbd1c3', '#ebe2d3', '#ccc4b5', '#635343', '#2a211a', '#5a4a3b', '#b9ad9b', '#a3937e', '#8c7b67'),
    dark: dark('#635343', '#524436', '#463a2e', '#ede6da', '#8c7b67', '#75644f', '#b5a48f', '#1f1812') },
  olive: { name: 'Olive and sand', accent: '#c4311d', accentDark: '#8f1f10', glow: '#f0b44c',
    light: light('#d3c8b4', '#ece6da', '#c4b8a1', '#ddd3c1', '#bdb19a', '#524e3d', '#1d1b13', '#3d3a29', '#a3967f', '#877b68', '#605e47'),
    dark: dark('#524e3d', '#444031', '#3a3729', '#e9e2d4', '#877b68', '#6b6450', '#b5a993', '#1c1a13') },
  forest: { name: 'Forest green', accent: '#c4311d', accentDark: '#8f1f10', glow: '#f0b44c',
    light: light('#f1f5ef', '#ffffff', '#cfdccf', '#dfe9dd', '#bccdbd', '#1f4a38', '#14241c', '#3a5043', '#a5b8a8', '#6f9279', '#64806d'),
    dark: dark('#1f4a38', '#173a2c', '#112c21', '#dcebe1', '#5d8570', '#2f6450', '#8fb3a0', '#0b1f17') },
  lake: { name: 'Lake blue', accent: '#b83a12', accentDark: '#85270a', glow: '#f3bd5b',
    light: light('#eef4f7', '#ffffff', '#c9dbe4', '#dce8ee', '#b5ccd8', '#1d4a5f', '#12232c', '#354c58', '#9fb5c0', '#6690a5', '#5e7b89'),
    dark: dark('#1d4a5f', '#163a4b', '#102c39', '#dbe9ef', '#5c8799', '#2d6279', '#8db2c2', '#0a1f29') },
  clay: { name: 'Terracotta', accent: '#1f5c4d', accentDark: '#123d32', glow: '#f3bd5b',
    light: light('#fbf1ea', '#ffffff', '#ecd0bf', '#f5e2d6', '#dfbba6', '#7a3b26', '#2e1710', '#5c3627', '#cba791', '#bd7f62', '#99705c'),
    dark: dark('#7a3b26', '#632e1d', '#4e2316', '#f6e1d7', '#a86a50', '#8a4a33', '#d8a793', '#34160d') },
  stone: { name: 'Charcoal and stone', accent: '#a34a08', accentDark: '#743303', glow: '#f0b44c',
    light: light('#f4f4f2', '#ffffff', '#d6d5d0', '#e6e5e1', '#c4c3bd', '#33332f', '#1c1c1a', '#4a4944', '#b0afa8', '#8a8982', '#7c7b74'),
    dark: dark('#33332f', '#272724', '#1c1c1a', '#e6e5e1', '#6a6962', '#4c4b46', '#a3a299', '#111110') },
} satisfies Record<string, Theme>;
export type ThemeId = keyof typeof THEMES;
export const ERROR = ['#8a1a0a', '#ffd5cc'] as const;

/** The colours as CSS for <html>. app/style.css says where each one goes. Written out for light and dark, because older phones don't know light-dark(). */
export function themeCss(id: ThemeId, mode: Mode): string {
  const t: Theme = THEMES[id], pit = t.dark.pit;
  const write = (s: Shades, rest: Record<string, string>) => 'html{' + Object.entries({ ...s, pit, solid: t.light.ink, red: t.accent, red2: t.accentDark, glow: t.glow, ...rest }).map(([k, v]) => `--${k}:${v}`).join(';') + '}';
  const l = t.light, d = t.dark;
  const day = write(l, { link: l.deep, err: ERROR[0], mark: t.accent, far: l.s3, hover: l.s2, part: l.s1, full: l.deep });
  const night = write(d, { link: d.soft, err: ERROR[1], mark: t.glow, far: d.line, hover: d.bg, part: d.mid, full: d.pit });
  return mode === 'light' ? day : mode === 'dark' ? night : `${day}@media(prefers-color-scheme:dark){${night}}`;
}
