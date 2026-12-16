'use strict'
const device=window.TerminalDevice
const examples={
 'notifications':'Open active notifications or set up the center','macros':'Create or edit multi-step actions','next event':'Show the next item in Agenda','next':'Skip to the next track',
 'alarm 7:30':'Request an alarm · 24-hour or am/pm','timer 15m':'Start a timer · s, m or h',
 'note buy coffee':'Append to Notes','remind 6pm laundry':'Schedule a local notification',
 'reminders':'View or cancel reminders','brightness 40':'Set manual display brightness · 1–100%',
 'volume 70':'Set media volume · 0–100%','define entropy':'Confirm a web dictionary search',
 'weather tomorrow':'Forecast for your weather location','battery':'Charge, temperature and health',
 'sys':'Memory, storage, network and uptime','help alarm':'Filter this guide',
 'flashlight on':'Torch · on, off, toggle or status','volume up':'Raise media volume',
 '(8 + 2) * 3':'Calculator','10 km to mi':'Convert distances','72 f to c':'Convert temperature',
 'search train times':'Search the web','call 5551234':'Open the dialer','sms 5551234':'Compose a message',
 'alias w weather':'Save a command alias','unalias w':'Remove an alias'
}
function guide(filter=''){
 show('guide','Command guide','<input type="search" id="guideFilter" placeholder="Find a command" autocomplete="off"><p>Tap an example to edit it before running.</p><div id="guideRows"></div>')
 const input=$('#guideFilter')
 const entries=new Map(Object.entries(examples))
 for(const name of Object.keys(cmds))if(!entries.has(name))entries.set(name,commandLabel(name))
 for(const [name,target] of state.aliases)entries.set(name,'Alias · '+target)
 if(canSpace)for(const [name] of privateActions)entries.set(name,'Private Space · Android authentication')
 const choices=[...entries]
 input.value=filter
 input.oninput=()=>{
  const q=input.value.trim().toLowerCase()
  $('#guideRows').innerHTML=choices.map(([name,detail],i)=>(name+' '+detail).toLowerCase().includes(q)?row('example:'+i,name,detail):'').join('')||'<p>No matches</p>'
 }
 input.oninput()
 $('#guideRows').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  e.stopPropagation()
  const text=choices[Number(b.dataset.action.split(':')[1])][0]
  command();$('#query').value=text;answers()
 }
}
function clockMinutes(raw){
 const match=raw.match(/^(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?$/i)
 if(!match)return null
 const hour=Number(match[1]),suffix=match[3]?.toLowerCase()
 if(suffix?(hour<1||hour>12):hour>23)return null
 return (suffix?hour%12+(suffix==='pm'?12:0):hour)*60+Number(match[2]||0)
}
function reminderTime(minutes,now=new Date()){
 const when=new Date(now)
 when.setHours(Math.floor(minutes/60),minutes%60,0,0)
 if(when<=now)when.setDate(when.getDate()+1)
 return when
}
function parseTerminal(raw){
 const match=raw.match(/^(alarm|timer|note|remind|brightness|volume|define|help)\s+(.+)$/i)
 if(!match)return
 const kind=match[1].toLowerCase(),arg=match[2].trim()
 if(kind==='volume'&&/^(up|down)$/i.test(arg))return
 const invalid=hint=>({error:'Try '+hint})
 switch(kind){
  case 'note':return {kind,arg,label:'Append to Notes'}
  case 'help':return {kind,arg,label:'Search command guide'}
  case 'define':return state.offline?{error:'Dictionary lookup requires online mode'}:{kind,arg,label:'Search the web for a definition',confirm:'Your search app will receive “define '+arg+'”.',button:'Search'}
  case 'timer':{
   const m=arg.match(/^(\d{1,5})\s*(s|m|h)$/i)
   const value=m&&Number(m[1])*({s:1,m:60,h:3600})[m[2].toLowerCase()]
   if(!value||value>86400)return invalid('timer 15m · 1 second to 24 hours')
   return clockRequest(kind,value,arg)
  }
  case 'alarm':{
   const value=clockMinutes(arg)
   if(value===null)return invalid('alarm 7:30 or alarm 7pm')
   return clockRequest(kind,value,pad(Math.floor(value/60))+':'+pad(value%60))
  }
  case 'remind':{
   const m=arg.match(/^(\d{1,2}(?::\d{2})?(?:\s*(?:am|pm))?)\s+(.+)$/i)
   const minutes=m?clockMinutes(m[1]):null
   if(minutes===null)return invalid('remind 6pm laundry')
   const when=reminderTime(minutes)
   return {kind,arg:m[2],value:when.getTime(),label:'Remind · '+when.toLocaleString(),confirm:m[2]+' · Saved locally until delivery. Allow notifications for reminders. Android may delay delivery.',button:'Schedule'}
  }
  case 'volume':case 'brightness':{
   const m=arg.match(/^(\d{1,3})%?$/)
   if(!m||+m[1]>100||(+m[1]===0&&kind==='brightness'))return invalid(kind+' 40')
   const value=+m[1],label=(kind==='volume'?'Media volume':'Screen brightness')+' · '+value+'%'
   return {kind,value,label}
  }
 }
}
function clockRequest(kind,value,display){
 return {kind,value,label:(kind==='alarm'?'Set alarm · ':'Start timer · ')+display}
}
function terminalAnswer(raw){
 const request=parseTerminal(raw)
 if(!request)return ''
 return request.error?'<p class="explain">'+esc(request.error)+'</p>':row('execute',request.label,'↵')
}
function executeTerminal(confirmed=false,formRequest=null){
 const request=confirmed?modal.terminalRequest:formRequest||parseTerminal($('#query')?.value.trim()||'')
 if(!request||request.error)return
 const {kind,arg,value,label}=request
 if(kind==='define'&&state.offline)return
 if(kind==='alarm'||kind==='timer'){
  const zero=device?.zeroHandles(kind==='timer')
  request.zero=zero
  if(!zero){
   request.confirm='ZeroHour does not offer this action on this device. Send the request to a compatible Android clock?'
   request.button='Use Android clock'
  }
 }
 if(kind==='brightness'&&!device?.canWrite()){
  request.confirm='Allow KRNL to modify system settings in Android, then try again. Adaptive brightness must be off.'
  request.button='Open settings'
 }
 if(request.confirm&&!confirmed){
  modal.innerHTML='<h2 id="dialogTitle">'+esc(label)+'</h2><p class="explain">'+esc(request.confirm)+'</p><div class="dialogButtons">'+btn('dismiss','Cancel')+btn('executeConfirmed',request.button,'primary')+'</div>'
  modal.terminalRequest=request
  modal.onclose=()=>{
   modal.terminalRequest=null
   modal.onclose=null
   if(!modal.open&&modal.querySelector('[data-action="executeConfirmed"]'))modal.replaceChildren()
  }
  return modal.showModal()
 }
 if(confirmed&&!modal.open)return
 if(modal.open)modal.close()
 modal.replaceChildren()
 goHome()
 if(kind==='help')return guide(arg)
 if(kind==='note'){
  state.note=state.note?state.note+'\n'+arg:arg
  save();return notice('Added to Notes')
 }
 if(kind==='define')return phone.external?.('search','define '+arg)
 if(!device)return notice('Open KRNL on Android')
 if(kind==='remind'){
  if(value<=Date.now())return notice('Reminder time passed. Try again.')
  return device.remind(value,arg)
 }
 if(kind==='alarm'||kind==='timer')return device.clock(kind==='timer',value,request.zero)
 device[kind](value)
}
function reminderList(){
 const rows=JSON.parse(device?.reminders()||'[]').sort((a,b)=>a[0]-b[0])
 show('reminders','Reminders',row('menu:remind','New reminder','＋')+ (rows.map(([when,text,id])=>row('cancelReminder:'+id,text,new Date(when).toLocaleString()+' · Cancel')).join('')||'<p>No pending reminders</p>'))
}
function nextEvent(){
 if(agendaIssue||!agenda)return sources()
 if(!agenda.length)return notice('No upcoming events in Agenda')
 const [title,n,all]=agenda[0]
 modal.innerHTML='<h2 id="dialogTitle"><span id="searchEvent">'+esc(title||'Event')+'</span></h2><p>'+esc(eventTime(n,all))+'</p>'+btn('dismiss','Close','cancel')
 modal.showModal()
}
function tomorrow(){
 const entry=cache.weather
 if(!entry)return sources()
 const v=entry.data,day=v.daily,i=forecastDay(new Date(),v)+1
 const low=day.temperature_2m_min[i],high=day.temperature_2m_max[i]
 if(!day.time?.[i]||day.time[i]<=Date.now()/1000||day.time[i]>Date.now()/1000+90000||!Number.isFinite(low)||!Number.isFinite(high)){
  if(!state.offline)fetchFeed('weather')
  return notice(state.offline?'No cached forecast for tomorrow':'Forecast unavailable. Check weather settings.')
 }
 const temp=n=>Math.round(state.f?n*1.8+32:n)+'°'+(state.f?'F':'C')
 const code=day.weather_code?.[i]
 show('tomorrow','Tomorrow','<h2>'+esc(v.city)+'</h2><p>'+esc(Number.isFinite(code)?conditions(code):'Forecast')+'</p>'+
  row('tile:weather','Low / High',temp(low)+' / '+temp(high))+
  '<p class="explain">'+(state.offline?'Offline · ':'')+'Updated '+esc(new Date(entry.time).toLocaleString())+'</p>'+row('feeds','Weather settings'))
}
function conditions(w){
 return w===0?'Clear':w<4?'Cloudy':w<50?'Fog':w<70?'Rain':w<80?'Snow':w<85?'Showers':w<90?'Snow':'Storm'
}
function diagnostics(){
 readStatus()
 const s=statusData
 const info=(key,value)=>'<div class="row"><span>'+esc(key)+'</span><b>'+esc(value??'—')+'</b></div>'
 show('diagnostics','Battery',info('Level',phone.battery()+'%')+info('Charging',s.charge==null?'—':s.charge?'Yes':'No')+
  info('Source',({0:'Unplugged',1:'AC',2:'USB',4:'Wireless',8:'Dock'})[s.plug])+
  info('Temperature',Number.isFinite(s.temp)?(state.f?(s.temp*1.8+32).toFixed(1)+'°F':s.temp+'°C'):'—')+
  info('Voltage',s.mv>0?(s.mv/1000).toFixed(2)+' V':'—')+
  info('Technology',s.chemistry)+info('Health',({2:'Good',3:'Overheating',4:'Dead',5:'Overvoltage',6:'Failure',7:'Cold'})[s.health])+
  row('open:power','Battery saver',s.saver?'On':'Off')+row('diagnostics','Refresh','↻'))
}
