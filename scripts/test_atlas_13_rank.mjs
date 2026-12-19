// node scripts/test_atlas_13_rank.mjs [可选的 drafts.json 路径]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atlasRank } from '../src/scripts/atlas/rank.js';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const published = read(new URL('../src/data/illustrated-cases.json', import.meta.url));
const source = process.argv[2] ? [
  ...published.filter(item => ['C001', 'P001'].includes(item.hero.id)),
  ...read(process.argv[2])
] : published;
const studies = source.map(item => ({
  ...item,
  id: item.id || (/^[AP]\d{2}$/.test(item.en) ? item.en : item.hero.id.replace(/\d{3}$/, ''))
}));
const projects = studies.map(item => item.id);
assert.deepEqual([...projects].sort(), ['A01','A02','A03','A04','A05','A06','C','P','P01','P02','P03','P04','P05']);
const parent = new Map(), images = new Map();
for (const study of studies) {
  parent.set(study.id, study.id);
  for (const image of [study.hero, ...study.gallery, ...study.sections.flatMap(part => part.images)]) {
    if (parent.has(image.id)) assert.equal(parent.get(image.id), study.id);
    parent.set(image.id, study.id);
    images.set(image.id, image);
  }
}
const ids = [...parent.keys()];
let checks = 0;
function search(query, options = {}) {
  const response = atlasRank({query, studies, ids, ...options});
  const {ranked, tags, gap} = response;
  assert.ok(Array.isArray(tags) && tags.length <= 6 && typeof gap === 'string');
  assert.equal(ranked.length, new Set(options.ids || ids).size);
  assert.ok(!/两个案例|暂缺厂房/.test(gap));
  assert.ok(ranked.every(({score, why}, i) => Number.isFinite(score) && score >= 0 &&
    (!i || score <= ranked[i - 1].score) && typeof why === 'string' && why.length > 0));
  const hits = ranked.filter(row => row.score > 0);
  checks++;
  return {hits, gap, projects: [...new Set(hits.map(row => parent.get(row.id)))]};
}

assert.deepEqual(search('').projects, projects);
for (const [query, expected] of [
  ['社区小菜场低成本改造','A05'], ['高差口袋公园','P01'], ['首钢','A02'],
  ['杭州工业遗产公园','P05'], ['旧厂房','A01'], ['上生新所','C'], ['杨浦滨江','P04'],
  ['旧砖','A01'], ['沉淀池','A02'], ['车库顶板','A03'], ['瑞虹天地','A04'],
  ['低预算菜市场','A05'], ['杭州历史街区','A06'], ['雨水花园下沉绿地','P01'],
  ['桥下运动场','P02'], ['宁波市集','P03'], ['工业岸线','P04'], ['钢厂工业遗址','P05'],
  ['曹杨百禧公园','P'], ['上生·新所分期开放','C'], ['上生新所院落停留','C']
]) {
  const result = search(query);
  assert.equal(result.projects[0], expected, query + ' → ' + result.projects);
}
for (const [query, expected] of [
  ['杭州',['A06','P05']], ['北京',['A02']], ['武汉',['A01']], ['宁波',['P03']],
  ['上海',['C','P','A03','A04','A05','P01','P02','P04']],
  ['资产盘活',['C','A01','A02','A03','A04','A05','A06']],
  ['公共空间',['P','P01','P02','P03','P04','P05']]
]) assert.deepEqual(search(query).projects.sort(), expected.sort(), query);

for (const study of studies) {
  assert.deepEqual(search(study.name).projects, [study.id], study.name);
  const part = study.id + '-S1';
  assert.deepEqual(search(part, {ids: [...ids, part]}).hits.map(hit => hit.id), [part]);
  assert.deepEqual(search(part).projects, [study.id]);
  const related = search('', {seed: study.hero.id}).projects;
  assert.ok(related.length > 0 && related.length <= 4 && !related.includes(study.id), study.name);
}
for (const id of ids) {
  const {hits} = search(id.toLowerCase());
  assert.deepEqual(hits.map(hit => hit.id), [id], id);
  assert.doesNotMatch(hits[0].why, /未找到|没有图注/);
}
for (const [query, expected] of [['泳池','C003'], ['横剖面','P007'], ['七夕廊桥','P011'],
  ['上生新所台阶','C001'], ['中心广场平面','A01-33']]) assert.equal(search(query).hits[0]?.id, expected, query);
assert.ok(search('图纸').hits.every(hit => images.get(hit.id)?.diagram));
assert.ok(search('不要连廊').hits.every(hit => !/连廊|廊桥|步行桥/.test(images.get(hit.id)?.title || '')));
for (const query of ['小提琴调音教程','星际飞船燃料','A01-999','P05-999']) {
  const result = search(query, {site: '老厂房，保留建筑', seed: 'C003'});
  assert.equal(result.hits.length, 0, query);
  assert.ok(result.gap);
}
assert.equal(atlasRank({query:'上生新所', ids:['C','P']}).ranked[0].id, 'C');
assert.equal(atlasRank({query:'曹杨百禧', ids:['C','P']}).ranked[0].id, 'P');
console.log(`通过 ${checks} 组检索，覆盖 ${projects.length} 篇案例，${images.size} 张原编号图。`);
