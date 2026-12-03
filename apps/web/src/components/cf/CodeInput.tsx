import { cleanCode, firstFormatError, type CharKind } from '@fiscometro/calc-core';
import { TextInput } from '../ui/TextInput';

const EXPECTED: Record<CharKind, string> = {
  lettera: 'una lettera',
  cifra: 'una cifra',
  mese: 'la lettera del mese (A, B, C, D, E, H, L, M, P, R, S, T)',
};

/** Error/hint for a codice fiscale being typed: wrong character first, then length. */
export function codeFeedback(value: string): { error?: string; hint?: string } {
  const code = cleanCode(value);
  if (!code)
    return { hint: '16 caratteri, per esempio RSSMRA85T10H501O. Spazi e minuscole vanno bene.' };
  if (/[^A-Z0-9]/.test(code)) return { error: 'Usa solo lettere e cifre.' };
  const wrong = firstFormatError(code);
  if (wrong) {
    return {
      error: `Il ${wrong.position + 1}° carattere («${code[wrong.position]}») dovrebbe essere ${EXPECTED[wrong.expected]}.`,
    };
  }
  if (code.length > 16) return { error: `Il codice ha ${code.length} caratteri: ne servono 16.` };
  if (code.length < 16) {
    const missing = 16 - code.length;
    return { hint: missing === 1 ? 'Manca 1 carattere.' : `Mancano ${missing} caratteri.` };
  }
  return {};
}

interface CodeInputProps {
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
}

export function CodeInput({ value, onValueChange, label = 'Codice fiscale' }: CodeInputProps) {
  const { error, hint } = codeFeedback(value);
  return (
    <TextInput
      label={label}
      value={value}
      onValueChange={onValueChange}
      error={error}
      hint={hint}
      mono
      autoComplete="off"
      autoCapitalize="characters"
      spellcheck={false}
      maxLength={24}
    />
  );
}
