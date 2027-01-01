'use strict'
const categories={questions:{all:'全部',F:'思考题',C:'课堂提问',X:'延伸自测',again:'再练'},summary:{all:'全部',S:'原页总结',M:'归纳对照'}}
const queryText={questions:'',summary:''}
function initReview(){
 paths.questions='<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 3h.01"/>'
 paths.summary='<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>'
 for(const name of Object.keys(categories)){
  $('#nav-icon-'+name).innerHTML=icon(name)
  state[name]??={chapter:-1,kind:'all',open:name==='questions'}
 }
 for(const x of [...reflection,...recaps]){
  byId[x.id]=x
  byId['ref-'+x.id]={id:'ref-'+x.id,i:x.source,p:x.refs,h:x.q,reader:true}
  for(const [i,p] of x.pagesList||[]){
   const id='src-'+i+'-'+p
   byId[id]={id,i,p:[p],h:decks[i].name,reader:true}
  }
 }
}
function sectionFromHash(){return ['#summary','#questions'].includes(location.hash)?location.hash.slice(1):'today'}
function switchSection(name){
 view=name
 history.replaceState(null,'',location.pathname+location.search+(Object.hasOwn(categories,name)?'#'+name:''))
 render()
}
function sourceLink(x){
 if(x.exact){
  const supplement=x.pagesList.filter(([i,p])=>i!==x.source&&!x.where.some(([d,k])=>i===d&&k===p))
  return btn('slides',icon('book')+'查看'+esc(decks[x.source].abbr)+'原页 · '+x.refs.join('、'),'text-btn source-link','ref-'+x.id)+supplement.map(([i,p])=>pageTag(i,p)).join('')
 }
 return btn('slides',icon('book')+'答案依据 · '+esc(x.note),'text-btn source-link','ref-'+x.id)
}
function pageTag(i,p){
 return btn('slides',esc(decks[i].abbr)+' · '+p+' 页','ppt-source','src-'+i+'-'+p,'查看'+decks[i].name+'第'+p+'页原图')
}
function exactAnswer(x){
 const lines=x.a.map((t,k)=>{
  const [i,p]=x.where[k]
  return `<p class="ppt-line">${pageTag(i,p)}<span>${esc(t)}</span></p>`
 }).join('')
 return '<div class="note-meta ppt-intro">PPT 摘录 · 点页码看原图</div>'+lines+(x.extra?'<aside class="ppt-extra"><strong>说明</strong>　'+esc(x.extra)+'</aside>':'')
}
function selectedReview(){
 const {chapter,kind}=state[view],words=queryText[view].trim().split(/\s+/).map(norm)
 return (view==='questions'?reflection:recaps).filter(x=>
  (chapter<0||x.i===chapter)&&(kind==='all'||kind===x.kind||kind==='again'&&state.mark[x.id]==='again')&&
  words.every(w=>norm([x.h,...x.a,x.extra,x.ref,x.note,decks[x.i].name].join(' ')).includes(w)))
}
function reviewPage(){
 const summary=view==='summary',opt=state[view],title=summary?'PPT 总结':'思考题',sub=summary?'5 张原页总结 · 25 张归纳对照':'40 道思考题 · 22 道课堂提问 · 28 道延伸自测'
 return `<section class="training-page study">
 <div class="page-heading"><div><h1>${title}</h1><p class="page-date">${sub}</p></div>
 <a class="date-button glass-control pdf-link" aria-label="下载 51 页 PDF" title="下载 51 页 PDF" href="marine-review.pdf?v=2" download="海洋工程材料学_90题PPT原文对照版.pdf">${icon('download')}</a></div>
 <section class="workout-summary">
 <div class="summary-title"><span class="summary-symbol">${icon(view)}</span>
 <div class="summary-copy"><select id="review-select" aria-label="按课件筛选"><option value="-1">全部课件</option>${decks.map((d,i)=>`<option value="${i}" ${i===opt.chapter?'selected':''}>${d.num}　${esc(d.name)}</option>`).join('')}</select>
 <p>${summary?'点开每张总结，查看原图和整理要点':'PPT 原文对照 · 点答案页码看课件原图'}</p></div></div>
 <div class="segmented">${Object.entries(categories[view]).map(([k,t])=>btn('filterNotes',t,opt.kind===k?'active':'',k)).join('')}</div>
 <label class="note-search">${icon('search')}<input type="search" id="review-search" placeholder="搜索${summary?'总结':'题目'}、答案或页码" value="${esc(queryText[view])}" aria-label="搜索当前列表"></label></section>
 <div id="review-results">${reviewResults()}</div></section>`
}
function reviewResults(){
 const list=selectedReview(),n=list.length,summary=view==='summary',open=state[view].open
 if(!n)return `<section class="settings-card end"><h2>${state[view].kind==='again'?'当前没有再练题':'当前条件下没有匹配内容'}</h2>${btn('clearNotes','查看全部课件')}</section>`
 const last=list.findIndex(x=>x.id===state[view+'Last'])
 return `<div class="note-tools"><span>${n} ${summary?'张':'题'}　·　已掌握 ${count(list,'ok')}</span>
 ${btn('expandNotes',open?'全部收起':'全部展开','text-btn')}
 ${btn('quizNotes',icon('edit')+(summary?'默写总结':'开始验收'),'primary')}</div>
 ${last>0?btn('resumeNotes','继续上次默写 · 第 '+(last+1)+' 项'+icon('right'),'text-btn',last):''}
 ${decks.map((d,i)=>{
  const group=list.filter(x=>x.i===i)
  if(!group.length)return ''
  return `<section class="plan-section"><div class="section-heading"><h2>${d.num}　${esc(d.name)}</h2>${btn('deckNotes','本节验收'+icon('right'),'text-btn',i)}</div>
  <div class="${summary?'summary-list':'exercise-list'}">${group.map(x=>summary?summaryRow(x,open):questionCard(x,open)).join('')}</div></section>`
 }).join('')}
 <div class="hero-actions end">${btn('quizNotes',icon('edit')+'验收当前 '+n+' 项','primary')}${btn('backTop','回到顶部','secondary')}</div>
 <p class="train-note">${summary?'原页总结指课件明确标有「总结」的页面。归纳对照收录表格、比较页及阶段小结。':'课堂提问含图中问句和比较提示。延伸自测由正文、图表和案例改写。'}<br>灰色说明含读图与推算，不参与关键词批改。<br><a href="marine-review.pdf?v=2" download="海洋工程材料学_90题PPT原文对照版.pdf">下载 51 页 PDF · 题解、总结与课件原页</a></p>`
}
function questionCard(x,open){
 return `<article class="exercise-card">
 <div class="note-meta">${x.ref}</div><h3>${esc(x.q)}</h3>
 <div class="exercise-prescription"><strong>${label(x)}</strong>${btn('show',open?'收起答案':'查看答案','text-btn disclosure',x.id)}</div>
 <div class="answer" ${open?'':'hidden'}>${answer(x)}${sourceLink(x)}</div>
 <div class="card-end">${btn('slides',icon('book')+'题目原页','text-btn',x.id)}${writeBtn(x)}</div></article>`
}
function summaryRow(x,open){
 const src='slides/'+decks[x.i].num+'-'+x.p[0]+'.webp'
 return `<article class="exercise-card recap-row">
 <button class="recap-switch" data-action="recap" aria-expanded="${open}" aria-controls="body-${x.id}" data-v="${x.id}">
 <img src="${src}" alt="" loading="lazy"><span><small class="note-meta">${x.ref}</small><strong>${esc(x.h)}</strong></span>${icon('down')}</button>
 <div id="body-${x.id}" class="recap-body" ${open?'':'hidden'}>
 <button class="recap-photo" data-action="slides" data-v="${x.id}" aria-label="放大课件原图"><img src="${src}" alt="${esc(x.h)} · 课件原图" loading="lazy"></button>
 <div class="answer"><strong>${x.kind==='S'?'总结要点':'依据课件整理'}</strong>${answer(x)}${sourceLink(x)}</div>
 <div class="card-end">${btn('slides',icon('book')+'放大原页','text-btn',x.id)}${writeBtn(x)}</div>
 </div></article>`
}
document.addEventListener('change',e=>{
 if(e.target.id==='review-select'){state[view].chapter=+e.target.value;save();render()}
})
document.addEventListener('input',e=>{
 if(e.target.id==='review-search'){queryText[view]=e.target.value;$('#review-results').innerHTML=reviewResults()}
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b||session||!Object.hasOwn(categories,view))return
 const opt=state[view],v=b.dataset.v
 switch(b.dataset.action){
 case 'filterNotes':opt.kind=v;save();render();break
 case 'clearNotes':opt.kind='all';opt.chapter=-1;queryText[view]='';save();render();break
 case 'expandNotes':opt.open=!opt.open;save();$('#review-results').innerHTML=reviewResults();break
 case 'recap':{const body=$('#body-'+v);body.hidden=!body.hidden;b.setAttribute('aria-expanded',String(!body.hidden));break}
 case 'quizNotes':start(selectedReview(),view==='questions'?'思考题验收':'总结默写');break
 case 'resumeNotes':start(selectedReview(),'继续默写',+v);break
 case 'deckNotes':start(selectedReview().filter(x=>x.i===+v),'本节验收');break
 case 'backTop':window.scrollTo(0,0);break
 }
})
