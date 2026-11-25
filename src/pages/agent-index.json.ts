import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const TYPE_LABEL = {
  case: '案例',
  material: '材料',
  book: '书目',
} as const;

function cleanBody(body: string) {
  return (body || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 3000);
}

function entryBody(entry: { body?: string }) {
  return cleanBody(entry.body || '');
}

export const GET: APIRoute = async () => {
  const [cases, materials, books] = await Promise.all([
    getCollection('cases'),
    getCollection('materials'),
    getCollection('books'),
  ]);

  const entries = [
    ...cases.map((entry) => ({
      type: 'case' as const,
      typeLabel: TYPE_LABEL.case,
      title: entry.data.title,
      url: `/cases/${entry.id}/`,
      description: entry.data.description,
      tags: entry.data.tags || [],
      extra: [
        entry.data.architect,
        entry.data.location,
        String(entry.data.year),
        entry.data.type,
        ...(entry.data.materials || []),
      ].filter(Boolean),
      body: entryBody(entry),
    })),
    ...materials.map((entry) => ({
      type: 'material' as const,
      typeLabel: TYPE_LABEL.material,
      title: entry.data.title,
      url: `/materials/${entry.id}/`,
      description: entry.data.description,
      tags: entry.data.tags || [],
      extra: [
        entry.data.category,
        entry.data.subcategory,
        ...(entry.data.aliases || []),
        ...(entry.data.scenarios || []),
        ...(entry.data.properties || []).map((p) => `${p.name}: ${p.value}`),
        entry.data.supplier?.name,
      ].filter(Boolean),
      body: entryBody(entry),
    })),
    ...books.map((entry) => ({
      type: 'book' as const,
      typeLabel: TYPE_LABEL.book,
      title: entry.data.title,
      url: `/books/${entry.id}/`,
      description: entry.data.summary,
      tags: entry.data.tags || [],
      extra: [
        entry.data.author,
        entry.data.category,
        entry.data.readingPath,
        entry.data.year ? String(entry.data.year) : '',
      ].filter(Boolean),
      body: entryBody(entry),
    })),
  ];

  return new Response(JSON.stringify(entries), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
