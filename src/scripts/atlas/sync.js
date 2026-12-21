// Only the explicit allow-list of curated references is portable. No guest
// content, conversations, arbitrary URLs, upload IDs or photos in this DTO.
export const defaultName='我的场地';
export function snapshot(data, allowed){
  return {
    name: typeof data.name==='string' && data.name.trim() || defaultName,
    facts: typeof data.facts==='string' ? data.facts.trim() : '',
    saved: [...new Set(data.saved.filter(id=>allowed.has(id)))]
  };
}
export const hasSite = data => data.name!==defaultName || !!data.facts;
export const hasCloudData = data => hasSite(data) || data.saved.length>0;
export function same(a,b){
  return a.name===b.name && a.facts===b.facts && a.saved.length===b.saved.length &&
    a.saved.every((id,i)=>id===b.saved[i]);
}

// Replay only changes made since we read base. A removed bookmark must not
// reappear just because an older device adds a different one.
export function rebase(base,local,remote){
  const prior=new Set(base.saved), localSet=new Set(local.saved);
  const added=local.saved.filter(id=>!prior.has(id));
  const kept=remote.saved.filter(id=>!prior.has(id)||localSet.has(id));
  const value={saved:[...new Set([...added,...kept])]};
  const conflicts=[];
  for(const field of ['name','facts']){
    const changed=local[field]!==base[field];
    value[field]=changed ? local[field] : remote[field];
    if(changed && remote[field]!==base[field] && remote[field]!==local[field]) conflicts.push(field);
  }
  return {value,conflicts};
}

export function validated(data,userId,allowed) {
  if(!data || data.userId!==userId || !Number.isSafeInteger(data.revision) || data.revision<0 ||
     typeof data.name!=='string' || typeof data.facts!=='string' ||
     !Array.isArray(data.saved) || !data.saved.every(id=>allowed.has(id))) throw Error('invalid workspace');
  return {userId,revision:data.revision,...snapshot(data,allowed)};
}
