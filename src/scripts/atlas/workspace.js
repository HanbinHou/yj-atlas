import studies from '../../data/illustrated-cases.json';
import { openWorkspace, beginLogin } from './store.js';
import { createQuota } from './quota.js';
import { atlasRank } from './rank.js';

async function mount() {
const cases=structuredClone(studies), images={}, seal='/brand-yj-seal.png';
let clearing=false, timer;
const idsForSite=()=>projectIds;
const studyFor=id=>cases.find(c=>c.id===id);
const $=s=>document.querySelector(s), out=$('#thread'), side=$('#side'), pop=$('#pop'), light=$('#light'), modal=$('#formModal'), input=$('#ask');
const h=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
spark:'M11 2C12 9 14 11 21 12C14 13 12 15 11 22C10 15 8 13 1 12C8 11 10 9 11 2Z M19 1V7 M16 4H22',
arrow:'M4 12H20M14 6l6 6-6 6',right:'m9 5 7 7-7 7',back:'M20 12H4M10 6l-6 6 6 6',up:'M12 20V4M5 11l7-7 7 7',plus:'M5 12h14M12 5v14',x:'M6 6l12 12M6 18L18 6',
ref:'M5 6H3v7h6V6H5M9 13q0 5-5 6 M16 6h-1v7h6V6h-5M21 13q0 5-5 6',
addImage:'M12 4H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-7 M3 17l6-6 6 6 3-3 3 3 M18 2v7m-3.5-3.5h7M8 7h.1',
factory:'M2 21V11l7-4v4l6-4v4l6-4v14H2ZM4 10V3h3l.5 5M6 15v2m5-2v2m5-2v2',
compass:'M12 2a10 10 0 1 0 .01 0zm4 6-2.5 5.5L8 16l2.5-5.5L16 8Z',
layers:'m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
save:'M5.5 4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v17L12 17l-6.5 4Z',
file:'M5 2h9l5 5v15H5zM13 2v6h6M9 12h6M9 16h5',
search:'M11 3a8 8 0 1 0 .01 0ZM17 17l5 5',
dot:'M12 8a4 4 0 1 0 .01 0Z',edit:'M15 5l4 4M4 20l1-5L17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L9 19l-5 1ZM14 20h7',
check:'m4 12 5 5L20 6',down:'m6 9 6 6 6-6',user:'M12 3a4 4 0 1 0 .01 0ZM4 21a8 7 0 0 1 16 0',
info:'M12 2a10 10 0 1 1-.01 0ZM12 11v6M12 7h.01',print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3',stop:'M6 6h12v12H6Z',
again:'M3 10a9 9 0 1 1 2 8M3 4v6h6',copy:'M8 8h12v13H8zM4 15V3h12',
panel:'M3 4h18v16H3zM14 4v16M17 8h1m-1 3h1', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6', trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'};
const ic=(n,size=18,fill=false)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>';
const B=(act,content,cl='',id='',title='')=>'<button type="button" class="'+cl+'" data-a="'+act+'" data-id="'+h(id)+'"'+(title?' aria-label="'+h(title)+'" title="'+h(title)+'"':'')+'>'+content+'</button>';
const closeBtn=(a='close')=>B(a,ic('x',20),'iBtn','','关闭');
const tag=(url,txt)=>/^https:\/\//.test(url)?'<a href="'+h(url)+'" target="_blank" rel="noreferrer">'+h(txt)+' ↗</a>':h(txt);
const db={},allPics=[];

