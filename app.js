'use strict';
Object.assign(paths,{
 book:'<path d="M12 6C8 3 5 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2v15"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2"/>'});
const $=s=>document.querySelector(s),main=$('#app'),modal=$('#modal'),content=$('#modal-content'),nav=$('.bottom-nav');
const key='marine-materials:v1', all=decks.flatMap((d,i)=>d.items.map(x=>Object.assign(x,{i}))),byId=Object.fromEntries(all.map(x=>[x.id,x]));
let state={c:0,theme:'light',draft:{},mark:{},hide:false},toastId,view='today',session=null,picPage=0,photoId=null,returnY=0,saveOK=true;
const preview=new URLSearchParams(location.search).get('preview')==='1'
if(!preview)try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{saveOK=false}
function save(){if(preview)return;try{localStorage.setItem(key,JSON.stringify(state));saveOK=true}catch{saveOK=false;toast('浏览器未能保存，请保留当前页面。')}}
function theme(){document.documentElement.dataset.theme=state.theme;document.querySelector('meta[name="theme-color"]').content=state.theme==='light'?'#f2f2f7':'#000'}
function btn(a,text,cls='text-btn',val='',label=''){return `<button type="button" class="${cls}" data-action="${a}" data-v="${esc(val)}" ${label?'aria-label="'+esc(label)+'"':''}>${text}</button>`}
function act(a,ic,label){return btn(a,icon(ic),'date-button glass-control','',label)}
function dialog(title,html,wide=false){modal.className=wide?'wide':'';content.innerHTML=`<div class="modal-header"><h2 id="dialog-title">${esc(title)}</h2>${btn('close',icon('close'),'icon-button','','关闭')}</div><div class="modal-body">${html}</div>`;modal.setAttribute('aria-labelledby','dialog-title');if(!modal.open)modal.showModal();modal.scrollTop=0}
function count(items,k){return items.filter(x=>state.mark[x.id]===k).length}
function label(x){const score=state.grades?.[x.id]?.pct;return (Number.isFinite(score)?'匹配 '+score+'% · ':'')+(({ok:'已掌握',again:'再练一次'})[state.mark[x.id]]||(state.draft[x.id]?'有草稿':'未默写'))}
function answer(x){if(x.exact)return exactAnswer(x);return x.a.map((t,k)=>`<p class="${t.startsWith('校读提示')?'note':''}">${x.a.length>1?'<b>'+ (k+1)+'. </b>':''}${esc(t)}</p>`).join('')}
function writeBtn(x){return btn('write',icon('edit')+'默写','rest-button glass-control',x.id,'默写 '+x.h)}
function chapterButton(i){let d=decks[i];return `<button class="day-button ${i===state.c?'active is-today':''}" data-action="chapter" data-v="${i}" aria-label="${d.name}" aria-pressed="${i===state.c}"><span>${d.abbr}</span><b>${i+1}</b><small class="day-kind">${d.items.length}题</small></button>`}
function chapterRow(d,i){return btn('chapter',`<div><strong>${d.num}　${d.name}</strong><small>${d.pages.length} 页 · 掌握 ${count(d.items,'ok')} / ${d.items.length} 题</small></div>${icon('right')}`,'editor-row chapter-row',i)}
function card(x,n){
 let d=decks[x.i]
 return `<article id="q-${x.id}" class="exercise-card">
 <div class="exercise-heading"><div><h3>${esc(x.h)}</h3><p>${x.ref}　·　${label(x)}</p></div>${btn('info',icon('info'),'detail-link',x.id,'查看题目')}</div>
 <div class="exercise-prescription"><strong>第 ${n+1} 题</strong>${btn('show',state.hide?'查看答案':'收起答案','text-btn disclosure',x.id)}</div>
 <div class="answer" ${state.hide?'hidden':''}>${answer(x)}</div>
 <div class="card-end">${btn('slides',icon('book')+'原页对照','text-btn',x.id)}${writeBtn(x)}</div></article>`}
