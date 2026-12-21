import '../../styles/atlas-sync.css';

// Site text and account information are never parsed as HTML.
function node(tag,text,parent){
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  parent.append(el);
  return el;
}

export function syncIndicator(retry){
  const el=node('div','',document.body);
  el.className='atlasCloudAlert';
  el.hidden=true;
  const text=node('span','',el);
  text.setAttribute('role','status');
  const action=node('button','重试',el);
  action.type='button';
  action.addEventListener('click',retry);
  let current='读取云端场地…';
  function set(state){
    current=state;
    document.querySelectorAll('[data-cloud-status]').forEach(n=>{n.textContent=current});
    const failed=state==='未同步';
    const expired=state==='请重新登录';
    const localFailed=state==='本机保存失败';
    text.textContent=expired?'登录已过期或账号已切换。':localFailed?'请检查浏览器存储空间。':'云端未同步，已留在本机。';
    action.textContent=expired?'刷新页面':'重试';
    el.hidden=!(failed||expired||localFailed);
    el.dataset.state=state;
  }
  return {set,get:()=>current,destroy:()=>el.remove()};
}

export function chooseImport({source, incoming, current, conflict=false, keepPrivate=false}){
  const dialog=node('dialog','',document.body);
  dialog.className='atlasCloudDialog';
  dialog.setAttribute('aria-labelledby','atlasCloudHeading');
  node('h2',conflict?'两台设备都修改了场地':'合并'+source+'的资料？',dialog).id='atlasCloudHeading';
  node('p',conflict?'请选择要保留的场地资料，收藏会按两边的增减合并。':
    '将 '+incoming.saved.length+' 条公开收藏与场地资料合并到当前账号。聊天、草稿、讨论单和现场照片不会上传。',dialog);
  if(keepPrivate)node('p','同时在本机把访客对话和照片移入这个账号。',dialog);
  const choices=node('div','',dialog);
  function version(label,site,id,checked){
    const l=node('label','',choices);
    const radio=node('input','',l);
    Object.assign(radio,{type:'radio',name:'atlasChoice',value:id,checked});
    const info=node('span','',l);
    node('b',label+' · '+site.name,info);
    node('span',site.facts||'尚未填写场地情况',info);
  }
  const existing=current.facts||current.name!=='我的场地';
  const importing=incoming.facts||incoming.name!=='我的场地';
  const different=(current.name!==incoming.name||current.facts!==incoming.facts);
  if(conflict||(existing&&importing&&different)){
    version(conflict?'云端':'当前场地',current,'current',true);
    version(source,incoming,'incoming',false);
  } else if(importing) {
    node('b',incoming.name,choices);
    if(incoming.facts)node('p',incoming.facts,choices);
  }
  const footer=node('div','',dialog);
  footer.className='atlasCloudActions';
  const skip=node('button',conflict?'稍后处理':'暂不合并',footer);
  const ok=node('button',conflict?'确认版本':'合并到我的场地',footer);
  skip.type=ok.type='button';
  skip.onclick=()=>dialog.close('skip');
  ok.onclick=()=>dialog.close(dialog.querySelector('input:checked')?.value || (importing?'incoming':'current'));
  const result=new Promise(resolve=>dialog.addEventListener('close',()=>{
    dialog.remove();
    resolve(dialog.returnValue||'skip');
  },{once:true}));
  dialog.showModal();
  return result;
}
