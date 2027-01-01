// The canvas is a viewport. Store vector strokes relative to the document, card or actual image.
;(()=>{
'use strict'
const prefKey=key+':ink-ui', dataKey=key+':markup'
let prefs={x:1,y:.76,color:'#ff3b30',tool:'ball',sizes:{ball:3,fine:1.4,fountain:5,marker:17,eraser:20}}
try{if(!preview)Object.assign(prefs,JSON.parse(localStorage.getItem(prefKey)||'{}'))}catch{}
function remember(){try{if(!preview)localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}}
const colors=['#ff3b30','#ff9500','#ffcc00','#22b573','#007aff','#9855e8','#18181b','#ffffff']
const names={ball:'圆珠笔',fine:'细笔',fountain:'钢笔',marker:'荧光笔',eraser:'橡皮',lasso:'套索'}
const root=document.createElement('div')
root.id='inkRoot'
const get=q=>root.querySelector(q)
function svg(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'}
function control(cmd,name,icon){return '<button type="button" data-ink="'+cmd+'" title="'+name+'" aria-label="'+name+'">'+icon+'</button>'}
function tool(k){
 const head={
 ball:'<path d="M16 7h2l2 7 5 17H9l5-17Z" fill="url(#inkMetal)"/><path d="M16 8V4h2v4" fill="currentColor"/><path d="M11 25h12l2 6H9Z"/>',
 fine:'<path d="M16 2h2v13h-2z"/><path d="M14 11h6v10h-6z" fill="url(#inkMetal)"/><path d="M14 17h6l5 14H9Z"/><path d="M12 22h10l2 6H10Z" fill="url(#inkShell)"/>',
 fountain:'<path d="M9 26 17 2l8 24-4 6h-8Z" fill="url(#inkGold)" stroke="#ad782a" stroke-width=".6"/><path d="M17 4v15" stroke="#654820"/><circle cx="17" cy="18" r="1.7" fill="#654820"/><path d="M8 28h18v5H8Z"/>',
 marker:'<path d="M10 21V9L24 4v17Z"/><path d="M10 17h14l3 14H7Z" fill="url(#inkShell)"/><path d="M7 28h20v6H7Z"/>',
 eraser:'<rect x="7" y="7" width="20" height="34" rx="6" fill="url(#inkRose)"/><path d="M7 23h20v11H7Z" fill="url(#inkMetal)"/><path stroke="#9a9394" d="M7 25h20M7 30h20"/>',
 lasso:'<path d="M17 33C4 28 1 10 13 6s20 10 11 18c-6 6-16-1-9-4 8-3 12 7 5 13" fill="none" stroke="var(--text)" stroke-width="2" stroke-dasharray="3 2"/><rect x="11" y="29" width="12" height="7" rx="3" fill="url(#inkMetal)"/>'
 }[k]
 const w=k==='marker'||k==='eraser'?10:8
 return '<button data-pen="'+k+'" aria-label="'+names[k]+'" title="'+names[k]+'"><svg viewBox="0 0 34 64" aria-hidden="true">'+head+'<rect x="'+(17-w)+'" y="32" width="'+(w*2)+'" height="39" rx="3" fill="url(#inkShell)" stroke="#0002"/>'+(k==='lasso'||k==='eraser'?'':'<rect x="'+(17-w)+'" y="38" width="'+(w*2)+'" height="5" rx="1"/>')+'</svg><span>'+names[k]+'</span></button>'
}
const gradients={Metal:['#717782','#f5f7f9','#818795'],Shell:['#b4bac3','#ffffff','#b9c0ca'],Gold:['#b47b29','#ffe298','#c58930'],Rose:['#e28a86','#ffc6ba','#df8c93']}
root.innerHTML=`<canvas aria-label="自由批注层"></canvas>
<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>${Object.entries(gradients).map(([k,c])=>'<linearGradient id="ink'+k+'">'+c.map((v,i)=>'<stop offset="'+[0,.4,1][i]+'" stop-color="'+v+'"/>').join('')+'</linearGradient>').join('')}</defs></svg>
<button id="inkFab" aria-label="打开笔盒" title="轻点开关笔盒，长按拖动" aria-expanded="false" aria-controls="inkKit">${svg('M5 19l2-6L17.5 2.5a2.83 2.83 0 0 1 4 4L11 17l-6 2Zm2-6 4 4m4-12 4 4M3 22h17')}</button>
<div id="inkKit" role="group" aria-label="批改笔盒" hidden>
<div class="inkTop">${control('undo','撤销',svg('M9 5 3 11l6 6M4 11h10c5 0 7 3 7 8'))}${control('redo','重做',svg('m15 5 6 6-6 6m5-6H10c-5 0-7 3-7 8'))}<span id="inkHint" aria-live="polite"></span>${control('delete','删除选中笔迹',svg('M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'))}${control('compact','缩小笔盒',svg('m6 15 6-6 6 6'))}${control('done','结束批注','完成')}</div>
<div class="inkPens">${Object.keys(names).map(tool).join('')}</div>
<div class="inkColors">${colors.map((c,i)=>'<button data-color="'+c+'" style="--swatch:'+c+'" aria-label="'+['红色','橙色','黄色','绿色','蓝色','紫色','黑色','白色'][i]+'"></button>').join('')}<label title="自定义颜色"><input type="color" aria-label="自定义颜色"></label></div>
<div class="inkSize"><span></span><input type="range" aria-label="笔迹粗细" min="0.6" max="12" step="0.2"><output></output></div></div>`
const canvas=get('canvas'),ctx=canvas.getContext('2d'),fab=get('#inkFab'),kit=get('#inkKit'),range=get('[type=range]'),custom=get('[type=color]')
let active=false,drag=null,ready=false,db=null,warning='',selection=null,action=null,frame=0,scopes=new Map(),places=new Map(),scope='',strokes=new Map()
const history=[],future=[],pending=[],pointers=new Map()
function storageError(){warning='仅本次可用';hint()}
function loadInk(){
 if(preview){ready=true;return}
 try{
 const req=indexedDB.open(dataKey,1)
 req.onupgradeneeded=()=>req.result.createObjectStore('ink',{keyPath:'id'})
 req.onerror=()=>{ready=true;storageError()}
 req.onsuccess=()=>{
  db=req.result
  const read=db.transaction('ink').objectStore('ink').getAll()
  read.onerror=()=>{ready=true;storageError()}
  read.onsuccess=()=>{for(const s of read.result)if(!strokes.has(s.id))strokes.set(s.id,s);ready=true;for(const args of pending.splice(0))write(...args);paintSoon()}
 }
 }catch{ready=true;storageError()}
}
function write(before,after){
 for(const s of before)strokes.delete(s.id)
 for(const s of after)strokes.set(s.id,s)
 if(!preview&&!ready){pending.push([before,after]);selection=null;refresh();paintSoon();return}
 if(!preview&&db)try{
  const tx=db.transaction('ink','readwrite'),table=tx.objectStore('ink')
  tx.onabort=storageError
  before.forEach(s=>table.delete(s.id));after.forEach(s=>table.put(s))
 }catch{storageError()}
 else if(!preview&&!ready)storageError()
 selection=null;refresh();paintSoon()
}
function change(a,b){
 if(!a.length&&!b.length)return
 history.push({scope,a,b});if(history.length>100)history.shift()
 future.length=0;write(a,b)
}
function undo(redo){
 const from=redo?future:history,to=redo?history:future
 const i=from.map(e=>e.scope).lastIndexOf(scope)
 if(i<0)return
 const [r]=from.splice(i,1);to.push(r);write(redo?r.a:r.b,redo?r.b:r.a)
}
function hint(){
 get('#inkHint').textContent=warning||(selection?'已选 '+selection.ids.size+' 笔':kit.classList.contains('compact')?names[prefs.tool]:prefs.tool==='lasso'?'圈住笔迹后拖动':prefs.tool==='eraser'?'划过擦除整笔':'单指写 · 双指移')
}
function refresh(){
 root.style.setProperty('--pigment',prefs.color)
 root.querySelectorAll('[data-pen]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pen===prefs.tool))
 root.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.color===prefs.color))
 custom.value=prefs.color
 const w=prefs.sizes[prefs.tool]||1
 range.max=prefs.tool==='eraser'?56:prefs.tool==='marker'?40:12
 range.value=w;range.disabled=prefs.tool==='lasso'
 get('.inkSize span').style.setProperty('--dia',Math.min(18,w)+'px')
 get('output').textContent=range.disabled?'—':+range.value+' pt'
 get('[data-ink=undo]').disabled=!history.some(e=>e.scope===scope)
 get('[data-ink=redo]').disabled=!future.some(e=>e.scope===scope)
 get('[data-ink=delete]').hidden=!selection
 hint()
}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
function layout(){
 const width=root.clientWidth,height=root.clientHeight
 const x=10+prefs.x*(width-72),y=12+prefs.y*(height-80)
 Object.assign(fab.style,{left:x+'px',top:y+'px'})
 if(active){
  const w=kit.offsetWidth,h=kit.offsetHeight
  const left=clamp(x+26-w/2,8,width-w-8)
  const top=y>h+22?y-h-10:y+62
  Object.assign(kit.style,{left:left+'px',top:clamp(top,8,height-h-8)+'px'})
 }
}
function compact(small){
 kit.classList.toggle('compact',small)
 const btn=get('[data-ink=compact]')
 btn.title=small?'展开笔盒':'缩小笔盒'
 btn.setAttribute('aria-label',btn.title)
 btn.setAttribute('aria-expanded',String(!small))
 hint();layout()
}
function toggle(on){
 active=on;kit.hidden=!on;if(on)compact(false);root.classList.toggle('inking',on)
 fab.setAttribute('aria-expanded',String(on));fab.setAttribute('aria-label',on?'收起笔盒':'打开笔盒')
 selection=null;cancel();pointers.clear();navigating=false;refresh();layout();paintSoon()
}
fab.oncontextmenu=e=>e.preventDefault()
fab.onpointerdown=e=>{
 if(drag||e.button!==0)return
 e.preventDefault();fab.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:fab.offsetLeft,top:fab.offsetTop}
 drag.timer=setTimeout(()=>{drag.ok=true;fab.classList.add('moving')},480)
}
fab.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.ok){
  if(Math.hypot(dx,dy)>8){clearTimeout(drag.timer);drag.skip=true}
  return
 }
 prefs.x=clamp((drag.left+dx-10)/(root.clientWidth-72),0,1)
 prefs.y=clamp((drag.top+dy-12)/(root.clientHeight-80),0,1)
 layout()
}
fab.onpointerup=fab.onpointercancel=fab.onlostpointercapture=e=>{
 if(!drag||drag.id!==e.pointerId)return
 clearTimeout(drag.timer);fab.classList.remove('moving')
 if(drag.ok)remember()
 else if(!drag.skip&&e.type==='pointerup')toggle(!active)
 drag=null
}
fab.onclick=e=>{if(e.detail===0)toggle(!active)}
function choose(k,c){
 if(c)prefs.color=c
 if(k)prefs.tool=k
 else if(['eraser','lasso'].includes(prefs.tool))prefs.tool='ball'
 selection=null;refresh();remember();paintSoon()
}
kit.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.pen||b.dataset.color)return choose(b.dataset.pen,b.dataset.color)
 switch(b.dataset.ink){
 case 'compact':compact(!kit.classList.contains('compact'));break
 case 'done':toggle(false);break
 case 'undo':case 'redo':undo(b.dataset.ink==='redo');break
 case 'delete':if(selection)change([...selection.ids].map(id=>strokes.get(id)),[]);break
 }
}
custom.oninput=()=>choose(null,custom.value)
range.oninput=()=>{prefs.sizes[prefs.tool]=+range.value;refresh();remember()}