function home(){
 let d=decks[state.c],n=d.items.length,good=count(d.items,'ok')
 return `<section class="training-page">
 <div class="page-heading"><div><h1>课程复习</h1><p class="page-date">海洋工程材料学 · 473 页</p></div><div class="date-actions">${act('search','search','搜索题目和原文')}${act('catalog','list','全部章节')}</div></div>
 <section class="week-calendar" aria-label="切换章节"><div class="week-grid">${decks.map((d,i)=>chapterButton(i)).join('')}</div></section>
 <section class="workout-summary"><div class="summary-title"><span class="summary-symbol">${icon('book')}</span><div class="summary-copy"><select id="chapter" aria-label="选择课件">${decks.map((v,i)=>`<option value="${i}" ${state.c===i?'selected':''}>${v.name}</option>`).join('')}</select><p>${d.pages.length} 页　/　${n} 道题　/　${good} 道已掌握</p></div><span class="cycle-count">${d.num} / 10</span></div>
 <div class="summary-actions"><span>${count(d.items,'again')} 道需要再练</span>${btn('chapterQuiz',icon('edit')+'本章默写','rest-button glass-control')}</div></section>
 <section class="plan-section"><div class="section-heading"><div><h2>背诵要点</h2><span>${n} 组</span></div>${btn('hide',state.hide?'显示答案':'隐藏答案')}</div>
 <div class="exercise-list">${d.items.map(card).join('')}</div></section>
 <section class="workout-summary end"><h2>本章默写</h2><p class="page-date">逐题提交批改，查看漏答要点，也可在纸上默写后自行对照。</p><div class="summary-actions">${btn('chapterQuiz',icon('edit')+'默写 '+n+' 题','primary')}${state.c<9?btn('chapter','下一章'+icon('right'),'text-btn',state.c+1):btn('allQuiz','全课默写','text-btn')}</div></section>
 ${fullBlock(d)}
 <p class="train-note">${esc(d.file)}<br>页码按每份课件单独计算。图中公式与符号可打开原页核对。</p></section>`}
function profile(){
 let again=count(all,'again'),good=count(all,'ok')
 return `<div class="page-heading"><div><h1>我的</h1><p>海洋工程材料学 · 默写进度</p></div></div><div class="profile-grid"><div>
 <section class="settings-card"><h2>已掌握 ${good} / 150 题</h2><p>${again} 道再练　·　${150-good-again} 道未标记</p>
 <progress value="${good}" max="150"></progress><div class="editor-footer">${btn('allQuiz','全课默写','primary')}${again?btn('retry','再练 '+again+' 题','secondary'):''}</div>
 ${byId[state.last]?btn('write','继续默写 · '+esc(byId[state.last].h),'text-btn',state.last):''}</section>
 <section class="settings-card"><h2>外观</h2><div class="segmented">${['light','dark'].map((t,i)=>btn('theme',i?'深色':'浅色',t===state.theme?'active':'',t)).join('')}</div></section>
 <section class="settings-card"><h2>默写记录</h2><p>答案、批改结果和掌握状态保存在当前浏览器。换设备前可导出备份。</p><div class="editor-footer">${btn('export',icon('download')+'导出记录','secondary')}${btn('import','导入记录','secondary')}<input type="file" id="backup" accept=".json" hidden></div></section>
 </div><div><section class="settings-card"><h2>章节进度</h2>${decks.map(chapterRow).join('')}</section></div></div>`}
function render(y=0){
 theme();nav.hidden=!!session
 $('#nav-today').classList.toggle('active',view==='today');$('#nav-profile').classList.toggle('active',view==='profile')
 for(const name of ['questions','summary'])$('#nav-'+name).classList.toggle('active',view===name)
 main.innerHTML=session?quiz():view==='today'?home():view==='profile'?profile():reviewPage()
 window.scrollTo(0,y)
 if(!session&&view==='today'){
 let target=$('.day-button.active'),grid=$('.week-grid');grid.scrollLeft=target.offsetLeft-grid.offsetLeft-grid.clientWidth/2+target.offsetWidth/2
 }
}
function jump(i,id){state.c=i;save();modal.close();switchSection('today');if(id)document.getElementById('q-'+id).scrollIntoView({block:'start'})}
function searchBox(){dialog('搜索课件','<input id="find" type="search" placeholder="输入关键词，如淬透性" autofocus aria-label="搜索课件"><div id="results"></div>');$('#find').focus();search('')}
const norm=v=>v.toLowerCase().replace(/\s+/g,'')
const corpus=all.map(x=>norm([x.h,x.q,x.a,decks[x.i].name,...x.p.map(j=>decks[x.i].pages[j-1])].flat(5).join(' ')))
function search(s){let words=s.trim().toLowerCase().split(/\s+/),found=all.filter((x,i)=>words.every(w=>corpus[i].includes(w)))
 $('#results').innerHTML=`<p class="page-date">找到 ${found.length} 道题</p>`+found.map(x=>btn('jump',`<div><strong>${esc(x.h)}</strong><small>${esc(decks[x.i].name)} · ${x.ref}</small></div>${icon('right')}`,'editor-row chapter-row',x.id)).join('')}
