export type FontWeight = '400' | '600' | '700';

export type TypographyStyle = {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly fontWeight: FontWeight;
};

/** System font scale (size/line height in pt). Text scales with the system font size. */
export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  subtitle: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const satisfies Record<string, TypographyStyle>;

export type TypographyVariant = keyof typeof typography;

/** Upper bound for system font scaling; never below 1.5 (accessibility baseline). */
export const MAX_FONT_SIZE_MULTIPLIER = 2;
