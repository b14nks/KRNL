'use strict'
const $=s=>document.querySelector(s), main=$('main'), sheet=$('aside')
const phone=window.Phone||{battery:()=>83,open:()=>notice('Android only'),fetch:()=>{}}
const panels={agenda:'Agenda',month:'Calendar',note:'Notes',weather:'Weather',rss:'Headlines',count:'Countdown',world:'World clock',custom:'Custom JSON',focus:'Focus timer',battery:'Battery'}
const state=JSON.parse(localStorage.krnl||'null')||{
 pages:[{name:'Today',tiles:['month','agenda']},{name:'Desk',tiles:['note','focus']}],
 fav:[],interval:0,theme:'Paper',zone:'Europe/London',minutes:25
}
let apps=[],agenda=null,index=-1,screen='',last=Date.now(),wake=false,paused=false,toast,cache=JSON.parse(localStorage.cache||'{}')
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
const btn=(a,t,c='')=>'<button class="'+c+'" data-action="'+esc(a)+'">'+t+'</button>'
const row=(a,t,r='›')=>btn(a,'<span>'+esc(t)+'</span><b>'+esc(r)+'</b>','row')
const field=(id,label,value='',type='text')=>'<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'"></label>'
const select=(id,label,map,v)=>'<label>'+label+'<select id="'+id+'">'+Object.entries(map).map(([k,t])=>'<option value="'+k+'" '+(v==k?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
const date=(d,o)=>d.toLocaleDateString('en-US',o)
const pad=n=>String(n).padStart(2,'0')
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes())
const range=(a,b,t=hm(new Date))=>!a||!b||a===b||(a<b?t>=a&&t<b:t>=a||t<b)
const active=p=>!p.off&&range(p.from,p.to)&&(!p.week||![0,6].includes(new Date().getDay()))
const save=()=>{localStorage.krnl=JSON.stringify(state);render()}
function notice(t){clearTimeout(toast);$('output').textContent=t;$('output').hidden=false;toast=setTimeout(()=>$('output').hidden=true,2600)}
function receiveApps(a){apps=a.sort((a,b)=>a[1].localeCompare(b[1]));render();if(screen==='apps')filterApps()}
let calendars=[],calendarSource='all',agendaIssue=''
const proton={active:!!phone.protonEnabled?.(),rows:[],job:0,worker:null,timer:0,attempt:0,last:0,error:'',replace:false}
function protonLabel(){
 if(proton.job)return 'Checking…'
 if(proton.error)return 'Check link'
 return proton.active?'Connected':'Set up'
}
function protonDisplay(){
 if(!proton.active)return
 calendarSource='proton';calendars=[]
 const now=Date.now()
 agenda=proton.rows.filter(r=>r[3]>now).slice(0,20)
 agendaIssue=proton.last?'':proton.error?'Check Proton link':'Loading Proton…'
}
function protonChanged(){
 protonDisplay()
 render()
 if(screen==='feeds'){
  if(!modal.open)sources()
  else if($('#protonDialog')&&!$('#protonLink'))protonDialog()
 }
 if(screen==='protonEvents')protonEvents()
}
function protonDialog(replace=false){
 const editing=!proton.job&&(!proton.active||replace)
 let html='<h2 id="dialogTitle">Proton Calendar</h2><div id="protonDialog">'
 if(proton.error)html+='<p role="alert" class="explain">'+esc(proton.error)+'</p>'
 if(proton.job)html+='<p class="explain">Checking the calendar…</p>'+row('protonCancel','Cancel refresh','×')
 else if(editing){
  html+='<p class="explain">Paste the ICS link from Proton Calendar → Settings → Calendars → Share with anyone. Use Full view to show event names.</p>'+
   '<label>Private ICS link<input type="password" id="protonLink" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="8192" placeholder="https://calendar.proton.me/…"></label>'+
   '<p class="explain">Anyone with the link can read the shared details. KRNL encrypts the link on this device. Connecting replaces the Android calendar view in Agenda.</p>'+
   '<div class="dialogButtons">'+btn('protonConnect',replace?'Check and replace':'Connect calendar','primary')+'</div>'
 }else{
  html+='<p class="explain">Read-only · Next seven days<br>'+ (proton.last?'Last synced '+esc(new Date(proton.last).toLocaleString()):'Waiting for first sync')+'</p>'+
   row('protonRefresh','Refresh now','↻')+row('protonReplace','Replace link')+row('protonConfirm','Disconnect')
 }
 modal.innerHTML=html+'</div>'+btn('dismiss',editing?'Cancel':'Done','cancel')
 if(!modal.open)modal.showModal()
}
function protonEvents(){
 show('protonEvents','Proton Calendar','<p class="explain">'+esc(proton.error||'Next seven days')+'</p><article>'+tile('agenda',new Date)+'</article>'+row('protonSettings','Manage subscription'))
}
function stopProton(){
 clearTimeout(proton.timer)
 proton.worker?.terminate();proton.worker=null
 if(proton.job)phone.protonFinish?.(proton.job,false)
 proton.job=0
}
function syncProton(link=''){
 if(proton.job||(!link&&!proton.active))return
 proton.replace=!!link;proton.error='';proton.attempt=Date.now()
 if(!phone.protonFetch)return notice('Open KRNL on Android')
 proton.job=phone.protonFetch(link)
 const id=proton.job
 proton.timer=setTimeout(()=>protonResult(id,'network'),35000)
 protonChanged()
}
function protonResult(id,status){
 if(!id||id!==proton.job)return
 if(status==='ready'){
  try{
   const worker=proton.worker=agendaWorker()
   worker.onerror=e=>{e.preventDefault();protonResult(id,'format')}
   worker.onmessage=e=>{
    if(id!==proton.job)return
    if(!Array.isArray(e.data))return protonResult(id,'format')
    if(!phone.protonFinish(id,true))return protonResult(id,'key')
    proton.job=0;stopProton()
    proton.rows=e.data;proton.active=true;proton.last=Date.now()
    protonChanged();notice('Proton Calendar updated')
   }
   clearTimeout(proton.timer)
   proton.timer=setTimeout(()=>protonResult(id,'format'),8000)
   worker.postMessage({text:phone.protonBody(id),now:Date.now()})
   return
  }catch{status='format'}
 }
 stopProton()
 if(!proton.replace&&['expired','key'].includes(status)){proton.last=0;proton.rows=[]}
 const messages={invalid:'Use the HTTPS or webcal ICS sharing link from Proton Calendar.',key:'Link unavailable. Reconnect this calendar.',format:'Could not read this calendar. Check the ICS link.',expired:'Proton rejected this link. Replace it or disconnect.',size:'Calendar exceeds the 5 MB limit.',network:'Could not reach Proton. Try again later.'}
 proton.error=messages[status]||messages.network
 if(proton.active&&proton.replace)proton.error+=' Your previous subscription is unchanged.'
 else if(proton.last)proton.error+=' Showing the last successful sync.'
 protonChanged();notice('Proton sync failed')
}
function checkProton(){
 if(!proton.active||document.hidden||sleeping())return
 protonDisplay()
 if(Date.now()-proton.attempt>=1800000)syncProton()
}

function calendarName(){
 if(proton.active)return 'Proton selected'
 if(agenda===null)return 'Allow access'
 if(calendarSource==='all')return 'All visible'
 return calendars.find(c=>c[0]===calendarSource)?.[1]||'Unavailable'
}
function receiveAgenda(a,list=[],selected='all',issue=''){
 if(proton.active)return
 agenda=a;calendars=list;calendarSource=selected;agendaIssue=issue
 render()
 if(screen==='feeds'){
  if(a===null&&modal.querySelector('.calendarList')){modal.close();modal.replaceChildren()}
  if(!modal.open)sources()
  else if(modal.querySelector('.calendarList'))editSource('calendar')
 }
}
const feeds=['weather','rss','custom']
let pending={}
let weatherError='',retryWeather=0
function update(force=false){
 if(sleeping())return
 for(const k of feeds){
  if(k==='weather'&&!force&&Date.now()<retryWeather)continue
  if(state[k]&&!pending[k]&&(force||!cache[k]||Date.now()-cache[k].time>1800000)){
   pending[k]=true;phone.fetch(k,state[k])
  }
 }
}
function receiveData(k,source,data){
 pending[k]=false
 if(state[k]!==source){update();return}
 if(k==='weather'){
  weatherError=data?.error||(!data?'Weather request failed. Check network.':'')
  retryWeather=weatherError?Date.now()+300000:0
  if(weatherError)data=null
 }
 if(data)cache[k]={time:Date.now(),data}
 else{if(cache[k])cache[k].failed=true;notice(k==='weather'?weatherError:panels[k]+' unavailable')}
 try{localStorage.cache=JSON.stringify(cache)}catch{notice('Feed too large to cache')}
 render()
 if(k==='weather'&&screen==='feeds'&&!modal.open)sources()
}
function sleeping(){return !wake&&state.sleep&&state.until&&range(state.sleep,state.until)}
function tile(k,d){
 const big=t=>'<strong>'+esc(t)+'</strong>',sub=t=>'<small>'+esc(t)+'</small>'
 const item=(a,b)=>'<div class="item"><b>'+esc(a)+'</b>'+esc(b)+'</div>'
 const c=cache[k],v=c?.data
 if(k==='weather'&&!v&&weatherError)return sub(weatherError)
 if(feeds.includes(k)&&!v)return sub(state[k]?'Waiting for data · Tap to edit':'Connect '+panels[k].toLowerCase()+' ↗')
 const stamp=c?sub((c.failed?'Cached '+new Date(c.time).toLocaleDateString()+' · ':'')+hm(new Date(c.time))+(k==='weather'?' · Open-Meteo':'')):''
 switch(k){
 case 'agenda':return agendaIssue?big(agendaIssue)+sub('Choose a calendar ↗'):agenda===null?big('Connect calendar')+sub('Show the next seven days ↗'):agenda.map(([t,n,all])=>{
 let x=new Date(n);return item(date(x,{weekday:'short',timeZone:all?'UTC':undefined})+' '+(all?'All day':hm(x)),t)
 }).join('')||big('No upcoming events')
 case 'note':return '<div class="note">'+esc(state.note||'Tap to write a note…')+'</div>'
 case 'focus':{let n=state.end?Math.max(0,Math.ceil((state.end-Date.now())/1000)):state.minutes*60;return big(pad(Math.floor(n/60))+':'+pad(n%60))+sub(state.end?n?'Reset timer':'Session complete':'Start session →')}
 case 'world':return big(d.toLocaleTimeString('en-GB',{timeZone:state.zone,hour:'2-digit',minute:'2-digit'}))+sub(state.zone)
 case 'count':return state.target?big(Math.ceil((Date.parse(state.target)-Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))/86400000)+' days')+sub(state.event):big('Choose a date')
 case 'month':{let y=d.getFullYear(),m=d.getMonth();return '<div class="month">'+[...'SMTWTFS',...Array(new Date(y,m,1).getDay()).fill(''),...Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>i+1)].map(n=>'<i class="'+(n===d.getDate()?'today':'')+'">'+n+'</i>').join('')+'</div>'}
 case 'battery':{let p=phone.battery();return big(p+'%')+'<div class="meter"><div style="width:'+p+'%"></div></div>'}
 case 'rss':return v.map((s,i)=>item(pad(i+1),s)).join('')+stamp
 case 'custom':return big(v.title||'')+sub(v.message??v.value??JSON.stringify(v).slice(0,400))+stamp
 case 'weather':{const day=forecastDay(d,v);let temp=n=>Math.round(state.f?n*1.8+32:n)+'°',w=v.current.weather_code
 return big(temp(v.current.temperature_2m)+(state.f?'F':'C')+' · '+v.city)+sub((w===0?'Clear':w<4?'Cloudy':w<50?'Fog':w<70?'Rain':w<80?'Snow':w<85?'Showers':w<90?'Snow':'Storm')+' · '+temp(v.daily.temperature_2m_min[day])+' / '+temp(v.daily.temperature_2m_max[day]))+stamp}
 }
}
if(!Object.prototype.hasOwnProperty.call(scenes,state.scene)||state.scene==='NONE')state.scene='MOUNTAINS'
function forecastDay(d,data){
 const times=data?.daily?.time
 if(!Array.isArray(times))return 0
 let i=0
 while(i+1<times.length&&times[i+1]<=d.getTime()/1000)i++
 return i
}
function skyAt(d,data){
 const now=Math.floor(d.getTime()/60000)*60
 const day=data?.daily,i=forecastDay(d,data)
 const start=day?.time?.[i],rise=day?.sunrise?.[i],set=day?.sunset?.[i]
 const arc=(night,a,b)=>({night,phase:Math.max(0,Math.min(1,(now-a)/(b-a)))})
 if(Number.isFinite(start)&&now>=start&&now<start+90000&&Number.isFinite(rise)&&Number.isFinite(set)){
  if(rise===set&&(data.current?.is_day===0||data.current?.is_day===1)){
   return arc(data.current.is_day===0,start,start+86400)
  }
  if(rise<set){
   if(now<rise){
    const prev=day.sunset[i-1]
    return arc(true,Number.isFinite(prev)&&prev<rise?prev:set-86400,rise)
   }
   if(now<set)return arc(false,rise,set)
   const next=day.sunrise[i+1]
   return arc(true,set,Number.isFinite(next)&&next>set?next:rise+86400)
  }
 }
 // Offline without a forecast, use a 6 AM to 6 PM local day.
 const minutes=d.getHours()*60+d.getMinutes()
 return {night:minutes<360||minutes>=1080,phase:((minutes+360)%720)/720}
}
const widgets={media:'Media player',weather:'Weather',calendar:'Calendar',power:'Battery',system:'System status',agenda:'Agenda',note:'Notes',world:'World clock',count:'Countdown',rss:'Headlines',focus:'Focus timer',custom:'Custom JSON'}
state.widgets??=['media','weather','calendar','agenda','power','system']
// Upgrade the old two-page layout while retaining unrelated pages and stored task text.
function upgradeLayout(layout){
 const keep=k=>k!=='tasks'&&k!=='progress'
 layout.widgets=layout.widgets.filter(keep)
 if(layout.widgets.includes('calendar')&&layout.widgets.includes('agenda')){
  layout.widgets=layout.widgets.filter(k=>k!=='agenda')
  layout.widgets.splice(layout.widgets.indexOf('calendar')+1,0,'agenda')
 }
 const today=layout.pages.find(p=>p.tiles.join(',')==='month,tasks')
 const overview=layout.pages.find(p=>p.tiles.join(',')==='agenda,progress')
 if(today&&overview){
  today.tiles=['month','agenda']
  layout.pages.splice(layout.pages.indexOf(overview),1)
 }
 for(const page of layout.pages)page.tiles=page.tiles.filter(keep)
 layout.pages=layout.pages.filter(p=>p.tiles.length)
 if(!layout.pages.length)layout.pages.push({name:'Today',tiles:['month','agenda']})
}
upgradeLayout(state)
let statusData={}
function readStatus(){
 statusData=JSON.parse(phone.status?.()||'{}')
}
function homePage(){index=-1;goHome();main.scrollTop=0}
const zero={clock:false,alarm:false,hasClock:false,hasAlarm:false}
function zeroState(hasClock,hasAlarm,clock,alarm){
 Object.assign(zero,{clock,alarm,hasClock,hasAlarm})
 if(screen==='zero')zeroSettings()
 render()
}
function zeroSettings(){
 const available=zero.hasClock||zero.hasAlarm
 let content='<p class="explain">Enable each widget here after switching to ZeroHour 2.1. Approve Android’s widget prompt if shown. Tap a widget on Home to open ZeroHour.</p>'
 if(zero.hasClock)content+=row('zeroWidget:clock','Clock',zero.clock?'On ✓':'Off')
 if(zero.hasAlarm)content+=row('zeroWidget:alarm','Next alarm',zero.alarm?'On ✓':'Off')
 if(available)content+=row('open:zeroApp','Open Zero Hour','↗')
 if(!zero.hasClock||!zero.hasAlarm)content+='<p class="explain">Install ZeroHour 2.1 or newer, then return here and enable your widgets. The previous app cannot supply these widgets.</p>'+row('open:zeroDownload','Get Zero Hour','GitHub ↗')
 if(zero.clock||zero.alarm)content+=row('page:-1','View Home','→')
 show('zero','Zero Hour',content)
}
function customize(){
 show('widgets','Home widgets',row('zero','Zero Hour',zero.clock&&zero.alarm?'Clock + alarm':zero.clock?'Clock':zero.alarm?'Next alarm':'Set up')+'<p>Choose widgets in display order. Turn one off and back on to move it to the end.</p>'+[...state.widgets,...Object.keys(widgets).filter(k=>!state.widgets.includes(k))].map(k=>row('widget:'+k,widgets[k],state.widgets.includes(k)?'✓':'＋')).join('')+row('defaults','Restore defaults'))
}
const gb=n=>n==null?'—':(n/1073741824).toFixed(1)+' GB'
const pct=(x,y)=>y?Math.round(100*x/y):0
function systemInfo(){
 readStatus()
 const s=statusData
 show('system','System status',row('open:network',s.network||'Network',s.online?'Internet connected':'No verified internet')+
 row('open:storage','Storage free',gb(s.space)+' / '+gb(s.disk))+
 row('open:system','RAM available',gb(s.free)+' / '+gb(s.ram))+
 row('open:power','Battery saver',s.saver?'On':'Off')+
 row('open:system','Android',s.version||'—')+
 row('system','Uptime',s.uptime==null?'—':Math.floor(s.uptime/60)+'h '+s.uptime%60+'m')+
 row('system','Refresh','↻'))
}
let playback={mode:'off'},lastPage=-1
const isEva=()=>state.theme==='EVA-UI'
function pulse(el){
 if(el&&isEva()&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.classList.add('stateFlash')
}
function receiveMedia(value){
 const old=playback
 playback=document.hidden?{mode:'off'}:value
 const changed=old.mode==='session'&&playback.mode==='session'&&old.state!==playback.state
 const player=main.querySelector('.player')
 if(player)player.outerHTML=transport()
 if(screen==='media'){
  const position=sheet.scrollTop
  mediaPanel(false)
  sheet.scrollTop=position
 }
 if(changed)pulse(document.querySelector((screen==='media'?'aside':'main')+' .statePlate'))
}
function transport(full=false){
 const m=playback,live=m.mode==='session',playing=m.state==='Playing'
 const label=live?m.state:'Media'
 const fallback={off:'Set up Now Playing',waiting:'Waiting for access',idle:'Nothing playing',unsupported:'Music apps'}
 const icon=(key,title,path)=>'<button '+(m[key]?'':'disabled ')+'aria-label="'+title+'" data-action="media:'+key+'"><svg viewBox="0 0 24 24"><path fill="currentColor" d="'+path+'"/></svg></button>'
 const info='<span class="trackCopy"><small class="statePlate">'+esc(label)+'</small><b>'+esc(live?m.title||m.player||'Title unavailable':fallback[m.mode])+'</b>'+(live?'<span class="artist">'+esc(m.artist||m.player)+'</span>':'')+'</span>'
 const controls=live?icon('previous','Previous track','M4 5h3v14H4zM19 5v14L8 12Z')+
 icon('toggle',playing?'Pause':'Play',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z')+
 icon('next','Next track','M17 5h3v14h-3zM5 5v14l11-7Z'):''
 if(full)return '<div class="player fullPlayer">'+controls+'</div>'
 return '<div class="player">'+btn('music','<span class="record">♫</span>'+info,'track')+(controls||btn('music','↗','openMedia'))+'</div>'
}
function receiveArt(id,revision,jpeg){
 if(screen!=='media'||document.hidden||playback.mode!=='session'||playback.id!==id||
    !revision||playback.art!==revision||typeof jpeg!=='string'||jpeg.length>349528||
    !jpeg.startsWith('/9j/')||!/^[A-Za-z0-9+/]+=*$/.test(jpeg))return
 const card=sheet.querySelector('.mediaDetails')
 if(!card||card.querySelector('img'))return
 const image=new Image()
 image.className='albumArt'
 image.alt=''
 image.dataset.key=id+':'+revision
 image.hidden=true
 image.onload=()=>{if(image.isConnected)image.hidden=false}
 image.onerror=()=>image.remove()
 image.src='data:image/jpeg;base64,'+jpeg
 card.prepend(image)
}
function mediaPanel(selected=true){
 readStatus()
 const m=playback,active=m.mode==='session'
 const cover=active&&Number.isInteger(m.art)&&m.art>0
 const previous=cover&&sheet.querySelector('.albumArt')
 const key=m.id+':'+m.art
 const time=ms=>Math.floor(ms/60000)+':'+pad(Math.floor(ms/1000)%60)
 const progress=isEva()&&m.duration>0&&m.position>=0&&m.position<=m.duration?
 '<div class="timeRow">'+time(m.position)+'<div class="segments"><i style="width:'+(100*m.position/m.duration)+'%"></i></div>'+time(m.duration)+'</div>':''
 const empty={off:'Now Playing is off',unsupported:'Now Playing unavailable',waiting:'Waiting for a connection',idle:'Nothing playing'}
 const guide={off:'Enable notification access below to see tracks and playback controls.',unsupported:'Available in the owner profile on Android 10 or newer.',waiting:'Check notification access and return to KRNL.',idle:'Start playback in a supported app with a media notification.'}
 const detail=active?'<small class="statePlate">'+esc(m.state)+'</small><h2>'+esc(m.title||'Title unavailable')+'</h2><div>'+esc(m.artist||'Artist or show unavailable')+'</div><p>'+esc(m.player||'Player unavailable')+'</p>'+progress+transport(true):
 '<h2>'+empty[m.mode]+'</h2><div class="explain">'+guide[m.mode]+'</div>'
 show('media',isEva()?'02 / MEDIA':'Media','<div class="mediaDetails">'+detail+'</div>'+
 '<div class="volume">'+btn('media:down','−')+'<span>Volume · '+pct(statusData.volume,statusData.max)+'%</span>'+btn('media:up','+')+'</div>'+
 row('open:music','Open music app')+row('apps','Choose from all apps')+
 (m.mode==='unsupported'?'':'<p class="explain">Android grants broad notification access, including personal messages. KRNL uses only media session information from this profile, including embedded artwork. It does not save or send notifications or listening history.</p>'+row('open:mediaAccess',m.mode==='off'?'Review notification access':'Manage notification access','↗')))
 if(cover){
  if(previous&&previous.dataset.key===key)sheet.querySelector('.mediaDetails').prepend(previous)
  else phone.mediaArt?.(m.id,m.art)
 }
 if(selected)pulse(sheet.querySelector('header'))
}
function dashboard(d){
 readStatus()
 const s=statusData
 const card=(key,action,title,body)=>btn(action,'<h3>'+title+' <span>↗</span></h3>'+body,'tile w-'+key)
 const meter=n=>'<div class="meter"><div style="width:'+n+'%"></div></div>'
 return '<div class="dashboard">'+state.widgets.map(k=>{
  if(k==='media')return transport()
  if(k==='calendar'){
   let days=''
   for(let i=0;i<7;i++){
    const day=new Date(d.getFullYear(),d.getMonth(),d.getDate()-d.getDay()+i)
    days+='<i class="'+(i===d.getDay()?'today':'')+'">'+day.getDate()+'</i>'
   }
   return card(k,'tile:month',date(d,{month:'long'}),'<div class="week">'+[...'SMTWTFS'].map(c=>'<b>'+c+'</b>').join('')+days+'</div>')
  }
  if(k==='power'){
   const level=phone.battery()
   return card(k,'open:power','Battery','<strong>'+(level<0?'—':level+'%')+'</strong>'+meter(Math.max(0,level))+'<small>'+(s.charge?'Charging':s.saver?'Power saver':'On battery')+'</small>')
  }
  if(k==='system')return card(k,'system','System','<strong>'+esc(s.network||'Details')+'</strong><small>'+gb(s.space)+' free</small><small>RAM · '+pct(s.ram-s.free,s.ram)+'% used</small>')
  if(k==='weather'&&!cache.weather)return card(k,'feeds','Weather','<strong>'+(state.weather?esc(state.weather):'Set city')+'</strong><small>'+(state.weather?esc(weatherError||'Looking up weather…'):'Local forecast +')+'</small>')
  if(k==='agenda'&&!agenda)return card(k,'tile:agenda','Agenda','<b>Connect calendar</b><small>Show upcoming events</small>')
  return card(k,'tile:'+k,widgets[k],tile(k,d))
 }).join('')+'</div>'
}
function refreshWidgets(){
 if(document.hidden||sleeping())return
 if(screen==='media')return
 else if(index===-1&&!screen)render()
}
setInterval(refreshWidgets,10000)
const cmds={zero:'zero',apps:'apps',settings:'settings',theme:'appearance',widgets:'widgets',weather:'tile:weather',calendar:'tile:month',agenda:'tile:agenda',battery:'open:power',system:'system',storage:'open:storage',network:'open:network',note:'tile:note',focus:'tile:focus',timer:'tile:focus',clock:'alarm',world:'tile:world',music:'music',media:'music',play:'media:toggle',next:'media:next',previous:'media:previous',louder:'media:up',quieter:'media:down',news:'tile:rss',feeds:'feeds',refresh:'refresh',playlist:'playlist',sleep:'timing',android:'open:system',home:'page:-1',help:'guide'}
const systemPanels=['wifi','internet','bluetooth','display','volume','sound','dnd','location','airplane','nfc','vpn']
for(const name of systemPanels)cmds[name]='open:'+name
Object.assign(cmds,{'wi-fi':'open:wifi','volume up':'media:up','volume down':'media:down',brightness:'open:display'})
for(const name of ['flashlight','torch']){
 cmds[name]='flash:toggle'
 for(const verb of ['on','off','toggle','status'])cmds[name+' '+verb]='flash:'+verb
}
function commandLabel(name){
 if(cmds[name]?.startsWith('flash:'))return 'Light · '+cmds[name].slice(6)
 if(systemPanels.includes(name)||name==='brightness'||name==='wi-fi')return 'Android controls'
 return 'command'
}
state.aliases=(state.aliases||[]).filter(a=>a[1]!=='tasks')
function calculate(q){
 if(!q||q.length>100)return
 const unit=q.match(/^(-?\d+(?:\.\d+)?)\s*(km|mi|kg|lb|c|f|cm|in)\s+(?:in|to)\s+(km|mi|kg|lb|c|f|cm|in)$/)
 if(unit){
  let [,n,a,b]=unit
  const pair={km:['mi',1/1.609344],mi:['km',1.609344],kg:['lb',1/.45359237],lb:['kg',.45359237],cm:['in',1/2.54],in:['cm',2.54],c:['f',1.8,32],f:['c',5/9,-160/9]}[a]
  if(pair[0]===b)return +(n*pair[1]+(pair[2]||0)).toFixed(5)+' '+b
 }
 if(!/^[\d. ()+*/-]+$/.test(q))return
 const parts=q.match(/\d*\.?\d+|[()+*/-]/g)||[]
 if(parts.join('')!==q.replace(/ /g,''))return
 let i=0
 function atom(){
  let t=parts[i++]
  if(t==='-')return -atom()
  if(t==='('){const x=sum();return parts[i++]===')'?x:NaN}
  return Number(t)
 }
 function product(){
  let x=atom()
  while(['*','/'].includes(parts[i]))x=parts[i++]==='*'?x*atom():x/atom()
  return x
 }
 function sum(){
  let x=product()
  while(['+','-'].includes(parts[i]))x+=parts[i++]==='+'?product():-product()
  return x
 }
 let result=sum()
 if(i===parts.length&&Number.isFinite(result))return String(+result.toPrecision(12))
}
const canSpace=!!phone.supportsSpace?.()
const spacePrefs=state.space??={stealth:true,swipe:true,hold:true,double:false,leave:false,timeout:0}
const privateActions=new Map([['private','open'],['private apps','open'],['private status','status'],['lock','lock']])
const lockTimes={0:'Off',30:'30 seconds',60:'1 minute',300:'5 minutes',900:'15 minutes'}
function sendSpaceConfig(){
 if(canSpace)phone.spaceConfig(spacePrefs.leave,spacePrefs.timeout,state.theme)
}
function privateSettings(){
 const toggle=(key,label)=>row('spaceToggle:'+key,label,spacePrefs[key]?'On ✓':'Off')
 show('privacy','Private Space',!canSpace?'<p class="explain">Private Space requires Android 15 or newer.</p>':
  '<p class="explain">Choose KRNL as your default Home app and set up Private Space in Android security settings. Android handles authentication.</p>'+
  row('space:open','Open private apps','↗')+row('space:status','Check status')+row('space:lock','Lock now')+
  '<p>Visibility</p>'+toggle('stealth','Stealth Mode')+
  '<p class="explain">Stealth Mode hides the All apps entry and command suggestions. Type private, private apps, private status or lock. Private apps stay out of normal search and favorites.</p>'+
  '<p>Gestures</p>'+toggle('swipe','Two-finger swipe up')+toggle('hold','Hold command bar')+toggle('double','Double-tap clock to lock')+
  '<p class="explain">Swipe or hold to open. Double-tap the date instead when Zero Hour replaces the clock.</p>'+
  '<p>Automatic locking</p>'+toggle('leave','Lock when leaving KRNL')+
  row('spaceTime','Idle in KRNL',lockTimes[spacePrefs.timeout])+
  '<p class="explain">Locking stops all private apps. If you launch a private app, KRNL waits until you return to Home before locking. Either option also requests a lock on screen off while KRNL is running. Configure Android’s own automatic lock for protection outside KRNL.</p>'+
  row('open:settings','Default Home app','↗')+row('open:system','Android settings','↗'))
}
function spaceAction(action){
 if(!canSpace)return notice('Requires Android 15 or newer')
 if(screen==='command'){
  $('#query').value=''
  $('#answers').replaceChildren()
 }
 goHome()
 phone.spaceAction(action)
}
function privacyAnswer(q){
 if(!canSpace)return ''
 const result=privateActions.get(q)
 if(result)return row('space:'+result,q,'Private Space')
 if(/^private\s/.test(q))return row('space:open','Open private search','↗')
 return ''
}
sendSpaceConfig()
function command(){
 show('command','Command','<input id="query" maxlength="180" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="App, command or calculation"><div id="answers"></div>')
 const input=$('#query')
 input.oninput=answers;input.focus();answers()
}
function answers(){
 let original=$('#query').value.trim(),q=original.toLowerCase().replace(/\s+/g,' ')
 const privateMatch=privacyAnswer(q)
 if(privateMatch){$('#answers').innerHTML=privateMatch;return}
 const alias=state.aliases.find(a=>a[0]===q)
 if(alias)q=alias[1]
 let html='',res=calculate(q)
 if(res!==undefined)html+='<h2>= '+esc(res)+'</h2>'
 const special=original.match(/^(call|sms|search|alias|unalias) +(.+)/i)
 if(special)html+=row('special',special[1]+' '+special[2],'↗')
 if(q){
  const matches=apps.map(([id,name])=>{
   const n=name.toLowerCase()
   let j=0
   for(let c of n)if(c===q[j])j++
   return [id,name,n===q?0:n.startsWith(q)?1:n.includes(q)?2:j===q.length?3:4]
  }).filter(x=>x[2]<4).sort((a,b)=>a[2]-b[2]).slice(0,8)
  if(Object.prototype.hasOwnProperty.call(cmds,q))html+=row('run:'+q,q,commandLabel(q))
  html+=matches.map(([id,name])=>row('open:'+id,name,'app')).join('')
 }
 if(canSpace&&!spacePrefs.stealth)for(const [name,action] of privateActions)if(name.startsWith(q))html+=row('space:'+action,name,'Private Space')
 html+=Object.keys(cmds).filter(c=>c.startsWith(q)&&c!==q).map(c=>row('run:'+c,c,commandLabel(c))).join('')
 if(q&&!special&&res===undefined)html+=row('web','Search the web','↗')
 $('#answers').innerHTML=html
}
function specialCommand(web){
 const text=$('#query').value.trim()
 const [,verb,arg]=web?['','search',text]:text.match(/^(\w+) +(.+)/)
 const kind=verb.toLowerCase()
 if(kind==='alias'||kind==='unalias'){
  const [name,target]=arg.toLowerCase().split(/\s+/)
  if(!/^[a-z0-9_]+$/.test(name)||kind==='alias'&&!Object.prototype.hasOwnProperty.call(cmds,target))return notice('Try alias w weather')
  state.aliases=state.aliases.filter(a=>a[0]!==name)
  if(kind==='alias')state.aliases.push([name,target])
 }else{
  if(kind!=='search'&&!/^[+0-9 ()-]{3,30}$/.test(arg))return notice('Enter a phone number')
  phone.external?.(kind,arg)
 }
 save();goHome()
}
function render(){
 const d=new Date,p=state.pages[index]||{name:"KRNL"},time=state.twelve?((d.getHours()+11)%12+1)+':'+pad(d.getMinutes()):hm(d)
 if(document.body.dataset.theme!==state.theme){document.body.dataset.theme=state.theme;phone.theme?.(state.theme)}
 main.className=sleeping()?'sleep':index===-1?state.cards?'homepage':'homepage terminal':''
 phone.widgetBar?.(index===-1&&!screen&&!sleeping())
 if(sleeping()){main.innerHTML=btn('wake','<h1>'+digits(time,state.theme)+'</h1>Tap to wake');return}
 main.innerHTML='<header>'+btn('playlist','<em></em> '+esc(p.name)+(index===-1&&isEva()?'<span class="sectionID"> 01 / HOME</span>':''))+btn('settings','Settings ⚙')+'</header>'+
 (index===-1&&zero.clock?'':btn('alarm','<h1>'+digits(time,state.theme)+(state.twelve?'<sup>'+(d.getHours()<12?'AM':'PM')+'</sup>':'')+'</h1>','clock'))+
 '<div class="date">'+date(d,{weekday:'long',month:'long',day:'numeric'})+'<span>'+phone.battery()+'% ▰</span></div>'+
 (state.plain?'':banner(state.scene))+(index===-1?dashboard(d):'<section class="n'+p.tiles.length+(p.tiles.join(',')==='month,agenda'?' calendarAgenda':'')+'">'+p.tiles.map(k=>btn('tile:'+k,'<h3>'+(k==='month'?date(d,{month:'long'}):panels[k])+' <span>↗</span></h3>'+tile(k,d),'tile')) .join('')+'</section>')+
 '<nav>'+btn('prev','‹')+btn('page:-1',index===-1?'◆':'◇')+(state.pages.length>4?'<span>'+(index+2)+' / '+(state.pages.length+1)+'</span>':state.pages.map((_,i)=>btn('page:'+i,i===index?'●':'○')).join(''))+btn('music','Media','mediaTab')+btn('next','›')+'</nav>'+
 '<footer>'+state.fav.map(id=>apps.find(a=>a[0]===id)).filter(Boolean).map(([id,name])=>btn('open:'+id,esc(name))).join('')+btn('apps','All apps ↑','primary')+'</footer>'+(index===-1?btn('command','<b>›_</b> Type a command or app <span>↵</span>','prompt'):'')
 paintSky(main.querySelector('canvas.landscape'),d)
 if(lastPage!==index){lastPage=index;pulse(main.querySelector('header'))}
}
function show(s,title,html){
 phone.widgetBar?.(false);screen=s;sheet.hidden=false;main.inert=true
 sheet.innerHTML='<header>'+btn('back','‹ Back')+'<h2>'+esc(title)+'</h2>'+btn('close','×')+'</header>'+html
 sheet.scrollTop=0
}
function goHome(){if(screen==='media'||screen==='protonEvents')sheet.replaceChildren();if(modal.open)modal.close();sheet.hidden=true;main.inert=false;screen='';last=Date.now();render()}
function goBack(){if(modal.open)return modal.close();if(screen==='zero')return customize();if(screen==='privacy')return settings();if(!screen)return homePage();if(['editor'].includes(screen))playlist();else if(['appearance','feeds','timing','widgets','layoutTransfer'].includes(screen))settings();else goHome()}
// Transfer visual preferences only. No text fields, links, app IDs, or permissions.
function layoutCode(){
 return JSON.stringify({version:1,theme:state.theme,cards:!!state.cards,twelve:!!state.twelve,plain:!!state.plain,scene:state.scene,
  fahrenheit:!!state.f,widgets:state.widgets,pages:state.pages.map(page=>page.tiles)})
}
function layoutTransfer(){
 show('layoutTransfer','KRNL layout','<p class="explain">This code contains your theme, display preferences, widget order and panel choices. Copy it to another KRNL installation, or paste a saved code below. Applying a layout keeps your existing page names and schedules. Additional pages are appended.</p>'+
  '<label>Layout code<textarea id="layoutCode" spellcheck="false" style="height:24vh">'+esc(layoutCode())+'</textarea></label>'+
  row('selectLayout','Select code to copy')+row('applyLayout','Apply pasted layout','✓'))
}
function applyLayout(){
 try{
  const raw=$('#layoutCode').value.trim()
  if(raw.length>32000)throw Error()
  const data=JSON.parse(raw)
  const valid=(value,map)=>typeof value==='string'&&Object.prototype.hasOwnProperty.call(map,value)
  if(data.version!==1||!themes.includes(data.theme)||!Array.isArray(data.widgets)||
    !data.widgets.every(k=>valid(k,widgets)||k==='tasks'||k==='progress')||new Set(data.widgets).size!==data.widgets.length||
    !Array.isArray(data.pages)||!data.pages.length||data.pages.length>100||
    !data.pages.every(a=>Array.isArray(a)&&a.length>0&&a.length<=4&&a.every(k=>valid(k,panels)||k==='tasks'||k==='progress')))throw Error()
  data.pages=data.pages.map(tiles=>({tiles}))
  upgradeLayout(data)
  data.pages.forEach(({tiles},n)=>{
   if(state.pages[n])state.pages[n].tiles=tiles
   else state.pages.push({name:'Page '+(n+1),tiles})
  })
  Object.assign(state,{theme:data.theme,cards:!!data.cards,twelve:!!data.twelve,plain:!!data.plain,scene:Object.keys(scenes).slice(1).includes(data.scene)?data.scene:'MOUNTAINS',f:!!data.fahrenheit,widgets:data.widgets})
  save();sendSpaceConfig();goHome();notice('Layout applied')
 }catch{notice('Invalid KRNL layout code')}
}
function settings(){
 show('settings','Settings',row('open:settings','Default home app','KRNL ↗')+row('widgets','Home widgets',state.widgets.length)+row('appearance','Appearance',state.theme)+(canSpace?row('privacy','Private Space'):'')+row('playlist','Playlist & panels',state.pages.length)+row('timing','Rotation & sleep')+row('feeds','Data sources')+row('apps','Favorite apps',state.fav.length+'/4')+row('refresh','Refresh feeds')+row('layoutTransfer','Transfer layout')+row('open:system','Android settings'))
}
function playlist(){
 show('playlist','Playlist',row('page:-1','Home','◆')+row('widgets','Edit home widgets')+state.pages.map((p,i)=>row('edit:'+i,p.name,p.off?'Off':p.tiles.length+' panels')).join('')+row('addpage','Add page','+')+row('pause',paused?'Resume rotation':'Pause rotation'))
}
let editing
function editor(i){
 editing=i;let p=state.pages[i]||{name:'New page',tiles:['month']}
 show('editor','Edit page',field('name','Page name',p.name)+[0,1,2,3].map(n=>select('slot'+n,'Panel '+(n+1),n?{'':'None',...panels}:panels,p.tiles[n]||'')).join('')+
 select('days','Automatic rotation',{daily:'Every day',week:'Weekdays',off:'Manual only'},p.off?'off':p.week?'week':'daily')+
 field('from','Start',p.from,'time')+field('to','End',p.to,'time')+row('savepage','Save page','✓')+(i>0&&state.pages[i]?row('first','Move to front'):'')+(state.pages.length>1&&state.pages[i]?row('delete','Delete page'):''))
}
function filterApps(){
 const q=$('#search').value.trim().toLowerCase()
 $('#list').innerHTML=apps.filter(a=>a[1].toLowerCase().includes(q)).map(([id,name])=>'<div class="app">'+btn('open:'+id,esc(name))+btn('pin:'+id,state.fav.includes(id)?'★':'☆')+'</div>').join('')||'<p>No matching apps</p>'
}
function editTile(k){
 if(feeds.includes(k)){
 if(!cache[k])return sources()
 return show('detail',panels[k],'<article>'+tile(k,new Date)+'</article>'+row('refresh','Refresh feeds')+row('feeds','Edit sources'))
}
 if(k==='agenda'&&proton.active)return protonEvents()
 if(k==='agenda'&&agendaIssue){sources();return editSource('calendar')}
 if(k==='agenda'||k==='month')return phone.open(k==='agenda'&&!agenda?'permission':'calendar')
 if(k==='battery')return settings()
 show(k,panels[k],({note:'<textarea id="note" placeholder="Write a note">'+esc(state.note)+'</textarea>',count:field('event','Event',state.event)+field('target','Date',state.target,'date'),world:field('zone','Time zone, e.g. Asia/Tokyo',state.zone),focus:field('minutes','Session minutes',state.minutes,'number')})[k]+row('apply',k==='focus'?state.end?'Reset':'Start':'Save','✓'))
}
const modal=$('dialog')
modal.addEventListener('close',()=>modal.classList.remove('gallery'))
modal.addEventListener('close',()=>{if(!modal.open&&$('#protonLink'))modal.replaceChildren()})
const sourceTitles={weather:'Weather city',units:'Temperature',rss:'RSS or Atom',custom:'Custom JSON',calendar:'Agenda calendars'}
const feedLabel=k=>state[k]?'Connected':'Set up'
function sources(){
 show('feeds','Data sources','<p>Weather · Open-Meteo</p>'+
  row('source:weather','City',state.weather||'Set city')+
  (state.weather?'<div class="explain">'+esc(weatherError||cache.weather?.data.city||'Looking up weather…')+'</div>':'')+
  (weatherError?row('retryWeather','Retry weather'):'')+row('source:units','Temperature',state.f?'°F  Fahrenheit':'°C  Celsius')+
  '<p>Feeds</p>'+row('source:rss','RSS or Atom',feedLabel('rss'))+row('source:custom','Custom JSON',feedLabel('custom'))+
  '<p>Agenda</p>'+row('protonSettings','Proton Calendar',protonLabel())+row('source:calendar','Calendar',calendarName())+
  '<p class="explain">Feeds refresh every 30 minutes while active. Add a widget in Home widgets or a panel in Playlist to display it.</p>')
}
function editSource(k){
 if(k==='calendar'&&proton.active)return protonDialog()
 let body=''
 if(k==='units'){
  body='<div class="unitOptions">'+['Celsius','Fahrenheit'].map((name,i)=>{
   const chosen=Boolean(state.f)===Boolean(i)
   return '<button data-action="unit:'+i+'" aria-pressed="'+chosen+'"><strong>°'+name[0]+'</strong><span>'+name+'</span><b>'+(chosen?'✓':'○')+'</b></button>'
  }).join('')+'</div>'
 }else if(k==='calendar'){
  body='<p class="explain">Choose which events appear in Agenda for the next seven days. Only calendars visible in this Android profile are available.</p>'+
   (agenda===null?row('calendarAccess','Continue to Android','→'):
    '<div class="calendarList">'+(agendaIssue?'<p class="explain">'+esc(agendaIssue)+'</p>':'')+
    row('selectCalendar:all','All visible calendars',calendarSource==='all'?'✓':'○')+
    calendars.map(([id,name])=>row('selectCalendar:'+id,name||'Calendar '+id,id===calendarSource?'✓':'○')).join('')+
    row('refreshCalendars','Refresh from Android','↻')+
    '<p class="explain">For a direct ICS subscription, use Proton Calendar under Data sources.</p>'+
    row('calendarManage','Manage app permissions','↗')+'</div>')
 }else{
  const city=k==='weather'
  const hint=city?'Try Boston MA, Boston, MA or a ZIP code. Enter latitude, longitude (42.36, -71.06) to skip city lookup. Open-Meteo receives the location. No GPS required.':k==='rss'?'Use a public HTTPS link to an RSS or Atom feed.':'Use a public HTTPS link to a JSON object with title and message fields.'
  body='<p class="explain">'+hint+'</p>'+field('sourceInput',city?'City name':'Feed URL',state[k],city?'text':'url')+
   '<div id="invalid" role="alert"></div><div class="dialogButtons">'+(state[k]?btn('disconnect:'+k,city?'Clear city':'Disconnect'):'')+btn('sourceSave:'+k,'Save','primary')+'</div>'
 }
 modal.innerHTML='<h2 id="dialogTitle">'+sourceTitles[k]+'</h2>'+body+btn('dismiss','Cancel','cancel')
 if(!modal.open)modal.showModal()
 $('#sourceInput')?.focus()
}
function commitSource(k,value){
 if(value&&k!=='weather'){
  try{
   const url=new URL(value)
   if(url.protocol!=='https:'||url.username||url.password)throw Error()
   value=url.href
  }catch{return $('#invalid').textContent='Enter an HTTPS URL without a username or password.'}
 }
 if(value!==state[k]){
  if(k==='weather'){weatherError='';retryWeather=0}
  state[k]=value;delete cache[k]
  localStorage.cache=JSON.stringify(cache)
  save();update()
 }
 modal.close();sources()
}
let look
function appearance(reset=false){
 if(reset||!look)look={theme:state.theme,scene:state.plain?'NONE':state.scene}
 const {theme,scene}=look
 show('appearance','Appearance',
  '<div class="face" data-theme="'+theme+'"><div class="date">KRNL <span>'+theme+'</span></div>'+
  '<div class="readout">'+digits('09:41',theme)+'</div>'+banner(scene)+'</div>'+
  row('colors','Theme',theme+' ›')+row('art','Landscape',scenes[scene]+' ›')+
  '<div class="lookButtons">'+btn('cancelLook','Cancel')+btn('applyLook','Apply','primary')+'</div>'+
  '<p>Home</p>'+row('layout','Home layout',state.cards?'Dashboard':'Terminal')+
  row('format','Clock',state.twelve?'12 hour':'24 hour')+
  '<p class="explain">The sun and moon follow your weather location. Without a forecast, daylight runs from 6 AM to 6 PM on the device clock.</p>')
 paintSky(sheet.querySelector('canvas'),new Date())
}
function gallery(colors){
 modal.classList.add('gallery')
 const entries=colors?themes:Object.keys(scenes)
 modal.innerHTML='<h2 id="dialogTitle">'+(colors?'Theme':'Landscape')+'</h2>'+entries.map((value,i)=>{
  const theme=colors?value:look.theme
  const selected=value===(colors?look.theme:look.scene)
  return '<button class="face lookChoice" aria-pressed="'+selected+'" data-theme="'+theme+'" data-action="'+(colors?'theme:'+i:'scene:'+value)+'">'+
   '<span><b class="swatch">'+(selected?'✓':'●')+'</b> '+(colors?theme:scenes[value])+'</span>'+
   (colors?'<span class="readout">'+digits('09:41',theme)+'</span>':banner(value))+'</button>'
 }).join('')+btn('dismiss','Cancel','cancel')
 modal.showModal()
 const d=new Date()
 modal.querySelectorAll('canvas').forEach(c=>paintSky(c,d))
 modal.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'center'})
}
function move(dir,auto=false){
 if(!auto){index=(index+1+dir+state.pages.length+1)%(state.pages.length+1)-1;main.scrollTop=0;last=Date.now();render();return}
 for(let i=1;i<=state.pages.length;i++){
 let n=(index+dir*i+state.pages.length)%state.pages.length
 if(!auto||active(state.pages[n])){index=n;break}
 }
 last=Date.now();render()
}
function act(action){
 last=Date.now()
 let [a,k]=action.split(':'),i=Number(k),val=id=>$('#'+id).value.trim()
 switch(a){
 case 'privacy':return privateSettings()
 case 'space':return spaceAction(k)
 case 'spaceToggle':{
  const top=sheet.scrollTop
  spacePrefs[k]=!spacePrefs[k];save();sendSpaceConfig();privateSettings();sheet.scrollTop=top;return
 }
 case 'spaceTime':
  modal.innerHTML='<h2 id="dialogTitle">Idle in KRNL</h2>'+Object.entries(lockTimes).map(([s,t])=>row('spaceSeconds:'+s,t,+s===spacePrefs.timeout?'✓':'')).join('')+btn('dismiss','Cancel','cancel')
  return modal.showModal()
 case 'spaceSeconds':{
  const top=sheet.scrollTop
  modal.close();spacePrefs.timeout=i;save();sendSpaceConfig();privateSettings();sheet.scrollTop=top;return
 }
 case 'zero':return zeroSettings()
 case 'zeroWidget':return phone.zeroWidget?.(k)
 case 'source':return editSource(k)
 case 'unit':state.f=i===1;save();modal.close();return sources()
 case 'sourceSave':return commitSource(k,val('sourceInput'))
 case 'disconnect':return commitSource(k,'')
 case 'dismiss':return modal.close()
 case 'protonSettings':sources();return protonDialog()
 case 'protonConnect':{
  const link=val('protonLink')
  if(!link)return notice('Paste a Proton ICS link')
  $('#protonLink').value='';modal.replaceChildren()
  syncProton(link);return protonDialog()
 }
 case 'protonReplace':return protonDialog(true)
 case 'protonRefresh':return syncProton()
 case 'protonCancel':stopProton();proton.error='';proton.attempt=0;return protonChanged()
 case 'protonConfirm':
  modal.innerHTML='<h2 id="dialogTitle">Disconnect Proton?</h2><p class="explain">Remove the saved link and events from KRNL and return to Android calendars. To revoke the link itself, delete it in Proton Calendar.</p>'+row('protonRemove','Disconnect','×')+btn('protonSettings','Cancel','cancel')
  return
 case 'protonRemove':
  stopProton()
  Object.assign(proton,{active:false,rows:[],last:0,attempt:0,error:''})
  modal.close();modal.replaceChildren();receiveAgenda(null);phone.protonRemove();return
 case 'selectCalendar':
  modal.close();agenda=[];calendarSource=k;agendaIssue='';render();sources()
  phone.selectCalendar?.(k);return
 case 'refreshCalendars':phone.reloadCalendar?.();return
 case 'calendarAccess':modal.close();return phone.open('permission')
 case 'calendarManage':modal.close();return phone.open('permissions')
 case 'flash':return phone.flashlight?.(k)
 case 'layout':state.cards=!state.cards;save();return appearance()
 case 'command':return command()
 case 'special':return specialCommand(false)
 case 'web':return specialCommand(true)
 case 'guide':return show('guide','Command guide','<p>Type an app name or tap a command. Enter runs the first match.</p><p>System commands</p><div class="explain">Use flashlight or torch to toggle the light. Add on, off, toggle or status. Volume up and volume down change media volume.</div><p>Android controls</p><div class="explain">'+systemPanels.join(' · ')+'</div><p>Examples</p>'+['(8 + 2) * 3','10 km to mi','72 f to c','search train times','call 5551234','sms 5551234','alias w weather','unalias w'].map(s=>row('command',s,'')).join('')+'<p>Aliases</p>'+state.aliases.map(([n,t])=>row('command',n,t)).join(''))
 case 'run':goHome();return act(cmds[k])
 case 'system':return systemInfo()
 case 'music':return mediaPanel()
 case 'media':
  if(k==='up'||k==='down'){
   phone.media?.(k,0);setTimeout(()=>{if(screen==='media')mediaPanel(false)},300);return
  }
  if(playback.mode!=='session'||!playback[k])return notice('No supported media control')
  return phone.media?.(k,playback.id)
 case 'widgets':return customize()
 case 'widget':{
  let y=sheet.scrollTop
  if(state.widgets.includes(k))state.widgets=state.widgets.filter(w=>w!==k)
  else state.widgets.push(k)
  upgradeLayout(state)
  save();customize();sheet.scrollTop=y;return
 }
 case 'defaults':state.widgets=['media','weather','calendar','agenda','power','system'];save();return customize()
 case 'layoutTransfer':return layoutTransfer()
 case 'selectLayout':$('#layoutCode').focus();$('#layoutCode').select();return
 case 'applyLayout':return applyLayout()
 case 'settings':return settings()
 case 'apps':show('apps','All apps','<input id="search" type="search" placeholder="Search apps"><p>Star up to four favorites</p><div id="list"></div>'+(canSpace&&!spacePrefs.stealth?row('space:open','Private Space','↗'):''));$('#search').oninput=filterApps;filterApps();return
 case 'open':phone.open(k);if(screen==='apps'||screen==='command')goHome();return
 case 'pin':if(state.fav.includes(k))state.fav=state.fav.filter(x=>x!==k);else if(state.fav.length<4)state.fav.push(k);else return notice('Four favorites already pinned');save();return filterApps()
 case 'alarm':return clockTap()
 case 'tile':return editTile(k)
 case 'back':return goBack()
 case 'playlist':return playlist()
 case 'appearance':return appearance(true)
 case 'colors':return gallery(true)
 case 'art':return gallery(false)
 case 'theme':look.theme=themes[i];modal.close();return appearance()
 case 'scene':look.scene=k;modal.close();return appearance()
 case 'cancelLook':return settings()
 case 'applyLook':
  state.theme=look.theme;state.plain=look.scene==='NONE'
  if(!state.plain)state.scene=look.scene
  save();sendSpaceConfig();notice('Appearance applied');return appearance(true)
 case 'format':state.twelve=!state.twelve;save();return appearance()
 case 'feeds':return sources()
 case 'timing':return show('timing','Rotation',select('interval','Page duration',{0:'Manual',15:'15 seconds',60:'1 minute',300:'5 minutes',900:'15 minutes',3600:'1 hour'},state.interval)+field('sleep','Sleep from',state.sleep,'time')+field('until','Wake at',state.until,'time')+row('apply','Save schedule','✓')+row('clear','Disable sleep'))
 case 'clear':state.sleep=state.until='';break
 case 'retryWeather':retryWeather=0;if(!pending.weather){pending.weather=true;phone.fetch('weather',state.weather);notice('Retrying weather')}return
 case 'refresh':syncProton();update(true);notice('Requested feed refresh');break
 case 'next':return move(1)
 case 'prev':return move(-1)
 case 'page':index=i;main.scrollTop=0;break
 case 'pause':paused=!paused;break
 case 'edit':return editor(i)
 case 'addpage':return editor(state.pages.length)
 case 'first':state.pages.unshift(...state.pages.splice(editing,1));index=0;break
 case 'delete':state.pages.splice(editing,1);index=0;break
 case 'savepage':state.pages[editing]={name:val('name')||'Page',tiles:[0,1,2,3].map(n=>val('slot'+n)).filter(Boolean),from:val('from'),to:val('to'),week:val('days')==='week',off:val('days')==='off'};index=editing;break
 case 'wake':wake=true;break
 case 'apply':
 if(screen==='timing'){state.interval=+val('interval');state.sleep=val('sleep');state.until=val('until');wake=false}
 if(screen==='note')state.note=val('note')
 if(screen==='count'){state.event=val('event');state.target=val('target')}
 if(screen==='world'){try{new Intl.DateTimeFormat('en',{timeZone:val('zone')})}catch{return notice('Unknown time zone')}state.zone=val('zone')}
 if(screen==='focus'){state.minutes=Math.max(1,Math.min(180,Math.round(+val('minutes'))));state.end=state.end?0:Date.now()+60000*state.minutes}
 break
 }
 save();goHome()
}
document.onclick=e=>{
 if(Date.now()<suppressUntil&&main.contains(e.target))return
 if(canSpace&&zero.clock&&index===-1&&spacePrefs.double&&e.target.closest('.date')){
  if(clockTimer){clearTimeout(clockTimer);clockTimer=null;return spaceAction('lock')}
  clockTimer=setTimeout(()=>clockTimer=null,340);return
 }
 const b=e.target.closest('button');if(b)act(b.dataset.action)}
