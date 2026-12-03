import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Tool page content (spec §10): every page carries its sources, FAQ, editor and dates.
const tools = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/tools' }),
  schema: z.object({
    /** H1 */
    title: z.string(),
    /** <title>, max 60 characters */
    seoTitle: z.string().max(60),
    /** Meta description, max 155 characters */
    description: z.string().max(155),
    /** 1–2 lines under the H1, primary keyword early */
    intro: z.string(),
    primaryKeyword: z.string(),
    secondaryKeywords: z.array(z.string()).default([]),
    category: z.enum(['codice-fiscale', 'lavoro', 'iva-tasse']),
    tool: z.enum(['CodiceFiscaleCalcolo', 'CodiceFiscaleInverso', 'VerificaCodiceFiscale']),
    toolMode: z.enum(['standard', 'estero', 'neonato']).default('standard'),
    related: z.array(z.string()).min(2),
    editor: z.string(),
    aiAssisted: z.boolean(),
    /** Set by the editor after the fact-check protocol (spec §16); null until then. */
    factCheckedAt: z.coerce.date().nullable(),
    updatedAt: z.coerce.date(),
    sources: z.array(z.object({ label: z.string(), url: z.url() })).min(1),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).min(3),
    /** "Cronologia aggiornamenti" (spec §16) */
    changelog: z.array(z.object({ date: z.coerce.date(), note: z.string() })).min(1),
  }),
});

export const collections = { tools };
