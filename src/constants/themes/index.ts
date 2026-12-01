import { bleachTheme } from './bleach';
import { bloomTheme } from './bloom';
import { nativeDesign } from './design';
import { systemTheme } from './system';
import { uxTheme } from './ux';

export const themes = {
  bloom: { label: 'Bloom', colors: bloomTheme, design: nativeDesign },
  bleach: { label: 'Bleach', colors: bleachTheme, design: nativeDesign },
  ux: { label: 'UX Template', colors: uxTheme, design: nativeDesign },
  system: { label: 'System', colors: systemTheme, design: nativeDesign },
};

export type ThemeId = keyof typeof themes;
export const themeIds = Object.keys(themes) as ThemeId[];