cases.forEach(c=>{
 const id=c.id;db[id]={id,title:c.name,project:c.name,kind:'案例',pic:c.hero.id,note:c.intro+' '+c.compare+' '+c.limits,case:id,source:'https://yjatlas.com'+c.path};
 c.sections.forEach((p,j)=>{let k=id+'-S'+(j+1);p.id=k;db[k]={id:k,title:p.title,kind:'段落',project:c.name,pic:p.images[0].id,case:id,note:p.copy}});
 for(let pic of [...c.gallery,...c.sections.flatMap(x=>x.images),c.hero]){if(db[pic.id])continue;images[pic.id]=pic.thumb;
 let part=c.sections.find(x=>x.images.some(t=>t.id===pic.id));
 db[pic.id]={...pic,pic:pic.id,case:id,project:c.name,note:pic.title+'。'+(part?part.copy:c.compare)};allPics.push(pic.id)}
});
const ws=await openWorkspace(Object.keys(db)), S=ws.state;
const currentKey=ws.key;
const quota=createQuota(ws.member,()=>{compose();updateFind()});
const saved=id=>S.saved.includes(id), uniq=a=>[...new Set(a)],photo=(id,cl='')=>{let d=db[id],url=cl==='detailpic'&&d?.large?d.large:images[d?.pic];return url?'<img decoding="async" loading="lazy" class="'+cl+'" alt="'+h(d.title)+'" src="'+url+'">':'<span class="missing">图片不可用</span>'};
function persist(){if(!clearing)$('#warn').hidden=ws.save()}
let menu='lib', picType='all', libPage='all', busy=null, prevNote='', currentLight='', dialogState=null;
const narrow=()=>matchMedia('(max-width:880px)').matches;
const toastNode=$('#toast');function notify(txt){const t=toastNode;const parent=[modal,light,pop].find(x=>x.open)||document.body;if(t.parentElement!==parent)parent.appendChild(t);t.textContent=txt;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{t.hidden=true;document.body.appendChild(t)},2900)}
function panel(dlg,title,body,style=''){dlg.className=style;dlg.innerHTML='<div class="dialogTop between"><h2 id="'+(dlg===modal?'formTitle':dlg===light?'lightTitle':'popTitle')+'">'+h(title)+'</h2>'+closeBtn()+'</div><div class="inner">'+body+'</div>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0;dlg.querySelector('.inner').scrollTop=0}
function closeAll(){[modal,light,pop].forEach(e=>{if(e.open)e.close()});side.classList.remove('raised');document.body.classList.remove('shade')}
function titleText(m){return '<div class="kicker">'+ic('spark',16)+' '+h(m)+'</div>'}
function art(){
 let a='<svg class="drawing" viewBox="0 0 520 176" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">';
 const line=(d,c='#938c7c',w=.95)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
 const rows=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const tree=(x,y,s)=>'<g transform="translate('+x+','+y+') scale('+s+')">'+line('M0 0v-47m0 33 17-17M0-26l-13-15M0-8l-14-15M-6-12q-21 2-18-15-7-10 6-19 1-11 13-10 6-11 16-2 11-2 12 13 10 9 1 17 2 15-20 15M-17-36l4-6m-6 15 6-8m27-16 3 5m-2 7 4-4','#a7a795',1)+'</g>';
 a+='<circle cx="352" cy="68" r="50" fill="#f6dbcd"/>'+line('M0 161H503M87 166H399M230 170H472M72 64h68m-42-4h67M368 43h90m-57-5h69M23 113h452','#ccc5b7',.7);
 a+=line('M138 139V55l23-11 23 11v20l-23 8-23-8m0-20 23 9 23-9m-23 9v19m-19-6v60m38-60v33m-19-27v41m-18-36 17 22m-17 0 17-22m1-4 18 18m-18 4 18-22M141 68l19 8 21-8');
 a+=line('M278 132l6-113h10l6 113m-17-105h12m-12 3h12m-11-12v-4h10v4m-7 18-3 77m7-77 2 77','#a84d3c',1.2);
 a+=line('M107 158v-41l45-24 53 22v41m-98-39 99 1M152 93l69-4 44 18v47m-60-39 60-8m-97-6 65-6M176 104l63-6M185 108l61-7m-49 11 59-8M113 159l92-3 60-2M153 102v10m-5-5h10');
 a+=rows(5,i=>line('M'+(115+i*18)+' 153v-24a6 6 0 0 1 12 0v24zm6 0v-29m-6 10h12m-12 9h12'));
 a+=rows(4,i=>line('M'+(211+i*13)+' '+(151-i*.4)+'v-26l8-1v27zm4-1v-23m-4 7h8m-8 8h8'));
 a+=line('M264 111l42-27v24l44-28v23l46-27v24l43 17v40m-175-46 42-3 44-5 46-3M264 155l133-5 42 7m-42-57v50m-134-31 133-10M264 140l132-9m-133 13 133-9M305 85l44-5 46-4 41 18v22m-35-14v49');
 a+=rows(12,i=>line('M'+(271+i*10.3)+' '+(135-i*.66)+'v-13l6-.4v13Zm3 0v-13M'+(271+i*10.3)+' '+(155-i*.36)+'v-12','#9a917f',.85));
 a+=line('M49 160v-34l17-9 39 6v36M50 128l55 1m303-17 20 8v32m-13-37v38m8-34v36M56 154h47m-39-22v22m6-22v22m7-22v22m7-22v22m7-22v22');
 a+=tree(44,161,.8)+tree(96,162,1.14)+tree(448,161,1.15)+tree(479,161,.76)+tree(243,163,.63);
 return a+line('M74 156h28m300 2h53m-219-3h26m67 3h45M15 161l6-7 5 4 5-12 9 13m420 1 6-10 12 10','#858577')+'</svg>'
}

function bar(){
 $('#top').innerHTML=siteNav();
 document.body.classList.toggle('logged',S.login);
 $('#chatH').innerHTML='<div class="row"><b>'+ic('spark',20)+' 场地助手</b>'+ (S.messages.length?B('reset',ic('again',15)+' 新对话','mini','','新对话'):'')+'</div>'+'<div class="row">'+B('sheet',ic('file',16)+' 讨论单'+(S.notes.length?' '+S.notes.length:''),'mini sheetGo')+B('carry',ic('search',16)+' 带着条件找参考','mini inChatFind')+B('openSide',ic('panel',17)+' 场地资料','mobileBtn')+'</div>';
 $('#chatH').classList.toggle('noHead',!S.login&&!S.messages.length&&!S.notes.length);
}
function greeting(){
 const ref=uniq([...S.saved,'C001','P005','C003']).slice(0,3);
 let opt=[['compass','这块地能做什么','帮我梳理可能的方向'],['search','找相似案例','按我的条件找参考'],['layers','先改哪一部分','讨论首期怎么做'],['save','分析我的收藏','从案例和图纸里找思路']];
 return '<div class="welcome"><div class="intro"><div class="introText">'+(S.login?'':titleText('AI 场地助手'))+'<h1>'+(S.login?(S.facts?'接着聊聊这块地吧':'从你的场地聊起'):'这块场地，可以做什么？')+'</h1><p>'+(S.login?'引用'+(narrow()?'场地资料里':'右侧')+'的案例或图片，和我一起比较。':'说说场地的现状，或者从下面选一件事开始。')+'</p></div>'+art()+'</div><div class="tasks">'+opt.map(([a,b,c],i)=>B('start','<span class="ico">'+ic(a,22)+'</span><span><b>'+b+'</b><small>'+c+'</small></span>'+ic('arrow',18),'task',i)).join('')+'</div>'+
 (S.login?'<div class="simpleTip">'+ic('ref')+'<span>把图片放进对话，试着问「哪些做法能用在我的场地？」</span></div>':
 '<div class="between subH"><h3>'+(S.saved.length>=3?'从收藏开始':'从一张图开始')+'</h3>'+B('discover','浏览案例 '+ic('right',15),'mini')+'</div><div class="startpics">'+ref.map(id=>{let d=db[id];return B('quote',photo(id)+'<span>'+h(d.project)+'<small>'+h(d.kind==='案例'?d.kind:d.title.split(' · ')[0])+'</small></span><i>'+ic(S.quotes.includes(id)?'check':'plus',16)+'</i>','startpic',id,'引用 '+d.title)}).join('')+'</div>')+'</div>'
}
function textHTML(t,caseOnly=false){
 return h(t).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/^#{1,4}\s+(.+)$/gm,'<b>$1</b>').replace(/\[([A-Z][A-Z0-9-]*)\]/g,(v,id)=>{
  if(!db[id])return v;
  const target=db[id].case;
  if(caseOnly)return target?B('article','['+target+']','cite',target,'查看 '+db[target].title):v;
  return B('view','['+id+']','cite',id,db[id].title)
 })
}
function chip(id,remove=false){
 const o=db[id];if(!o)return '';
 return '<span class="chip">'+B('view',photo(id)+'<span><small>'+h(o.kind==='案例'?o.kind:o.project)+'</small><b>'+h(o.title)+'</b></span>','chipbody',id,'查看 '+o.title)+(remove?B('unquote',ic('x',15),'unchip',id,'移除引用 '+o.title):'')+'</span>'
}
function answers(m,i){
 if(m.role==='hint')return '<article class="message agent"><div class="byline">'+ic('spark',18)+' 场地助手</div><div class="bubble">'+h(m.text)+'</div><div class="row chips options">'+m.options.map(t=>B('quick',h(t),'soft',t)).join('')+'</div></article>';
 let sent=m.role==='user',error=m.role==='error',evi=uniq([...(m.ids||[]),...Array.from((m.text||'').matchAll(/\[([CP]\d{3}|[AP]\d{2}-\d{2,3})\]/g),a=>a[1])]).filter(id=>db[id]);
 return '<article class="message '+(sent?'owner':'agent')+'">'+(sent?'':'<div class="byline">'+ic('spark',18)+' Atlas <small>'+h(m.source||'场地助手')+'</small></div>')+(sent&&evi.length?'<div class="chips">'+evi.map(id=>chip(id)).join('')+'</div>':'')+'<div class="bubble">'+(sent?(m.find?'<small class="findFrom">找参考</small>':'')+h(m.text):textHTML(m.text))+'</div>'+
 (error?'<div class="row ops">'+B('retry',ic('again',15)+' 重新编辑','mini',i)+'</div>':sent?'':(m.links?.length?'<div class="results">'+m.links.filter(x=>db[x]).map(id=>B('view',photo(id)+'<span>'+h(db[id].title)+'<small>'+h(db[id].project)+' · '+h(db[id].kind)+'</small></span>','res',id)).join('')+'</div>':'')+
 (m.proposed?'<div class="factProposal between"><div><small>待你确认 · 场地条件</small><p>'+h(m.proposed)+'</p></div>'+B('editSite','核对并记录','soft',i)+'</div>':'')+
 '<div class="row ops">'+B('note',ic('file',15)+(S.notes.some(n=>n.mid===m.mid)?' 已加入讨论单':' 加入讨论单'),'mini',i)+B('carry',ic('search',15)+' 找相关参考','mini',i)+B('copy',ic('copy',15)+' 复制','mini',i)+'</div>')+'</article>';
}
function drawThread(end=false){
 let y=out.scrollTop;
 out.innerHTML=S.messages.length?'<div class="conversation">'+S.messages.map(answers).join('')+(busy?'<div class="waiting">'+ic('spark',19)+' '+'AI 正在分析'+'<span>···</span></div>':'')+'</div>':greeting();
 out.scrollTop=end?out.scrollHeight:y
}
function compose(){
 $('#quoteList').innerHTML=S.quotes.length?'<div class="chips">'+S.quotes.map(id=>chip(id,true)).join('')+'</div>':'';
 $('#leftBtns').innerHTML=B('refs',ic('ref',17)+' 引用参考','chipBtn')+B('upload',ic('addImage',17)+' 现场照片','chipBtn uploadBtn','','添加现场照片');

 $('#rightBtns').innerHTML=B('voice',ic('mic',19),'iBtn','','用系统听写输入')+B(busy?'stop':'send',busy?ic('stop',18,true):ic('up',20),'sendBtn','',busy?'停止生成':'发送');
 checkSend();
 $('#notice').innerHTML=page==='site'?quota.html()+'<span>AI 会参考近期对话、场地资料和图注。现场照片仅存本机，请勿填写敏感信息。</span>':'';
}
function sync(){persist();bar();drawSide();compose()}
function refresh(end=true){sync();input.value=S.draft;resize();if(page==='site')drawThread(end)}
function resize(){input.style.height='auto';input.style.height=Math.min(116,input.scrollHeight)+'px';checkSend()}
function checkSend(){const e=$('[data-a="send"]');if(e)e.disabled=quota.blocked()||(!input.value.trim()&&!S.quotes.length)}
function toChat(txt=''){closeAll();if(page!=='site')navigate('site');if(txt){S.draft=txt;input.value=txt;resize();persist()}input.focus({preventScroll:true});out.scrollTop=out.scrollHeight}
function addQuotes(ids,stay=false){
 const add=ids.filter(x=>db[x]&&!S.quotes.includes(x));if(add.length+S.quotes.length>4){notify('一次最多引用 4 条，先移除一条再加');return}
 S.quotes.push(...add);persist();compose();drawSide();if(!S.messages.length&&page==='site')drawThread();if(!stay)toChat();if(!input.value.trim())input.placeholder=S.quotes.length>1?'想比较哪一点？也可以直接发送。':'想了解这条参考的哪一点？也可以直接发送。';
}
function saveBtn(id,small=false){return B('star',ic('save',17,saved(id))+(small?'':saved(id)?' 已收藏':' 收藏'),(small?'fav':'soft')+(saved(id)?' starred':''),id,(saved(id)?'取消收藏 ':'收藏 ')+db[id].title)}
function refBtn(id,large=false){let on=S.quotes.includes(id);return B('quote',ic(on?'check':'ref',16)+(on?' 已引用':large?' 引用到对话':' 引用'),large?'solid':'refBtn'+(on?' done':''),id,'引用 '+db[id].title)}
function card(id){
 let x=db[id];const isCase=x.kind==='案例';return '<div class="item '+(isCase?'case':'')+'"><div class="picBox">'+B('view',photo(id),'picBtn',id,'查看 '+x.title)+saveBtn(id,true)+'</div><div class="itemInfo">'+B('view','<b>'+h(x.title)+'</b><small>'+h(isCase?studyFor(id).track+' · '+studyFor(id).facts[0][1].split(' · ')[0]:x.project)+'</small>','itemTitle',id)+refBtn(id)+'</div></div>'
}
function listView(ids){
 let a=ids.filter(i=>db[i]?.kind==='案例'),b=ids.filter(i=>db[i]&&db[i].kind!=='案例');
 return (a.length?'<h4>案例 <small>'+a.length+'</small></h4><div class="casegrid">'+a.map(card).join('')+'</div>':'')+(b.length?'<h4>图片与资料 <small>'+b.length+'</small></h4><div class="picgrid">'+b.map(card).join('')+'</div>':'')
}
function tabBtn(a,t,k,on){return B(a,t,'seg'+(on===k?' chosen':''),k)}
function drawSide(){
 if(!S.login||page!=='site'){side.innerHTML='';return}
 let y=side.querySelector('.sbody')?.scrollTop||0;
 side.innerHTML='<div class="siteTop"><div class="between"><h2>'+h(S.name)+'</h2><div class="row">'+B('editSite',ic('edit',16)+' 编辑','mini')+B('closeSide',ic('x',20),'iBtn smallOnly','','关闭资料')+'</div></div>'+
 (S.facts?'<p class="siteFacts">'+h(S.facts)+'</p>':B('editSite','补充场地情况 '+ic('plus',14),'mini addFact'))+'<small data-cloud-status>'+h(ws.status())+'</small></div><div class="segRow">'+tabBtn('menu','参考库','lib',menu)+tabBtn('menu','我的收藏 '+S.saved.length,'saved',menu)+tabBtn('menu','讨论单 '+S.notes.length,'notes',menu)+'</div>'+
 '<div class="sbody">'+(menu==='notes'?'<p class="introHint">从对话中挑选准备带去开会的内容。</p>'+S.notes.map((n,i)=>B('editNote','<b>'+h(n.title)+'</b><p>'+h(n.body)+'</p>','noteCard',i)).join('')+B('addNote',ic('plus',16)+' 记一条想法','soft')+B('sheet',ic('file')+' 查看讨论单','solid w'):menu==='saved'?(S.saved.length?listView(S.saved):'<div class="nothing">'+ic('save',27)+'<b>还没有收藏</b><p>点图片上的书签，把它留在这块场地。</p>'+B('menu','浏览参考库','soft','lib')+'</div>'):
 '<div class="between category">'+['全部','现场与模型','图纸'].map((x,i)=>B('type',x,'filter'+(picType===['all','pic','plan'][i]?' on':''),['all','pic','plan'][i])).join('')+'</div>'+listView([...(picType==='all'?idsForSite():[]),...uniq(['C003','P005','P004','C001',...allPics]).filter(x=>db[x]&&(picType==='all'||(picType==='plan')===db[x].diagram))]))+'</div>';
 side.querySelector('.sbody').scrollTop=y
}
function library(tab='all'){
 libPage=tab;
 const group=cases.filter(c=>c.topic===tab).map(c=>c.id);
 const q=tab==='saved'?S.saved:tab==='plan'?allPics.filter(x=>db[x].diagram):group.length?[...group,...allPics.filter(x=>group.includes(db[x].case))]:[...idsForSite(),...allPics];
 panel(pop,'快速引用','<div class="libIntro">'+B('carry',ic('search')+' 去找参考','soft')+'<span>点引用直接回到对话，已写的文字会保留</span></div><div class="segRow">'+[['all','全部'],['asset-reuse','资产盘活'],['public-space','公共空间'],['plan','图纸'],['saved','我的收藏']].map(([id,t])=>tabBtn('libtab',t,id,tab)).join('')+'</div>'+(q.length?listView(q):'<div class="nothing">还没有收藏，点图片右上角的书签即可保存。</div>'),'library');

}
function view(id){
 let x=db[id];if(!x)return;
 if(x.kind==='案例'){openCase(id);return}
 currentLight=id;
 const b=photo(id,'detailpic')+'<div class="linkrow">'+h(x.project+' · '+x.kind)+' '+(x.credit?tag(x.source,x.credit):'')+' '+(x.license?tag(x.license,'授权说明'):'')+'</div><p>'+h(x.note)+'</p>'+(x.case?B('article','查看完整案例 '+ic('arrow',15),'mini',x.case):'');

 panel(light,x.title,b,'detail');light.insertAdjacentHTML('beforeend','<div class="footbar row">'+lightButtons(id)+'</div>');light.querySelector('.dialogTop h2').id='lightTitle'
}

