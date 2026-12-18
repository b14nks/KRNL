'use strict'
// Only known, non-sensitive menu destinations can appear here. Never retain values or searches.
const recentDestinations={
 appearance:['Appearance','appearance'],homeSettings:['Home screen','menu:home'],
 homeLayout:['Layout & navigation','homeLayout'],widgets:['Widget library','widgets'],
 playlist:['Manage pages','playlist'],timing:['Rotation & sleep','timing'],
 commandSettings:['Search & commands','menu:commands'],connections:['Connections & data','connections'],
 feeds:['Weather & feeds','feeds'],zero:['Zero Hour','zero'],odmt:['ODMT','odmt'],lstn:['LSTN','lstn'],
 syncOverview:['Appearance sharing','syncOverview'],systemSettings:['System & about','menu:system']
}
let recentSettings=[]
function rememberSetting(next){
 if(incognito||screen===next||restoreMenu||!known(next,recentDestinations))return
 if(screen!=='settings'&&!menuTrail.some(m=>m.id==='settings'))return
 if(menuTrail.some(m=>m.id===next))return
 recentSettings=[next,...recentSettings.filter(k=>k!==next)].slice(0,4)
}
function recentSettingsView(){
 if(incognito||!recentSettings.length)return ''
 return '<details id="recentSettings"><summary>Recent settings · '+recentSettings.length+'</summary>'+
  recentSettings.map(k=>row('recentSetting:'+k,recentDestinations[k][0])).join('')+
  row('clearRecentSettings','Clear recent settings','×')+'</details>'
}
function jumpMenu(n){
 const target=menuTrail[n]
 if(!target||modal.open||$('#discardDraft')||$('#settingPicker'))return
 const leave=()=>{
  if(menuTrail[n]!==target)return
  if(backupScreens.includes(screen))leaveBackup()
  menuTrail.length=n+1
  returnToMenu()
 }
 // Returning to Appearance retains the current draft. Leaving it needs confirmation.
 const withinAppearance=target.id==='appearance'&&['palette','type'].includes(screen)
 if(!withinAppearance&&hasDraft(true))return discardPrompt(leave)
 leave()
}

const syncApps={
 zero:['Zero Hour',['shareTheme','acceptsTheme','Theme'],['shareLandscape','acceptsLandscape','Landscape']],
 odmt:['ODMT',['shareOdmtTheme','acceptsOdmtTheme','Theme'],['shareOdmtLandscape','acceptsOdmtLandscape','Landscape']],
 lstn:['LSTN',['shareLstnTheme','acceptsLstnTheme','Theme']]
}
function syncItems(id){
 return syncApps[id].slice(1).map(([key,method,label])=>({
  key,label,ready:!!phone[method]?.(),enabled:!!state[key]
 }))
}
function connectionLink(id,widgets){
 const items=syncItems(id)
 const summary=items.filter(s=>s.enabled).map(s=>s.label+(s.ready?' on':' paused'))
 if(widgets)summary.unshift(widgets)
 const ready=items.some(s=>s.ready)
 return btn(id,'<span>'+syncApps[id][0]+'<small>'+esc(summary.join(' · ')||(ready?'Ready to sync':'Setup required'))+'</small></span><b>›</b>','row connectionLink')
}
function syncOverview(){
 const theme=themeAt(state.theme,state.design,new Date())
 const summary='<div class="shareSample"><div><strong>'+esc(theme)+'</strong><small>'+esc(state.plain?'No landscape':scenes[state.scene])+'</small></div>'+
  '<b class="swatches">'+colorSamples(state.design.colors[theme]||baseColors(theme))+'</b></div>'
 const groups=Object.keys(syncApps).map(id=>{
  const [name]=syncApps[id]
  const rows=syncItems(id).map(({key,label,ready,enabled})=>{
   const status=enabled?(ready?'On':'Paused'):ready?'Off':'Setup required'
   return row('syncReview:'+key,label,status+' ›')
  }).join('')
  return '<div class="syncGroup"><h3>'+name+'</h3>'+rows+row(id,'Open '+name+' settings')+'</div>'
 }).join('')
 show('syncOverview','Appearance sharing',summary+
  '<p class="explain">Each app follows independently. Only the preset name or landscape is shared. Custom colors, previews, weather and location stay in KRNL.</p>'+
  groups+'<details><summary>Advanced · Sharing controls</summary><p class="explain">Paused means the receiving app is unavailable or has stopped following KRNL. Widget colors are independent.</p>'+
  row('stopSharing','Turn off all appearance sharing')+'</details>')
}
function syncOption(key){
 for(const id of Object.keys(syncApps)){
  const item=syncItems(id).find(s=>s.key===key)
  if(item)return {...item,name:syncApps[id][0],id}
 }
}
function reviewSync(key){
 if(screen!=='syncOverview')return
 const item=syncOption(key)
 if(!item)return
 const {label,name,ready,enabled}=item
 const body=enabled?'Stop sharing this setting. Widgets and other settings stay unchanged.':ready?
  'Share the applied '+(label==='Theme'?'theme name':'landscape choice')+' with '+name+' on this profile.':
  'Enable Follow KRNL for this setting in '+name+' first. Then return here.'
 styleDialog(name+' · '+label,'<p class="explain">'+body+'</p>'+
  (ready||enabled?btn('syncCommit:'+key+':'+(enabled?'off':'on'),enabled?'Turn off':'Turn on','primary'):''))
}
function commitSync(key,value){
 if(screen!=='syncOverview'||!modal.open||modal.querySelector('.primary')?.dataset.action!=='syncCommit:'+key+':'+value)return
 const stop=key==='all'&&value==='off',enable=value==='on'
 modal.close()
 updateSharing(stop?'all':key,enable)
 syncOverview()
}
function updateSharing(key,enable){
 const stop=key==='all'&&!enable
 const item=stop?null:syncOption(key)
 if(!stop&&(!item||enable&&!item.ready))return notice('Sharing unavailable. Check the other app.')
 const keys=stop?Object.values(syncApps).flatMap(group=>group.slice(1).map(item=>item[0])):[key]
 for(const k of keys){
  state[k]=enable
  if(k==='shareTheme')sharedName=''
  if(k==='shareLandscape')sharedScene=''
  if(k==='shareOdmtTheme')sharedOdmt=''
  if(k==='shareOdmtLandscape')odmtSceneSent=''
  if(k==='shareLstnTheme')sharedLstn=''
 }
 save()
}
function toggleAppSharing(action){
 const key={themeSharing:'shareTheme',landscapeSharing:'shareLandscape',odmtLandscape:'shareOdmtLandscape',
  odmtSharing:'shareOdmtTheme',lstnSharing:'shareLstnTheme'}[action]
 const option=syncOption(key)
 if(!option||screen!==option.id)return
 updateSharing(key,!state[key])
 menuBuilders[option.id]()
}

