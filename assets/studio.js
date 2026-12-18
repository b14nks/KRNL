'use strict'
// Only layout metadata belongs in the editor history. Never copy live widget data.
let studioHistory=[],studioCursor=0,studioBase='',pageWidths=[],pageOrder=[],studioTheme=0
const studioButtons=buttons=>'<div class="studioButtons">'+buttons.map(([action,label,disabled])=>
 '<button data-action="'+esc(action)+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>').join('')+'</div>'
function studioBar(){
 return studioButtons([['studio:undo','Undo',studioCursor===0],['studio:redo','Redo',studioCursor===studioHistory.length-1],
  ...(screen==='pageOrder'?[]:[['studio:preview','Preview']])])
}
function studioStart(value,copy=false){
 studioBase=copy?'':JSON.stringify(value)
 studioHistory=[JSON.stringify(value)]
 studioCursor=0
}
function studioRecord(value){
 const next=JSON.stringify(value)
 if(next===studioHistory[studioCursor])return
 studioHistory.splice(studioCursor+1)
 studioHistory.push(next)
 if(studioHistory.length>50)studioHistory.shift()
 studioCursor=studioHistory.length-1
}
function studioChanged(){
 return studioBase!==JSON.stringify(screen==='editor'?readStudioPage():pageOrder)
}
function placeWidget(key,position){
 const next=arrange(state.widgets,draft,key,position)
 if(next[key].x!==position.x||next[key].y!==position.y||next[key].size!==position.size)
  return notice('A locked widget occupies that space')
 draft=next
 studioRecord(draft)
}
function pageSizing(p){
 return !p.weatherPage&&Array.isArray(p.widths)&&p.widths.length===p.tiles.length&&p.widths.every(w=>typeof w==='boolean')?{widths:[...p.widths]}:{}
}
function slotWide(p,i){
 return p.widths?.[i]??(p.tiles.length<3||p.tiles.length===3&&i===0)
}
const studioTemplates={
 schedule:['Schedule',['month','agenda']],focus:['Focus',['focus','note','count']],
 morning:['Morning',['weather','agenda','rss']],travel:['Travel',['world','weather','battery','count']]
}
const studioFields=['name','pageIcon','days','from','to']
function readStudioPage(){
 const fields=Object.fromEntries(studioFields.map(id=>[id,$('#'+id).value]))
 if($('#wxOrder'))return {...fields,tiles:$('#wxOrder').value.split(','),weatherPage:true,wx:wxDraft()}
 return {...fields,tiles:[0,1,2,3].map(n=>$('#slot'+n).value),widths:[...pageWidths]}
}
function studioSizing(){
 if($('#wxOrder')||!pageWidths.length)return {}
 return {widths:readStudioPage().tiles.flatMap((k,n)=>k?[!!pageWidths[n]]:[])}
}
function startPageStudio(p,copy){
 pageWidths=pageSizing(p).widths||[]
 studioStart(readStudioPage(),copy)
 paintPageStudio()
}
function studioPageChange(){
 if(screen!=='editor')return
 studioRecord(readStudioPage())
 paintPageStudio()
}
document.addEventListener('input',e=>{
 if(screen!=='editor'||!e.target.closest('aside')||!$('#pageStudio'))return
 const match=e.target.id.match(/^slot(\d)$/)
 if(match&&pageWidths.length&&pageWidths[+match[1]]===undefined)pageWidths[+match[1]]=false
 studioPageChange()
})
function writeStudioPage(p){
 for(const id of studioFields){
  const el=$('#'+id)
  el.value=p[id]
  if(el.dataset.entries)el.textContent=JSON.parse(el.dataset.entries).find(([key])=>key===p[id])?.[1]||'None'
 }
 pageWidths=p.widths||[]
 $('#pageSlots').innerHTML=p.weatherPage?weatherEditor(p.tiles,false,p.wx):
  [0,1,2,3].map(n=>select('slot'+n,'Widget slot '+(n+1),n?{'':'None',...panels}:panels,p.tiles[n]||'')).join('')
 paintPageStudio()
}
function paintPageStudio(){
 const p=readStudioPage()
 for(const el of sheet.querySelectorAll('[data-action="weatherPreset"],[data-action="studio:templates"]'))el.hidden=!!p.weatherPage
 const slots=p.tiles.filter(Boolean)
 $('#pageStudio').innerHTML=studioBar()+(p.weatherPage?'':'<div class="slotPlan">'+p.tiles.map((key,n)=>{
  if(!key)return ''
  const rank=p.tiles.slice(0,n).filter(Boolean).length
  const wide=pageWidths[n]??slotWide({tiles:slots},rank)
  return '<div data-place="'+n+'" class="'+(wide?'spanBoth':'')+'"><span class="studioGrip" aria-hidden="true">⠿</span><b>'+esc(panels[key])+'</b>'+
   studioButtons([['studio:size:'+n,wide?'Full':'Half'],['studio:duplicate:'+n,'Copy',slots.length===4],
    ['studio:earlier:'+n,'←',!rank],['studio:later:'+n,'→',rank===slots.length-1]])+'</div>'
 }).join('')+'</div>'+studioButtons([['studio:automatic','Reset widths']]))
 for(const b of sheet.querySelectorAll('.slotPlan button')){
  const [,op,n]=b.dataset.action.split(':')
  b.setAttribute('aria-label',({size:'Resize',duplicate:'Copy',earlier:'Move earlier',later:'Move later'})[op]+' '+panels[p.tiles[n]])
 }
}
function studioMove(from,to){
 if(from===to||to<0)return
 if(screen==='pageOrder'){
  pageOrder.splice(to,0,pageOrder.splice(from,1)[0])
  studioRecord(pageOrder);return paintOrder()
 }
 const p=readStudioPage()
 if(!p.tiles[to]||!p.tiles[from])return
 // Move across occupied slots only. Slot 1 must stay populated.
 const slots=p.tiles.map((key,n)=>key?n:-1).filter(n=>n>=0)
 for(const list of [p.tiles,p.widths])if(list.length){
  const values=slots.map(n=>list[n])
  values.splice(slots.indexOf(to),0,values.splice(slots.indexOf(from),1)[0])
  slots.forEach((n,i)=>list[n]=values[i])
 }
 writeStudioPage(p);studioPageChange()
}
document.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.studioGrip')
 if(!handle||!e.isPrimary)return
 const from=+handle.parentElement.dataset.place
 handle.setPointerCapture(e.pointerId)
 let over
 handle.onpointermove=ev=>{
  if(ev.clientY>innerHeight-60)sheet.scrollTop+=15
  if(ev.clientY<90)sheet.scrollTop-=15
  over?.classList.remove('studioDrop')
  over=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-place]')
  over?.classList.add('studioDrop')
 }
 handle.onpointerup=()=>{if(over)studioMove(from,+over.dataset.place)}
 handle.onlostpointercapture=()=>{
  over?.classList.remove('studioDrop')
  handle.onpointermove=handle.onpointerup=handle.onlostpointercapture=null
 }
})
function paintOrder(){
 $('#pageOrder').innerHTML=studioBar()+pageOrder.map((n,i)=>'<div class="orderRow" data-place="'+i+'"><span class="studioGrip" aria-hidden="true">⠿</span><b>'+esc(state.pages[n].name)+'</b>'+
  studioButtons([['studio:earlier:'+i,'↑',!i],['studio:later:'+i,'↓',i===pageOrder.length-1]])+'</div>').join('')
 for(const b of sheet.querySelectorAll('.orderRow button')){
  const [,op,n]=b.dataset.action.split(':')
  b.setAttribute('aria-label',(op==='earlier'?'Move earlier ':'Move later ')+state.pages[pageOrder[n]].name)
 }
}
function studioPreview(){
 const theme=themes[studioTheme]
 let cards=''
 if(screen==='grid'){
  cards=ordered(draft).map(k=>'<div style="'+posStyle(draft[k])+'">'+esc(widgets[k])+'</div>').join('')
 }else{
  const p=readStudioPage()
  if(p.weatherPage)cards=wxSections(p.tiles,p.wx).map(([label,items])=>(label?'<b class="spanBoth">'+esc(label)+'</b>':'')+
   items.map(k=>'<div class="'+(wxWide(k,p.wx)?'spanBoth':'')+'">'+esc(weatherPanels[k])+'</div>').join('')).join('')
  else{
   const layout={tiles:p.tiles.filter(Boolean),...studioSizing()}
   cards=layout.tiles.map((k,i)=>'<div class="'+(slotWide(layout,i)?'spanBoth':'')+'">'+esc(panels[k])+'</div>').join('')
  }
 }
 const sample=$('#studioSample')
 sample.dataset.theme=theme
 paintColors(sample,state.design.colors[theme])
 sample.innerHTML='<b>'+esc(theme)+'</b><div class="miniPlan '+(screen==='grid'?'miniGrid':'')+'">'+cards+'</div>'
}
function studioAction(op,arg){
 if(op==='order'){
  pageOrder=state.pages.map((_,i)=>i)
  studioStart(pageOrder)
  show('pageOrder','Arrange pages','<p class="explain">Home stays first. Drag a handle or use the arrows.</p><div id="pageOrder"></div>'+editButtons('studio:saveOrder','Save order'))
  return paintOrder()
 }
 if(!['grid','editor','pageOrder'].includes(screen))return
 if(op==='saveOrder'&&screen==='pageOrder'){
  index=pageOrder.indexOf(index)
  state.pages=pageOrder.map(n=>state.pages[n])
  save();return goHome()
 }
 if(op==='undo'||op==='redo'){
  const target=studioCursor+(op==='undo'?-1:1)
  if(!studioHistory[target])return
  const value=JSON.parse(studioHistory[studioCursor=target])
  if(screen==='grid'){draft=value;return paintGrid()}
  if(screen==='pageOrder'){pageOrder=value;return paintOrder()}
  return writeStudioPage(value)
 }
 if(op==='earlier'||op==='later'){
  const step=op==='later'?1:-1
  let dest=+arg+step
  if(screen==='editor'){
   const p=readStudioPage()
   while(dest>=0&&dest<4&&!p.tiles[dest])dest+=step
  }
  return studioMove(+arg,dest)
 }
 if(op==='preview'){
  studioTheme=Math.max(0,themes.indexOf(document.body.dataset.theme))
  styleDialog('Layout preview',studioButtons([['studio:previous','Previous theme'],['studio:next','Next theme']])+
   '<div class="face" id="studioSample"></div><p class="explain">Preview only. Live data and connected widgets are omitted.</p>')
  modal.querySelector('[data-action=dismiss]').textContent='Done'
  return studioPreview()
 }
 if((op==='next'||op==='previous')&&$('#studioSample')){
  studioTheme=(studioTheme+themes.length+(op==='next'?1:-1))%themes.length
  return studioPreview()
 }
 if(screen!=='editor')return
 const p=readStudioPage()
 if(op==='copy'){
  if(studioChanged())return notice('Save your edits before duplicating')
  const original=state.pages[editing]
  return editor(state.pages.length,{...original,name:original.name.slice(0,122)+' copy',off:true})
 }
 if(op==='templates')return styleDialog('Page templates',Object.entries(studioTemplates).map(([k,[label,keys]])=>
  row('studio:template:'+k,label,keys.map(t=>panels[t]).join(' · '))).join(''))
 if(op==='duplicate'){
  const empty=p.tiles.indexOf('')
  if(empty<0)return notice('All four slots are in use')
  p.tiles[empty]=p.tiles[+arg]
  if(p.widths.length)p.widths[empty]=p.widths[+arg]
  writeStudioPage(p)
 }else if(op==='template'&&known(arg,studioTemplates)){
  modal.close()
  const [name,tiles]=studioTemplates[arg]
  writeStudioPage({...p,name:p.name==='New page'?name:p.name,tiles,widths:[]})
 }else if(op==='automatic')pageWidths=[]
 else if(op==='size'){
  if(!pageWidths.length){
   const tiles=p.tiles.filter(Boolean)
   let rank=0
   pageWidths=p.tiles.map(k=>!!k&&slotWide({tiles},rank++))
  }
  pageWidths[+arg]=!pageWidths[+arg]
 }else return
 studioPageChange()
}
