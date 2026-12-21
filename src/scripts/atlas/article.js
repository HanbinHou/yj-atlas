import { openWorkspace } from './store.js';

const article = document.querySelector('[data-study-refs]');
const refs = JSON.parse(article.dataset.studyRefs);
const get = id => document.getElementById('study-' + id);
const viewer = get('photo-viewer');
const photoActions = get('photo-actions');
const photos = [...article.querySelectorAll('#gallery [data-study-image]')];
const groups = [...article.querySelectorAll('[data-study-actions]')];
const tray = get('tray');
const picks = get('picks');
const feedback = get('feedback');
const limit = 4;
let ws, current = 0, timer;

for (const group of groups) {
  group.append(get('controls').content.cloneNode(true));
}

function notify(text) {
  clearTimeout(timer);
  (viewer.open ? viewer : article).append(feedback);
  feedback.textContent = text;
  timer = setTimeout(() => { feedback.textContent = ''; }, 2600);
}

function paintGroup(group) {
  const id = group.dataset.studyActions;
  for (const button of group.querySelectorAll('[data-study-toggle]')) {
    const key = button.dataset.studyToggle;
    const on = !!ws?.state[key].includes(id);
    const save = key === 'saved';
    const label = save ? (on ? '已收藏' : '收藏') : (on ? '已选' : '选入对话');
    button.disabled = !ws;
    button.setAttribute('aria-pressed', String(on));
    button.querySelector('span').textContent = label;
    button.setAttribute('aria-label', label + ' · ' + (refs[id]?.[0] || id));
    button.title = on ? (save ? '取消收藏' : '取消选择') : label;
  }
}

function render() {
  for (const group of groups) paintGroup(group);
  const ids = ws?.state.quotes || [];
  tray.hidden = get('take').hidden = !ids.length;
  get('count').textContent = `已选 ${ids.length} / ${limit}`;
  get('take').textContent = `带到我的场地 (${ids.length}) →`;
  picks.replaceChildren();
  for (const id of ids) {
    const [title, thumb] = refs[id] || ['场地照片', ''];
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.remove = id;
    button.title = '移除 ' + title;
    button.setAttribute('aria-label', button.title);
    if (thumb) {
      const image = new Image();
      image.src = thumb;
      image.alt = '';
      button.append(image);
    }
    const tag = document.createElement('span');
    tag.textContent = !thumb ? '现场' : /^(?:C|P|[AP]\d{2})$/.test(id) ? '案例' : id.includes('-S') ? '段落' : id;
    button.append(tag);
    picks.append(button);
  }
}

function change(key, id) {
  if (!ws) return;
  const before = ws.state[key];
  const remove = before.includes(id);
  const saved = key === 'saved';
  if (id && !remove && !saved && before.length >= limit) {
    notify('一次最多选 4 条。请先移除一条，或收藏后再用。');
    return;
  }
  const next = !id ? [] : remove ? before.filter(item => item !== id)
    : saved ? [id, ...before] : [...before, id];
  ws.state[key] = next;
  if (!ws.save()) {
    ws.state[key] = before;
    notify('保存失败，请检查浏览器存储空间后重试。');
    return;
  }
  render();
  if (saved) notify(remove ? '已取消收藏' : '已收藏到我的场地');
  else notify(!id ? '已清空选择' : remove ? '已移出对话' : `已选入对话 · ${next.length} / ${limit}`);
}

function showPhoto(position) {
  current = (position + photos.length) % photos.length;
  const link = photos[current];
  const { studyImage: id, title, credit, source, license } = link.dataset;
  get('photo-img').src = link.href;
  get('photo-img').alt = get('photo-title').textContent = title;
  get('photo-credit').textContent = credit;
  get('photo-source').href = source;
  get('photo-file').href = link.href;
  get('photo-license').hidden = !license;
  if (license) get('photo-license').href = license;
  else get('photo-license').removeAttribute('href');
  get('photo-count').textContent = `${current + 1} / ${photos.length}`;
  get('similar').href = '/?similar=' + encodeURIComponent(id);
  photoActions.dataset.studyActions = id;
  paintGroup(photoActions);
  if (!viewer.open) viewer.showModal();
}

article.addEventListener('click', event => {
  const target = event.target.closest('a, button');
  if (!target) return;
  if (target.dataset.studyImage && viewer.showModal) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = photos.findIndex(link => link.dataset.studyImage === target.dataset.studyImage);
    if (index < 0) return;
    event.preventDefault();
    showPhoto(index);
  } else if (target.dataset.studyToggle) {
    change(target.dataset.studyToggle, target.closest('[data-study-actions]').dataset.studyActions);
  } else if (target.dataset.remove) {
    const index = [...picks.children].indexOf(target);
    change('quotes', target.dataset.remove);
    (picks.children[index] || picks.lastElementChild)?.focus({ preventScroll: true });
  } else if (target === get('clear')) {
    change('quotes');
  }
});
get('photo-close').addEventListener('click', () => viewer.close());
get('prev').addEventListener('click', () => showPhoto(current - 1));
get('next').addEventListener('click', () => showPhoto(current + 1));
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showPhoto(current + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const { left, right, top, bottom } = viewer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    viewer.close();
  }
});

async function refresh() {
  ws?.dispose();
  ws = null;
  render();
  try {
    ws = await openWorkspace(Object.keys(refs));
    ws.observe(render);
    if(ws.offline)notify('暂时无法确认登录状态，正在使用访客空间。');
    render();
  } catch {
    notify('暂时无法读取我的场地，仍可浏览图文。');
  }
}
refresh();
window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
