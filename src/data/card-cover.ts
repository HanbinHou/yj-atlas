import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

export async function coverInfo(encoded: string) {
  const url = decodeURIComponent(encoded);
  if (!url.startsWith('/images/cases/') || url.includes('..')) throw new Error(`Invalid local cover: ${url}`);
  const file = `public${url}`;
  const bytes = await readFile(file);
  const { width, height } = await sharp(bytes).metadata();
  const key = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const widths = [420, 800, 1200].filter(w => w < width);
  widths.push(Math.min(width, 1200));
  const variants = widths.map(w => ({ name: `${key}-${w}`, width: w, file }));
  const srcset = variants.map(v => `/covers/${v.name}.webp ${v.width}w`).join(', ');
  return { width, height, variants, srcset, src: `/covers/${variants[0].name}.webp` };
}
