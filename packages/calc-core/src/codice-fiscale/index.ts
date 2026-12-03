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
  CF_PATTERN,
  cleanCode,
  decodeCodiceFiscale,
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
