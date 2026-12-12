'use strict'
const $=s=>document.querySelector(s), main=$('main'), sheet=$('aside')
const phone=window.Phone||{battery:()=>83,open:()=>notice('Android only'),fetch:()=>{}}
const panels={agenda:'Agenda',tasks:'Tasks',month:'Calendar',note:'Notes',weather:'Weather',rss:'Headlines',count:'Countdown',world:'World clock',progress:'Year progress',custom:'Custom JSON',focus:'Focus timer',battery:'Battery'}
const state=JSON.parse(localStorage.folio||'null')||{
 pages:[{name:'Today',tiles:['month','tasks']},{name:'Overview',tiles:['agenda','progress']},{name:'Desk',tiles:['note','focus']}],
 fav:[],tasks:[],interval:0,theme:'Paper',zone:'Europe/London',minutes:25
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
const save=()=>{localStorage.folio=JSON.stringify(state);render()}
function notice(t){clearTimeout(toast);$('output').textContent=t;$('output').hidden=false;toast=setTimeout(()=>$('output').hidden=true,2600)}
function receiveApps(a){apps=a.sort((a,b)=>a[1].localeCompare(b[1]));render();if(screen==='apps')filterApps()}
let calendars=[],calendarSource='all',agendaIssue=''
function calendarName(){
 if(agenda===null)return 'Allow access'
 if(calendarSource==='all')return 'All visible'
 return calendars.find(c=>c[0]===calendarSource)?.[1]||'Unavailable'
}
function receiveAgenda(a,list=[],selected='all',issue=''){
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
function update(force=false){
 if(sleeping())return
 for(const k of feeds){
  if(state[k]&&!pending[k]&&(force||!cache[k]||Date.now()-cache[k].time>1800000)){
   pending[k]=true;phone.fetch(k,state[k])
  }
 }
}
function receiveData(k,source,data){
 pending[k]=false
 if(state[k]!==source){update();return}
 if(data)cache[k]={time:Date.now(),data}
 else{if(cache[k])cache[k].failed=true;notice(panels[k]+' unavailable')}
 try{localStorage.cache=JSON.stringify(cache)}catch{notice('Feed too large to cache')}
 render()
}
function sleeping(){return !wake&&state.sleep&&state.until&&range(state.sleep,state.until)}
function tile(k,d){
 const big=t=>'<strong>'+esc(t)+'</strong>',sub=t=>'<small>'+esc(t)+'</small>'
 const item=(a,b)=>'<div class="item"><b>'+esc(a)+'</b>'+esc(b)+'</div>'
 const c=cache[k],v=c?.data
 if(feeds.includes(k)&&!v)return sub(state[k]?'Waiting for data · Tap to edit':'Connect '+panels[k].toLowerCase()+' ↗')
 const stamp=c?sub((c.failed?'Offline · ':'')+hm(new Date(c.time))+(k==='weather'?' · Open-Meteo':'')):''
 switch(k){
 case 'agenda':return agendaIssue?big(agendaIssue)+sub('Choose a calendar ↗'):agenda===null?big('Connect calendar')+sub('Show the next seven days ↗'):agenda.map(([t,n,all])=>{
 let x=new Date(n);return item(date(x,{weekday:'short',timeZone:all?'UTC':undefined})+' '+(all?'All day':hm(x)),t)
 }).join('')||big('No upcoming events')
 case 'tasks':return state.tasks.map(t=>item(t.done?'●':'○',t.text)).join('')||big('Add a task')+sub('Plan your day +')
 case 'note':return '<div class="note">'+esc(state.note||'Tap to write a note…')+'</div>'
 case 'focus':{let n=state.end?Math.max(0,Math.ceil((state.end-Date.now())/1000)):state.minutes*60;return big(pad(Math.floor(n/60))+':'+pad(n%60))+sub(state.end?n?'Reset timer':'Session complete':'Start session →')}
 case 'world':return big(d.toLocaleTimeString('en-GB',{timeZone:state.zone,hour:'2-digit',minute:'2-digit'}))+sub(state.zone)
 case 'count':return state.target?big(Math.ceil((Date.parse(state.target)-Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))/86400000)+' days')+sub(state.event):big('Choose a date')
 case 'month':{let y=d.getFullYear(),m=d.getMonth();return '<div class="month">'+[...'SMTWTFS',...Array(new Date(y,m,1).getDay()).fill(''),...Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>i+1)].map(n=>'<i class="'+(n===d.getDate()?'today':'')+'">'+n+'</i>').join('')+'</div>'}
 case 'progress':case 'battery':{let y=d.getFullYear(),p=k==='battery'?phone.battery():Math.floor(100*(d-new Date(y,0,1))/(new Date(y+1,0,1)-new Date(y,0,1)));return big(p+'%')+'<div class="meter"><div style="width:'+p+'%"></div></div>'}
 case 'rss':return v.map((s,i)=>item(pad(i+1),s)).join('')+stamp
 case 'custom':return big(v.title||'')+sub(v.message??v.value??JSON.stringify(v).slice(0,400))+stamp
 case 'weather':{let temp=n=>Math.round(state.f?n*1.8+32:n)+'°',w=v.current.weather_code
 return big(temp(v.current.temperature_2m)+(state.f?'F':'C')+' · '+v.city)+sub((w===0?'Clear':w<4?'Cloudy':w<50?'Fog':w<70?'Rain':w<80?'Snow':w<85?'Showers':w<90?'Snow':'Storm')+' · '+temp(v.daily.temperature_2m_min[0])+' / '+temp(v.daily.temperature_2m_max[0]))+stamp}
 }
}
const themes=['Paper','Nothing','EVA-UI']
function landscape(){
 let paths=''
 for(let j=0;j<3;j++){
  let points='M0 72'
  for(let x=0;x<=360;x+=2){
   let y=33+j*13+Math.sin(x/36+j*2)*10+Math.sin(x/14+j)*4+Math.sin(x*17+j)*1.6+Math.cos(x/7+j)*2
   points+='V'+Math.round(y)+'h2'
  }
  paths+='<path d="'+points+'V72Z" fill="currentColor" opacity="'+[.24,.5,1][j]+'"/>'
 }
 return '<svg aria-hidden="true" viewBox="0 0 360 72" preserveAspectRatio="none"><circle cx="268" cy="27" r="21" fill="var(--accent)"/>'+paths+'</svg>'
}
const hills=landscape()
const widgets={media:'Media player',weather:'Weather',calendar:'Calendar',power:'Battery',system:'System status',agenda:'Agenda',tasks:'Tasks',note:'Notes',world:'World clock',count:'Countdown',rss:'Headlines',focus:'Focus timer',progress:'Year progress',custom:'Custom JSON'}
state.widgets??=['media','weather','calendar','power','system','agenda']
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
 let content='<p class="explain">Show Zero Hour’s native widgets at the top of Home. Tap a widget to open Zero Hour.</p>'
 if(zero.hasClock)content+=row('zeroWidget:clock','Clock',zero.clock?'On ✓':'Off')
 if(zero.hasAlarm)content+=row('zeroWidget:alarm','Next alarm',zero.alarm?'On ✓':'Off')
 if(available)content+=row('open:zeroApp','Open Zero Hour','↗')
 if(!zero.hasClock||!zero.hasAlarm)content+='<p class="explain">Install or update Zero Hour to version 2.0 or newer for both widgets, then return to KRNL.</p>'+row('open:zeroDownload','Get Zero Hour','GitHub ↗')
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
function mediaPanel(selected=true){
 readStatus()
 const m=playback,active=m.mode==='session'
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
 (m.mode==='unsupported'?'':'<p class="explain">Android grants broad notification access, including personal messages. KRNL uses only media session information from this profile. It does not save or send notifications or listening history.</p>'+row('open:mediaAccess',m.mode==='off'?'Review notification access':'Manage notification access','↗')))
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
  if(k==='weather'&&!cache.weather)return card(k,'feeds','Weather','<strong>'+(state.weather?esc(state.weather):'Set city')+'</strong><small>'+(state.weather?'Check data source':'Local forecast +')+'</small>')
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
const cmds={zero:'zero',apps:'apps',settings:'settings',theme:'appearance',widgets:'widgets',weather:'tile:weather',calendar:'tile:month',agenda:'tile:agenda',battery:'open:power',system:'system',storage:'open:storage',network:'open:network',tasks:'tile:tasks',note:'tile:note',focus:'tile:focus',timer:'tile:focus',clock:'alarm',world:'tile:world',music:'music',media:'music',play:'media:toggle',next:'media:next',previous:'media:previous',louder:'media:up',quieter:'media:down',news:'tile:rss',feeds:'feeds',refresh:'refresh',playlist:'playlist',sleep:'timing',android:'open:system',home:'page:-1',help:'guide'}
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
state.aliases??=[]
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
 const special=original.match(/^(call|sms|search|task|alias|unalias) +(.+)/i)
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
 }else if(kind==='task')state.tasks.push({text:arg})
 else{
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
 if(sleeping()){main.innerHTML=btn('wake','<h1>'+time+'</h1>Tap to wake');return}
 main.innerHTML='<header>'+btn('playlist','<em></em> '+esc(p.name)+(index===-1&&isEva()?'<span class="sectionID"> 01 / HOME</span>':''))+btn('settings','Settings ⚙')+'</header>'+
 (index===-1&&zero.clock?'':btn('alarm','<h1>'+time+(state.twelve?'<sup>'+(d.getHours()<12?'AM':'PM')+'</sup>':'')+'</h1>','clock'))+
 '<div class="date">'+date(d,{weekday:'long',month:'long',day:'numeric'})+'<span>'+phone.battery()+'% ▰</span></div>'+
 (state.plain?'':hills)+(index===-1?dashboard(d):'<section class="n'+p.tiles.length+'">'+p.tiles.map(k=>btn('tile:'+k,'<h3>'+(k==='month'?date(d,{month:'long'}):panels[k])+' <span>↗</span></h3>'+tile(k,d),'tile')) .join('')+'</section>')+
 '<nav>'+btn('prev','‹')+btn('page:-1',index===-1?'◆':'◇')+(state.pages.length>4?'<span>'+(index+2)+' / '+(state.pages.length+1)+'</span>':state.pages.map((_,i)=>btn('page:'+i,i===index?'●':'○')).join(''))+btn('music','Media','mediaTab')+btn('next','›')+'</nav>'+
 '<footer>'+state.fav.map(id=>apps.find(a=>a[0]===id)).filter(Boolean).map(([id,name])=>btn('open:'+id,esc(name))).join('')+btn('apps','All apps ↑','primary')+'</footer>'+(index===-1?btn('command','<b>›_</b> Type a command or app <span>↵</span>','prompt'):'')
 if(lastPage!==index){lastPage=index;pulse(main.querySelector('header'))}
}
function show(s,title,html){
 phone.widgetBar?.(false);screen=s;sheet.hidden=false;main.inert=true
 sheet.innerHTML='<header>'+btn('back','‹ Back')+'<h2>'+esc(title)+'</h2>'+btn('close','×')+'</header>'+html
 sheet.scrollTop=0
}
function goHome(){if(screen==='media')sheet.replaceChildren();if(modal.open)modal.close();sheet.hidden=true;main.inert=false;screen='';last=Date.now();render()}
function goBack(){if(modal.open)return modal.close();if(screen==='zero')return customize();if(screen==='privacy')return settings();if(!screen)return homePage();if(['editor'].includes(screen))playlist();else if(['appearance','feeds','timing','widgets'].includes(screen))settings();else goHome()}
function settings(){
 show('settings','Settings',row('open:settings','Default home app','KRNL ↗')+row('widgets','Home widgets',state.widgets.length)+row('appearance','Appearance',state.theme)+(canSpace?row('privacy','Private Space'):'')+row('playlist','Playlist & panels',state.pages.length)+row('timing','Rotation & sleep')+row('feeds','Data sources')+row('apps','Favorite apps',state.fav.length+'/4')+row('refresh','Refresh feeds')+row('open:system','Android settings'))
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
function tasks(){
 show('tasks','Tasks',field('task','New task')+row('addtask','Add task','+')+state.tasks.map((t,i)=>'<div class="app">'+btn('check:'+i,(t.done?'● ':'○ ')+esc(t.text))+btn('remove:'+i,'×')+'</div>').join(''))
}
function editTile(k){
 if(feeds.includes(k)){
 if(!cache[k])return sources()
 return show('detail',panels[k],'<article>'+tile(k,new Date)+'</article>'+row('refresh','Refresh feeds')+row('feeds','Edit sources'))
}
 if(k==='tasks')return tasks()
 if(k==='agenda'&&agendaIssue){sources();return editSource('calendar')}
 if(k==='agenda'||k==='month')return phone.open(k==='agenda'&&!agenda?'permission':'calendar')
 if(k==='battery'||k==='progress')return settings()
 show(k,panels[k],({note:'<textarea id="note" placeholder="Write a note">'+esc(state.note)+'</textarea>',count:field('event','Event',state.event)+field('target','Date',state.target,'date'),world:field('zone','Time zone, e.g. Asia/Tokyo',state.zone),focus:field('minutes','Session minutes',state.minutes,'number')})[k]+row('apply',k==='focus'?state.end?'Reset':'Start':'Save','✓'))
}
const modal=$('dialog')
const sourceTitles={weather:'Weather city',units:'Temperature',rss:'RSS or Atom',custom:'Custom JSON',calendar:'Agenda calendars'}
const feedLabel=k=>state[k]?'Connected':'Set up'
function sources(){
 show('feeds','Data sources','<p>Weather · Open-Meteo</p>'+
  row('source:weather','City',state.weather||'Set city')+row('source:units','Temperature',state.f?'°F  Fahrenheit':'°C  Celsius')+
  '<p>Feeds</p>'+row('source:rss','RSS or Atom',feedLabel('rss'))+row('source:custom','Custom JSON',feedLabel('custom'))+
  '<p>On this phone</p>'+row('source:calendar','Calendar',calendarName())+
  '<p class="explain">Feeds refresh every 30 minutes while active. Add a widget in Home widgets or a panel in Playlist to display it.</p>')
}
function editSource(k){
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
    '<p class="explain">Using Proton? Add your subscription in ICSx⁵ and enable that calendar in Android. KRNL never needs your sharing link.</p>'+
    row('calendarManage','Manage app permissions','↗')+'</div>')
 }else{
  const city=k==='weather'
  const hint=city?'Open-Meteo looks up your city by name. GPS is not required.':k==='rss'?'Use a public HTTPS link to an RSS or Atom feed.':'Use a public HTTPS link to a JSON object with title and message fields.'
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
  state[k]=value;delete cache[k]
  localStorage.cache=JSON.stringify(cache)
  save();update()
 }
 modal.close();sources()
}
function appearance(){
 show('appearance','Appearance',row('layout','Home layout',state.cards?'Dashboard':'Terminal')+'<p>Color scheme</p>'+themes.map((t,i)=>btn('theme:'+i,'<div data-theme="'+t+'" class="sample"><b>'+t+'</b><span>09:41</span><i>'+(t===state.theme?'✓':'')+'</i></div>','choice')).join('')+row('format','Clock',state.twelve?'12 hour':'24 hour')+row('art','Landscape',state.plain?'Hidden':'Visible'))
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
 case 'guide':return show('guide','Command guide','<p>Type an app name or tap a command. Enter runs the first match.</p><p>System commands</p><div class="explain">Use flashlight or torch to toggle the light. Add on, off, toggle or status. Volume up and volume down change media volume.</div><p>Android controls</p><div class="explain">'+systemPanels.join(' · ')+'</div><p>Examples</p>'+['(8 + 2) * 3','10 km to mi','72 f to c','task Buy milk','search train times','call 5551234','sms 5551234','alias w weather','unalias w'].map(s=>row('command',s,'')).join('')+'<p>Aliases</p>'+state.aliases.map(([n,t])=>row('command',n,t)).join(''))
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
  save();customize();sheet.scrollTop=y;return
 }
 case 'defaults':state.widgets=['media','weather','calendar','power','system','agenda'];save();return customize()
 case 'settings':return settings()
 case 'apps':show('apps','All apps','<input id="search" type="search" placeholder="Search apps"><p>Star up to four favorites</p><div id="list"></div>'+(canSpace&&!spacePrefs.stealth?row('space:open','Private Space','↗'):''));$('#search').oninput=filterApps;filterApps();return
 case 'open':phone.open(k);if(screen==='apps'||screen==='command')goHome();return
 case 'pin':if(state.fav.includes(k))state.fav=state.fav.filter(x=>x!==k);else if(state.fav.length<4)state.fav.push(k);else return notice('Four favorites already pinned');save();return filterApps()
 case 'alarm':return clockTap()
 case 'tile':return editTile(k)
 case 'addtask':if(val('task'))state.tasks.push({text:val('task')});save();return tasks()
 case 'check':state.tasks[i].done=!state.tasks[i].done;save();return tasks()
 case 'remove':state.tasks.splice(i,1);save();return tasks()
 case 'back':return goBack()
 case 'playlist':return playlist()
 case 'appearance':return appearance()
 case 'theme':state.theme=themes[i];save();sendSpaceConfig();return appearance()
 case 'art':state.plain=!state.plain;save();return appearance()
 case 'format':state.twelve=!state.twelve;save();return appearance()
 case 'feeds':return sources()
 case 'timing':return show('timing','Rotation',select('interval','Page duration',{0:'Manual',15:'15 seconds',60:'1 minute',300:'5 minutes',900:'15 minutes',3600:'1 hour'},state.interval)+field('sleep','Sleep from',state.sleep,'time')+field('until','Wake at',state.until,'time')+row('apply','Save schedule','✓')+row('clear','Disable sleep'))
 case 'clear':state.sleep=state.until='';break
 case 'refresh':update(true);notice('Requested feed refresh');break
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
document.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();return goBack()}if(e.key==='Enter'&&e.target.id==='sourceInput')return modal.querySelector('.primary').click();if(e.key==='Enter'&&e.target.id==='query')$('#answers button')?.click();if(e.key==='Enter'&&e.target.id==='task')act('addtask')}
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
function resumeHome(){stopGesture();render();update()}
let minute=-1
setInterval(()=>{
 if(document.hidden)return
 let now=new Date
 if(!range(state.sleep,state.until)||Date.now()-last>300000)wake=false
 if(!screen&&!sleeping()&&!paused&&state.interval&&Date.now()-last>=state.interval*1000)move(1,true)
 if(now.getMinutes()!==minute){minute=now.getMinutes();render();update();if(agenda&&minute%5===0)phone.reloadCalendar?.()}
 else if(state.end&&state.end>=Date.now()-1500&&!screen&&(state.pages[index]?.tiles||state.widgets).includes('focus'))render()
},1000)
resumeHome()
