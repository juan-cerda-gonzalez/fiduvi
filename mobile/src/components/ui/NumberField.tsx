import { parseDecimal } from '@/utils/parseDecimal';

import { TextField } from './TextField';
import type { TextFieldProps } from './TextField';

type NumberFieldProps = Omit<TextFieldProps, 'keyboardType' | 'suffix' | 'multiline'> & {
  unit: string;
  /** Parsed value of the typed text, or `null` when it is empty or not a number. */
  onValueChange?: (value: number | null) => void;
};

/** Numeric input that keeps the raw text visible and reports the parsed value. */
export function NumberField({
  unit,
  onChangeText,
  onValueChange,
  ...fieldProps
}: NumberFieldProps): React.JSX.Element {
  return (
    <TextField
      {...fieldProps}
      keyboardType="decimal-pad"
      suffix={unit}
      onChangeText={(text) => {
        onChangeText(text);
        onValueChange?.(parseDecimal(text));
      }}
    />
  );
}
