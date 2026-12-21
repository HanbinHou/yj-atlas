import { snapshot, hasCloudData, same, rebase, validated } from './sync.js';
import { chooseImport, syncIndicator } from './sync-ui.js';

const base='atlas.place.1.';
const guestKey=base+'guest';
const handoff='atlas.continue';
const empty=()=>({
  name:'我的场地',facts:'',saved:[],notes:[],messages:[],
  draft:'',quotes:[],next:'',uploads:[]
});
export function beginLogin(){
  try { sessionStorage.setItem(handoff,String(Date.now())); } catch {}
  location.assign('/account/login/?next='+encodeURIComponent(location.pathname));
}

function load(key){
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if(data&&['saved','notes','messages','quotes','uploads'].every(k=>Array.isArray(data[k])))
      return {...empty(),...data};
  } catch {}
  return null;
}
function privateData(state){
  return state.notes.length||state.messages.length||state.draft||state.next||state.uploads.length||state.quotes.length;
}
async function readMember(){
  const res=await fetch('/api/auth/me',{cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error('session');
  const {user}=await res.json();
  if(user&&!Number.isSafeInteger(user.id))throw Error('session');
  return user;
}

export async function openWorkspace(validIds){
  const allowed=new Set(validIds);
  let member=null,offline=false;
  try{member=await readMember()}catch{offline=true}
  const key=member?base+'member.'+member.id:guestKey;
  const state=load(key)||empty();
  state.photos ||= crypto.randomUUID();
  state.login=!!member;
  let prior=null,failedSnapshot=null;
  if(member && state.cloud){
    try{prior=validated(state.cloud,member.id,allowed)}catch{}
  }
  delete state.cloud;
  let stale=false,disposed=false,flight=null,changed=()=>{},editing=()=>false;
  const project=()=>snapshot(state,allowed);
  const indicator=member?syncIndicator(()=>stale?location.reload():refresh()):null;

  function cache(){
    if(disposed||stale)return false;
    try {
      const {login,...data}=state;
      if(prior)data.cloud=prior;
      localStorage.setItem(key,JSON.stringify(data));
      return true;
    } catch {
      indicator?.set('本机保存失败');
      return false;
    }
  }
  function apply(value){
    // Private uploads are references into a browser-only IndexedDB namespace.
    const local=state.saved.filter(id=>typeof id==='string'&&id.startsWith('U'));
    Object.assign(state,{name:value.name,facts:value.facts,saved:[...local,...value.saved]});
  }
  function applyRemote(value){
    const before=project();
    if(!same(before,value)){
      apply(value);
      changed();
    }
  }
  function dirty(){
    return !!member && (prior?!same(project(),prior):hasCloudData(project()));
  }
  function save(){
    const ok=cache();
    // Local typing and scroll position changes must not retry a failed POST,
    // or reopen a deliberately postponed conflict resolver.
    if(ok && dirty() && !flight && prior && (!failedSnapshot || !same(project(),failedSnapshot)))run();
    return ok;
  }
  function expire(){
    stale=true;
    indicator?.set('请重新登录');
  }

  async function request(body){
    const res=await fetch('/api/workspace',{
      method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(10000),
      headers:{'x-atlas-client':'workspace',...(body?{'content-type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body),keepalive:true}:{})
    });
    if([401,403].includes(res.status)){expire();throw Error('session')}
    const data=await res.json();
    if(!res.ok&&res.status!==409)throw Error('request failed');
    if(data.userId!==member.id){expire();throw Error('account changed')}
    return {current:validated(data,member.id,allowed),conflict:res.status===409};
  }

  async function reconcile(current){
    if(disposed || stale)return;
    if(!prior){
      // Old builds had no cloud checkpoint. Quarantine the previous local site
      // before displaying the online record. It is never treated as consent.
      const old=project();
      if(hasCloudData(old)&&!same(old,current))state.importCandidate=old;
      prior=current;
      applyRemote(current);
      cache();
      return;
    }
    if(current.revision<prior.revision)return;
    const local=project();
    const {value,conflicts}=rebase(prior,local,current);
    if(conflicts.length){
      const result=await chooseImport({source:'本机',current,incoming:local,conflict:true});
      if(result==='skip')throw Error('unresolved conflict');
      if(result==='current')for(const k of conflicts)value[k]=current[k];
    }
    prior=current;
    applyRemote(value);
    cache();
  }

  async function offerImport(manual=false){
    let fromLogin=false;
    try {
      const started=Number(sessionStorage.getItem(handoff));
      sessionStorage.removeItem(handoff);
      fromLogin=started>0&&Date.now()-started<30*60*1000;
    }catch{}
    if(state.importCandidate && (!state.importDeferred || manual)){
      const incoming=snapshot(state.importCandidate,allowed);
      const choice=await chooseImport({source:'本机旧版',incoming,current:project()});
      if(choice==='skip')state.importDeferred=true;
      else{
        applyRemote({...(choice==='incoming'?incoming:project()),saved:[...new Set([...incoming.saved,...project().saved])]});
        delete state.importCandidate;
        delete state.importDeferred;
      }
      cache();
    }
    const guest=load(guestKey);
    if(!guest || (!manual&&!fromLogin&&state.guestDeferred))return;
    const incoming=snapshot(guest,allowed);
    if(!hasCloudData(incoming) && !(fromLogin&&privateData(guest)))return;
    // A signed-in browser may already contain a discussion or uploaded
    // photographs. Never replace those or share an image namespace.
    const keepPrivate=!!privateData(guest)&&!privateData(state);
    const choice=await chooseImport({source:'访客',incoming,current:project(),keepPrivate});
    if(choice==='skip'){
      state.guestDeferred=true;
      cache();
      return;
    }
    const merged={...(choice==='incoming'?incoming:project()),saved:[...new Set([...incoming.saved,...project().saved])]};
    if(keepPrivate){
      for(const k of ['draft','notes','messages','next','quotes','uploads','photos','find']){
        if(guest[k]!=null)state[k]=guest[k];
      }
      state.saved=guest.saved;
    }else{
      state.quotes=[...new Set([...state.quotes,...guest.quotes.filter(id=>allowed.has(id))])].slice(0,4);
    }
    apply(merged);
    state.guestDeferred=true;
    if(cache()&& (keepPrivate||!privateData(guest)) && JSON.stringify(load(guestKey))===JSON.stringify(guest)){
      try{localStorage.removeItem(guestKey)}catch{}
    }
    changed(keepPrivate);
  }

  async function sync(pull,manual){
    indicator.set('同步中…');
    const first=!prior;
    if(pull||first){
      const {current}=await request();
      await reconcile(current);
      if(first||manual||!initialized)await offerImport(manual);
      initialized=true;
    }
    // Keep a single write in flight. Changes made while waiting are diffed
    // against the acknowledged snapshot and sent in the next iteration.
    for(let attempt=0;dirty()&&!disposed&&!stale;attempt++){
      if(attempt>=6)throw Error('workspace busy');
      const sent={userId:member.id,revision:prior.revision,...project()};
      const {current,conflict}=await request(sent);
      if(disposed||stale)return;
      if(conflict)await reconcile(current);
      else{
        prior=current;
        if(same(project(),sent))applyRemote(current);
        cache();
      }
    }
    failedSnapshot=null;
    if(!disposed&&!stale && cache())indicator.set('已同步');
  }

  let initialized=false;
  function run(pull=false,manual=false){
    if(!member||disposed||stale)return Promise.resolve(false);
    if(flight)return flight;
    flight=sync(pull,manual).then(()=>!stale&&!dirty()).catch(()=>{
      failedSnapshot=project();
      if(!disposed&&!stale&&cache())indicator.set('未同步');
      return false;
    }).finally(()=>{flight=null});
    return flight;
  }
  async function refresh(){
    if(disposed||flight||document.hidden)return;
    try{
      if((await readMember())?.id!==member?.id){
        stale=true;
        location.reload();
        return;
      }
    }catch{
      indicator?.set('未同步');
      return;
    }
    if(member && !editing())await run(true);
  }

  function storage(e){
    if(e.key!==key||disposed||stale)return;
    if(!e.newValue){dispose();location.reload();return}
    const other=load(key);
    if(!other||editing()||flight||dirty())return;
    const siteChanged=other.name!==state.name||other.facts!==state.facts;
    if(member){
      if(!other.cloud || other.cloud.revision<(prior?.revision||0))return;
      let incoming;
      try{incoming=validated(other.cloud,member.id,allowed)}catch{return}
      if(!same(snapshot(other,allowed),incoming))return;
      prior=incoming;
      state.name=other.name;state.facts=other.facts;
    }
    if(JSON.stringify(other.uploads)!==JSON.stringify(state.uploads)){location.reload();return}
    if(JSON.stringify([state.saved,state.quotes])===JSON.stringify([other.saved,other.quotes])&&
       !siteChanged)return;
    state.saved=other.saved;
    state.quotes=other.quotes;
    changed();
  }
  function observe(onChange,isEditing=()=>false){
    changed=onChange;
    editing=isEditing;
    addEventListener('storage',storage);
    addEventListener('online',refresh);
    addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
  }
  function dispose(){
    disposed=true;
    indicator?.destroy();
    removeEventListener('storage',storage);
    removeEventListener('online',refresh);
    removeEventListener('focus',refresh);
    document.removeEventListener('visibilitychange',refresh);
  }
  if(member)await run(true);
  return {
    state,member,offline,key,save,observe,refresh,dispose,
    status:()=>indicator?.get()||'仅保存在本机',
    canImport:()=>!!(state.importCandidate||load(guestKey)&&state.guestDeferred),
    importLocal:()=>run(true,true),
    flush:()=>flight||(dirty()?run():Promise.resolve(true))
  };
}
