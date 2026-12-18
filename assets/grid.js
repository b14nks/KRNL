'use strict'
const sizes={full:[2,2],half:[1,2],compact:[1,1]}
const posStyle=p=>'grid-column:'+(p.x+1)+' / span '+sizes[p.size][0]+';grid-row:'+(p.y+1)+' / span '+sizes[p.size][1]
function fits(p,others){
 if(!p||!known(p.size,sizes)||!Number.isInteger(p.x)||!Number.isInteger(p.y))return false
 const [w,h]=sizes[p.size]
 return p.x>=0&&p.x+w<=2&&p.y>=0&&p.y+h<=80&&!Object.values(others).some(q=>{
  const [a,b]=sizes[q.size]
  return p.x<q.x+a&&q.x<p.x+w&&p.y<q.y+b&&q.y<p.y+h
 })
}
// Reserve the requested footprint first, then keep every unaffected tile in place.
function arrange(keys,source={},key,move){
 const placed={},waiting=[]
 for(const k of keys){
  const p=source[k]
  if(p?.locked===true&&fits(p,placed))placed[k]={x:p.x,y:p.y,size:p.size,locked:true}
 }
 if(key&&!placed[key]&&fits(move,placed))placed[key]=move
 for(const k of keys){
  if(placed[k])continue
  const p=source[k]
  if(fits(p,placed))placed[k]={x:p.x,y:p.y,size:p.size}
  else waiting.push(k)
 }
 let start=0
 for(const k of waiting){
  const size=known(source[k]?.size,sizes)?source[k].size:
   !state.cards||['media','notifications','agenda','rss','note'].includes(k)?'full':'half'
  const previous=source[key]
  if(previous&&fits({...previous,size},placed)){placed[k]={...previous,size};continue}
  for(let i=start;i<160;i++){
   const p={x:i%2,y:i>>1,size}
   if(fits(p,placed)){placed[k]=p;start=i+1;break}
  }
 }
 return placed
}
function dashboardGrid(content){
 const items=new Map()
 for(const key of state.widgets){
  if(state.homeLayout.hide&&!widgetAvailable(key))continue
  const html=content(key)
  if(html)items.set(key,html)
 }
 if(!items.size&&state.homeLayout.hide)return btn('widgets','No widget data · Widget library','emptyWidgets')
 if(!state.grid)return '<div class="dashboard">'+[...items.values()].join('')+'</div>'
 const g=arrange(state.widgets,state.grid)
 // Collapse only empty rows in the rendered grid. Keep the saved coordinates intact.
 if(items.size!==state.widgets.length){
  const rows=new Set()
  for(const key of Object.keys(g)){
   if(!items.has(key)){delete g[key];continue}
   const {y,size}=g[key]
   for(let i=0;i<sizes[size][1];i++)rows.add(y+i)
  }
  const order=[...rows].sort((a,b)=>a-b)
  for(const key of items.keys())g[key]={...g[key],y:order.indexOf(g[key].y)}
 }
 return '<div class="dashboard customGrid">'+ordered(g).map(k=>'<div class="slot '+g[k].size+'" style="'+posStyle(g[k])+'">'+items.get(k)+'</div>').join('')+'</div>'
}
const ordered=g=>Object.keys(g).sort((a,b)=>g[a].y-g[b].y||g[a].x-g[b].x)
let draft,selected
function editGrid(key){
 if(!state.widgets.length)return notice('Enable a widget first')
 draft=arrange(state.widgets,state.grid)
 studioStart(draft)
 selected=known(key,draft)?key:ordered(draft)[0]
 show('grid','Arrange Home','<div id="tools"></div><div id="gridExtras"></div><p>Drag a tile or select it and tap a space. Overlapping tiles move to free spaces.</p><div id="board"></div>')
 paintGrid()
 if(key)$('#board .chosen')?.scrollIntoView({block:'center'})
}
function paintGrid(){
 const p=draft[selected],board=$('#board')
 $('#tools').innerHTML='<div><strong>'+esc(widgets[selected])+'</strong>'+btn('cancelEdit','Cancel')+btn('grid:save','Save','primary')+'</div><div>'+
 ['Full','Half','Compact'].map(label=>btn('grid:'+label.toLowerCase(),label,p.size===label.toLowerCase()?'chosen':'')).join('')+
 '</div><div>'+['Left','Up','Down','Right'].map((v,i)=>'<button aria-label="Move '+v+'" data-action="grid:'+v+'">'+'←↑↓→'[i]+'</button>').join('')+'</div>'
 $('#gridExtras').innerHTML=studioBar()+studioButtons([['grid:lock',p.locked?'Unlock':'Lock'],['grid:reset','Reset tile']])
 const rows=Math.min(80,Math.max(...Object.values(draft).map(q=>q.y+sizes[q.size][1]))+2)
 const cell=(q,a,t,cls)=>'<button '+(cls==='empty'?'aria-label="Move to row '+(q.y+1)+', column '+(q.x+1)+'" ':'')+'style="'+posStyle(q)+'" class="'+cls+'" data-action="grid:'+a+'">'+t+'</button>'
 board.innerHTML=Array.from({length:rows*2},(_,i)=>{
  const p={x:i%2,y:i>>1,size:'compact'}
  return fits(p,draft)?cell(p,i,'+','empty'):''
 }).join('')+
 ordered(draft).map(k=>cell(draft[k],k,(draft[k].locked?'⚿ ':'')+esc(widgets[k]),'piece '+(selected===k?'chosen':''))).join('')+'<div id="preview" hidden></div>'
 for(const button of sheet.querySelectorAll('#tools button[data-action^="grid:"],#board .piece')){
  const key=button.dataset.action.slice(5)
  if(known(key,sizes)||known(key,draft))button.setAttribute('aria-pressed',button.classList.contains('chosen'))
  if(known(key,draft)){
   const pos=draft[key]
   button.setAttribute('aria-label',widgets[key]+(pos.locked?', locked':'')+', '+pos.size+', row '+(pos.y+1)+', column '+(pos.x+1))
  }
 }
 board.onpointerdown=e=>{
  const target=e.target.closest('.piece')
  if(!target||!e.isPrimary||e.button!==0)return
  const k=target.dataset.action.slice(5),origin=draft[k],rect=target.getBoundingClientRect()
  if(origin.locked)return
  const dx=e.clientX-rect.left,dy=e.clientY-rect.top,y0=e.clientY,x0=e.clientX
  const preview=$('#preview')
  let move
  target.setPointerCapture(e.pointerId)
  target.onpointermove=v=>{
   if(!move&&Math.hypot(v.clientX-x0,v.clientY-y0)<6)return
   const bounds=board.getBoundingClientRect()
   if(v.clientY>innerHeight-40)sheet.scrollTop+=12
   if(v.clientY<$('#tools').getBoundingClientRect().bottom+35)sheet.scrollTop-=12
   move={...origin,x:origin.size==='full'?0:+(v.clientX-dx-bounds.left>(bounds.width+6)/4),
    y:Math.max(0,Math.min(rows-sizes[origin.size][1],Math.round((v.clientY-dy-bounds.top)/66)))}
   preview.hidden=false;preview.style.cssText=posStyle(move)
  }
  target.onlostpointercapture=target.onpointercancel=()=>{preview.hidden=true;target.onpointermove=target.onpointerup=null}
  target.onpointerup=()=>{
   target.onpointercancel()
   if(!move)return
   selected=k;placeWidget(k,move);paintGrid()
  }
 }
}
function gridAction(k){
 if(k==='edit')return editGrid()
 if(screen!=='grid')return
 if(k==='save'){
  state.grid=draft;state.widgets=ordered(draft);save();return homePage()
 }
 if(k==='lock'){
  if(draft[selected].locked)delete draft[selected].locked
  else draft[selected].locked=true
  studioRecord(draft)
 }else if(known(k,draft))selected=k
 else{
  if(draft[selected].locked)return notice('Unlock this widget to move or resize it')
  const p={...draft[selected]}
  if(k==='reset')Object.assign(p,arrange(state.widgets)[selected])
  else if(known(k,sizes))p.size=k
  else if(/^\d+$/.test(k)){p.x=k%2;p.y=k>>1}
  else{p.x+=Number(k==='Right')-Number(k==='Left');p.y+=Number(k==='Down')-Number(k==='Up')}
  if(p.size==='full')p.x=0
  if(!fits(p,{}))return
  placeWidget(selected,p)
 }
 paintGrid()
 $('#board .chosen').scrollIntoView({block:'nearest'})
 const next=$('#tools [data-action="grid:'+k+'"]')||$('#board .chosen')
 next?.focus({preventScroll:true})
}
