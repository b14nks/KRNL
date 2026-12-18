'use strict'
const themeFields={bg:'Background',fg:'Text',accent:'Accent',secondary:'Secondary'}
const styleModes={manual:'Manual',solar:'Sunrise & sunset',schedule:'Schedule',system:'Android system'}
const cursorNames={line:'Underline',bar:'Bar',block:'Block',none:'None'}
const motionNames={system:'Follow Android',still:'Still',off:'No weather'}
const deviceDark=()=>phone.darkMode?.()??darkQuery.matches
const darkQuery=matchMedia('(prefers-color-scheme: dark)')
const reduceQuery=matchMedia('(prefers-reduced-motion: reduce)')
const swatches=new Map()
function baseColors(theme){
 if(!swatches.has(theme)){
  const probe=document.createElement('span')
  probe.dataset.theme=theme
  document.body.append(probe)
  const css=getComputedStyle(probe)
  swatches.set(theme,Object.fromEntries(Object.keys(themeFields).map(k=>[k,css.getPropertyValue('--'+k).trim()])))
  probe.remove()
 }
 return swatches.get(theme)
}
const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16))
const hexColor=values=>'#'+values.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('')
function luminance(hex){
 return rgb(hex).reduce((sum,n,i)=>{
  const c=n/255
  return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
 },0)
}
function contrast(a,b){
 const x=luminance(a)+.05,y=luminance(b)+.05
 return Math.max(x/y,y/x)
}
function readable(c){
 return contrast(c.bg,c.fg)>=4.5&&contrast(c.bg,c.accent)>=3&&contrast(c.bg,c.secondary)>=3
}
function designPrefs(raw){
 const r=isRecord(raw)?raw:{},colors={}
 for(const theme of themes){
  const c=r.colors?.[theme],keys=Object.keys(themeFields)
  if(keys.every(k=>typeof c?.[k]==='string'&&/^#[0-9a-f]{6}$/i.test(c[k]))&&readable(c))
   colors[theme]=Object.fromEntries(keys.map(k=>[k,c[k]]))
 }
 const clock=(v,fallback)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:fallback
 const day=clock(r.day,'07:00'),night=clock(r.night,'19:00')
 return {colors,day,night,mode:known(r.mode,styleModes)&&!(r.mode==='schedule'&&day===night)?r.mode:'manual',
  dark:themes.includes(r.dark)?r.dark:'Monochrome',cursor:known(r.cursor,cursorNames)?r.cursor:'line',
  motion:known(r.motion,motionNames)?r.motion:'system',
  size:[-1,0,1,2].includes(r.size)?r.size:0,weight:[400,500,600,700].includes(r.weight)?r.weight:0,
  space:[-1,0,1,2].includes(r.space)?r.space:0}
}
state.design=designPrefs(state.design)
function themeAt(base,p,d){
 switch(p.mode){
 case 'solar':return skyAt(d,state.weather?cache.weather?.data:null).night?p.dark:base
 case 'schedule':return range(p.day,p.night,hm(d))?base:p.dark
 case 'system':return deviceDark()?p.dark:base
 default:return base
 }
}
function paintColors(el,c){
 if(el.classList.contains('face'))el.classList.toggle('customPalette',!!c)
 for(const k of [...Object.keys(themeFields),'muted','line','panel'])el.style.removeProperty('--'+k)
 if(!c)return
 const bg=rgb(c.bg),fg=rgb(c.fg)
 const blend=f=>hexColor(bg.map((n,i)=>n+(fg[i]-n)*f))
 // A valid foreground can fall below the reading threshold when tinted twice.
 const panel=contrast(c.fg,blend(.045))>=4.5?blend(.045):c.bg
 const muted=contrast(blend(.82),panel)>=4.5?blend(.82):c.fg
 for(const [k,v] of Object.entries({...c,muted,line:blend(.27),panel}))el.style.setProperty('--'+k,v)
}
let appliedToken='',displayKey='',sharedOdmt='',sharedLstn='',sharedName=''
let sharedScene='',odmtSceneSent=''
function landscapeSharing(){
 const ready=phone.acceptsLandscape?.()
 return '<p class="explain">Share only the applied landscape or None. Weather, location and colors stay in KRNL.</p>'+
  (state.shareLandscape||ready?row('landscapeSharing','Share landscape',state.shareLandscape?(ready?'On ✓':'Paused · turn off'):'Off'):
   '<p class="explain">Enable landscape following in a compatible ZeroHour version first.</p>')
}
function themeSharing(){
 const ready=phone.acceptsTheme?.()
 return '<p class="explain">Hosted widgets use KRNL colors automatically. Optional app sync sends only the active preset name to ZeroHour on this profile. Custom colors stay in KRNL.</p>'+
  (state.shareTheme||ready?row('themeSharing','Sync theme',state.shareTheme?(ready?'On ✓':'Paused · turn off'):'Off'):
  '<p class="explain">App sync needs a compatible ZeroHour version with theme sharing enabled.</p>')
}
function styleHome(d){
 const preview=screen==='preview',p=preview?look.design:state.design
 const theme=preview?draftTheme():themeAt(state.theme,p,d)
 const c=p.colors[theme],body=document.body
 const token=c?[theme,c.bg,c.fg,c.accent,c.secondary].join('|'):theme
 const key=[token,p.weight,p.size,p.space,p.cursor,p.motion,preview].join(':')
 if(key!==displayKey){
  displayKey=key;body.dataset.theme=theme
  paintColors(body,c)
  body.classList.toggle('customPalette',!!c)
  body.classList.toggle('windowSky',!!window.Phone?.theme&&!preview&&theme==='Frutiger Aero'&&!c)
  body.dataset.cursor=p.cursor
  body.dataset.motion=p.motion
  body.style.setProperty('--typeShift',p.size+'px')
  body.style.setProperty('--air',p.space*2+'px')
  body.style.setProperty('--typeWeight',p.weight||'inherit')
  body.classList.toggle('typeSize',!!p.size)
  body.classList.toggle('weight',!!p.weight)
  body.classList.toggle('spacing',!!p.space)
  body.classList.toggle('previewing',preview)
 }
 if(!preview&&token!==appliedToken){
  appliedToken=token
  phone.theme?.(token)
 }
 if(!preview&&state.shareTheme===true&&sharedName!==theme){
  sharedName=theme
  if(phone.acceptsTheme?.())phone.shareTheme?.(theme)
 }
 if(!preview&&state.shareOdmtTheme===true&&sharedOdmt!==theme){
  sharedOdmt=theme
  if(phone.acceptsOdmtTheme?.())phone.shareOdmtTheme?.(theme)
 }
 if(!preview&&state.shareLstnTheme===true&&sharedLstn!==theme){
  sharedLstn=theme
  if(phone.acceptsLstnTheme?.())phone.shareLstnTheme?.(theme)
 }
 const scene=state.plain?'NONE':state.scene
 if(!preview&&state.shareOdmtLandscape===true&&odmtSceneSent!==scene){
  odmtSceneSent=scene
  if(phone.acceptsOdmtLandscape?.())phone.shareOdmtLandscape?.(scene)
 }
 if(!preview&&state.shareLandscape===true&&sharedScene!==scene){
  sharedScene=scene
  if(phone.acceptsLandscape?.())phone.shareLandscape?.(scene)
 }
 return theme
}
function themeToken(){
 const name=themeAt(state.theme,state.design,new Date()),c=state.design.colors[name]
 return c?[name,c.bg,c.fg,c.accent,c.secondary].join('|'):name
}
darkQuery.addEventListener('change',()=>{if(state.design.mode==='system')render()})
reduceQuery.addEventListener('change',()=>render())
function appearanceChanged(){
 return look.cards!==!!state.cards||look.twelve!==!!state.twelve||look.theme!==state.theme||
  look.scene!==(state.plain?'NONE':state.scene)||JSON.stringify(look.design)!==JSON.stringify(state.design)
}
function colorSamples(c){
 return Object.keys(themeFields).map(k=>'<i style="background:'+c[k]+'"></i>').join('')
}
function editDesign(reset){
 if(reset)look={theme:state.theme,scene:state.plain?'NONE':state.scene,design:designPrefs(state.design),
  cards:!!state.cards,twelve:!!state.twelve,slot:state.design.mode==='system'&&deviceDark()?'dark':'theme'}
 const p=look.design,theme=draftTheme(),auto=p.mode!=='manual',system=p.mode==='system'
 const palette=p.colors[theme]||baseColors(theme),now=new Date()
 const modeHint={
  manual:'Keep one theme all day.',
  system:'Switch when Android changes between light and dark mode.',
  solar:'Follow sunrise and sunset at your weather location. Without a forecast, daytime runs from 06:00 to 18:00.',
  schedule:'Switch at these times on your device clock.'
 }
 const slot=(id,label,name)=>'<button data-action="design:'+id+'" aria-pressed="'+
  ((look.slot==='theme')===(id==='day'))+'">'+label+'<strong>'+name+'</strong></button>'
 const time=look.twelve?((now.getHours()+11)%12+1)+':'+pad(now.getMinutes()):hm(now)
 const group=(label,rows)=>'<div class="lookGroup"><h3>'+label+'</h3>'+rows+'</div>'
 show('appearance','Appearance',
  '<div class="face lookSample" data-theme="'+theme+'"><div class="date">'+theme+'<span>'+scenes[look.scene]+'</span></div>'+
  '<div class="readout">'+digits(time,theme)+(look.twelve?'<sup>'+(now.getHours()<12?'AM':'PM')+'</sup>':'')+'</div>'+banner(look.scene)+'</div>'+
  group('Theme',
   (auto?'<div class="switchPair">'+slot('day',system?'Light':'Day',look.theme)+slot('night',system?'Dark':'Night',p.dark)+'</div>':'')+
   row('colors',auto?(look.slot==='theme'?system?'Light theme':'Day theme':system?'Dark theme':'Night theme'):'Choose theme',theme+' ›')+
   btn('design:palette','<span>Custom colors</span><b class="swatches">'+colorSamples(palette)+'</b>','row')+
   row('design:mode','Switch themes',styleModes[p.mode])+
   (p.mode==='schedule'?row('design:times','Daytime',p.day+' – '+p.night):'')+
   '<p class="explain">'+modeHint[p.mode]+'</p>')+
  group('Landscape',row('art','Scene',scenes[look.scene]+' ›')+row('design:motion','Weather effects',motionNames[p.motion]))+
  group('Home screen',row('layout','Home layout',look.cards?'Dashboard':'Terminal')+
   row('format','Clock format',look.twelve?'12 hour':'24 hour')+
   row('design:type','Text & cursor',(14+p.size)+' · '+cursorNames[p.cursor]))+
  row('resetSetting','Reset one setting')+
  '<div class="lookDock"><small role="status">'+(appearanceChanged()?'Unsaved changes':'Saved appearance')+'</small>'+
  '<div class="lookButtons">'+btn('cancelLook','Cancel')+btn('design:preview','Preview')+btn('applyLook','Apply','primary')+'</div></div>')
 const face=sheet.querySelector('.face')
 paintColors(face,p.colors[theme])
 paintSky(face.querySelector('canvas'),now)
}
function gallery(colors){
 modal.classList.add('gallery')
 const entries=colors?themes:Object.keys(scenes)
 const filters=colors?'<div class="lookFilters">'+['All','Light','Dark','Custom'].map(name=>
  '<button data-action="filterLooks:'+name+'" aria-pressed="'+(name==='All')+'">'+name+'</button>').join('')+'</div>':''
 modal.innerHTML='<div class="galleryHead"><h2 id="dialogTitle">'+(colors?'Theme':'Landscape')+'</h2>'+
  btn('dismiss','Cancel')+'</div>'+filters+'<div class="lookGrid">'+entries.map((value,i)=>{
   const theme=colors?value:draftTheme(),custom=look.design.colors[theme],palette=custom||baseColors(theme)
   const selected=value===(colors?draftTheme():look.scene)
   const label=colors?theme:scenes[value]
   return '<button class="face lookChoice" aria-label="'+label+'" aria-pressed="'+selected+'" data-theme="'+theme+
    '" data-tone="'+(luminance(palette.bg)>.179?'Light':'Dark')+'" data-custom="'+!!custom+'" data-action="'+(colors?'theme:'+i:'scene:'+value)+'">'+
    '<span class="lookLabel">'+label+(selected?'<b aria-hidden="true">✓</b>':'')+'</span>'+
    (colors?'<span class="readout">'+digits('09:41',theme)+'</span><span class="swatches">'+colorSamples(palette)+'</span>':
     banner(value)||'<span class="plainScene">—</span>')+'</button>'
  }).join('')+'</div><p id="noLooks" hidden>No custom palettes yet. Choose a theme and edit Custom colors.</p>'
 for(const card of modal.querySelectorAll('.lookChoice'))paintColors(card,look.design.colors[card.dataset.theme])
 modal.showModal()
 modal.querySelectorAll('canvas').forEach(c=>paintSky(c,new Date()))
 modal.scrollTop=0
 const chosen=modal.querySelector('.lookChoice[aria-pressed=true]')
 if(chosen&&chosen.getBoundingClientRect().bottom>modal.getBoundingClientRect().bottom)chosen.scrollIntoView({block:'center'})
}
function filterLooks(name){
 for(const button of modal.querySelectorAll('.lookFilters button'))button.setAttribute('aria-pressed',button.textContent===name)
 for(const card of modal.querySelectorAll('.lookChoice'))card.hidden=name==='Custom'?card.dataset.custom!=='true':name!=='All'&&card.dataset.tone!==name
 $('#noLooks').hidden=!!modal.querySelector('.lookChoice:not([hidden])')
 modal.scrollTop=0
}
function styleDialog(title,html){
 modal.innerHTML='<h2 id="dialogTitle">'+esc(title)+'</h2>'+html+btn('dismiss','Cancel','cancel')
 modal.showModal()
}
function styleOptions(key,title,map){
 styleDialog(title,Object.entries(map).map(([value,label])=>row('option:'+key+':'+value,label,look.design[key]===value?'✓':'')).join(''))
}
function typeEditor(){
 const p=look.design
 const choices=(key,label,values)=>'<p>'+label+'</p><div class="typeOptions">'+Object.entries(values)
  .sort(([a],[b])=>key==='cursor'?0:Number(a)-Number(b)).map(([v,t])=>
  btn('adjust:'+key+':'+v,t,String(p[key])===v?'primary':'')).join('')+'</div>'
 show('type','Text & cursor','<div class="typeExample">› KRNL · 09:41</div>'+
  choices('size','Home text size',{'-1':'13',0:'14',1:'15',2:'16'})+
  choices('weight','Weight',{0:'Theme',400:'400',500:'500',600:'600',700:'700'})+
  choices('space','Row spacing',{'-1':'Tight',0:'Theme',1:'Airy',2:'Wide'})+
  choices('cursor','Command cursor',cursorNames)+row('design:return','Back to Appearance','✓'))
 const ex=sheet.querySelector('.typeExample')
 ex.style.cssText='font-size:'+(14+p.size)+'px;font-weight:'+(p.weight||400)+';padding:'+(14+2*p.space)+'px'
 ex.textContent='›'+cursorGlyph(p)+' KRNL · 09:41'
}
function cursorGlyph(p){return ({line:'_',block:'█',bar:'│',none:''})[p.cursor]}
function paletteEditor(){
 const name=draftTheme(),c=look.design.colors[name]||baseColors(name)
 show('palette','Custom colors','<div class="face colorDemo" data-theme="'+name+'"><strong>'+name+'</strong><p>TEXT · 09:41</p><b>Accent</b> <span>Secondary</span></div>'+
  Object.entries(themeFields).map(([k,label])=>btn('color:'+k,'<span>'+label+'</span><b>'+c[k].toUpperCase()+' <i style="background:'+c[k]+'"></i></b>','row')).join('')+
  '<p class="explain">'+contrastLabel(c)+'</p>'+
  row('design:reset','Restore theme colors')+row('design:return','Back to Appearance','✓'))
 paintColors($('.colorDemo'),look.design.colors[name])
}
function contrastLabel(c){
 const ratio=k=>contrast(c.bg,c[k]).toFixed(2)+'∶1'
 return 'Text '+ratio('fg')+' · Accent '+ratio('accent')+' · Secondary '+ratio('secondary')+
  (readable(c)?' · Ready':' · Use at least 4.5∶1 for text and 3∶1 for accents against the background.')
}
function editColor(k){
 const name=draftTheme(),c=look.design.colors[name]||baseColors(name)
 styleDialog(themeFields[k],'<div id="colorChip"></div>'+field('hex','Hex color',c[k])+
  rgb(c[k]).map((n,i)=>'<label>'+['Red','Green','Blue'][i]+'<input type="range" min="0" max="255" value="'+n+'"></label>').join('')+
  '<p class="explain" id="ratio"></p>'+btn('storeColor:'+k,'Use color','primary'))
 const channels=[...modal.querySelectorAll('input[type=range]')],input=$('#hex')
 function sync(){
  const valid=/^#[0-9a-f]{6}$/i.test(input.value)
  $('#colorChip').style.background=valid?input.value:'transparent'
  modal.querySelector('.primary').disabled=!valid
  $('#ratio').textContent=valid?contrastLabel({...c,[k]:input.value}):'Enter six hex digits after #.'
  if(valid)rgb(input.value).forEach((n,i)=>channels[i].value=n)
 }
 input.maxLength=7;input.oninput=sync
 for(const channel of channels)channel.oninput=()=>{input.value=hexColor(channels.map(el=>+el.value));sync()}
 sync()
}
function validDesign(){
 if(Object.values(look.design.colors).some(c=>!readable(c))){notice('Increase color contrast or restore the theme colors');return false}
 return true
}
const draftTheme=()=>look.slot==='theme'?look.theme:look.design.dark
function designAction(action){
 const [a,k,v]=action.split(':'),p=look.design
 if(a==='option'){
  p[k]=v;modal.close()
  if(k==='mode'){
   if(v==='manual'&&look.slot==='dark')look.theme=p.dark
   look.slot=v==='system'&&deviceDark()?'dark':'theme'
  }
  return appearance()
 }
 if(a==='adjust'){p[k]=k==='cursor'?v:Number(v);return typeEditor()}
 if(a==='color')return editColor(k)
 if(a==='storeColor'){
  const name=draftTheme(),c=p.colors[name]||baseColors(name)
  if(!/^#[0-9a-f]{6}$/i.test($('#hex').value))return
  p.colors[name]={...c,[k]:$('#hex').value.toLowerCase()}
  modal.close();return paletteEditor()
 }
 switch(k){
 case 'return':return appearance()
 case 'palette':return paletteEditor()
 case 'reset':delete p.colors[draftTheme()];return paletteEditor()
 case 'type':return typeEditor()
 case 'mode':
  styleOptions(k,'Switch themes',styleModes)
  modal.querySelector('.cancel').insertAdjacentHTML('beforebegin',row('design:device','Device defaults','Paper / Monochrome'))
  return
 case 'device':
  look.theme='Paper';p.dark='Monochrome';p.mode='system';look.slot=deviceDark()?'dark':'theme'
  modal.close();return appearance()
 case 'motion':return styleOptions(k,'Weather effects',motionNames)
 case 'day':case 'night':look.slot=k==='day'?'theme':'dark';return appearance()
 case 'times':return styleDialog('Daytime',field('dayTime','Start day',p.day,'time')+field('nightTime','Start night',p.night,'time')+btn('design:hours','Set times','primary'))
 case 'hours':{
  const day=$('#dayTime').value,night=$('#nightTime').value
  if(!day||!night||day===night){$('#dialogTitle').textContent='Choose two different times';return}
  p.day=day;p.night=night;modal.close();return appearance()
 }
 case 'preview':
  if(!validDesign())return
  stopGesture()
  show('preview','Home preview','')
  main.inert=false;render();main.scrollTop=0;return
 }
}
