import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { coverInfo } from '../../data/card-cover';

export async function getStaticPaths() {
  const cases = await getCollection('cases');
  const paths = new Map();
  for (const entry of cases) {
    if (!entry.data.images[0]) continue;
    const cover = await coverInfo(entry.data.images[0]);
    for (const { name, width, file } of cover.variants) {
      paths.set(name, { params: { name }, props: { width, file } });
    }
  }
  return [...paths.values()];
}

export const GET: APIRoute = async ({ props }) => {
  const bytes = await sharp(props.file).rotate().resize({ width: props.width, withoutEnlargement: true })
    .webp({ quality: 78 }).toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } });
};
