'use strict'
// Only these explicit projections may leave KRNL. No raw preferences or cached feeds.
const backupDevice=window.BackupDevice
let backupTicket=0,backupPreview=null,backupUndo=null,backupAppsReady=false
const backupBool=['cards','twelve','plain','f','noSettings','offline']
const backupCheck=ok=>{if(!ok)throw Error('Invalid backup')}
const backupList=(v,n=1000)=>{backupCheck(Array.isArray(v)&&v.length<=n);return v}
const backupString=(v,n=512)=>{backupCheck(typeof v==='string'&&v.length<=n&&!/[\x00-\x1f]/.test(v));return v}
const backupClock=v=>{backupCheck(v===''||typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v));return v}
const backupCopy=v=>JSON.parse(JSON.stringify(v))
function profileData(withScores){
 const s=state
 const config={homeLayout:homePrefs(s.homeLayout),theme:s.theme,scene:s.scene,design:designPrefs(s.design),widgets:s.widgets,
  hostLayout:s.hostLayout,grid:s.grid?arrange(s.widgets,s.grid):null,interval:s.interval,zone:s.zone,minutes:s.minutes,
  sleep:s.sleep||'',until:s.until||'',learning:s.learning!==false,
  pages:s.pages.map(p=>({name:p.name,...pageSizing(p),...(pageIcon(p.icon)?{icon:p.icon}:{}),tiles:p.tiles,...(p.weatherPage?{weatherPage:true,wx:wxLayout(p.wx)}:{}),from:p.from||'',to:p.to||'',week:!!p.week,off:!!p.off})),
  context:{enabled:contextPrefs.enabled,times:contextPrefs.times,picks:contextPrefs.picks},
  hiddenApps:s.hiddenApps,fav:s.fav,pins:s.pins,aliases:s.aliases.map(([name,target])=>[name,target]),
  macros:s.macros.map(({id,name,steps})=>({id,name,steps:steps.map(({kind,value})=>({kind,value:kind==='note'?'':value}))}))}
 for(const k of backupBool)config[k]=!!s[k]
 const result={version:1,config}
 if(withScores&&!incognito){
  result.scores={search:[...usage],periods:timeScores.map(b=>[...b])}
 }
 return result
}
function readProfile(data){
 backupCheck(data?.version===1&&isRecord(data.config))
 const s=data.config,missing=new Set(),installed=new Set(installedApps.map(([id])=>id))
 function component(id){
  backupCheck(/^[\w.]+\/[\w.$]+$/.test(backupString(id)))
  if(!installed.has(id))missing.add(id)
  return installed.has(id)
 }
 const hiddenApps=[...new Set([...state.hiddenApps,...backupList(s.hiddenApps).filter(component)])]
 const hidden=new Set(hiddenApps.map(packageOf))
 const visible=id=>component(id)&&!hidden.has(packageOf(id))
 const visibleList=(arr,n)=>[...new Set(backupList(arr,n).filter(visible))]
 const out={hiddenApps,fav:visibleList(s.fav,4),grid:null}
 if(s.hostLayout!==undefined){backupCheck(validHostLayout(s.hostLayout));out.hostLayout=s.hostLayout}
 for(const k of [...backupBool,'learning']){backupCheck(typeof s[k]==='boolean');out[k]=s[k]}
 // An import cannot resume learning or network access paused on this device.
 out.learning=out.learning&&state.learning!==false
 out.offline=out.offline||!!state.offline
 backupCheck(themes.includes(s.theme)&&known(s.scene,scenes)&&s.scene!=='NONE')
 backupCheck(isRecord(s.design)&&isRecord(s.design.colors))
 out.design=designPrefs(s.design)
 for(const key of Object.keys(out.design)){
  if(key!=='colors')backupCheck(out.design[key]===s.design[key])
 }
 backupCheck(Object.keys(out.design.colors).length===Object.keys(s.design.colors).length)
 out.theme=s.theme;out.scene=s.scene
 out.widgets=backupList(s.widgets,Object.keys(widgets).length)
 backupCheck(out.widgets.every(k=>known(k,widgets))&&new Set(out.widgets).size===out.widgets.length)
 if(s.grid!==null){
  backupCheck(isRecord(s.grid)&&Object.keys(s.grid).length===out.widgets.length)
  out.grid={}
  for(const k of out.widgets){
   const p=s.grid[k]
   backupCheck(fits(p,out.grid))
   out.grid[k]={x:p.x,y:p.y,size:p.size,...(p.locked===true?{locked:true}:{})}
  }
 }
 backupCheck([0,15,60,300,900,3600].includes(s.interval)&&Number.isFinite(s.minutes)&&s.minutes>=1&&s.minutes<=180)
 out.interval=s.interval;out.minutes=s.minutes
 out.zone=backupString(s.zone,100)
 new Intl.DateTimeFormat('en',{timeZone:out.zone})
 out.sleep=backupClock(s.sleep);out.until=backupClock(s.until)
 out.homeLayout=homePrefs(s.homeLayout)
 out.pages=backupList(s.pages,100).map(p=>{
  const weather=p.weatherPage===true,tiles=backupList(p.tiles,weather?Object.keys(weatherPanels).length:4)
  backupCheck((weather?validWeatherPanels(tiles):tiles.every(t=>known(t,panels)))&&typeof p.off==='boolean'&&typeof p.week==='boolean')
  return {name:backupString(p.name,128),...pageSizing(p),...(pageIcon(p.icon)?{icon:p.icon}:{}),tiles,...(weather?{weatherPage:true,wx:wxLayout(p.wx)}:{}),from:backupClock(p.from),to:backupClock(p.to),off:p.off,week:p.week}
 })
 backupCheck(out.pages.length>0)
 const c=s.context
 backupCheck(validTimes(c.times)&&typeof c.enabled==='boolean'&&backupList(c.picks,4).length===4)
 out.context={enabled:c.enabled,times:c.times,picks:c.picks.map(ids=>visibleList(ids,3)),learn:contextPrefs.learn}
 out.aliases=backupList(s.aliases).flatMap(pair=>{
  const [key,target]=backupList(pair,2)
  backupCheck(/^[a-z0-9_]+$/.test(backupString(key,180))&&(known(target,cmds)||typeof target==='string'&&target.startsWith('open:')))
  if(target.startsWith('open:')&&!visible(target.slice(5)))return []
  return [[key,target]]
 })
 const ids=new Set()
 let blankNotes=0
 out.macros=backupList(s.macros,300).map(m=>{
  const id=backupString(m.id,64),name=backupString(m.name,40)
  backupCheck(/^[a-z0-9]+$/.test(id)&&!ids.has(id)&&name.trim())
  ids.add(id)
  let unavailable=false
  const steps=backupList(m.steps,100).map(s=>{
   backupCheck(stepShape(s))
   const {kind,value}=s
   if(kind==='app'){if(!visible(value))unavailable=true}
   else if(kind==='note'){backupCheck(value==='');blankNotes++}
   else if(kind==='refresh')backupCheck(value==='')
   else backupCheck(!stepError({kind,value}))
   return {kind,value}
  })
  backupCheck(steps.length>0)
  return unavailable?null:{id,name,steps}
 }).filter(Boolean)
 const macros=new Set(out.macros.map(macroKey))
 function available(key,pin){
  backupString(key,560)
  if(key.startsWith('open:'))return visible(key.slice(5))
  if(key.startsWith('run:'))return known(key.slice(4),cmds)
  if(pin&&key.startsWith('macro:preview:'))return macros.has(key)
  throw Error('Invalid key')
 }
 out.pins=[...new Set(backupList(s.pins).filter(k=>available(k,true)))]
 let scores
 if(data.scores!==undefined){
  function weights(values,period){
   const map=new Map()
   for(const pair of backupList(values,period?64:5000)){
    const [id,value]=backupList(pair,2)
    backupCheck(Number.isFinite(value)&&value>0&&value<=101&&!map.has(id))
    if(period?visible(id):available(id,false))map.set(id,value)
   }
   return [...map]
  }
  const buckets=backupList(data.scores.periods,8)
  backupCheck(buckets.length===8)
  scores={search:weights(data.scores.search,false),periods:buckets.map(b=>weights(b,true))}
 }
 return {out,scores,missing:[...missing],blankNotes,skipped:s.macros.length-out.macros.length}
}
const backupScreens=['backup','backupPass','backupWait','backupReview']
function leaveBackup(){
 backupDevice?.cancel(backupTicket++)
 backupPreview=null
 sheet.replaceChildren()
}
function backupMenu(message=''){
 leaveBackup()
 show('backup','Backup & restore',(message?'<p role="status" class="explain">'+esc(message)+'</p>':'')+
  row('backup:export','Create encrypted backup')+row('backup:import','Restore from file')+row('layoutTransfer','Share layout')+
  (backupUndo?row('backup:undo','Undo last restore','Review'):'')+
  row('defaults','Reset Home widgets')+
  '<details><summary>Backup contents and exclusions</summary>'+
  '<p class="explain">Back up themes, pages, widget positions, favorites, hidden apps, aliases, pins, context settings and macros. Learned scores are optional. Choose a device folder to keep your file local.</p>'+
  '<p class="explain">Includes your page and macro names. Excludes notes, macro note text, events, contacts, Private Space, notifications, passwords, feed settings, Android grants and sharing consent. Android supplies live shortcuts and hosted widgets on each device.</p></details>'+
  '<p class="explain">Keep your password safe. KRNL cannot recover it. Undo is available until the launcher process restarts or you perform another restore.</p>')
}
function backupPassword(exporting,retry=false){
 const input=(id,label)=>'<label>'+label+'<input id="'+id+'" type="password" autocomplete="new-password" spellcheck="false" maxlength="256"></label>'
 show('backupPass',exporting?'Create backup':'Unlock backup',
  '<p class="explain">'+(retry?'Wrong password, damaged file or unsupported backup. Try again or go back.':exporting?'Use at least 12 characters. You will need this password to restore the file.':'Enter the password you used to create this file.')+'</p>'+
  input('backupSecret','Password')+(exporting?input('backupRepeat','Confirm password')+
   (!incognito?'<label class="scoreOption"><input type="checkbox" id="withScores"> Include learned scores</label>':''):'')+
  '<p role="alert" id="backupWarning"></p>'+
  row(exporting?'backup:write':'backup:unlock',exporting?'Encrypt and choose location':'Preview restore','›'))
}
function backupResult(ticket,status,payload){
 if(ticket!==backupTicket||screen!=='backupWait')return
 if(status==='password'||status==='invalid')return backupPassword(false,status==='invalid')
 if(status==='ready'){
  if(document.hidden)return backupMenu('Preview closed. Open the file again to restore.')
  try{
   backupCheck(typeof payload==='string'&&payload.length<=524288)
   const data=JSON.parse(payload)
   return reviewBackup(data)
  }catch{return backupMenu('Unsupported or invalid backup. Nothing changed.')}
 }
 const messages={cancel:'Canceled. Nothing changed.',saved:'Encrypted backup saved.',sealError:'Could not encrypt this backup. Check its size and try again.'}
 backupMenu(messages[status]||'Could not access this file. Check the location and available storage.')
}
function reviewSelections(out){
 const appNames=new Map(installedApps)
 const app=id=>appNames.get(id)||id
 const macroNames=new Map(out.macros.map(m=>[macroKey(m),m.name]))
 const pin=k=>k.startsWith('open:')?app(k.slice(5)):k.startsWith('run:')?k.slice(4):macroNames.get(k)
 const list=(title,values)=>'<h3>'+esc(title)+'</h3><div>'+esc(values.join(' · ')||'None')+'</div>'
 return '<details><summary>Inspect incoming settings</summary>'+
  (out.hostLayout!==undefined&&out.hostLayout!==state.hostLayout?'<p>Connected widget size or order will change. Connections stay as they are.</p>':'')+
  list('Home widgets',out.widgets.map(k=>widgets[k]+(out.grid?' ('+out.grid[k].size+')':'')))+
  list('Pages',out.pages.map(p=>p.name))+
  list('Favorites',out.fav.map(app))+list('Pins',out.pins.map(pin))+
  list('Additional hidden apps',out.hiddenApps.filter(id=>!state.hiddenApps.includes(id)).map(app))+
  list('Aliases',out.aliases.map(([key,name])=>key+' → '+name))+
  list('Landscape',[out.plain?'None':scenes[out.scene]])+
  list('Context schedule',out.context.times.map((t,i)=>t+' '+periods[i]))+'</details>'
}
function reviewBackup(data){
 if(!backupAppsReady)return backupMenu('Wait for the app list to load, then try again.')
 const result=readProfile(data),{out,scores,missing,blankNotes,skipped}=result
 backupPreview={data,signature:JSON.stringify(result)}
 show('backupReview','Review restore','<p class="explain">Current → backup. Restore replaces the settings below. Existing hidden apps stay hidden. No macros will run.</p>'+
  stat('Theme',state.theme+' → '+out.theme)+stat('Widgets',state.widgets.length+' → '+out.widgets.length)+
  stat('Pages',state.pages.length+' → '+out.pages.length)+stat('Hidden apps',state.hiddenApps.length+' → '+out.hiddenApps.length)+
  stat('Favorites',state.fav.length+' → '+out.fav.length)+stat('Pins',state.pins.length+' → '+out.pins.length)+
  stat('Aliases',state.aliases.length+' → '+out.aliases.length)+stat('Macros',state.macros.length+' → '+out.macros.length)+
  stat('Offline mode',out.offline?'On':'Off')+stat('Context Home',out.context.enabled?'On':'Off')+reviewSelections(out)+
  (missing.length?'<details><summary>'+missing.length+' unavailable app shortcuts skipped</summary><p class="explain">'+missing.map(id=>esc(id)).join('<br>')+'</p></details>':'')+
  (skipped?'<p>'+skipped+' macros skipped because an app is missing or hidden.</p>':'')+
  (blankNotes?'<p class="explain">Note actions require new text before their macros can run.</p>':'')+
  (out.macros.length?'<details><summary>Inspect macro steps</summary>'+out.macros.map(m=>'<p>'+esc(m.name)+'</p>'+m.steps.map(s=>'<div>'+esc(s.kind==='note'?'Append note · text required':describeStep(s))+'</div>').join('')).join('')+'</details>':'')+
  (scores&&!incognito?'<label class="scoreOption"><input id="withScores" type="checkbox"> Replace learned scores</label>':'')+
  row('backup:apply','Restore these settings','✓')+row('backup:menu','Cancel'))
}
function restoreProfile(out,scores){
 // Serialize and commit before publishing new live state. Roll back failed storage writes.
 const old={},snapshot={search:[...usage],periods:timeScores.map(b=>[...b])}
 for(const k of Object.keys(out))old[k]=state[k]??(k==='grid'?null:k==='sleep'||k==='until'?'':k==='learning')
 const undo={out:backupCopy(old),scores:snapshot,appliedHidden:[...out.hiddenApps],appliedOffline:out.offline,appliedLearning:out.learning}
 const merged={...state,...out}
 const hidden=new Set(merged.hiddenApps.map(packageOf))
 const allowed=new Set(installedApps.filter(([id])=>!hidden.has(packageOf(id))).map(([id])=>id))
 const search=(scores||snapshot).search.filter(([id])=>!id.startsWith('open:')||allowed.has(id.slice(5)))
 const buckets=(scores&&contextPrefs.learn?scores:snapshot).periods.map(b=>b.filter(([id])=>allowed.has(id)))
 const updates=[
  ['krnlUsage',search.length?JSON.stringify(Object.fromEntries(search)):null],
  ['krnlPeriods',buckets.some(b=>b.length)?JSON.stringify(Object.fromEntries(buckets.map((b,i)=>[i,Object.fromEntries(b)]))):null],
  ['krnl',JSON.stringify(merged)]
 ]
 const previous=[]
 const write=(k,v)=>v===null?records.removeItem(k):records.setItem(k,v)
 try{
  for(const [k,v] of updates){
   const before=records.getItem(k)
   if(before===v)continue
   write(k,v);previous.push([k,before])
  }
 }catch{
  for(const [k,v] of previous.reverse())write(k,v)
  return false
 }
 Object.assign(contextPrefs,out.context)
 Object.assign(state,out,{context:contextPrefs})
 usage.clear();for(const [k,v] of search)usage.set(k,v)
 timeScores.forEach((b,i)=>{b.clear();for(const [k,v] of buckets[i])b.set(k,v)})
 macroDraft=macroPreview=macroPending=null;macroSerial++
 index=-1;wake=true;last=Date.now()
 if(state.offline){stopProton();pending.clear();resetWeatherAlerts()}
 else ensureWeatherForecast()
 receiveApps(installedApps)
 return undo
}
function backupAction(k){
 if(k==='menu')return backupMenu()
 if(k==='undo')return styleDialog('Undo restore?', '<p class="explain">Replace restored settings and scores with the previous ones. This also discards later edits to those settings.</p>'+btn('backup:rollback','Undo restore','primary'))
 if(k==='apply'||k==='rollback'){
  const rollback=k==='rollback'
  if(rollback)modal.close()
  let plan
  try{
   if(rollback){backupCheck(backupUndo);plan=backupUndo}
   else{
    backupCheck(screen==='backupReview'&&backupPreview)
    plan=readProfile(backupPreview.data)
    if(JSON.stringify(plan)!==backupPreview.signature)return reviewBackup(backupPreview.data)
    if(incognito||!$('#withScores')?.checked)plan.scores=null
   }
  }catch{return backupMenu('Backup unavailable. Nothing changed.')}
  if(rollback){
   // Undo must not reverse later privacy choices.
   const hiddenSince=state.hiddenApps.filter(id=>!backupUndo.appliedHidden.includes(id))
   plan.out.hiddenApps=[...new Set([...plan.out.hiddenApps,...hiddenSince])]
   if(!backupUndo.appliedOffline&&state.offline)plan.out.offline=true
   if(backupUndo.appliedLearning&&state.learning===false)plan.out.learning=false
  }
  const undo=restoreProfile(plan.out,plan.scores)
  if(!undo)return notice('Storage full. Restore canceled.')
  backupUndo=rollback?null:undo
  return backupMenu(rollback?'Previous settings restored.':'Settings restored. You can undo this until KRNL restarts.')
 }
 if(!backupDevice)return notice('File access requires Android')
 if(k==='export'){
  if(!backupAppsReady)return notice('Wait for the app list to load.')
  return backupPassword(true)
 }
 if(k==='import'){
  show('backupWait','Restore','<p>Choose an encrypted KRNL file.</p>')
  return backupDevice.pick(++backupTicket)
 }
 if(screen!=='backupPass')return
 const password=$('#backupSecret').value
 if(password.length<12)return $('#backupWarning').textContent='Use at least 12 characters.'
 let json
 if(k==='write'){
  if(password!==$('#backupRepeat').value)return $('#backupWarning').textContent='Passwords do not match.'
  try{
   const data=profileData($('#withScores')?.checked)
   readProfile(data)
   json=JSON.stringify(data)
  }catch{return $('#backupWarning').textContent='Check your saved macros, pages and shortcuts.'}
 }
 show('backupWait','Backup','<p>'+ (json?'Encrypting…':'Checking backup…')+'</p>')
 if(json)backupDevice.write(++backupTicket,password,json)
 else backupDevice.unlock(backupTicket,password)
}
