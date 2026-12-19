import studies from './illustrated-cases.json';
import { renewalTopics } from './renewal-topics';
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

export async function catalog() {
  const [cases, materials, books] = await Promise.all([
    getCollection('cases'),
    getCollection('materials'),
    getCollection('books'),
  ]);

  return [
    ...renewalTopics.map(t => ({
      type: 'topic', typeLabel: '专题', title: t.title, slug: t.id,
      url: `/topics/${t.id}/`, description: t.description,
      subtitle: `${t.label} · ${t.description}`,
      tags: [t.label, ...t.keywords], extra: [],
      body: t.checks.map(row => row.join(' ')).join('\n'),
    })),
    ...studies.map(s => ({
      type: 'case', typeLabel: '案例', title: s.name, slug: s.slug, topic: s.topic,
      url: s.path, description: s.intro,
      subtitle: `外部参考 · ${s.track} · ${s.heading}`,
      tags: [s.en, s.track, s.heading, ...(s.keywords || []), ...s.facts.map(([, value]) => value)].filter(Boolean),
      extra: [s.id, ...s.gallery.map(image => image.title)], body: [s.intro, ...s.sections.map(section => section.title + ' ' + section.copy), ...s.guide.map(row => row.join(' ')), s.limits, s.compare].join('\n'),
    })),
    ...cases.map((entry) => ({
      type: 'case' as const,
      typeLabel: TYPE_LABEL.case,
      subtitle: `${entry.data.architect} · ${entry.data.year} · ${entry.data.location}`,
      slug: entry.id,
      title: entry.data.title,
      url: `/cases/${entry.id}/`,
      description: entry.data.description,
      tags: entry.data.tags || [],
      extra: [
        ...entry.data.materialIds,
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
      subtitle: entry.data.category,
      slug: entry.id,
      title: entry.data.title,
      url: `/materials/${entry.id}/`,
      description: entry.data.description,
      tags: entry.data.tags || [],
      extra: [
        entry.data.category,
        entry.data.canonicalId,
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
      subtitle: `${entry.data.author}${entry.data.year ? ` · ${entry.data.year}` : ''}`,
      slug: entry.id,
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
}
