/**
 * Tool registry: single source for header mega-menu, footer, tool search and related tools.
 * Set `live: true` when the tool page ships; until then it is listed as "in arrivo" and never linked.
 */
export type CategoryId = 'codice-fiscale' | 'lavoro' | 'iva-tasse';

export interface Category {
  id: CategoryId;
  label: string;
}

export interface Tool {
  slug: string;
  path: string;
  /** Short name for menus and cards. */
  name: string;
  /** One line, Italian, shown in mega-menu, search and related tools. */
  description: string;
  category: CategoryId;
  /** Extra search terms (synonyms, common phrasings). */
  keywords: string[];
  live: boolean;
}

export const CATEGORIES: Category[] = [
  { id: 'codice-fiscale', label: 'Codice fiscale' },
  { id: 'lavoro', label: 'Lavoro' },
  { id: 'iva-tasse', label: 'IVA & Tasse' },
];

export const TOOLS: Tool[] = [
  {
    slug: 'calcolo-codice-fiscale',
    path: '/',
    name: 'Calcolo codice fiscale',
    description: 'Calcola il codice fiscale dai dati anagrafici.',
    category: 'codice-fiscale',
    keywords: ['calcola codice fiscale', 'cf', 'generatore codice fiscale'],
    live: false,
  },
  {
    slug: 'codice-fiscale-inverso',
    path: '/codice-fiscale-inverso/',
    name: 'Codice fiscale inverso',
    description: 'Scopri data, luogo di nascita e sesso da un codice fiscale.',
    category: 'codice-fiscale',
    keywords: ['decodifica codice fiscale', 'calcolo inverso'],
    live: false,
  },
  {
    slug: 'verifica-codice-fiscale',
    path: '/verifica-codice-fiscale/',
    name: 'Verifica codice fiscale',
    description: 'Controlla se un codice fiscale è formalmente corretto.',
    category: 'codice-fiscale',
    keywords: ['controllo codice fiscale', 'codice fiscale valido'],
    live: false,
  },
  {
    slug: 'codice-fiscale-estero',
    path: '/codice-fiscale-estero/',
    name: 'Codice fiscale per nati all’estero',
    description: 'Il codice fiscale di chi è nato fuori dall’Italia.',
    category: 'codice-fiscale',
    keywords: ['stranieri', 'nato all estero', 'stato estero'],
    live: false,
  },
  {
    slug: 'codice-fiscale-neonato',
    path: '/codice-fiscale-neonato/',
    name: 'Codice fiscale neonato',
    description: 'Calcola il codice fiscale di un neonato.',
    category: 'codice-fiscale',
    keywords: ['bambino', 'nascita', 'figlio'],
    live: false,
  },
  {
    slug: 'codice-catastale',
    path: '/codice-catastale/',
    name: 'Codice catastale dei comuni',
    description: 'Trova il codice catastale (Belfiore) di un comune.',
    category: 'codice-fiscale',
    keywords: ['codice belfiore', 'codice comune'],
    live: false,
  },
  {
    slug: 'calcolo-stipendio-netto',
    path: '/calcolo-stipendio-netto/',
    name: 'Stipendio netto',
    description: 'Dalla RAL allo stipendio netto mensile.',
    category: 'lavoro',
    keywords: ['ral', 'busta paga', 'netto in busta'],
    live: false,
  },
  {
    slug: 'calcolo-tfr',
    path: '/calcolo-tfr/',
    name: 'Calcolo TFR',
    description: 'Stima il trattamento di fine rapporto maturato.',
    category: 'lavoro',
    keywords: ['liquidazione', 'trattamento di fine rapporto'],
    live: false,
  },
  {
    slug: 'calcolo-tredicesima',
    path: '/calcolo-tredicesima/',
    name: 'Calcolo tredicesima',
    description: 'Quanto vale la tua tredicesima mensilità.',
    category: 'lavoro',
    keywords: ['13esima', 'mensilità aggiuntiva'],
    live: false,
  },
  {
    slug: 'calcolo-naspi',
    path: '/calcolo-naspi/',
    name: 'Calcolo NASpI',
    description: 'Importo e durata dell’indennità di disoccupazione.',
    category: 'lavoro',
    keywords: ['disoccupazione', 'inps'],
    live: false,
  },
  {
    slug: 'calcolo-pensione',
    path: '/calcolo-pensione/',
    name: 'Calcolo pensione',
    description: 'Una stima della tua pensione futura.',
    category: 'lavoro',
    keywords: ['pensionamento', 'contributi'],
    live: false,
  },
  {
    slug: 'calcolo-iva',
    path: '/calcolo-iva/',
    name: 'Calcolo IVA',
    description: 'Aggiungi l’IVA a un importo: 22%, 10%, 5% o 4%.',
    category: 'iva-tasse',
    keywords: ['aggiungi iva', 'iva 22', 'aliquota iva'],
    live: false,
  },
  {
    slug: 'scorporo-iva',
    path: '/scorporo-iva/',
    name: 'Scorporo IVA',
    description: 'Ricava imponibile e imposta da un prezzo lordo.',
    category: 'iva-tasse',
    keywords: ['togli iva', 'imponibile', 'iva inclusa'],
    live: false,
  },
  {
    slug: 'calcolo-irpef',
    path: '/calcolo-irpef/',
    name: 'Calcolo IRPEF',
    description: 'L’imposta sul reddito per scaglioni.',
    category: 'iva-tasse',
    keywords: ['scaglioni irpef', 'imposta sul reddito'],
    live: false,
  },
  {
    slug: 'calcolo-imu',
    path: '/calcolo-imu/',
    name: 'Calcolo IMU',
    description: 'L’imposta municipale sugli immobili.',
    category: 'iva-tasse',
    keywords: ['imposta casa', 'seconda casa'],
    live: false,
  },
  {
    slug: 'ravvedimento-operoso',
    path: '/ravvedimento-operoso/',
    name: 'Ravvedimento operoso',
    description: 'Sanzioni e interessi per un pagamento in ritardo.',
    category: 'iva-tasse',
    keywords: ['f24 in ritardo', 'sanzioni ridotte'],
    live: false,
  },
  {
    slug: 'calcolo-interessi-legali',
    path: '/calcolo-interessi-legali/',
    name: 'Interessi legali',
    description: 'Gli interessi legali maturati su una somma.',
    category: 'iva-tasse',
    keywords: ['tasso legale', 'interessi'],
    live: false,
  },
];

export function toolsByCategory(category: CategoryId): Tool[] {
  return TOOLS.filter((t) => t.category === category);
}

export function getTool(slug: string): Tool | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
