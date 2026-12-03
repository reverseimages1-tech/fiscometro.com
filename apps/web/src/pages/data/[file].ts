import type { APIRoute, GetStaticPaths } from 'astro';
import { placesPayload } from '../../lib/places-data';

// /data/places-<hash>.json: content-hashed, so it can be cached forever.
export const getStaticPaths: GetStaticPaths = () => {
  const { url } = placesPayload();
  return [{ params: { file: url.replace('/data/', '') } }];
};

export const GET: APIRoute = () =>
  new Response(placesPayload().json, { headers: { 'Content-Type': 'application/json' } });
