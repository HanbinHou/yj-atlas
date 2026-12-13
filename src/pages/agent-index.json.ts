import type { APIRoute } from 'astro';
import { catalog } from '../data/catalog';

export const GET: APIRoute = async () => {
  const entries = await catalog();
  return new Response(JSON.stringify(entries), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
