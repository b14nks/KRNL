'use strict'
// A separate Home section leaves the saved widget order, grid and favorites intact.
const periods=['Morning','Workday','Evening','Night']
const startTimes=['05:00','09:00','17:00','22:00']
function validTimes(times){
 return Array.isArray(times)&&times.length===4&&times.every((t,i)=>
  typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)&&(!i||times[i-1]<t))
}
const contextPrefs=state.context={
 enabled:state.context?.enabled===true,
 learn:state.context?.learn===true,
 times:validTimes(state.context?.times)?state.context.times:[...startTimes],
 picks:periods.map((_,i)=>ids(state.context?.picks?.[i]).slice(0,3))
}
function periodAt(d){
 const now=hm(d),firstLater=contextPrefs.times.findIndex(t=>now<t)
 return firstLater<=0?3:firstLater-1
}
function bucketAt(d){
 return periodAt(d)+([0,6].includes(d.getDay())?4:0)
}
const contextLearning=()=>contextPrefs.enabled&&contextPrefs.learn&&learningEnabled()
const timeScores=Array.from({length:8},()=>new Map())
if(contextPrefs.learn){
 const stored=readRecord('krnlPeriods')
 timeScores.forEach((bucket,i)=>{
  if(!isRecord(stored[i]))return
  for(const [id,n] of Object.entries(stored[i])){
   if(bucket.size>=64)break
   if(Number.isFinite(n)&&n>0&&n<=101)bucket.set(id,n)
  }
 })
}
function storePeriods(){
 try{
  if(timeScores.some(b=>b.size))localStorage.setItem('krnlPeriods',JSON.stringify(Object.fromEntries(timeScores.map((b,i)=>[i,Object.fromEntries(b)]))))
  else localStorage.removeItem('krnlPeriods')
  return true
 }catch{return false}
}
function clearPeriods(){
 if(backupUndo)backupUndo.scores.periods=timeScores.map(()=>[])
 for(const b of timeScores)b.clear()
 return storePeriods()
}
function contextApps(){
 const hidden=new Set(state.hiddenApps.map(packageOf))
 return new Map(apps.filter(([id])=>!hidden.has(packageOf(id))))
}
function prunePeriods(){
 const visible=contextApps()
 let changed=false
 for(const bucket of timeScores)for(const id of bucket.keys())if(!visible.has(id)){bucket.delete(id);changed=true}
 if(changed)storePeriods()
 const picks=contextPrefs.picks.map(list=>list.filter(id=>visible.has(id)))
 if(picks.some((list,i)=>list.length!==contextPrefs.picks[i].length)){
  contextPrefs.picks=picks
  save()
 }
 if(screen==='periodApps')paintPeriodApps()
}
function learnPeriod(id,d){
 if(!contextLearning()||!contextApps().has(id))return
 const scores=timeScores[bucketAt(d)]
 for(const [key,n] of scores){
  if(n<.02)scores.delete(key)
  else scores.set(key,n*.98)
 }
 scores.set(id,(scores.get(id)||0)+1)
 if(scores.size>64)scores.delete([...scores].sort((a,b)=>a[1]-b[1])[0][0])
 storePeriods()
}
function periodSuggestions(d){
 if(incognito)return []
 const names=contextApps(),picked=contextPrefs.picks[periodAt(d)]
 const pins=state.pins.filter(k=>k.startsWith('open:')).map(k=>k.slice(5))
 const ranked=contextLearning()?[...timeScores[bucketAt(d)]].sort((a,b)=>b[1]-a[1]).map(([id])=>id):[]
 const result=[],seen=new Set()
 for(const id of [...picked,...pins,...ranked,...state.fav]){
  if(!names.has(id)||seen.has(packageOf(id)))continue
  seen.add(packageOf(id));result.push([id,names.get(id)])
  if(result.length===3)break
 }
 return result
}
function contextTime(value){
 if(!state.twelve)return value
 const [hour,min]=value.split(':')
 return (Number(hour)%12||12)+':'+min+(Number(hour)<12?' AM':' PM')
}
function contextAlarm(d){
 const hidden=state.hiddenApps.some(id=>packageOf(id)==='app.zerohour.android')
 const hasZero=!hidden&&(zero.hasAlarm||zero.hasClock)
 const when=hasZero?phone.nextZeroAlarm?.():0
 const at=new Date(when)
 const label=when>+d&&Number.isFinite(+at)?(at.toDateString()===d.toDateString()?'':date(at,{weekday:'short'})+' ')+contextTime(hm(at)):'Open'
 return [hasZero?'open:zeroApp':'open:alarm','Alarm',label]
}
function periodHighlights(d,i){
 const entry=cache.weather,v=entry?.data
 const temp=n=>Math.round(state.f?n*1.8+32:n)+'°'+(state.f?'F':'C')
 const mark=staleForecast(entry)?' · saved':''
 switch(i){
 case 0:{
  const next=!incognito&&!agendaIssue&&agenda?.[0]
  let when='View'
  if(next){
   const at=new Date(next[1])
   const today=next[2]?at.toISOString().slice(0,10)===new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())).toISOString().slice(0,10):at.toDateString()===d.toDateString()
   const day=today?'':date(at,{weekday:'short',timeZone:next[2]?'UTC':undefined})+' '
   when=day+(next[2]?'All day':contextTime(hm(at)))
  }
  return [[v?'tile:weather':'feeds','Weather'+mark,v?temp(v.current.temperature_2m):'Set city'],
   contextAlarm(d),['nextEvent','Agenda',when]]
 }
 case 1:return [['tile:month','Calendar',date(d,{weekday:'short',day:'numeric'})],['tile:note','Notes','Edit'],['system','System',statusData.network||'Status']]
 case 2:{
  const j=forecastDay(d,v)+1,day=v?.daily,t=day?.time?.[j]*1000,high=day?.temperature_2m_max?.[j]
  const tomorrow=t>+d&&t<=+d+90000000&&Number.isFinite(high)
  return [['music','Media',playback.mode==='session'?playback.state:'Open'],['sky:sun','Sunset',sunAt(d,v)?.set||'Sun & moon'],
   ['tomorrow','Tomorrow'+mark,tomorrow?temp(high):'Forecast']]
 }
 default:return [['sky:sun','Moon',moonAt(d).name],contextAlarm(d),['timing','Sleep',state.sleep&&state.until?contextTime(state.sleep):'Schedule']]
 }
}
function periodHome(d){
 if(!contextPrefs.enabled)return ''
 const i=periodAt(d),suggestions=periodSuggestions(d)
 const items=periodHighlights(d,i).map(([a,k,v])=>btn(a,'<small>'+esc(k)+'</small><strong>'+esc(v)+'</strong>')).join('')
 return '<div class="contextHome" data-period="'+i+'">'+btn('context:settings','<b>'+periods[i]+'</b><span>Until '+contextTime(contextPrefs.times[(i+1)%4])+' ›</span>','periodHead')+
  '<div class="periodCards">'+items+'</div>'+
  (suggestions.length?'<div class="periodApps">'+suggestions.map(([id,name])=>btn('periodOpen:'+id,esc(name))).join('')+'</div>':'')+'</div>'
}
function contextSettings(){
 const c=contextPrefs
 show('context','Smart Home layout',row('context:toggle','Smart Home layout',c.enabled?'On ✓':'Off')+
  '<p class="explain">Show a time-based panel above your widgets. Your grid, favorites and pins stay in place. Times follow the device clock every day.</p>'+
  row('context:times','Start times','Edit')+
  periods.map((name,i)=>row('periodPick:'+i,contextTime(c.times[i])+' · '+name,c.picks[i].length+(c.picks[i].length===1?' app':' apps'))).join('')+
  '<p class="explain">Pick up to three apps per period. Empty spots use pinned apps, optional suggestions and favorites, in that order.</p>'+
  row('context:learn','Learn by time',c.learn?(contextLearning()?'On ✓':'Paused'):'Off')+
  '<p class="explain">Only successful app launches in KRNL count. Scores stay on this device, separated by period and weekday or weekend. No launch log or usage access. Incognito hides this panel’s apps. Turning off personalized suggestions pauses scoring. Turning off Learn by time clears its scores.</p>'+
  row('context:clear','Clear time scores'))
}
let editingPeriod=0
function paintPeriodApps(){
 const list=$('#periodList')
 if(!list)return
 const q=$('#periodQuery').value.toLowerCase(),picked=contextPrefs.picks[editingPeriod]
 list.innerHTML=[...contextApps()].filter(([,n])=>n.toLowerCase().includes(q)).map(([id,n])=>
  row('periodChoose:'+id,n,picked.includes(id)?'✓':'＋')).join('')||'<p>No matching apps</p>'
}
function periodAction(action){
 const [a,k]=action.split(':'),c=contextPrefs
 if(a==='periodOpen'){
  const id=action.slice('periodOpen:'.length)
  if(c.enabled&&periodSuggestions(new Date()).some(([app])=>id===app))phone.open(id)
  return
 }
 if(a==='periodPick'){
  editingPeriod=Number(k)
  show('periodApps',periods[editingPeriod],'<input id="periodQuery" type="search" placeholder="Find apps"><p>Choose up to three apps</p><div id="periodList"></div>')
  $('#periodQuery').oninput=paintPeriodApps
  return paintPeriodApps()
 }
 if(a==='periodChoose'){
  const id=action.slice('periodChoose:'.length),list=c.picks[editingPeriod]
  if(!contextApps().has(id))return
  if(list.includes(id))list.splice(list.indexOf(id),1)
  else if(list.some(item=>packageOf(item)===packageOf(id)))return notice('This app is already selected')
  else if(list.length<3)list.push(id)
  else return notice('Three apps already selected')
  save();return paintPeriodApps()
 }
 if(k==='settings')return contextSettings()
 if(k==='times')return styleDialog('Start times',periods.map((name,i)=>field('period'+i,name,c.times[i],'time')).join('')+btn('context:apply','Save','primary'))
 if(k==='apply'){
  const times=periods.map((_,i)=>$('#period'+i).value)
  if(!validTimes(times)){$('#dialogTitle').textContent='Use four times in increasing order';return}
  c.times=times;modal.close()
 }
 if(k==='toggle')c.enabled=!c.enabled
 if(k==='learn'){c.learn=!c.learn;if(!c.learn&&!clearPeriods())notice('Unable to clear stored scores')}
 if(k==='clear')notice(clearPeriods()?'Time scores cleared':'Unable to clear stored scores')
 save();contextSettings()
}