document.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();return goBack()}if(e.key==='Enter'&&e.target.id==='protonLink')return act('protonConnect');if(e.key==='Enter'&&e.target.id==='sourceInput')return modal.querySelector('.primary').click();if(e.key==='Enter'&&e.target.id==='query')$('#answers button')?.click()}
let start,pair,holdTimer,suppressUntil=0,clockTimer
function clockTap(){
 if(!canSpace||!spacePrefs.double)return phone.open('alarm')
 if(clockTimer){clearTimeout(clockTimer);clockTimer=null;return spaceAction('lock')}
 clockTimer=setTimeout(()=>{clockTimer=null;if(!screen&&!document.hidden)phone.open('alarm')},340)
}
function stopGesture(){
 start=pair=null
 clearTimeout(holdTimer)
}
main.addEventListener('touchstart',e=>{
 clearTimeout(holdTimer)
 if(sleeping())return
 if(e.touches.length===2&&canSpace&&spacePrefs.swipe){
  pair=Array.from(e.touches,t=>[t.identifier,t.clientX,t.clientY])
  start=null;e.preventDefault();return
 }
 if(e.touches.length!==1)return stopGesture()
 start=e.touches[0]
 if(canSpace&&spacePrefs.hold&&e.target.closest('.prompt')){
  holdTimer=setTimeout(()=>{
   if(screen||document.hidden||!start)return
   suppressUntil=Date.now()+850;stopGesture();spaceAction('open')
  },600)
 }
},{passive:false})
main.addEventListener('touchmove',e=>{
 if(pair&&e.touches.length===2){
  e.preventDefault()
  if(pair.every(([id,x,y])=>Array.from(e.touches).some(t=>t.identifier===id&&y-t.clientY>65&&Math.abs(t.clientX-x)<70))){
   suppressUntil=Date.now()+850;stopGesture();spaceAction('open')
  }
 }else if(start&&e.touches.length&&Math.hypot(start.clientX-e.touches[0].clientX,start.clientY-e.touches[0].clientY)>12)clearTimeout(holdTimer)
},{passive:false})
main.ontouchcancel=stopGesture
main.addEventListener('touchend',e=>{
 clearTimeout(holdTimer)
 if(pair||Date.now()<suppressUntil){e.preventDefault();stopGesture();return}
 if(!start||sleeping())return
 let x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY
 stopGesture()
 if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)){e.preventDefault();move(x<0?1:-1)}
 else if(y< -85&&main.scrollHeight<=main.clientHeight){e.preventDefault();act('apps')}
},{passive:false})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){receiveMedia({mode:'off'});stopGesture();clearTimeout(clockTimer);clockTimer=null}
})
function resumeHome(){stopGesture();checkProton();render();update()}
let minute=-1
setInterval(()=>{
 if(document.hidden)return
 let now=new Date
 if(!range(state.sleep,state.until)||Date.now()-last>300000)wake=false
 if(!screen&&!sleeping()&&!paused&&state.interval&&Date.now()-last>=state.interval*1000)move(1,true)
 if(now.getMinutes()!==minute){minute=now.getMinutes();checkProton();render();update();if(!proton.active&&agenda&&minute%5===0)phone.reloadCalendar?.()}
 else if(state.end&&state.end>=Date.now()-1500&&!screen&&(state.pages[index]?.tiles||state.widgets).includes('focus'))render()
},1000)
resumeHome()