function account(){
 if(!S.login){beginLogin();return}
 panel(modal,'我的账号','<p>'+h(ws.member.name||ws.member.email||'手机用户')+'</p><p>场地名称、情况、案例和案例内图片收藏会随账号同步。现场照片、对话和讨论单只保存在这台设备。</p><small data-cloud-status>'+h(ws.status())+'</small>'+
 (ws.canImport()?B('importSite','合并本机资料','soft w'):'')+'<p><a href="/account/">会员中心 ↗</a></p><div class="dialogActions">'+B('clearCheck','清除本机记录','danger')+B('logout','退出登录','soft')+'</div>');
}
function settings(){
 panel(modal,'关于场地助手','<p>提问时，问题、近期对话、已确认的场地情况和引用资料的文字会发给 DeepSeek。回答只供前期讨论，具体条件需要到场核实。</p><p>找参考、我的场地和问一问共用 AI 额度，每天按北京时间 0 点重置。访客在同一公网 IP 下共享 2 轮，浏览和收藏案例不占额度。</p><p>案例照片和图纸按图注与正文参与讨论。你添加的现场照片只保存在当前浏览器，不会发送给模型。登录后，场地名称与说明、公开案例及案例内图片和段落收藏会随账号同步。</p>'+B('clearCheck','清除本机记录','danger w'))
}