// More specific anchors (answers and slide images) take priority over page space.
function scan(){
 const host=modal.open?modal:document.body
 if(root.parentNode!==host){
  if(root.hidePopover&&root.matches(':popover-open'))root.hidePopover()
  host.append(root)
  if(modal.open&&root.showPopover){root.popover='manual';root.showPopover()}else root.removeAttribute('popover')
  layout()
 }
 const slide=modal.open&&content.querySelector('.slide img')
 const x=session?.list[session.n]
 let next=modal.open?(slide?'img:'+slide.getAttribute('src'):'dialog:'+content.querySelector('h3')?.textContent+':'+content.querySelector('h2')?.textContent):
 session?'quiz:'+x?.id+':'+(session.mode||'')+':'+(session.scope||'')+':'+(state.hw?.runs?.[session.scope]?.round||0):
 view+':'+(view==='today'?state.c:view==='homework'?state.hw.c+':'+state.hw.kind:state[view]?.chapter||0)
 if(next!==scope){selection=null;cancel();pointers.clear();navigating=false;scope=next;refresh()}
 scopes.clear()
 const put=(id,el,type)=>{if(el)scopes.set(id,{el,type})}
 put('page/'+scope,modal.open?content:main,'page')
 if(slide)put(scope,slide,'image')
 if(!modal.open){
  if(session&&x){
   put(scope+'/body',main.querySelector('.quiz'))
   put(scope+'/question',main.querySelector('.prompt'))
   put(scope+'/draft',main.querySelector('textarea'),'draft')
   put(scope+'/feedback',main.querySelector('#feedback'))
   put(scope+'/answer',main.querySelector('#reference .answer'))
  }else{
   for(const article of main.querySelectorAll('article.exercise-card')){
    const id=article.id||article.querySelector('[data-v]')?.dataset.v
    if(!id)continue
    put('card/'+id,article,'card')
    put('answer/'+id,article.querySelector('.answer'))
    put('photo/'+id,article.querySelector('.recap-photo img'),'image')
   }
   for(const part of main.querySelectorAll('details.chapter'))put('part/'+part.id,part.querySelector('.original'))
  }
 }
 paintSoon()
}
function rects(){
 places.clear()
 for(const [id,{el,type}] of scopes){
  const r=el.getBoundingClientRect()
  if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)continue
  let x=r.x,y=r.y,w=r.width,h=r.height,clip
  if(type==='page'){h=w}
  if(type==='card'){h=w}
  if(type==='draft'){clip=r;y-=el.scrollTop;h=w}
  if(type==='image'&&el.naturalWidth){
   const scale=Math.min(w/el.naturalWidth,h/el.naturalHeight)
   const dw=el.naturalWidth*scale,dh=el.naturalHeight*scale
   x+=(w-dw)/2;y+=(h-dh)/2;w=dw;h=dh
   clip=el.parentNode.getBoundingClientRect()
  }
  places.set(id,{x,y,w,h,clip,box:r,type})
 }
}
const contains=(r,p)=>p[0]>=r.left&&p[0]<=r.right&&p[1]>=r.top&&p[1]<=r.bottom
function anchor(p){
 let a='page/'+scope
 for(const [id,r] of places){
  if(!contains(r.box,p)||r.clip&&!contains(r.clip,p))continue
  if(r.type==='image'&&(p[0]<r.x||p[0]>r.x+r.w||p[1]<r.y||p[1]>r.y+r.h))continue
  a=id
 }
 return a
}
function mapped(s,r,dx=0,dy=0){return s.pts.map(([u,v,t])=>[r.x+r.w*u+dx,r.y+r.h*v+dy,t])}
function local(pts,r){return pts.map(([x,y,p])=>[(x-r.x)/r.w,(y-r.y)/r.h,p])}
function drawPen(tool,color,w,ps){
 ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle=color
 ctx.lineWidth=w
 const first=ps[0]
 if(tool==='marker')ctx.globalAlpha=.37
 if(ps.length===1){
  ctx.beginPath();ctx.arc(first[0],first[1],w/2,0,Math.PI*2);ctx.fill()
 }else if(tool==='fountain'){
  for(let i=1;i<ps.length;i++){
   const [x,y,t]=ps[i],[x0,y0]=ps[i-1]
   const angle=Math.atan2(y-y0,x-x0)
   ctx.lineWidth=w*(.45+.8*t)*(.45+.7*Math.abs(Math.sin(angle-.68)))
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x,y);ctx.stroke()
  }
 }else{
  ctx.beginPath();ctx.moveTo(...first.slice(0,2))
  for(let i=1;i<ps.length-1;i++){
   const [x,y]=ps[i],b=ps[i+1]
   ctx.quadraticCurveTo(x,y,(x+b[0])/2,(y+b[1])/2)
  }
  const last=ps[ps.length-1];ctx.lineTo(last[0],last[1]);ctx.stroke()
 }
 ctx.globalAlpha=1
}
function paintSoon(){if(!frame)frame=requestAnimationFrame(paint)}
function paint(){
 frame=0
 if(!root.isConnected)return
 const w=root.clientWidth,h=root.clientHeight
 const d=Math.min(devicePixelRatio||1,2,Math.sqrt(12000000/(w*h)))
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
 if(!active&&!strokes.size)return
 rects()
 const bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity}
 for(const s of strokes.values()){
  const r=places.get(s.a)
  if(!r||action?.removed?.has(s.id))continue
  const selected=selection?.ids.has(s.id),moving=selected&&action?.kind==='move'
  const pts=mapped(s,r,moving?action.dx:0,moving?action.dy:0)
  ctx.save()
  if(r.clip){const b=r.clip;ctx.beginPath();ctx.rect(b.x,b.y,b.width,b.height);ctx.clip()}
  drawPen(s.tool,s.color,s.size*r.w,pts);ctx.restore()
  if(selected)for(const [x,y] of pts){
   bounds.left=Math.min(bounds.left,x-8);bounds.right=Math.max(bounds.right,x+8)
   bounds.top=Math.min(bounds.top,y-8);bounds.bottom=Math.max(bounds.bottom,y+8)
  }
 }
 if(selection&&Number.isFinite(bounds.left)){
  selection.box=bounds
  ctx.save();ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.strokeStyle='#007aff';ctx.fillStyle='#007aff10'
  const b=[bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top]
  ctx.fillRect(...b);ctx.strokeRect(...b);ctx.restore()
 }
 if(!action)return
 const {kind,pts}=action
 if(kind==='move')return
 if(kind==='eraser'){
  const [x,y]=pts[pts.length-1]
  ctx.lineWidth=1;ctx.strokeStyle='#85858b';ctx.fillStyle='#ffffffaf'
  ctx.beginPath();ctx.arc(x,y,prefs.sizes.eraser/2,0,2*Math.PI);ctx.fill();ctx.stroke()
 }else if(kind==='lasso'){
  ctx.save();ctx.setLineDash([5,4]);drawPen('fine','#007aff',1.8,pts);ctx.restore()
 }else drawPen(kind,prefs.color,prefs.sizes[kind],pts)
}
function segDistance(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1]
 const f=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1)
 return Math.hypot(p[0]-a[0]-f*dx,p[1]-a[1]-f*dy)
}
function inside([x,y],polygon){
 let hit=false
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [a,b]=polygon[i],[c,d]=polygon[j]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
 }
 return hit
}
function erase(p){
 for(const s of strokes.values()){
  const r=places.get(s.a)
  if(!r||action.removed.has(s.id)||r.clip&&!contains(r.clip,p))continue
  const pts=mapped(s,r),radius=(prefs.sizes.eraser+s.size*r.w)/2
  if(pts.some((b,i)=>segDistance(p,pts[i-1]||b,b)<=radius))action.removed.add(s.id)
 }
}
function cancel(){action=null;paintSoon()}
function begin(p){
 rects()
 const a=anchor(p)
 if(!places.has(a))return
 if(selection?.box&&contains(selection.box,p)){
  action={kind:'move',pts:[p],dx:0,dy:0};return
 }
 selection=null;hint();refresh()
 action={kind:prefs.tool,pts:[p],a,removed:new Set()}
 if(prefs.tool==='eraser')erase(p)
 paintSoon()
}
function extend(p){
 if(!action)return
 const {pts,kind}=action,prev=pts[pts.length-1]
 if(kind==='move'){action.dx=p[0]-prev[0];action.dy=p[1]-prev[1];paintSoon();return}
 const dist=Math.hypot(p[0]-prev[0],p[1]-prev[1])
 if(dist<.55)return
 if(kind==='eraser'){
  for(let i=5;i<dist;i+=5)erase([prev[0]+(p[0]-prev[0])*i/dist,prev[1]+(p[1]-prev[1])*i/dist])
  erase(p)
 }
 pts.push(p);paintSoon()
}
function finish(){
 if(!action)return
 const {pts,kind,a,removed,dx,dy}=action
 action=null
 if(kind==='lasso'){
  const ids=new Set()
  for(const s of strokes.values()){
   const r=places.get(s.a)
   if(r&&mapped(s,r).some(p=>(!r.clip||contains(r.clip,p))&&inside(p,pts)))ids.add(s.id)
  }
  selection=ids.size?{ids}:null;refresh()
 }else if(kind==='move'){
  const old=[...selection.ids].map(id=>strokes.get(id)).filter(s=>places.has(s.a))
  const keep=selection
  if(dx||dy)change(old,old.map(s=>{
   const points=mapped(s,places.get(s.a),dx,dy),to=anchor(points[0]),r=places.get(to)
   if(!r)return s
   return {...s,a:to,size:s.size*places.get(s.a).w/r.w,pts:local(points,r)}
  }))
  selection=keep;refresh()
 }else if(kind==='eraser')change([...removed].map(id=>strokes.get(id)),[])
 else{
  const r=places.get(a)
  if(r)change([],[{id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),a,tool:kind,color:prefs.color,size:prefs.sizes[kind]/r.w,pts:local(pts,r)}])
 }
 paintSoon()
}

