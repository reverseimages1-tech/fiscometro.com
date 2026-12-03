export {
  computeCodiceFiscale,
  dateCode,
  nameCode,
  normalizeNamePart,
  surnameCode,
  LUOGO_PATTERN,
  type CodiceFiscaleInput,
  type CodiceFiscaleParts,
  type EncodeError,
  type EncodeResult,
  type Sesso,
} from './encode';
export {
  CF_CHAR_KINDS,
  CF_PATTERN,
  cleanCode,
  decodeCodiceFiscale,
  firstFormatError,
  type CharKind,
  type DecodeError,
  type DecodeResult,
  type DecodedCodiceFiscale,
} from './decode';
export { baseCode, decodeOmocodia, isOmocodico, omocodiaVariants } from './omocodia';
export {
  verifyCodiceFiscale,
  type FieldCheck,
  type PersonalData,
  type VerifyResult,
} from './verify';
export { computeCheckChar, MONTH_CODES, OMOCODIA_LETTERS, OMOCODIA_POSITIONS } from './tables';
export { suggestCorrections, type Correction } from './correct';
export { explainCodiceFiscale, type ExplainInput } from './explain';