function siteForm(i){
 let p=i!==''?S.messages[+i]?.proposed:'';
 prevNote=p||'';
 panel(modal,'场地资料','<p>先记你已经知道的。补充条件后，下一次对话会一起参考。</p><label for="sname">场地名称</label><input id="sname" maxlength="28" value="'+h(S.name)+'"><label for="sfacts">场地情况</label><textarea id="sfacts" rows="6" maxlength="650" placeholder="例如：厂区北侧仍在生产，临街有两栋空楼。">'+h([S.facts,p].filter(Boolean).join('\n'))+'</textarea><small>只写你愿意用于分析的资料。提问时这些内容会发送给 DeepSeek。</small>'+B('setSite','确认场地资料','solid w'))
}
function noteForm(i,mid=''){
 const msg=mid!==''?S.messages[Number(mid)]:null,prev=i!==''?S.notes[+i]:null,ids=prev?.ids||msg?.ids||S.quotes;
 let initial=msg?.text?.replace(/\*\*/g,'')||'', clipped=initial.length>300;
 panel(modal,prev?'修改讨论要点':'加入讨论单','<p>核对后再加入，未选的聊天内容会留在对话中。</p><label for="ntitle">想讨论什么</label><input id="ntitle" maxlength="65" value="'+h(prev?.title??msg?.question?.slice(0,60)??'')+'" placeholder="例如，首期应该从哪里开始？"><label for="nbody">带去开会的要点</label><textarea id="nbody" rows="6" placeholder="写下想法或待核实的问题…">'+h(prev?.body??initial)+'</textarea><small>建议控制在 300 字以内。'+(clipped?'这条回答较长，可先精简。':'')+'</small><div class="pickNotes">'+uniq([...ids,...S.quotes,...S.saved]).filter(x=>db[x]).map(k=>'<label class="pick"><input type="checkbox" value="'+h(k)+'" '+(ids.includes(k)?'checked':'')+'>'+photo(k)+'<span>'+h(db[k].title)+'</span></label>').join('')+'</div><div id="formErr"></div><div class="dialogActions">'+(prev?B('deleteNote','移出讨论单','danger',i):'')+B('keepNote','确认加入','solid',i)+'</div>');
 dialogState={mid:msg?.mid||prev?.mid||''}
}
function sheet(){

 let ids=uniq(S.notes.flatMap(n=>n.ids)).filter(x=>db[x]),show=ids.slice(0,2);
 if(!S.notes.length){
 panel(pop,'场地讨论单','<div class="nothing">'+ic('file',32)+'<h2>想带哪句话去开会？</h2><p>点击回复下方的「加入讨论单」，也可以自己写一条想法。讨论单可免费打印或另存为 PDF。</p>'+B('addNote','写一条讨论要点','solid')+B('home','回到场地助手','mini')+'</div>','emptySheet');return}
 let large=(S.notes.map(n=>n.title+n.body).join('').length+S.facts.length)>480;
 let body='<section id="paper" class="'+(large?'dense':'')+'"><div class="between pageLine"><b>YJ ATLAS　 /　 '+'场地讨论单'+'</b><span>'+new Date().toLocaleDateString('zh-CN')+'</span></div><h1>'+h(S.name)+'</h1>'+(S.facts?'<p>'+h(S.facts)+'</p>':'')+(show.length?'<div class="proofs">'+show.map(id=>{let x=db[id],original=db[x.pic]||x;return '<figure>'+photo(id,'detailpic')+'<figcaption>'+h(x.project)+' · '+h(x.pic)+' '+(original.credit?tag(original.source,original.credit):h(x.kind))+'</figcaption></figure>'}).join('')+'</div>':'')+S.notes.map((n,i)=>'<div class="aNote"><div class="between"><h3>'+(i+1)+'　'+h(n.title)+'</h3>'+B('editNote','编辑','mini',i)+'</div><p>'+h(n.body)+'</p><small>'+n.ids.filter(x=>db[x]).map(x=>{const d=db[x];return tag(d.source||db[d.case]?.source,x+' '+d.title)}).join('　')+'</small></div>').join('')+

 '<div class="nextline"><b>下一步</b><p>'+h(S.next||'会上确认负责人和待核实事项。')+'</p></div><small>咏迹探所　/　YJ Atlas · 外部案例仅作参考，判断需结合现场核实。</small></section>';
 panel(pop,'场地讨论单',body+'<div class="between ops bottomOps">'+B('addNote','添加要点','mini')+B('next','编辑下一步','mini')+'</div><p class="hint">只收录已确认的文字和关联参考。前两张图展开，其余保留图名。内容较长时自动分页。</p>','sheet');
 pop.insertAdjacentHTML('beforeend','<div class="footbar row"><a class="soft" href="https://yongji.yjatlas.com/contact/?from=atlas#message" target="_blank" rel="noopener noreferrer">咨询咏迹探所 ↗</a>'+B('print',ic('print')+' 打印 / 另存 PDF','solid')+'</div>')
}

