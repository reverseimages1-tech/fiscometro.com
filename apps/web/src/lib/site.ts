/** Site-wide constants. Change the editor name here only. */
export const SITE = {
  name: 'Fiscometro',
  url: 'https://fiscometro.com',
  tagline: 'Calcola il tuo fisco in un clic.',
  disclaimer:
    'Fiscometro non è un sito della Pubblica Amministrazione. I risultati hanno valore indicativo.',
  editor: {
    name: 'Muhammad Tariq',
    profilePath: '/redazione/',
  },
} as const;

export interface SiteLink {
  label: string;
  path: string;
  /** false until the page exists: rendered as plain text with an "in arrivo" badge. */
  live: boolean;
}

export const GUIDE_LINK: SiteLink = { label: 'Guide', path: '/guide/', live: false };

/** Trust and legal pages (spec §12), shown in the footer. */
export const SITE_PAGES: SiteLink[] = [
  { label: 'Chi siamo', path: '/chi-siamo/', live: false },
  { label: 'Metodologia e fonti', path: '/metodologia/', live: false },
  { label: 'Redazione', path: '/redazione/', live: false },
  { label: 'Contatti', path: '/contatti/', live: false },
  { label: 'Privacy', path: '/privacy/', live: false },
  { label: 'Cookie', path: '/cookie/', live: false },
  { label: 'Termini e condizioni', path: '/termini/', live: false },
];

export const METHODOLOGY_LINK = SITE_PAGES[1] as SiteLink;
