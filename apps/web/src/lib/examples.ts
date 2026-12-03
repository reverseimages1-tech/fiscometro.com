// Worked examples for page content, computed by calc-core at build time (spec §16: numbers in
// the text come from the code, never typed by hand). All people are fictitious.
import {
  computeCodiceFiscale,
  createPlaceLookup,
  decodeCodiceFiscale,
  explainCodiceFiscale,
  type CodiceFiscaleInput,
  type DateParts,
} from '@fiscometro/calc-core';
import { toPlaces } from '@fiscometro/data';

const lookup = createPlaceLookup(toPlaces());
const BUILD_DAY: DateParts = { year: 2026, month: 12, day: 4 };

function example(input: CodiceFiscaleInput & { luogo: string }) {
  const r = computeCodiceFiscale(input, BUILD_DAY);
  if (!r.ok) throw new Error(`Example failed: ${r.errors.join(', ')}`);
  return { ...input, code: r.code, parts: r.parts, explain: explainCodiceFiscale(r.code, input) };
}

export const MARIO_ROSSI = example({
  cognome: 'Rossi',
  nome: 'Mario',
  sesso: 'M',
  dataNascita: { year: 1985, month: 12, day: 10 },
  codiceLuogo: 'H501',
  luogo: 'Roma (RM)',
});

export const ANA_POPESCU = example({
  cognome: 'Popescu',
  nome: 'Ana',
  sesso: 'F',
  dataNascita: { year: 1990, month: 5, day: 3 },
  codiceLuogo: 'Z129',
  luogo: 'Romania (Stato estero)',
});

export const GIULIA_BIANCHI = example({
  cognome: 'Bianchi',
  nome: 'Giulia',
  sesso: 'F',
  dataNascita: { year: 2026, month: 3, day: 15 },
  codiceLuogo: 'F205',
  luogo: 'Milano (MI)',
});

export const IVAN_PETROV = example({
  cognome: 'Petrov',
  nome: 'Ivan',
  sesso: 'M',
  dataNascita: { year: 1978, month: 11, day: 2 },
  codiceLuogo: 'Z135',
  luogo: 'Unione Sovietica (Stato estero, oggi non più esistente)',
});

/** Decoding of the Mario Rossi code, for the inverso page. */
const decoded = decodeCodiceFiscale(MARIO_ROSSI.code, BUILD_DAY);
if (!decoded.ok) throw new Error('Example decode failed');
export const MARIO_DECODED = {
  ...decoded.value,
  luogo: lookup.byCode(decoded.value.codiceLuogo, decoded.value.dataNascita)?.place.name ?? '',
};

/** Same code with a wrong last character, for the verifica page. */
export const WRONG_CHECK = `${MARIO_ROSSI.code.slice(0, 15)}${MARIO_ROSSI.code[15] === 'A' ? 'B' : 'A'}`;

/** Places used in the examples, checked against the official lists at build time. */
for (const [code, name] of [
  ['H501', 'Roma'],
  ['Z129', 'Romania'],
  ['F205', 'Milano'],
  ['Z135', 'Unione Sovietica'],
] as const) {
  if (lookup.byCode(code)?.place.name !== name) throw new Error(`Place ${code} is not ${name}`);
}