function proposal(q){
 if(!/(我们|我的|这里|我有|场地|厂区|地块|预算|面积|万[元块]?|平方米|㎡|平米|公顷|亩|不能拆|不建桥|不做桥|不能停产)/.test(q)||q.length>360)return '';
 return q.split(/[。！；\n]/).map(t=>t.trim()).filter(t=>!/[?？]|帮我|怎么|什么|哪些|能否|建议|找类似/.test(t)&&/\d|厂房|绿地|空地|我们|仍|预算|不能|只想|场地|地块|要求|公园|不做|不建/.test(t)&&!S.facts.includes(t)).join('。')
}
function errMessage(t,c){return {role:'error',source:'尚未得到模型回复',text:t+'。问题和引用仍在上方，可重新编辑。',q:c.text,ids:c.ids}}
function responseLinks(t,ids){
 return uniq([...Array.from(t.matchAll(/\[([A-Z][A-Z0-9-]*)\]/g),m=>m[1]),...ids]).filter(i=>db[i]).slice(0,3)
}
async function send(find=null){
 if(quota.blocked())return;
 if(busy){notify('上一条回答仍在生成，请稍候');return}
 let q=find?find.query:input.value.trim(),ids=(find?(find.seed?[find.seed]:[]):[...S.quotes]).filter(i=>db[i]);if(!q&&!ids.length)return;
 if(!q)q=ids.length>1?'请比较这些参考，讲讲它们的不同和适用条件。':'我引用的这条参考，有什么值得借鉴？哪些地方不能直接照搬？';
 const prev=S.messages.filter(m=>m.role==='user'||m.role==='assistant').slice(-6);
 let past=[...prev].reverse().find(m=>(m.role==='user'||m.role==='assistant'&&m.find)&&m.ids?.length);
 const last=find||ids.length||/换个话题|换一块地|忽略之前|重新开始/.test(q)?[]:(past?.ids||[]).filter(x=>db[x]);
 const publicIds=items=>items.filter(x=>db[x]?.case);
 const history=prev.map(m=>({role:m.role,content:((m.ids?.length?'〔关联 '+publicIds(m.ids).join('、')+'〕 ':'')+m.text).slice(0,500)}));
 const workspace={mode:find?'find':'site',facts:((S.name==='我的场地'?'':S.name+' ')+S.facts).slice(0,1000),references:publicIds(ids),context:publicIds(last),candidates:find?.best||[]};
 if(ids.some(x=>db[x]?.own)&&!find){
   if(!input.value.trim()){notify('现场照片只存本机。请写下画面内容或想讨论的问题。');input.focus();return}
   q='（现场照片未发送，请以文字描述为准）'+q;
 }
 if(q.length>1200){notify('请将问题控制在 1200 字以内');return}

 const draft=S.draft;
 const msg={role:'user',text:q,ids,find:!!find},job={controller:new AbortController(),find};busy=job;S.messages.push(msg);
 if(!find){S.draft='';S.quotes=[];input.value='';input.placeholder='继续聊聊，或引用新的参考…'}
 refresh();updateFind();
 let reply,source;
 try{
  const timeout=setTimeout(()=>job.controller.abort(),75000);
  try{
   const res=await fetch('/api/agent',{method:'POST',headers:{'Content-Type':'application/json','x-agent-client':'yj-atlas-web'},body:JSON.stringify({question:q,history,workspace}),signal:job.controller.signal});
   if(!res.headers.get('content-type')?.includes('application/json'))throw Error('服务暂不可用，请稍后重试');
   const data=await res.json();
   if(busy!==job)return;
   quota.receive(data,res);
   if(res.status===429){
    // Keep confirmed turns, and return the unsent question to the composer.
    S.messages=S.messages.filter(m=>m!==msg);
    if(find){if(S.find.mid===find.mid)S.find.mid=''}
    else {S.draft=S.draft||draft;S.quotes=uniq([...S.quotes,...ids]).slice(0,4)}
    return;
   }
   if(!res.ok||!data.ok||!data.answer)throw Error(data.error||'助手暂未能回答，请稍后重试');
   reply=data.answer;source='AI 场地助手';
  }finally{clearTimeout(timeout)}

  if(busy!==job)return;
  const links=responseLinks(reply,ids);
  S.messages.push({mid:find?find.mid:Date.now()+'',find:!!find,role:'assistant',source,text:reply,question:q,ids:find&&links.length?links.slice(0,2):ids.length?ids:last.length?last:links.slice(0,2),links,proposed:proposal(q)});
  $('#live').textContent='已收到回复。'+reply.slice(0,130)
 }catch(e){if(busy===job){
   if(!find){S.draft=S.draft||draft;S.quotes=uniq([...S.quotes,...ids]).slice(0,4)}
   S.messages.push({...errMessage(job.controller.signal.aborted?'这次请求已超时':e.message==='Failed to fetch'?'网络连接中断':String(e.message||'请求未完成').slice(0,160),msg),find:!!find,mid:find?.mid})
 }}
 finally{if(busy===job){busy=null;refresh();updateFind();let a=out.lastElementChild?.lastElementChild;if(page==='site'&&a&&a.offsetHeight>out.clientHeight*.9)a.scrollIntoView({block:'start'})}}
}
function stop(){if(!busy)return;busy.controller.abort();busy=null;let m=S.messages.pop();if(m.find){S.find.mid='';refresh();updateFind();notify('已停止，仍可查看本地结果');return}S.draft=input.value||m.text;S.quotes=uniq([...m.ids,...S.quotes]).slice(0,4);refresh();notify('已停止等待，问题可重新编辑')}
function start(id){
 let qs=['这块地能做什么？','帮我找相似案例。','先改哪一部分？','帮我分析收藏。'];
 if(id===3){
  if(!S.saved.length){library('all');notify('还没有收藏，先引用一张图，或点书签收藏');return}
  addQuotes(S.saved.filter(x=>!S.quotes.includes(x)).slice(0,4-S.quotes.length))
 }
 let text=[['你手里这块地方，现在是什么样？','可以说说原来做什么、平时有哪些人经过。暂时没想好用途也没关系。'],['你想找哪类参考？','可以说一个限制，比如「还有人在生产，想先开放一小块」。我会把值得看的案例和图纸放在这里。'],['先从最难改变的条件说起。','哪一栋现在就能单独进出？也可以告诉我哪些地方不能动。'],['已带入选中的参考，想从哪一面聊起？','可以告诉我哪张图最打动你，或哪种做法让你有顾虑。']][id];
 if(busy)return;S.messages.push({role:'hint',source:'开始对话',text:text.join('\n'),options:[['旧厂区想引入商业','社区小公园怎么改','我还没想好'],['旧建筑分期开放','狭长公共空间','看我收藏的参考'],['不想停产','先少花钱试试','入口和院子先改哪个？'],['帮我分析收藏','哪些地方不能照搬？','对比这几条参考']][id]});
 input.placeholder=qs[id]+' 说说手头的情况…';refresh();toChat()
}

function photosDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('atlas.images.'+S.photos,1);req.onupgradeneeded=()=>req.result.createObjectStore('pics');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function io(op,k,v){const b=await photosDB();try{return await new Promise((resolve,reject)=>{let t=b.transaction('pics',op==='get'?'readonly':'readwrite'),obj=t.objectStore('pics'),req=op==='put'?obj.put(v,k):op==='clear'?obj.clear():obj[op](k);t.oncomplete=()=>resolve(req.result);t.onabort=t.onerror=()=>reject(t.error)})}finally{b.close()}}
function registerPic(u,uri){db[u.id]={own:true,id:u.id,pic:u.id,title:u.title,project:'我的场地',kind:'现场照片',note:'现场照片仅存本机。请用文字描述需要讨论的地方。'};if(uri)images[u.id]=uri}
$('#file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>2097152){notify('请选一张 2 MB 以内的 JPG、PNG 或 WebP');return}
 try{const url=await new Promise((ok,bad)=>{let fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=bad;fr.readAsDataURL(f)});
 const test=new Image();test.src=url;await test.decode();let id='U'+Date.now(),u={id,title:'现场照片 '+(S.uploads.length+1)};
 await io('put',id,url);registerPic(u,url);S.uploads.push(u);S.saved.unshift(id);addQuotes([id]);sync();notify('已加入本机收藏，现场照片不会上传。')
 }catch{notify('无法保存该图片，请检查文件或浏览器存储权限。')}
};
function startSide(){if(S.login&&narrow()){side.classList.add('raised');document.body.classList.add('shade')}else if(S.login){menu='lib';drawSide();side.querySelector('.sbody').scrollTop=0;side.querySelector('.sbody .refBtn')?.focus()}else library()}
function dialogOpen(){return modal.open||light.open||pop.open}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialogOpen())closeAll()});
input.addEventListener('input',()=>{S.draft=input.value;resize();persist()});
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229&&!narrow()){e.preventDefault();send()}});
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-quota-login]')){e.preventDefault();persist();beginLogin();return}
 if(e.target.closest('[data-quota-find]')){e.preventDefault();navigate('find',true);return}
 const el=e.target.closest('[data-a]');if(!el){if(e.target.tagName==='DIALOG'&&e.target.getBoundingClientRect().left>e.clientX)e.target.close();if(e.target.id==='workspace')closeAll();return}
 let {a,id}=el.dataset,n=Number(id);
 switch(a){
 case 'home':navigate('site');break;
 case 'discover':navigate('find');break;
 case 'libtab':library(id);break;
 case 'refs':library(S.saved.length?'saved':'all');break;
 case 'openSide':startSide();break;
 case 'closeSide':closeAll();break;
 case 'askLib':bringSearch();break;
 case 'start':if(n===1)bringSearch();else start(n);break;
 case 'quick':if(id==='看我收藏的参考'){if(S.saved.length)addQuotes(S.saved.slice(0,4));else library();break}toChat(id);break;
 case 'view':view(id);break;
 case 'star':{
  const exists=saved(id);if(exists)S.saved=S.saved.filter(x=>x!==id);else S.saved.unshift(id);
  if(exists&&db[id].own){S.saved.unshift(id);panel(modal,'删除本机照片','<p>删除后，原照片无法恢复。保留的聊天文字与讨论要点将不再附带该图。</p><div class="dialogActions">'+B('close','取消','soft')+B('delUpload','确认删除','danger',id)+'</div>');break}
  sync();if(!S.messages.length)drawThread();
  if(pop.open&&pop.classList.contains('library')){let y=pop.querySelector('.inner').scrollTop;library(libPage);pop.querySelector('.inner').scrollTop=y}
  if(light.open)light.querySelector('.footbar').innerHTML=lightButtons(id);if(page!=='site')updateFind();notify(exists?'已移出收藏':'已存入「'+S.name+'」');break}
 case 'delUpload':
  try{await io('delete',id)}catch{notify('未能删除，请重试');break}
  S.uploads=S.uploads.filter(x=>x.id!==id);S.saved=S.saved.filter(x=>x!==id);S.quotes=S.quotes.filter(x=>x!==id);S.notes.forEach(m=>m.ids=m.ids.filter(x=>x!==id));delete db[id];delete images[id];closeAll();refresh();updateFind();break;
 case 'quote':if(page!=='site')takeToChat(id);else addQuotes([id]);break;
 case 'unquote':S.quotes=S.quotes.filter(x=>x!==id);if(!S.quotes.length)input.placeholder='说说你的场地，或者选一张图问我…';refresh(false);input.focus({preventScroll:true});break;
 case 'type':picType=id;drawSide();side.querySelector('.sbody').scrollTop=0;break;
 case 'menu':menu=id;drawSide();side.querySelector('.sbody').scrollTop=0;break;
 case 'send':send();break;
 case 'stop':stop();break;
 case 'retry':if(S.messages[n].find){startQuery(S.messages[n].q);break}if(!busy){S.quotes=S.messages[n].ids.filter(x=>db[x]);toChat(S.messages[n].q);compose()}break;
 case 'upload':if(S.quotes.length>=4){notify('已选 4 条，请先移除一条');break}$('#file').click();break;
 case 'voice':toChat();notify('光标已放入输入框，按 Windows + H 可使用系统听写。');break;
 case 'login':if(!S.login)persist();account();break;
 case 'importSite':modal.close();await ws.importLocal();break;
 case 'logout':{
  try{
   if(!(await ws.flush())&&!window.confirm('还有改动没有同步。退出后，这些改动会留在本机，下次登录时重试。仍要退出吗？'))break;
   const result=await fetch('/api/auth/logout',{method:'POST',cache:'no-store'});
   if(!result.ok)throw Error();
   ws.dispose();location.reload()
  }
  catch{notify('退出失败，请稍后重试')}break
 }

 case 'clearCheck':panel(modal,'清空本机资料？','<p>会清除本机的对话、现场照片、讨论单和未同步改动。已同步的场地与收藏仍在账号里。此操作无法撤销。</p><div class="dialogActions">'+B('close','取消','soft')+B('wipe','确认清空','danger')+'</div>');break;
 case 'wipe':if(busy)stop();try{await io('clear')}catch{if(S.uploads.length){notify('照片未能清空，未删除记录');break}}
  clearing=true;ws.dispose();localStorage.removeItem(currentKey);location.reload();break;
 case 'mode':settings();break;

 case 'editSite':siteForm(id);break;
 case 'setSite':S.name=$('#sname').value.trim()||'我的场地';S.facts=$('#sfacts').value.trim();S.messages.forEach(m=>{if(m.proposed===prevNote)delete m.proposed});modal.close();refresh(false);notify('已更新，后面的对话会参考这些条件');break;
 case 'note':{let p=S.notes.findIndex(x=>x.mid===S.messages[n].mid);noteForm(p<0?'':p,id);break}
 case 'addNote':noteForm('');break;
 case 'editNote':noteForm(id);break;
 case 'keepNote':{
  let note={...dialogState,title:$('#ntitle').value.trim(),body:$('#nbody').value.trim(),ids:[...modal.querySelectorAll('.pickNotes input:checked')].map(t=>t.value)};
  if(!note.title&&!note.body){$('#formErr').textContent='先记一条想讨论的事';break}
  if(!note.title)note.title='待讨论的问题';
  if(id==='')S.notes.push(note);else S.notes[n]=note;modal.close();sync();drawThread();if(pop.open)sheet();else notify('已加入讨论单 · 共 '+S.notes.length+' 条');break}
 case 'deleteNote':S.notes.splice(n,1);modal.close();sync();drawThread();if(pop.open)sheet();break;
 case 'next':panel(modal,'下一步','<textarea rows="4" id="todo" maxlength="240" placeholder="谁来跟进，具体还要确认什么？">'+h(S.next)+'</textarea>'+B('keepNext','保存','solid w'));break;
 case 'keepNext':S.next=$('#todo').value.trim();persist();modal.close();sheet();break;
 case 'sheet':closeAll();sheet();break;

 case 'print':window.print();break;
 case 'copy':try{await navigator.clipboard.writeText(S.messages[n].text);notify('已复制回答')}catch{notify('无法访问剪贴板，请选择文字复制')}break;
 case 'close':el.closest('dialog').close();break;
 default:findAction(a,id,el);break;
 case 'reset':panel(modal,'开始新对话？','<p>将清除当前对话与草稿，场地信息、收藏和已确认的讨论单都会保留。</p><div class="dialogActions">'+B('close','取消','soft')+B('restart','清除并开始','solid')+'</div>');break;
 case 'restart':if(busy)stop();S.find=blankFind();S.messages=[];S.quotes=[];S.draft='';input.placeholder='说说你的场地…';closeAll();refresh();break
 }
});
async function init(){
 S.uploads.forEach(x=>registerPic(x));S.saved=S.saved.filter(id=>db[id]);S.quotes=S.quotes.filter(id=>db[id]);
 if(S.uploads.length)await Promise.all(S.uploads.map(async x=>{try{images[x.id]=await io('get',x.id)}catch{}}));
 initExplore();
 const pending=$('#earlyQuery')?.value.trim();
 if(pending){S.find=blankFind();S.find.draft=pending}
 refresh(false);renderPage(S.find.y||0);
 if(pending)$('#findInput')?.focus();
 if(ws.offline)notify('暂时无法确认登录状态，正在使用访客空间');
 ws.observe(importPhotos=>{
   if(importPhotos){location.reload();return}
   bar();compose();drawSide();
   if(page!=='site')updateFind();
   else if(!S.messages.length)drawThread(false);
 },()=>dialogOpen()||document.activeElement?.id==='findInput');

 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
}



