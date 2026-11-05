export type PetColor = {
  readonly name: string;
  readonly hex: string;
};

export const PET_COLORS: readonly PetColor[] = [
  { name: 'Coral', hex: '#FF6B6B' },
  { name: 'Orange', hex: '#FF9F43' },
  { name: 'Yellow', hex: '#FECA57' },
  { name: 'Green', hex: '#1DD1A1' },
  { name: 'Blue', hex: '#54A0FF' },
  { name: 'Purple', hex: '#A55EEA' },
  // FIDUVI reference colors (PET-004). Appended so the positions of the colors above do not change.
  { name: 'FIDUVI orange', hex: '#F36B2B' },
  { name: 'FIDUVI teal', hex: '#19A595' },
];

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function isPetColor(value: string): boolean {
  return PET_COLORS.some((color) => color.hex === value);
}

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}
