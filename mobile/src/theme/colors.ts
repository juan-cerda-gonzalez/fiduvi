/** Brand palette derived from the FIDUVI fox reference sheet (PET-004). */
export const brandColors = {
  orange500: '#F36B2B',
  orange700: '#B8430F',
  teal500: '#19A595',
  teal700: '#0F7A6E',
  cream100: '#F7E7D9',
  brown900: '#4A2E24',
  brown600: '#6B5A52',
  brown400: '#8C7B73',
  warmWhite: '#FFFBF7',
  white: '#FFFFFF',
} as const;

/**
 * Semantic color roles. The brand orange (#F36B2B, about 3.0:1 on white) is only used for
 * large accents and UI elements with dark content; `primary` is the darker accessible shade.
 */
export const colors = {
  primary: brandColors.orange700,
  onPrimary: brandColors.white,
  accent: brandColors.orange500,
  onAccent: brandColors.brown900,
  secondary: brandColors.teal700,
  onSecondary: brandColors.white,
  background: brandColors.warmWhite,
  surface: brandColors.white,
  surfaceMuted: brandColors.cream100,
  textPrimary: brandColors.brown900,
  textSecondary: brandColors.brown600,
  border: brandColors.brown400,
  divider: '#EADDD5',
  backdrop: '#2B1B15',
  success: '#2E7D32',
  warning: '#8A5A00',
  danger: '#C62828',
  info: '#1565C0',
} as const;

export type ColorRole = keyof typeof colors;