// Full-page routes. Only a route identifier is placed into history.
const explorer=$('#discoverPage'), basket=$('#basket');
let page='find',scrollTimer=0,cameFromChat=false;
const starters=['旧厂房改造','分期开放','社区公园','菜场改造','滨水空间'];
const blankFind=()=>({query:'',draft:'',starred:false,seed:'',mid:'',carry:'',y:0});
const projectIds=cases.map(c=>c.id);
const routePath=p=>p==='site'?'/site/':'/';
const here=()=>location.pathname.replace(/\/+$/,'')==='/site'?'site':'find';
function initExplore(){
 page=here();S.find=Object.assign(blankFind(),S.find||{});
 S.quotes=uniq(S.quotes).filter(x=>db[x]).slice(0,4);
 if(!db[S.find.seed])S.find.seed='';
 const similar=new URLSearchParams(location.search).get('similar');
 if(page==='find'&&allPics.includes(similar)){
  S.find={...blankFind(),seed:similar};
  history.replaceState(null,'','/');
 }
 window.addEventListener('popstate',()=>{if(here()!==page)switchRoute(here())});
 explorer.addEventListener('scroll',()=>{if(page==='find'){
  S.find.y=explorer.scrollTop;clearTimeout(scrollTimer);scrollTimer=setTimeout(persist,180)
 }},{passive:true});
}
function goLink(p,text,cls=''){return '<a class="'+cls+'" data-a="route" data-id="'+p+'" href="'+routePath(p)+'">'+text+'</a>'}
function siteNav(){
 const tab=(p,t)=>goLink(p,t,'nav'+(p===page?' current':''));
 return '<div class="topinner">'+goLink('find','<img src="'+seal+'" alt="">YJ Atlas','brand')+'<nav aria-label="主导航">'+tab('find','找参考')+tab('site','我的场地'+(page!=='site'&&S.quotes.length?'<em>'+S.quotes.length+'</em>':''))+'<a class="nav" href="/resources/">资料库</a><a class="nav studioOut" href="https://yongji.yjatlas.com/" target="_blank" rel="noopener noreferrer">咏迹探所 ↗</a></nav><div class="row acct">'+
 B('mode',ic('info',15)+' AI 说明','mode','','AI 与本机存储说明')+
 (S.login?B('login',ic('user',18)+'<span>我的账号</span>','account','','我的账号'):B('login','登录','solid login'))+'</div></div>'
}
function navigate(p,top=false){
 closeAll();if(p===page){if(top&&p==='find'){explorer.scrollTop=0;S.find.y=0}return}
 if(page==='site'&&p==='find')cameFromChat=true;
 history.pushState(null,'',routePath(p));
 switchRoute(p,top)
}
function switchRoute(p,top=false){
 closeAll();if(page==='find'&&!top)S.find.y=explorer.scrollTop;
 page=p;renderPage(page==='find'&&!top?S.find.y:0);persist()
}
function renderPage(y=0){
 const chat=page==='site';
 $('#studio').hidden=!chat;explorer.hidden=chat;document.body.classList.toggle('browsing',!chat);
 document.title=chat?'我的场地 — YJ Atlas':'找参考 · 城市更新案例与 AI 场地助手 — YJ Atlas';
 bar();if(chat){basket.hidden=true;explorer.innerHTML='';refresh();resize();out.scrollTop=out.scrollHeight;return}
 $('#notice').innerHTML='';
 explorer.innerHTML=findPage();
 tray();explorer.scrollTop=y;
 S.find.y=explorer.scrollTop
}
function updateFind(){if(page!=='site')renderPage(explorer.scrollTop)}
function openCase(id){
 const study=studyFor(id);if(!study)return;
 if(page==='find')S.find.y=explorer.scrollTop;
 persist();location.assign(study.path);
}
function tray(){
 const ids=S.quotes.filter(x=>db[x]);basket.hidden=page==='site'||!ids.length;explorer.classList.toggle('withTray',!basket.hidden);
 if(basket.hidden){basket.innerHTML='';return}
 basket.innerHTML='<div class="trayIn briefTray"><b>已选 '+ids.length+' 条参考</b>'+B('clearPicks','清空','mini')+B('transfer','带到我的场地 '+ic('arrow',16),'solid moveTo')+'</div>';
}
function pick(id){
 if(!db[id])return;
 const i=S.quotes.indexOf(id);
 if(i>=0)S.quotes.splice(i,1);
 else if(S.quotes.length===4){notify('本轮最多引用 4 条，可以先收藏或移除一条。');return}
 else S.quotes.push(id);
 persist();bar();compose();tray();
 for(const b of document.querySelectorAll('[data-a="pick"][data-id="'+id+'"]:not(.tinyX)')){
 const on=S.quotes.includes(id);b.classList.toggle('selected',on);b.innerHTML=ic(on?'check':'plus',15)+(on?' 已选':' 选入对话');b.setAttribute('aria-pressed',String(on));b.title=on?'取消选择 '+db[id].title:'选入对话 '+db[id].title
 }
 if(light.open)light.querySelector('.footbar').innerHTML=lightButtons(currentLight);
}
function takeToChat(id=''){
 if(id&&db[id]&&!S.quotes.includes(id)){
  if(S.quotes.length>=4){notify('已有 4 条引用，请先移除一条');return}
  S.quotes.push(id)
 }
 if(!S.draft.trim()&&S.quotes.length){
 input.placeholder=S.quotes.length>1?'这几条参考有哪些做法能用在我的场地？':'引用已带入，说说你想了解的地方…'
 }
 persist();navigate('site');toChat();if(S.quotes.length)notify('带入 '+S.quotes.length+' 条引用，确认问题后再发送')
}
function lightButtons(id){return saveBtn(id)+refBtn(id,true)}
function pickBtn(id){
 const yes=S.quotes.includes(id);
 return B('pick',ic(yes?'check':'plus',15)+(yes?' 已选':' 选入对话'),'pickBtn'+(yes?' selected':''),id,(yes?'取消选择 ':'选入对话 ')+db[id].title)
}
// Search the original captions as well, then group all hits by case.
function savedProjects(){
 return new Set(S.saved.map(id=>db[id]?.case).filter(Boolean))
}
function searchData(){
 const f=S.find,bookmarks=savedProjects();
 if(!f.query&&!f.seed){
  const items=projectIds.filter(id=>!f.starred||bookmarks.has(id));
  return {items,ranked:items,why:{},tags:[],gap:''}
 }
 const r=atlasRank({query:f.query,seed:f.seed,site:S.facts,ids:[...projectIds,...allPics],studies:cases});
 const hits=r.ranked.filter(t=>t.score>0&&t.id!==f.seed);
 const why={};
 for(const t of hits){
  const parent=db[t.id]?.case;
  if(parent&&!why[parent])why[parent]=t.why;
 }
 let ranked=uniq(hits.map(t=>db[t.id]?.case).filter(Boolean));
 const reply=matchAnswer();
 if(reply?.role==='assistant'&&reply.find){
  const cited=responseLinks(reply.text,[]).map(i=>db[i]?.case).filter(id=>id&&projectIds.includes(id));
  ranked=uniq([...cited,...ranked]);
 }
 return {items:ranked.filter(id=>!f.starred||bookmarks.has(id)),ranked,why,tags:r.tags,gap:ranked.length&&!hits.length?'':r.gap||''}
}
function matchAnswer(){return S.find.mid?S.messages.find(m=>m.mid===S.find.mid):null}
function bringSearch(i=''){
 let recent=Number.isInteger(i)?S.messages[i]:null,prev=[...S.messages].reverse().find(m=>m.role==='user');
 let query=recent?.question||prev?.text||S.facts||S.draft;
 const seed=(recent?.ids||prev?.ids||S.quotes).find(x=>db[x]?.case&&db[x].kind!=='段落');
 if(/^(这|请|我引用|帮我|再找|哪|还有)/.test(query)&&query.length<36&&S.facts)query=S.facts+' '+query;
 query=query.slice(0,350);
 const f=S.find=blankFind();f.query=f.draft=query;f.carry=query||'已带入当前场地';
 if(seed&&(!query||/这张|这条|这几|类似|这两|对比|参考图/.test(query)))f.seed=seed;
 cameFromChat=true;navigate('find',true);
 if(!query&&!seed)$('#findInput')?.focus()
}
function resetFind(){S.find=blankFind();persist();renderPage(0)}
function preset(t,seed=''){
 S.find={...blankFind(),draft:t,query:t,seed};persist();if(page!=='find')navigate('find',true);else renderPage(0)
}
async function startQuery(value){
 if(busy){notify('上一条回复还在生成');return}
 let f=S.find,q=value.trim().slice(0,350);
 if(!q&&!f.seed){if(f.query){resetFind();return}$('#findInput')?.focus();notify('说说场地情况，或先选下方的一个方向');return}
 if(page!=='find')navigate('find',true);
 f.query=q;f.draft=q;f.mid=String(Date.now());f.carry='';f.starred=false;f.y=0;
 if(quota.blocked()){f.mid='';persist();renderPage(0);return}
 const r=searchData();let best=r.ranked.slice(0,6);
 const words=q||'按这张参考的空间做法帮我找相似案例。';
 explorer.scrollTop=0;
 await send({query:words,seed:f.seed,mid:f.mid,best,why:r.why,gap:r.gap})
}
function insight(r){
 const msg=matchAnswer(),f=S.find;
 let m=busy?.find&&busy.find.mid===f.mid;
 if(!msg&&!m&&!f.carry&&!f.seed&&!r.gap)return '';
 let related=f.seed&&db[f.seed];
 const title=m?'正在找合适的参考…':msg?.role==='error'?'回答未完成':msg?msg.source:f.carry?'已带入场地对话 · 可修改搜索条件':related?'按这条参考找相似做法':'资料范围';
 const body=m?'下面可以先看匹配的案例。':msg?.text||(f.carry?(S.facts&&S.facts!==f.query?'已确认的场地条件 · '+S.facts:quota.blocked()?'以下为普通搜索结果。':'以下按当前条件匹配。点「AI 找参考」继续分析。'):'');
 return '<section class="insight"><div class="between"><b>'+ic('spark',16)+h(title)+'</b>'+
 (m?B('stop','停止','mini'):msg?.role==='error'&&!quota.blocked()?B('againFind','重试','mini'):B('transfer','回到场地对话 '+ic('arrow',15),'mini'))+'</div>'+
 (body?'<p>'+textHTML(body,true)+'</p>':'')+(r.gap&&!body.includes(r.gap)?'<small>'+h(r.gap)+'</small>':'')+'</section>'
}
function findPage(){
 const f=S.find,r=searchData(),ch=f.query||f.seed||f.carry;let recentQuestion=[...S.messages].reverse().find(m=>m.role==='user')?.text||S.facts;
 const casesHere=r.items, bookmarks=savedProjects();
 return '<div class="findWrap"><section class="exploreHero '+(ch?'searching':'')+'">'+
 '<div class="searchMain"><h1>想找什么样的空间？</h1>'+
 '<div id="findbox"><span class="glass">'+ic('search',21)+'</span>'+
 '<input type="search" autocomplete="off" aria-label="找参考" id="findInput" maxlength="350" placeholder="'+(f.seed?'再补充一点条件…':'试试「老厂区还在生产，想先开放一部分」')+'" value="'+h(f.draft)+'">'+
 B('findAI',quota.blocked()?'普通搜索':ic('spark',17)+' AI 找参考','solid aiFind')+'</div>'+quota.html(true)+
 '<div class="starterRow">'+(ch?B('emptyFind',ic('x',14)+' 清除搜索','wipeFind')+(f.seed?B('noSeed',h(db[f.seed].project)+' · 找相似 '+ic('x',14),'wipeFind',f.seed,'移除相似参考'):'')+r.tags.slice(0,4).map(t=>'<span>'+h(t)+'</span>').join(''):starters.map(s=>B('preset',h(s),'starter',s)).join(''))+'</div>'+(!ch&&recentQuestion?B('carry',ic('spark',14)+' 沿用上次讨论 <span>'+h(recentQuestion)+'</span>'+ic('arrow',14),'prevChat'):'')+'</div>'+
 (!ch?'<div class="findArt">'+art()+'</div>':'')+'</section>'+
 insight(r)+'<div class="findBar between"><h2>'+(f.starred?'收藏的案例':ch?'相关案例':'参考案例')+'</h2>'+
 B('favorites',ic('save',16,f.starred)+(f.starred?' 查看全部':' 只看收藏')+(bookmarks.size&&!f.starred?' · '+bookmarks.size:''),'onlyStar'+(f.starred?' starred':''))+'</div>'+
 (casesHere.length?'<div class="projects">'+casesHere.map(id=>bigCard(id,r)).join('')+'</div>':
 '<section class="nothing noHits">'+ic(f.starred?'save':'search',30)+'<h2>'+(f.starred?'没有符合条件的收藏':'暂时没找到相关案例')+'</h2><p>'+(f.starred?'收藏案例、照片或段落后，这里会显示对应的项目。':'换个说法试试，比如「分期开放」或「社区公园」。')+'</p>'+B('emptyFind','查看全部案例','soft')+' '+B('transfer','去我的场地','solid')+'</section>')+'</div>'
}
function bigCard(id,r){
 const x=db[id],c=studyFor(id);
 return '<article class="bigCard"><div class="caseCover">'+'<a class="coverOpen" href="'+h(c.path)+'"><img decoding="async" loading="'+(projectIds.indexOf(id)<2?'eager':'lazy')+'" width="'+c.hero.width+'" height="'+c.hero.height+'" src="'+h(c.hero.body)+'" alt="'+h(x.title)+'"></a>'+'<span class="badge">'+h(c.track)+'</span>'+saveBtn(id,true)+'</div>'+
 '<div class="caseLine between">'+'<a class="caseName" href="'+h(c.path)+'"><b>'+h(x.title)+'</b>'+ic('arrow',19)+'</a>'+pickBtn(id)+'</div><p>'+h(S.find.query||S.find.seed?r.why[id]||c.heading:c.heading)+'</p>'+
 '<div class="caseMeta">'+h(c.facts[0][1].split(' · ')[0])+'　/　'+allPics.filter(i=>db[i].case===id).length+' 张图　/　'+h(db[x.pic].credit)+'</div></article>'
}
function findAction(a,id,el){
 let f=S.find;
 switch(a){
 case 'route':navigate(id,id===page);break;
 case 'article':openCase(id);break;
 case 'noSeed':preset(f.draft);break;
 case 'preset':preset(id);break;
 case 'favorites':f.starred=!f.starred;persist();renderPage(0);break;
 case 'emptyFind':resetFind();break;
 case 'pick':pick(id);break;
 case 'clearPicks':S.quotes=[];compose();persist();bar();updateFind();break;
 case 'transfer':takeToChat();break;
 case 'carry':closeAll();bringSearch(id!==''?+id:'');break;
 case 'findAI':case 'againFind':startQuery($('#findInput').value);break;
 }
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[data-a="route"]');
 if(!link)return;
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)e.stopPropagation();else e.preventDefault()
},true);
explorer.addEventListener('input',e=>{if(e.target.id==='findInput'){S.find.draft=e.target.value;persist()}});
explorer.addEventListener('keydown',e=>{if(e.target.id==='findInput'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();startQuery(e.target.value)}});


await init();
}
mount().catch(()=>{document.getElementById('warn').hidden=false});
