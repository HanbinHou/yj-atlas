// Membership comes only from the existing same-origin session.
// Drafts and selections live on this device and are isolated by member.
const base = 'atlas.place.1.';
const guestKey = base + 'guest';
const handoff = 'atlas.continue';
const empty = () => ({
  name: '我的场地', facts: '', saved: [], notes: [], messages: [],
  draft: '', quotes: [], next: '', uploads: []
});
export function beginLogin(){
  try { sessionStorage.setItem(handoff, String(Date.now())); } catch {}
  location.assign('/account/login/?next=' + encodeURIComponent(location.pathname));
}
function load(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (raw && ['saved','notes','messages','quotes','uploads'].every(k => Array.isArray(raw[k])))
      return {...empty(), ...raw};
  } catch {}
  return null;
}
export async function openWorkspace() {
  let member = null, offline = false;
  try {
    const res = await fetch('/api/auth/me', { cache:'no-store', signal:AbortSignal.timeout(6000) });
    if (!res.ok) throw Error('session');
    const {user} = await res.json();
    if(user?.id != null) member = user;
    else if(user) offline = true;
  } catch { offline = true; }
  const key = member ? base + 'member.' + member.id : guestKey;
  let state = load(key), carry = false;
  if(member){
    try {
      const t = Number(sessionStorage.getItem(handoff));
      sessionStorage.removeItem(handoff);
      if(t && Date.now()-t < 30*60*1000) {
        const visitor = load(guestKey);
        if(visitor && !state){
          state=visitor;
          carry=true;
        } else if(visitor && state){
          // Never overwrite an existing member's notes or discussion.
          state.saved=[...new Set([...state.saved,...visitor.saved.filter(k=>!k.startsWith('U'))])];
          state.quotes=[...new Set([...visitor.quotes.filter(k=>!k.startsWith('U')),...state.quotes])].slice(0,4);
          if(!state.messages.length)state.messages=visitor.messages;
          if(!state.draft)state.draft=visitor.draft;
        }
      }
    } catch {}
  }
  state ||= empty();
  // Image bytes stay in IndexedDB, scoped by the workspace that created them.
  state.photos ||= crypto.randomUUID();
  state.login = !!member;
  function save(){
    try {
      const {login,...data}=state;
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {return false;}
  }
  if (carry && save()) {
    try { localStorage.removeItem(guestKey); } catch {}
  }
  return {state,member,offline,key,save};
}
