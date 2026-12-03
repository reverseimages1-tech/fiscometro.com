import type { APIRoute, GetStaticPaths } from 'astro';
import { placesPayload } from '../../lib/places-data';

// /data/places-<hash>.json: content-hashed, so it can be cached forever.
// The route name ends in ".json" so Astro treats it as a file (no trailing-slash rule).
export const getStaticPaths: GetStaticPaths = () => [{ params: { hash: placesPayload().hash } }];

export const GET: APIRoute = () =>
  new Response(placesPayload().json, { headers: { 'Content-Type': 'application/json' } });