function slides(id,j=0){
 let x=byId[id],d=decks[x.i],p=x.p[j],src=`slides/${d.num}-${p}.webp`,[text,tables]=d.pages[p-1]
 photoId=id;picPage=j
 dialog((x.full?d.name:d.abbr)+' · 第 '+p+' 页',`<button class="slide" data-action="zoom" aria-label="放大原页"><img src="${src}" alt="${esc(x.h)} 第 ${p} 页"></button>
 ${pageControls(x,j)}
 ${text.length+tables.length?`<details><summary>可复制原文</summary>${text.map(t=>'<p>'+esc(t)+'</p>').join('')}${tables.map(t=>'<table>'+t.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</table>').join('')}</details>`:''}
 <div class="card-end"><span>${esc(x.h)}</span>${x.full?btn('close','返回本节','secondary'):session||x.reader?btn('close',session?'返回默写':'返回要点','secondary'):writeBtn(x)}</div>`,true)}

function start(list,title,n=0){
 if(!list.length)return
 modal.close();if(!session){returnY=scrollY;history.pushState({quiz:true,from:view},'','#write')}
 session={list,title,n,shown:false,rated:new Set(),results:new Map()};render()
}
function quit(){if(history.state?.quiz)history.back();else{session=null;render(returnY)}}
addEventListener('popstate',()=>{
 if(session){session=null;modal.close();render(returnY)}
 else if(location.hash==='#write')switchSection(view)
 else {view=sectionFromHash();render()}
})
function move(n){session.n=n;session.shown=false;render()}
function quiz(){
 let {list,n,title,rated}=session,x=list[n]
 if(!x){
 let left=list.filter(v=>state.mark[v.id]==='again')
 return `<section class="rest-state">${icon('check')}<h2>本轮默写结束</h2>${roundStats()}<p>共 ${list.length} 题，本轮手动标记 ${rated.size} 题。当前有 ${left.length} 道标为再练。</p><div class="hero-actions">${left.length?btn('roundRetry','再练这 '+left.length+' 题','primary'):''}${btn('exit','返回复习','secondary')}</div></section>`}
 if(x.kind)state[view+'Last']=x.id
 else state.last=x.id
 save()
 return `<div class="page-heading"><div><h1>${title}</h1><p>${decks[x.i].name} · ${x.ref}</p></div>${act('exit','close','退出默写')}</div>
 <section class="settings-card quiz"><div class="section-heading"><h2>第 ${n+1} / ${list.length} 题</h2><span class="page-date" id="status">${label(x)}</span></div>
 <progress max="${list.length}" value="${n+1}"></progress><h3 class="prompt">${esc(x.q)}</h3>
 <textarea aria-label="默写答案" id="draft" rows="7" placeholder="写完后点「提交批改」，也可以按 Ctrl + Enter。">${esc(state.draft[x.id]||'')}</textarea>
 <small id="saved">${preview?'试用模式 · 不保存记录':saveOK?'仅保存在本机':'无法保存记录'}</small>
 <div class="actions"><button type="button" id="revealBtn" data-action="reveal" class="text-btn">对照答案</button><button type="button" id="submitBtn" class="primary" data-action="submitRecall">提交批改</button></div>
 <div id="feedback" role="status" aria-live="polite"></div>
 <div id="reference" hidden><div class="section-heading"><h2>参考答案</h2>${btn('slides','原页对照','text-btn',x.id)}</div><div class="answer">${answer(x)}</div>${x.kind?sourceLink(x):''}
 <div class="hero-actions">${btn('rate',icon('refresh')+'再练一次','secondary','again')}${btn('rate',icon('check')+'已掌握','primary','ok')}</div></div></section>
 <div class="pager">${n?btn('move',icon('left')+'上一题','text-btn',n-1):'<span></span>'}${btn('move',n<list.length-1?'下一题'+icon('right'):'结束默写','text-btn',n+1)}</div>`}
function download(){
 let a=document.createElement('a');a.download='海洋工程材料学_默写记录.json'
 a.href=URL.createObjectURL(new Blob([JSON.stringify({key,state})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function restore(file){if(!file)return
 try{let r=JSON.parse(await file.text());if(r.key!==key||!r.state.draft||!r.state.mark)throw Error()
 if(!confirm('将用备份里的答案和自评替换对应题目的记录，继续吗？'))return
 for(let x of [...all,...reflection,...recaps]){let s=r.state.draft[x.id],k=r.state.mark[x.id];if(typeof s==='string'){
 state.draft[x.id]=s
 const g=r.state.grades?.[x.id]
 state.grades??={}
 if(Number.isInteger(g?.pct)&&g.pct>=0&&g.pct<=100&&Object.hasOwn(gradeLabel,g.level))state.grades[x.id]={pct:g.pct,level:g.level}
 else delete state.grades[x.id]
 }
 if(['ok','again'].includes(k))state.mark[x.id]=k}
 save();render();toast('已导入记录')}catch{toast('请选择本课程导出的 JSON 备份。')}}
document.addEventListener('input',e=>{
 if(e.target.id==='find')search(e.target.value)
 if(e.target.id==='draft'){let id=session.list[session.n].id;state.draft[id]=e.target.value
 if(state.grades?.[id]){delete state.grades[id];session.results.delete(id)}
 if($('#feedback').hasChildNodes()){
  $('#reference').hidden=true
  $('#feedback').replaceChildren()
  $('#revealBtn').textContent='对照答案'
  $('#submitBtn').textContent='提交批改'
 }
 $('#status').textContent=label(session.list[session.n])
 save();$('#saved').textContent=preview?'试用模式 · 不保存记录':saveOK?'草稿已保存在本机':'未保存，请先复制答案'}
})
document.addEventListener('change',e=>{if(e.target.id==='chapter')jump(+e.target.value);if(e.target.id==='backup')restore(e.target.files[0])})
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-action]');if(!b)return
 let a=b.dataset.action,v=b.dataset.v,x=byId[v],d=decks[state.c]
 switch(a){
 case 'today':case 'profile':case 'questions':case 'summary':switchSection(a);break
 case 'chapter':jump(+v);break
 case 'jump':jump(x.i,v);break
 case 'theme':state.theme=v;save();render(scrollY);break
 case 'search':searchBox();break
 case 'catalog':dialog('全部章节',decks.map(chapterRow).join(''));break
 case 'info':dialog(x.ref,`<h3>${esc(x.q)}</h3><div class="modal-footer">${btn('slides','原页对照','secondary',v)}${writeBtn(x)}</div>`);break
 case 'close':modal.close();break
 case 'full':openFull(state.c,+v);break
 case 'submitRecall':submitRecall();break
 case 'revise':editRecall(false);break
 case 'rewrite':editRecall(true);break
 case 'slides':slides(v);break
 case 'turn':slides(photoId,+v);break
 case 'zoom':b.classList.toggle('zoom');b.setAttribute('aria-label',b.classList.contains('zoom')?'还原图片':'放大原页');break
 case 'hide':state.hide=!state.hide;save();render(scrollY);break
 case 'show':{let f=b.closest('article').querySelector('.answer');f.hidden=!f.hidden;b.textContent=f.hidden?'查看答案':'收起答案';break}
 case 'write':start([x],'单题默写');break
 case 'chapterQuiz':start(d.items,'本章默写');break
 case 'allQuiz':start(all,'全课默写');break
 case 'retry':start(all.filter(x=>state.mark[x.id]==='again'),'再练一次');break
 case 'roundRetry':start(session.list.filter(x=>state.mark[x.id]==='again'),'再练一次');break
 case 'exit':quit();break
 case 'move':move(+v);break
 case 'reveal':{let ref=$('#reference');ref.hidden=!ref.hidden;session.shown=!ref.hidden;b.textContent=ref.hidden?'对照答案':'收起答案';if(!ref.hidden)b.scrollIntoView({block:'center'});break}
 case 'rate':{let item=session.list[session.n];state.mark[item.id]=v;session.rated.add(item.id);save();if(session.list.length===1){quit();toast(v==='ok'?'已标为掌握':'已加入再练列表')}else move(session.n+1);break}
 case 'export':download();break
 case 'import':$('#backup').click();break
 }
})
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()})
document.addEventListener('keydown',e=>{if(modal.open&&$('.slide')&&!e.target.matches('input,textarea')&&['ArrowLeft','ArrowRight'].includes(e.key)){let j=picPage+(e.key==='ArrowLeft'?-1:1);if(byId[photoId].p[j])slides(photoId,j)}})
// Full document reader. Use the same original page renderer as the question cards.
function fullBlock(d){
 const word=/\.docx?$/i.test(d.file), title=word?'完整 Word 查看':'完整 PPT 查看'
 const last=state.bookmarks?.[d.num]||1
 return `<section class="workout-summary end full-block">
 <div class="summary-title"><span class="summary-symbol">${icon('book')}</span><div class="summary-copy"><h2>${title}</h2><p>${esc(d.name)} · 共 ${d.pages.length} 页</p></div></div>
 <div class="summary-actions">${btn('full',icon('play')+'从头查看','primary',1,title)}${last>1?btn('full','继续第 '+last+' 页'+icon('right'),'text-btn',last):'<span>按原页顺序阅读</span>'}</div></section>`
}
function openFull(i,p){
 const d=decks[i],id='book-'+i
 byId[id]={id,i,h:d.name,full:true,p:d.pages.map((_,j)=>j+1)}
 slides(id,Math.min(d.pages.length,Math.max(1,+p||1))-1)
}
function pageControls(x,j){
 const n=x.p.length
 if(!x.full)return `<div class="pager">${j?btn('turn',icon('left')+'上一页','text-btn',j-1):'<span></span>'}<span>${j+1} / ${n}</span>${j<n-1?btn('turn','下一页'+icon('right'),'text-btn',j+1):'<span></span>'}</div>`
 const d=decks[x.i]
 state.bookmarks??={}
 state.bookmarks[d.num]=j+1
 save()
 return `<div class="book-nav"><div class="pager">
 ${j?btn('turn',icon('left')+'上一页','text-btn',j-1):'<span>首页</span>'}
 <form id="jump-form"><input id="jump-page" aria-label="跳转页码" type="number" inputmode="numeric" required min="1" max="${n}" value="${j+1}"><span> / ${n}</span><button class="text-btn" type="submit">跳转</button></form>
 ${j<n-1?btn('turn','下一页'+icon('right'),'text-btn',j+1):'<span>末页</span>'}</div>
 ${n>1?`<input type="range" id="scrub" aria-label="拖动翻页" min="1" max="${n}" value="${j+1}">`:''}</div>`
}
function rememberPage(){
 const x=byId[photoId]
 if(!x?.full)return
 const resume=$('.full-block .summary-actions')
 if(resume)resume.parentElement.outerHTML=fullBlock(decks[state.c])
}
modal.addEventListener('close',rememberPage)
modal.addEventListener('submit',e=>{
 if(e.target.id!=='jump-form')return
 e.preventDefault()
 slides(photoId,+$('#jump-page').value-1)
})
modal.addEventListener('input',e=>{if(e.target.id==='scrub')$('#jump-page').value=e.target.value})
modal.addEventListener('change',e=>{if(e.target.id==='scrub')slides(photoId,+e.target.value-1)})
let swipeStart
modal.addEventListener('touchstart',e=>{swipeStart=e.touches.length===1&&e.target.closest('.slide:not(.zoom)')?e.touches[0]:null},{passive:true})
modal.addEventListener('touchend',e=>{
 if(!swipeStart)return
 const end=e.changedTouches[0],dx=end.clientX-swipeStart.clientX,dy=end.clientY-swipeStart.clientY
 swipeStart=null
 if(Math.abs(dx)<45||Math.abs(dx)<Math.abs(dy)*1.6)return
 e.preventDefault()
 const j=picPage+(dx>0?-1:1)
 if(byId[photoId]?.p[j])slides(photoId,j)
},{passive:false})

// Scoring is local and estimates coverage of the course text, not exam points.
function pointsOf(x){
 const points=[]
 for(let row of x.a){
  if(/^校读提示/.test(row))continue
  for(let part of row.split(/[。；;\n]+/)){
   part=part.replace(/^\s*(?:[（(]\d+[）)]|[①-⑳]|\d+[、．])\s*/,'').trim()
   if(!part||/^(?:第\s*\d+\s*页为自学提纲|具体条目见原页|详见原页|参见原页)/.test(part))continue
   let buf=''
   for(const clause of part.split('，')){
    if(buf&&(/^[A-Z]{1,4}\s*(?:有|为|点|段|区)/.test(clause)||buf.length>=8&&clause.length>=6&&buf.length+clause.length>=20)){points.push(buf);buf=''}
    buf+=(buf?'，':'')+clause
   }
   if(buf)points.push(buf)
  }
 }
 return [...new Set(points.length?points:x.a)].filter(p=>cleanPoint(p))
}
function cleanPoint(s){
 return s.normalize('NFKC').toLowerCase()
 .replace(/摄氏度|°\s*c/g,'℃').replace(/百分之(\d+(?:\.\d+)?)/g,'$1%')
 .replace(/不低于|大于等于|>=/g,'≥').replace(/不高于|小于等于|<=/g,'≤')
 .replace(/高于|大于/g,'>').replace(/低于|小于/g,'<')
 .replace(/升高|上升|增大|增加|提高|增强|增高/g,'增大').replace(/下降|降低|减小|减弱|减少|变小/g,'减小')
 .replace(/抵抗|抗御/g,'抵抗').replace(/塑性变形|永久变形/g,'塑性变形').replace(/形变/g,'变形')
 .replace(/断裂|断开/g,'断裂').replace(/及其|以及|和|与|及/g,'').replace(/一般|通常|可以|能够|通过|进行|具有|发生|主要|的|了|为|是/g,'')
 .replace(/[^\p{L}\p{N}℃%<>≤≥=+\-.]/gu,'')
}
const numberSet=s=>new Set(s.match(/\d+(?:\.\d+)?/g)||[])
const pairs=[['增大','减小'],['升温','降温'],['以上','以下'],['高于','低于'],['拉应力','压应力'],['吸热','放热'],['>','<'],['≥','≤'],['正比','反比'],['阳极','阴极'],['弹性变形','塑性变形']]
function pointScore(raw,s,nums){
 const p=cleanPoint(raw)
 const grams=new Map()
 for(let n of [2,3])for(let i=0;i+n<=p.length;i++)grams.set(p.slice(i,i+n),n===2?1:1.3)
 let hit=0,total=0
 for(const [g,w] of grams){total+=w;if(s.includes(g))hit+=w}
 let ratio=s.includes(p)?1:Math.min(.96,hit/Math.max(1,total)*1.32)
 const absent=[...numberSet(raw.normalize('NFKC'))].filter(z=>!nums.has(z))
 const reversed=!s.includes(p)&&pairs.some(([a,b])=>[ [a,b],[b,a] ].some(([u,v])=>{
  if(!p.includes(u)||!s.includes(v))return false
  if(!s.includes(u)&&s.includes(p.replaceAll(u,v)))return true
  return p.split(u).slice(0,-1).some(prefix=>{
   const anchor=prefix.slice(-4)
   return anchor.length>=2&&s.includes(anchor+v)&&!s.includes(anchor+u)
  })
 }))
 const neg=/不|未|无|非|难以|不能|无法/
 const opposite=neg.test(s)!==neg.test(p)&&s.replace(/不|未|无|非|难以/g,'').includes(p.replace(/不|未|无|非|难以/g,''))&&(!s.includes(p)||['不','无','非','未'].some(v=>s.includes(v+p)))
 let alert=''
 if(ratio>.16&&(reversed||opposite))alert='核对方向或否定词'
 else if(ratio>.16&&absent.length)alert='核对数值 '+absent.join('、')
 if(alert)ratio=Math.min(.35,ratio)
 return {raw,ratio,alert}
}
function evaluateRecall(x,draft){
 const s=cleanPoint(draft),nums=numberSet(draft.normalize('NFKC')),points=pointsOf(x)
 // A complete reference may contain both alternatives (e.g. 可热处理 / 不可热处理).
 const verbatim=draft.normalize('NFKC').replace(/[\s。；]+/g,'')===x.a.join('').normalize('NFKC').replace(/[\s。；]+/g,'')
 const rows=points.map(p=>verbatim?{raw:p,ratio:1,alert:''}:pointScore(p,s,nums))
 const checked=rows.filter(r=>r.alert)
 let pct=Math.round(100*rows.reduce((t,r)=>t+r.ratio,0)/Math.max(1,rows.length))
 if(checked.length)pct=Math.min(99,pct)
 const level=pct>=70&&!checked.length?'good':pct>=30?'some':'low'
 return {rows,pct,level}
}
const gradeLabel={good:'掌握良好',some:'部分掌握',low:'需要加强'}
function resultPanel(r){
 const hits=r.rows.filter(v=>v.ratio>=.63)
 const gaps=r.rows.filter(v=>v.ratio<.63).sort((a,b)=>Number(!!b.alert)-Number(!!a.alert))
 function bullet(v){return '<li>'+(v.alert?'<strong>'+esc(v.alert)+' · </strong>':'')+esc(v.raw)+'</li>'}
 return `<div class="evaluation ${r.level}">
 <div class="score-line"><h3>${gradeLabel[r.level]}</h3><strong>要点匹配度 ${r.pct}%</strong></div>
 <progress max="100" value="${r.pct}"></progress>
 <p>匹配到 ${hits.length} / ${r.rows.length} 个要点${gaps.length?'，建议先补充下列内容。':'，再对照原页核实表述。'}</p>
 ${gaps.length?`<h4>可能遗漏或需核对</h4><ul>${gaps.slice(0,4).map(bullet).join('')}</ul>`:''}
 ${gaps.length>4?`<details><summary>其余 ${gaps.length-4} 项</summary><ul>${gaps.slice(4).map(bullet).join('')}</ul></details>`:''}
 ${hits.length?`<details class="matches" ${hits.length<=3?'open':''}><summary>已匹配的要点 · ${hits.length}</summary><ul>${hits.map(bullet).join('')}</ul></details>`:''}
 <small>本机按参考答案关键词及短语估算，不能完全判断同义改写、公式和正误。可在答案下方调整掌握状态。</small>
 <div class="edit-row">${btn('revise','修改答案','text-btn')}${btn('rewrite','重新默写','text-btn')}</div></div>`
}
function submitRecall(){
 const x=session.list[session.n],draft=$('#draft')
 if(!cleanPoint(draft.value)){draft.focus();toast('请先写下答案，再提交批改。');return}
 const r=evaluateRecall(x,draft.value)
 state.draft[x.id]=draft.value
 state.grades??={}
 state.grades[x.id]={pct:r.pct,level:r.level}
 state.mark[x.id]=r.level==='good'?'ok':'again'
 session.results.set(x.id,r.level)
 save()
 $('#status').textContent=label(x)
 $('#feedback').innerHTML=resultPanel(r)
 $('#reference').hidden=false
 $('#revealBtn').textContent='收起答案'
 $('#submitBtn').textContent='重新批改'
 $('#feedback').scrollIntoView({block:'start'})
}
function editRecall(fresh){
 if(fresh){$('#draft').value='';$('#draft').dispatchEvent(new Event('input',{bubbles:true}))}
 $('#reference').hidden=true
 $('#feedback').replaceChildren()
 $('#revealBtn').textContent='对照答案'
 $('#submitBtn').textContent='提交批改'
 $('#draft').focus()
 $('#draft').scrollIntoView({block:'center'})
}
function roundStats(){
 const levels=Array.from(session.results.values())
 if(!levels.length)return ''
 return '<p>本轮批改 '+levels.length+' 题</p><div class="round-stats">'+Object.keys(gradeLabel).map(k=>`<div class="${k}"><b>${levels.filter(l=>l===k).length}</b>${gradeLabel[k]}</div>`).join('')+'</div>'
}
document.addEventListener('keydown',e=>{
 if(e.target.id==='draft'&&!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();submitRecall()}
})

$('#nav-icon-today').innerHTML=icon('book');$('#nav-icon-profile').innerHTML=icon('user')
initReview()
if(location.hash==='#write'){
 const from=history.state?.from
 history.replaceState(null,'',location.pathname+location.search+(['summary','questions'].includes(from)?'#'+from:''))
}
view=sectionFromHash()
render()