let navigating=false,panEl=null
const toPoint=e=>[e.clientX,e.clientY,e.pointerType==='pen'&&e.pressure?e.pressure:.5]
function under(p){
 let target=modal.open?modal:document.scrollingElement
 const list=modal.open?'.slide.zoom,.modal-body textarea':'.week-grid,textarea,.original,.table-wrap'
 for(const el of (modal.open?modal:main).querySelectorAll(list)){
  if(contains(el.getBoundingClientRect(),p)&&(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1))target=el
 }
 return target
}
function pan(el,dx,dy){
 const base=modal.open?modal:document.scrollingElement
 const old=el.scrollTop
 el.scrollLeft+=dx;el.scrollTop+=dy
 if(el!==base)base.scrollTop+=dy-(el.scrollTop-old)
 paintSoon()
}
canvas.onpointerdown=e=>{
 if(!active||e.button!==0)return
 e.preventDefault()
 if([...pointers.values()].some(v=>v.type==='pen'))return
 if(e.pointerType==='pen'){pointers.clear();cancel();navigating=false}
 canvas.setPointerCapture(e.pointerId)
 const p=toPoint(e)
 pointers.set(e.pointerId,{point:p,type:e.pointerType})
 if(pointers.size>1){
  cancel();navigating=true
  const [a,b]=[...pointers.values()].map(v=>v.point)
  panEl=under([(a[0]+b[0])/2,(a[1]+b[1])/2])
 }else if(!navigating)begin(p)
}
canvas.onpointermove=e=>{
 const v=pointers.get(e.pointerId)
 if(!v)return
 e.preventDefault()
 const prev=v.point,p=toPoint(e);v.point=p
 if(navigating){
  if(pointers.size===2)pan(panEl,(prev[0]-p[0])/2,(prev[1]-p[1])/2)
 }else{
  for(const sample of e.getCoalescedEvents?.()||[])extend(toPoint(sample))
  extend(p)
 }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(!pointers.delete(e.pointerId))return
 if(!navigating&&e.type==='pointerup'){extend(toPoint(e));finish()}else cancel()
 if(!pointers.size)navigating=false
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
canvas.addEventListener('wheel',e=>{
 if(e.ctrlKey)return
 e.preventDefault();pan(under(toPoint(e)),e.deltaX,e.deltaY)
},{passive:false})
document.addEventListener('keydown',e=>{
 if(!active)return
 if(e.key==='Escape'){e.preventDefault();toggle(false)}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey)}
 if(e.key==='Delete'&&selection)get('[data-ink=delete]').click()
},true)
const changes=new MutationObserver(scan)
for(const el of [main,content])changes.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','open']})
changes.observe(modal,{attributes:true,attributeFilter:['open']})
const resize=new ResizeObserver(paintSoon)
resize.observe(main);resize.observe(content)
window.addEventListener('resize',()=>{layout();paintSoon()})
document.addEventListener('scroll',paintSoon,{capture:true,passive:true})
document.addEventListener('load',paintSoon,true)
document.addEventListener('animationend',paintSoon,true)
window.addEventListener('blur',()=>{cancel();pointers.clear();navigating=false})
scan();layout();refresh();loadInk()
})()
