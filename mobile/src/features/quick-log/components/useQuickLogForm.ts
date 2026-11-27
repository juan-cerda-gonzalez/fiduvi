import { usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { AccessibilityInfo, Alert } from 'react-native';
import type { HostInstance } from 'react-native';

import { leaveScreen } from '@/components/navigation/leaveScreen';
import { strings } from '@/i18n/es';

import type { FieldErrors, QuickLogKind, QuickLogValuesByKind, ValidationResult } from '../domain/quickLogEntry';
import { useQuickLog } from '../state/QuickLogProvider';

type FormInput = Record<string, string | null>;

type UseQuickLogFormOptions<Kind extends QuickLogKind, Input extends FormInput> = {
  kind: Kind;
  initialInput: Input;
  validate: (input: Input) => ValidationResult<Input, QuickLogValuesByKind[Kind]>;
  /** Field order on screen; the first invalid field in this order receives focus. */
  fieldOrder: readonly (keyof Input & string)[];
};

type FocusableField = HostInstance & { focus?: () => void };

export type QuickLogForm<Input extends FormInput> = {
  input: Input;
  errors: FieldErrors<Input>;
  isSubmitting: boolean;
  setField: <Field extends keyof Input & string>(field: Field, value: Input[Field]) => void;
  fieldRef: (field: keyof Input & string) => (instance: FocusableField | null) => void;
  submit: () => void;
  cancel: () => void;
};

/**
 * Moves keyboard and screen-reader focus to a field. `sendAccessibilityEvent` does not exist in
 * react-native-web, so it is only called when available.
 */
function moveAccessibilityFocus(target: FocusableField): void {
  target.focus?.();
  if (typeof AccessibilityInfo.sendAccessibilityEvent === 'function') {
    AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
  }
}

/**
 * Form state for a quick log form: validation on submit, focus on the first invalid field,
 * one entry per submission, discard confirmation for edited forms (Cancelar and Android back).
 */
export function useQuickLogForm<Kind extends QuickLogKind, Input extends FormInput>({
  kind,
  initialInput,
  validate,
  fieldOrder,
}: UseQuickLogFormOptions<Kind, Input>): QuickLogForm<Input> {
  const { addEntry } = useQuickLog();
  const [input, setInput] = useState<Input>(initialInput);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const submittingRef = useRef(false);
  const fieldRefs = useRef<Partial<Record<string, FocusableField>>>({});

  // Errors follow the input after the first submit attempt.
  const validation = hasTriedSubmit ? validate(input) : null;
  const errors: FieldErrors<Input> = validation === null || validation.ok ? {} : validation.errors;

  const isDirty = fieldOrder.some((field) => input[field] !== initialInput[field]);

  const disablePrevention = usePreventRemove(isDirty && !isLeaving, ({ repeat }) => {
    Alert.alert(strings.forms.discardTitle, undefined, [
      { text: strings.forms.discardKeepEditing, style: 'cancel' },
      {
        text: strings.forms.discardConfirm,
        style: 'destructive',
        onPress: () => {
          setIsLeaving(true);
          repeat();
        },
      },
    ]);
  });

  const setField = <Field extends keyof Input & string>(field: Field, value: Input[Field]): void => {
    setInput((current) => ({ ...current, [field]: value }));
  };

  const focusFirstInvalidField = (fieldErrors: FieldErrors<Input>): void => {
    const firstInvalid = fieldOrder.find((field) => fieldErrors[field] !== undefined);
    const target = firstInvalid === undefined ? undefined : fieldRefs.current[firstInvalid];
    if (target) {
      moveAccessibilityFocus(target);
    }
  };

  const submit = (): void => {
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    let isSaved = false;
    try {
      const result = validate(input);
      if (!result.ok) {
        setHasTriedSubmit(true);
        focusFirstInvalidField(result.errors);
        return;
      }
      addEntry(kind, result.values);
      isSaved = true;
      setIsLeaving(true);
      disablePrevention();
      leaveScreen();
    } finally {
      if (!isSaved) {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  };

  const fieldRef =
    (field: keyof Input & string) =>
    (instance: FocusableField | null): void => {
      fieldRefs.current[field] = instance ?? undefined;
    };

  return { input, errors, isSubmitting, setField, fieldRef, submit, cancel: leaveScreen };
}