const layoutDefaults={
 pageNav:['Page navigation','tabs'],homeDensity:['Widget spacing','comfortable'],
 pinCommand:['Command bar on every page','off'],hideEmpty:['Hide empty widgets','off'],skySize:['Landscape height','full']
}
const lookDefaults={
 theme:['Main theme','Paper'],dark:['Dark theme','Monochrome'],mode:['Switch themes','system'],
 day:['Day starts','07:00'],night:['Night starts','19:00'],
 scene:['Landscape','MOUNTAINS'],motion:['Weather effects','system'],cards:['Home layout',false],
 twelve:['12-hour clock',false],size:['Text size',0],weight:['Text weight',0],space:['Row spacing',0],cursor:['Command cursor','line']
}
const timingDefaults={interval:['Page duration','0'],sleep:['Sleep from',''],until:['Wake at','']}
function settingDefaults(){
 if(screen==='homeLayout')return layoutDefaults
 if(screen==='appearance')return lookDefaults
 if(screen==='timing')return timingDefaults
}
function resetSettingMenu(){
 const fields=settingDefaults()
 if(!fields)return
 styleDialog('Reset one setting','<p class="explain">Choose a default for this draft. Save or apply to keep it.</p>'+
  Object.entries(fields).map(([key,[label,value]])=>{
   if(screen==='appearance'&&['day','night'].includes(key)&&look.design.mode!=='schedule')return ''
   const control=$('#'+key)
   const choice=control?.dataset.entries&&JSON.parse(control.dataset.entries).find(([k])=>k===value)
   const display={cards:'Terminal',twelve:'Off',size:'14',weight:'Theme',space:'Theme',motion:'System',mode:'System',cursor:'Line',scene:scenes.MOUNTAINS}
   return row('resetField:'+key,label,choice?.[1]||display[key]||value||'Not set')
  }).join(''))
}
function resetField(key){
 const fields=settingDefaults()
 if(!fields||!known(key,fields)||!modal.open)return
 const value=fields[key][1]
 modal.close()
 if(screen==='appearance'){
  if(['theme','scene','cards','twelve'].includes(key))look[key]=value
  else look.design[key]=value
  if(key==='theme')look.slot='theme'
  if(key==='mode')look.slot=deviceDark()?'dark':'theme'
  if(key==='dark'&&look.design.mode!=='manual')look.slot='dark'
  return appearance()
 }
 const el=$('#'+key)
 el.value=value
 if(el.dataset.entries)el.textContent=JSON.parse(el.dataset.entries).find(([id])=>id===value)[1]
 el.dispatchEvent(new Event('input',{bubbles:true}))
}
function paintLayoutSample(){
 const sample=$('#layoutSample')
 if(!sample)return
 const value=id=>$('#'+id).value
 const tabs=value('pageNav')==='tabs',pinned=value('pinCommand')==='on'
 const gap={compact:3,comfortable:7,spacious:12}[value('homeDensity')]
 sample.innerHTML='<div class="sampleSky" '+(state.plain?'hidden':'')+' style="height:'+(value('skySize')==='small'?8:24)+'px"></div>'+
  '<div class="sampleTiles" style="gap:'+gap+'px"><span>Clock</span><span>Battery</span>'+
  (value('hideEmpty')==='on'?'':'<span>Empty widget</span>')+'</div>'+
  '<b>'+(tabs?'Home　Today　Desk':'‹　◆　○　○　›')+'</b><small>'+(pinned?'› Command on every page':'› Command on Home')+'</small>'
 sizeLayoutSample()
}
function sizeLayoutSample(){
 if(screen!=='homeLayout')return
 const sample=$('#layoutSample'),top=sheet.querySelector('header').offsetHeight
 if(!sample)return
 const offset=top+sample.offsetHeight+12
 const fits=offset+sheet.querySelector('.editButtons').offsetHeight<sheet.clientHeight*.65
 sample.classList.toggle('canStick',fits)
 sheet.style.setProperty('--sampleTop',top+'px')
 sheet.style.setProperty('--sampleOffset',(fits?offset:top+12)+'px')
}
window.addEventListener('resize',()=>{if(document.readyState==='complete')sizeLayoutSample()})
document.addEventListener('input',e=>{
 if(screen==='homeLayout'&&sheet.contains(e.target))paintLayoutSample()
})
