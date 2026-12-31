'use strict';
Object.assign(paths,{
 book:'<path d="M12 6C8 3 5 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2v15"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2"/>'});
const $=s=>document.querySelector(s),main=$('#app'),modal=$('#modal'),content=$('#modal-content'),nav=$('.bottom-nav');
const key='marine-materials:v1', all=decks.flatMap((d,i)=>d.items.map(x=>Object.assign(x,{i}))),byId=Object.fromEntries(all.map(x=>[x.id,x]));
let state={c:0,theme:'light',draft:{},mark:{},hide:false},toastId,view='today',session=null,picPage=0,photoId=null,returnY=0,saveOK=true;
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{saveOK=false}
function save(){try{localStorage.setItem(key,JSON.stringify(state));saveOK=true}catch{saveOK=false;toast('浏览器未能保存，请保留当前页面。')}}
function theme(){document.documentElement.dataset.theme=state.theme;document.querySelector('meta[name="theme-color"]').content=state.theme==='light'?'#f2f2f7':'#000'}
function btn(a,text,cls='text-btn',val='',label=''){return `<button type="button" class="${cls}" data-action="${a}" data-v="${esc(val)}" ${label?'aria-label="'+esc(label)+'"':''}>${text}</button>`}
function act(a,ic,label){return btn(a,icon(ic),'date-button glass-control','',label)}
function dialog(title,html,wide=false){modal.className=wide?'wide':'';content.innerHTML=`<div class="modal-header"><h2 id="dialog-title">${esc(title)}</h2>${btn('close',icon('close'),'icon-button','','关闭')}</div><div class="modal-body">${html}</div>`;modal.setAttribute('aria-labelledby','dialog-title');if(!modal.open)modal.showModal();modal.scrollTop=0}
function count(items,k){return items.filter(x=>state.mark[x.id]===k).length}
function label(x){return ({ok:'已掌握',again:'再练一次'})[state.mark[x.id]]||(state.draft[x.id]?'有草稿':'未默写')}
function answer(x){return x.a.map((t,k)=>`<p class="${t.startsWith('校读提示')?'note':''}">${x.a.length>1?'<b>'+ (k+1)+'. </b>':''}${esc(t)}</p>`).join('')}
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
 <section class="workout-summary end"><h2>本章默写</h2><p class="page-date">按课件顺序逐题作答，写完再看参考答案。</p><div class="summary-actions">${btn('chapterQuiz',icon('edit')+'默写 '+n+' 题','primary')}${state.c<9?btn('chapter','下一章'+icon('right'),'text-btn',state.c+1):btn('allQuiz','全课默写','text-btn')}</div></section>
 <p class="train-note">${esc(d.file)}<br>页码按每份课件单独计算。图中公式与符号可打开原页核对。</p></section>`}
function profile(){
 let again=count(all,'again'),good=count(all,'ok')
 return `<div class="page-heading"><div><h1>我的</h1><p>海洋工程材料学 · 默写进度</p></div></div><div class="profile-grid"><div>
 <section class="settings-card"><h2>已掌握 ${good} / 150 题</h2><p>${again} 道再练　·　${150-good-again} 道未自评</p>
 <progress value="${good}" max="150"></progress><div class="editor-footer">${btn('allQuiz','全课默写','primary')}${again?btn('retry','再练 '+again+' 题','secondary'):''}</div>
 ${byId[state.last]?btn('write','继续默写 · '+esc(byId[state.last].h),'text-btn',state.last):''}</section>
 <section class="settings-card"><h2>外观</h2><div class="segmented">${['light','dark'].map((t,i)=>btn('theme',i?'深色':'浅色',t===state.theme?'active':'',t)).join('')}</div></section>
 <section class="settings-card"><h2>本机课件</h2><p>${Object.keys(localPages).length} / 473 页 · 本机保存，不上传。</p>${btn("loadPages","导入原页对照版","secondary")}</section> <section class="settings-card"><h2>默写记录</h2><p>答案和自评记录保存在当前浏览器。换设备前可导出备份。</p><div class="editor-footer">${btn('export',icon('download')+'导出记录','secondary')}${btn('import','导入记录','secondary')}<input type="file" id="backup" accept=".json" hidden></div></section>
 </div><div><section class="settings-card"><h2>章节进度</h2>${decks.map(chapterRow).join('')}</section></div></div>`}
function render(y=0){
 theme();nav.hidden=!!session
 $('#nav-today').classList.toggle('active',view==='today');$('#nav-profile').classList.toggle('active',view==='profile')
 main.innerHTML=session?quiz():view==='today'?home():profile()
 window.scrollTo(0,y)
 if(!session&&view==='today'){
 let target=$('.day-button.active'),grid=$('.week-grid');grid.scrollLeft=target.offsetLeft-grid.offsetLeft-grid.clientWidth/2+target.offsetWidth/2
 }
}
function jump(i,id){state.c=i;save();view='today';modal.close();render();if(id)document.getElementById('q-'+id).scrollIntoView({block:'start'})}
function searchBox(){dialog('搜索课件','<input id="find" type="search" placeholder="输入关键词，如淬透性" autofocus aria-label="搜索课件"><div id="results"></div>');$('#find').focus();search('')}
const norm=v=>v.toLowerCase().replace(/\s+/g,'')
const makeIndex=()=>all.map(x=>norm([x.h,x.q,x.a,decks[x.i].name,...x.p.map(j=>decks[x.i].pages[j-1])].flat(5).join(' ')))
let corpus=makeIndex()
function search(s){let words=s.trim().toLowerCase().split(/\s+/),found=all.filter((x,i)=>words.every(w=>corpus[i].includes(w)))
 $('#results').innerHTML=`<p class="page-date">找到 ${found.length} 道题</p>`+found.map(x=>btn('jump',`<div><strong>${esc(x.h)}</strong><small>${esc(decks[x.i].name)} · ${x.ref}</small></div>${icon('right')}`,'editor-row chapter-row',x.id)).join('')}
let localPages=Object.create(null)
function promptForPages(){
 dialog('导入课件原页','<p>选择之前保存的《海洋工程材料学_原页对照.html》，即可在每道题下查看原图和搜索课件原文。文件只在本机读取，不上传到 GitHub。</p><input type="file" accept=".html,text/html" id="courseFile" aria-label="选择课件文件"><p id="fileStatus" role="status">不导入也可直接背诵、默写和核对答案。</p>')
}
function pageStore(write){
 return new Promise((yes,no)=>{
 let req=indexedDB.open('marine-materials-slides-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('local')
 req.onerror=()=>no(req.error)
 req.onsuccess=()=>{let db=req.result,t=db.transaction('local',write?'readwrite':'readonly'),store=t.objectStore('local')
 let task=write?store.put(write,'pages'):store.get('pages')
 t.oncomplete=()=>{db.close();yes(task.result)}
 t.onabort=()=>{db.close();no(t.error)}
 }})
}
function loadPages(pages){
 if(!pages||Object.keys(pages).length!==473)return
 for(let d of decks)for(let j=1;j<=d.pages.length;j++){
  let id=d.num+'-'+j,[image,txt]=pages[id]
  if(!/^data:image\/webp;base64,[a-z0-9+/=]+$/i.test(image))throw Error()
  localPages[id]=image;d.pages[j-1]=[txt,[]]
 }
 corpus=makeIndex()
}
function parseOffline(html){
 let pages=Object.create(null)
 for(let m of html.matchAll(/<figure data-page="(\d+-\d+)">([\s\S]*?)<\/figure>/g)){
 let image=m[2].match(/data-src="(data:image\/webp;base64,[a-z0-9+/=]+)"/i)?.[1]
 let txt=Array.from(m[2].matchAll(/<(p|tr)>([\s\S]*?)<\/\1>/g),v=>v[2].replace(/<\/td>/g,'　').replace(/<td>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
 if(image)pages[m[1]]=[image,txt]
 }
 if(decks.some(d=>d.pages.some((_,i)=>!pages[d.num+'-'+(i+1)])))throw Error()
 return pages
}
async function readPages(file){
 if(!file)return
 let status=$('#fileStatus');status.textContent='正在读取课件…'
 try{
 if(file.size>125000000)throw Error()
 let parsed=parseOffline(await file.text());loadPages(parsed)
 let saved=true;try{await pageStore(parsed)}catch{saved=false}
 if(!modal.open)return
 if(photoId)slides(photoId,picPage);else{modal.close();render(scrollY)}
 toast(saved?'473 页已导入本机':'已读取，浏览器空间不足，下次需重新导入')
 }catch{status.textContent='没有读到完整的 473 页，请选用原页对照 HTML 文件。'}
}
if('indexedDB' in window)pageStore().then(loadPages).catch(()=>{})


function slides(id,j=0){
 let x=byId[id],d=decks[x.i],p=x.p[j],src=localPages[d.num+"-"+p],[text,tables]=d.pages[p-1]
 photoId=id;picPage=j
 if(!src){promptForPages();return}
 dialog(d.abbr+' · 第 '+p+' 页',`<button class="slide" data-action="zoom" aria-label="放大原页"><img src="${src}" alt="${esc(x.h)} 第 ${p} 页"></button>
 <div class="pager">${j?btn('turn',icon('left')+'上一页','text-btn',j-1):'<span></span>'}<span>${j+1} / ${x.p.length}</span>${j<x.p.length-1?btn('turn','下一页'+icon('right'),'text-btn',j+1):'<span></span>'}</div>
 ${text.length+tables.length?`<details><summary>可复制原文</summary>${text.map(t=>'<p>'+esc(t)+'</p>').join('')}${tables.map(t=>'<table>'+t.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</table>').join('')}</details>`:''}
 <div class="card-end"><span>${esc(x.h)}</span>${session?btn('close','返回默写','secondary'):writeBtn(x)}</div>`,true)}

function start(list,title){
 modal.close();if(!session){returnY=scrollY;history.pushState({quiz:true},'','#write')}
 session={list,title,n:0,shown:false,rated:new Set()};render()
}
function quit(){if(history.state?.quiz)history.back();else{session=null;render(returnY)}}
addEventListener('popstate',()=>{if(session){session=null;modal.close();render(returnY)}else if(location.hash==='#write')history.replaceState(null,'',location.pathname)})
function move(n){session.n=n;session.shown=false;render()}
function quiz(){
 let {list,n,title,rated}=session,x=list[n]
 if(!x){
 let left=list.filter(v=>state.mark[v.id]==='again')
 return `<section class="rest-state">${icon('check')}<h2>本轮默写结束</h2><p>共 ${list.length} 题，本轮已自评 ${rated.size} 题。当前有 ${left.length} 道标为再练。</p><div class="hero-actions">${left.length?btn('roundRetry','再练这 '+left.length+' 题','primary'):''}${btn('exit','返回复习','secondary')}</div></section>`}
 state.last=x.id;save()
 return `<div class="page-heading"><div><h1>${title}</h1><p>${decks[x.i].name} · ${x.ref}</p></div>${act('exit','close','退出默写')}</div>
 <section class="settings-card quiz"><div class="section-heading"><h2>第 ${n+1} / ${list.length} 题</h2><span class="page-date" id="status">${label(x)}</span></div>
 <progress max="${list.length}" value="${n+1}"></progress><h3 class="prompt">${esc(x.q)}</h3>
 <textarea aria-label="默写答案" id="draft" rows="7" placeholder="写下你的答案，也可以在纸上默写后对照。">${esc(state.draft[x.id]||'')}</textarea>
 <div class="card-end"><small id="saved">${saveOK?'仅保存在本机':'无法保存记录'}</small>${btn('reveal','对照答案','primary')}</div>
 <div id="reference" hidden><div class="section-heading"><h2>参考答案</h2>${btn('slides','原页对照','text-btn',x.id)}</div><div class="answer">${answer(x)}</div>
 <div class="hero-actions">${btn('rate',icon('refresh')+'再练一次','secondary','again')}${btn('rate',icon('check')+'已掌握','primary','ok')}</div></div></section>
 <div class="pager">${n?btn('move',icon('left')+'上一题','text-btn',n-1):'<span></span>'}${btn('move',n<list.length-1?'下一题'+icon('right'):'结束默写','text-btn',n+1)}</div>`}
function download(){
 let a=document.createElement('a');a.download='海洋工程材料学_默写记录.json'
 a.href=URL.createObjectURL(new Blob([JSON.stringify({key,state})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function restore(file){if(!file)return
 try{let r=JSON.parse(await file.text());if(r.key!==key||!r.state.draft||!r.state.mark)throw Error()
 if(!confirm('将用备份里的答案和自评替换对应题目的记录，继续吗？'))return
 for(let x of all){let s=r.state.draft[x.id],k=r.state.mark[x.id];if(typeof s==='string')state.draft[x.id]=s;if(['ok','again'].includes(k))state.mark[x.id]=k}
 save();render();toast('已导入记录')}catch{toast('请选择本课程导出的 JSON 备份。')}}
document.addEventListener('input',e=>{
 if(e.target.id==='find')search(e.target.value)
 if(e.target.id==='draft'){let id=session.list[session.n].id;state.draft[id]=e.target.value;save();$('#saved').textContent=saveOK?'草稿已保存在本机':'未保存，请先复制答案'}
})
document.addEventListener('change',e=>{if(e.target.id==='courseFile')readPages(e.target.files[0]);if(e.target.id==='chapter')jump(+e.target.value);if(e.target.id==='backup')restore(e.target.files[0])})
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-action]');if(!b)return
 let a=b.dataset.action,v=b.dataset.v,x=byId[v],d=decks[state.c]
 switch(a){
 case 'today':case 'profile':view=a;render();break
 case 'chapter':jump(+v);break
 case 'jump':jump(x.i,v);break
 case 'theme':state.theme=v;save();render(scrollY);break
 case 'search':searchBox();break
 case 'loadPages':photoId=null;promptForPages();break
 case 'catalog':dialog('全部章节',decks.map(chapterRow).join(''));break
 case 'info':dialog(x.ref,`<h3>${esc(x.q)}</h3><div class="modal-footer">${btn('slides','原页对照','secondary',v)}${writeBtn(x)}</div>`);break
 case 'close':modal.close();break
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
document.addEventListener('keydown',e=>{if(modal.open&&$('.slide')&&['ArrowLeft','ArrowRight'].includes(e.key)){let j=picPage+(e.key==='ArrowLeft'?-1:1);if(byId[photoId].p[j])slides(photoId,j)}})
$('#nav-icon-today').innerHTML=icon('book');$('#nav-icon-profile').innerHTML=icon('user')
if(location.hash==='#write')history.replaceState(null,'',location.pathname)
render()

