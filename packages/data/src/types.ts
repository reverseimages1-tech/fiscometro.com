/** One validity period of a comune (packages/data/comuni.json). */
export interface ComuneRecord {
  /** Codice catastale (Belfiore). */
  code: string;
  name: string;
  /** Name in the other official language (e.g. "Bozen"), if any. */
  altName: string | null;
  /** Provincia sigla at the end of the period. */
  prov: string;
  /** null for territories no longer in Italy (e.g. province of Fiume). */
  region: string | null;
  /** ISO date. */
  validFrom: string;
  /** ISO date; null = still active. */
  validTo: string | null;
  /** ISTAT code (6 digits) at the end of the period. */
  istat: string;
}

/** A foreign state or territory (packages/data/stati-esteri.json). */
export interface StatoEsteroRecord {
  /** Z code used in the codice fiscale. */
  code: string;
  /** ISTAT name, e.g. "Stati Uniti d'America". */
  name: string;
  /** ANPR name when it differs (for search). */
  altName: string | null;
  iso3: string | null;
  tipo: 'stato' | 'territorio' | 'altro';
  validFrom: string;
  /** null = still exists. For ceased states: 31 December of the year it ceased (ISTAT gives the year only). */
  validTo: string | null;
  /** Ceased states only: the states that replaced it (e.g. Unione Sovietica → Ucraina, ...). */
  successors: string[] | null;
  /** anpr = ANPR Tabella 2; istat-cessati = ISTAT "Elenco dei Paesi esteri cessati". */
  source: 'anpr' | 'istat-cessati';
}
