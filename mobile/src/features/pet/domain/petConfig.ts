export type PetColor = {
  readonly name: string;
  readonly hex: string;
};

export type PetConfig = {
  readonly bodyColor: string;
};

export const PET_COLORS: readonly PetColor[] = [
  { name: 'Coral', hex: '#FF6B6B' },
  { name: 'Orange', hex: '#FF9F43' },
  { name: 'Yellow', hex: '#FECA57' },
  { name: 'Green', hex: '#1DD1A1' },
  { name: 'Blue', hex: '#54A0FF' },
  { name: 'Purple', hex: '#A55EEA' },
];

export const DEFAULT_PET_CONFIG: PetConfig = {
  bodyColor: PET_COLORS[0].hex,
};

export function isPetColor(value: string): boolean {
  return PET_COLORS.some((color) => color.hex === value);
}
