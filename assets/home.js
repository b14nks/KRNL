'use strict'
const $=s=>document.querySelector(s), main=$('main'), sheet=$('aside')
let apps=[],index=-1,screen='',last=Date.now(),wake=false,paused=false,toast,lastPage=-1
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
const btn=(a,t,c='')=>'<button class="'+c+'" data-action="'+esc(a)+'">'+t+'</button>'
const krnlMark='<svg class="krnlMark" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+
 '<rect width="100" height="100" rx="22" fill="#101212"/>'+
 '<path fill="#F7F5EC" d="M27 24H40V43L59 24H77L51 50L77 76H59L40 57V76H27V66L43 50L27 34Z"/>'+
 '<path fill="#ED171F" d="M18 40H28L38 50L28 60H18L28 50Z"/></svg>'
const row=(a,t,r='›')=>settingRow(a,t,r)
const field=(id,label,value='',type='text')=>'<label>'+esc(label)+'<input id="'+id+'" '+(['time','date'].includes(type)?'readonly role="button" aria-haspopup="dialog" data-picker="'+type+'" placeholder="Set '+type+'"':'type="'+type+'"')+' value="'+esc(value)+'"></label>'
function select(id,label,map,v){
 const entries=Object.entries(map)
 const [key,text]=entries.find(([k])=>k===String(v))||entries[0]
 return '<label>'+esc(label)+'<button type="button" id="'+id+'" class="settingChoice" aria-haspopup="dialog" data-picker="choice" data-initial="'+esc(key)+'" data-entries="'+esc(JSON.stringify(entries))+'" value="'+esc(key)+'">'+esc(text)+'</button></label>'
}
// A second dialog keeps the parent editor and its uncommitted fields intact.
function closePicker(){const picker=$('#settingPicker');if(picker){picker.close();picker.remove()}}
function dateGrid(picker){
 const [year,month,day]=picker.querySelectorAll('input')
 const grid=document.createElement('div')
 grid.className='dateGrid'
 grid.innerHTML='<div><button aria-label="Previous month">‹</button><strong aria-live="polite"></strong><button aria-label="Next month">›</button></div><div class="monthDays"></div>'
 picker.querySelector('.pickerParts').before(grid)
 const [prev,next]=grid.querySelectorAll('button'),days=grid.lastElementChild
 const cursor=new Date()
 cursor.setHours(12,0,0,0)
 function draw(){
  const y=cursor.getFullYear(),m=cursor.getMonth()
  const label=cursor.toLocaleDateString('en-US',{month:'long',year:'numeric'})
  grid.querySelector('strong').textContent=label
  prev.disabled=y===1&&!m;next.disabled=y===9999&&m===11
  const count=new Date(Date.UTC(2000+y%400,m+1,0)).getUTCDate()
  let html=['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>'<small>'+d+'</small>').join('')
  for(let d=1;d<=count;d++){
   const selected=+year.value===y&&+month.value===m+1&&+day.value===d
   html+='<button data-day="'+d+'" aria-label="'+label+' day '+d+'" aria-pressed="'+selected+'"'+
    (d===1?' style="grid-column:'+(cursor.getDay()+1)+'"':'')+'>'+d+'</button>'
  }
  days.innerHTML=html
 }
 function sync(){
  const y=+year.value,m=+month.value
  if(y>=1&&y<=9999&&m>=1&&m<=12)cursor.setFullYear(y,m-1,1)
  else cursor.setDate(1)
  draw()
 }
 picker.oninput=sync
 grid.onclick=e=>{
  e.stopPropagation()
  const b=e.target.closest('button')
  if(!b)return
  if(b===prev||b===next){cursor.setMonth(cursor.getMonth()+(b===prev?-1:1));draw();return}
  year.value=String(cursor.getFullYear()).padStart(4,'0')
  month.value=pad(cursor.getMonth()+1);day.value=pad(b.dataset.day)
  picker.querySelector('[role=alert]').textContent=''
  draw()
  days.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 sync()
}
function openPicker(control){
 const picker=document.createElement('dialog')
 picker.id='settingPicker'
 picker.setAttribute('aria-labelledby','settingTitle')
 const title=control.parentElement.firstChild.textContent
 picker.innerHTML='<h2 id="settingTitle">'+esc(title)+'</h2>'
 const entries=JSON.parse(control.dataset.entries||'null')
 const isDate=control.dataset.picker==='date'
 if(entries){
  picker.innerHTML+=entries.map(([key,name],i)=>'<button class="row" data-index="'+i+'" aria-pressed="'+(key===control.value)+'"><span>'+esc(name)+'</span><b>'+(key===control.value?'✓':'')+'</b></button>').join('')
 }else{
  const now=new Date()
  const values=control.value?control.value.split(/[-:]/):isDate?[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())]:hm(now).split(':')
  picker.innerHTML+='<div class="pickerParts">'+(isDate?['Year','Month','Day']:['Hour (24h)','Minute']).map((name,i)=>'<label>'+name+'<input type="text" inputmode="numeric" maxlength="'+(isDate&&!i?4:2)+'" value="'+esc(values[i])+'"></label>').join('')+'</div><p role="alert"></p><div class="dialogButtons"><button data-clear>Clear</button><button class="primary" data-set>Set</button></div>'
 }
 picker.innerHTML+='<button class="cancel">Cancel</button>'
 if(isDate)dateGrid(picker)
 picker.oncancel=e=>{e.preventDefault();closePicker()}
 picker.onclick=e=>{
  e.stopPropagation()
  const b=e.target.closest('button')
  if(!b)return
  if(b.classList.contains('cancel'))return closePicker()
  if(entries){
   const [value,name]=entries[b.dataset.index]
   control.value=value;control.textContent=name
  }else if(b.hasAttribute('data-clear'))control.value=''
  else{
   const parts=Array.from(picker.querySelectorAll('input'),input=>input.value)
   const [a,b,c]=parts.map(Number)
   const valid=parts.every(x=>/^\d+$/.test(x))&&(isDate?a>=1&&a<=9999&&b>=1&&b<=12&&c>=1&&c<=new Date(Date.UTC(2000+a%400,b,0)).getUTCDate():a<24&&b<60)
   if(!valid){picker.querySelector('p').textContent=isDate?'Enter a valid date.':'Use hours 0–23 and minutes 0–59.';return}
   control.value=isDate?String(a).padStart(4,'0')+'-'+pad(b)+'-'+pad(c):pad(a)+':'+pad(b)
  }
  control.dispatchEvent(new Event('input',{bubbles:true}))
  control.dispatchEvent(new Event('change',{bubbles:true}))
  closePicker()
 }
 document.body.append(picker)
 picker.showModal()
 const selected=entries&&picker.querySelector('[aria-pressed=true]')
 selected?.focus();selected?.scrollIntoView({block:'nearest'})
}
const date=(d,o)=>d.toLocaleDateString('en-US',o)
const pad=n=>String(n).padStart(2,'0')
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes())
const range=(a,b,t=hm(new Date))=>!a||!b||a===b||(a<b?t>=a&&t<b:t>=a||t<b)
const active=p=>!p.off&&range(p.from,p.to)&&(!p.week||![0,6].includes(new Date().getDay()))
function notice(t){clearTimeout(toast);$('output').textContent=t;$('output').hidden=false;toast=setTimeout(()=>$('output').hidden=true,2600)}
function receiveApps(a){backupAppsReady=true;installedApps=a.sort((a,b)=>a[1].localeCompare(b[1]));apps=installedApps.filter(([id])=>!state.hiddenApps.includes(id));pruneUsage();prunePeriods();requestDaily();render();if(screen==='noticeFilters')paintNoticeFilters();if(screen==='command'&&$('#query'))answers();if(screen==='apps')filterApps()}
function sleeping(){return !wake&&state.sleep&&state.until&&range(state.sleep,state.until)}
function tile(k,d){
 const big=t=>'<strong>'+esc(t)+'</strong>',sub=t=>'<small>'+esc(t)+'</small>'
 const item=(a,b)=>'<div class="item"><b>'+esc(a)+'</b>'+esc(b)+'</div>'
 const c=cache[k],v=c?.data
 if(k==='weather'&&!v&&weatherError)return sub(weatherError)
 if(feeds.includes(k)&&!v)return sub(state[k]?'Waiting for data · Tap to edit':'Connect '+panels[k].toLowerCase()+' ↗')
 const stamp=c?sub((c.failed||k==='weather'&&staleForecast(c)?'Cached '+new Date(c.time).toLocaleDateString()+' · ':'')+hm(new Date(c.time))+(k==='weather'?' · Open-Meteo':'')):''
 switch(k){
 case 'astronomy':case 'rain':return forecastCard(k,d,(_key,_action,_name,html)=>html)
 case 'wind':return windTile(cache.weather)
 case 'agenda':return agendaIssue?big(agendaIssue)+sub('Choose a calendar ↗'):agenda===null?big('Connect calendar')+sub('Show the next seven days ↗'):agenda.map(([t,n,all])=>{
 let x=new Date(n);return item(date(x,{weekday:'short',timeZone:all?'UTC':undefined})+' '+(all?'All day':hm(x)),t)
 }).join('')||big('No upcoming events')
 case 'note':return '<div class="note">'+esc(state.note||'Tap to write a note…')+'</div>'
 case 'focus':{let n=state.end?Math.max(0,Math.ceil((state.end-Date.now())/1000)):state.minutes*60;return big(pad(Math.floor(n/60))+':'+pad(n%60))+sub(state.end?n?'Reset timer':'Session complete':'Start session →')}
 case 'world':return big(d.toLocaleTimeString('en-GB',{timeZone:state.zone,hour:'2-digit',minute:'2-digit'}))+sub(state.zone)
 case 'count':return big(countdown(d))+sub(state.event||state.target||'')
 case 'month':{let y=d.getFullYear(),m=d.getMonth();return '<div class="month">'+[...'SMTWTFS',...Array(new Date(y,m,1).getDay()).fill(''),...Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>i+1)].map(n=>'<i class="'+(n===d.getDate()?'today':'')+'">'+n+'</i>').join('')+'</div>'}
 case 'battery':{let p=phone.battery();return big(p+'%')+'<div class="meter"><div style="width:'+p+'%"></div></div>'}
 case 'rss':return v.map((s,i)=>item(pad(i+1),s)).join('')+stamp
 case 'custom':return big(feedText(v.title??'',180))+sub(feedText(v.message??v.value??v,400))+stamp
 case 'weather':{const day=forecastDay(d,v);let temp=n=>Math.round(state.f?n*1.8+32:n)+'°',w=v.current.weather_code
 const extra=[]
 if(Number.isFinite(v.current.apparent_temperature))extra.push('Feels like '+temp(v.current.apparent_temperature))
 const humidity=v.current.relative_humidity_2m
 if(Number.isFinite(humidity)&&humidity>=0&&humidity<=100)extra.push('Humidity '+Math.round(humidity)+'%')
 return big(temp(v.current.temperature_2m)+(state.f?'F':'C')+' · '+v.city)+sub(conditions(w)+' · '+temp(v.daily.temperature_2m_min[day])+' / '+temp(v.daily.temperature_2m_max[day]))+(extra.length?sub(extra.join(' · ')):'')+stamp}
 }
}
let statusData={}
function readStatus(){
 try{statusData=JSON.parse(phone.status?.()||'{}')||{}}catch{statusData={}}
}
function homePage(){index=-1;goHome();main.scrollTop=0}
const zero={clock:false,alarm:false,hasClock:false,hasAlarm:false}
const odmt={available:false,enabled:false}
function zeroState(hasClock,hasAlarm,clock,alarm,hasOdmt=false,odmtEnabled=false){
 Object.assign(zero,{clock,alarm,hasClock,hasAlarm})
 Object.assign(odmt,{available:hasOdmt,enabled:odmtEnabled})
 if(screen==='widgets')libraryRows()
 if(screen==='widgetInfo'&&(isHosted(inspected)||inspected==='time'))widgetInfo(inspected)
 if(screen==='zero')zeroSettings()
 if(screen==='odmt')odmtSettings()
 if(screen==='connections')appConnections()
 render()
}
function appConnections(){
 show('connections','Connections & data',
  row('feeds','Weather & feeds',state.f?'°F':'°C')+
  (proton.active?'':row('source:calendar','Agenda calendar',calendarName()))+
  (state.offline?'<button class="row" data-action="refresh" disabled>Refresh feeds</button><p class="explain">Turn off Offline mode in Privacy & security to refresh feeds.</p>':row('refresh','Refresh feeds','↻'))+
  '<p>App connections</p>'+
  connectionLink('zero',zero.clock&&zero.alarm?'Clock + alarm':zero.clock?'Clock':zero.alarm?'Next alarm':zero.hasClock||zero.hasAlarm?'Widgets off':'')+
  connectionLink('odmt',odmt.enabled?'Trip widget on':odmt.available?'Trip widget off':'')+
  connectionLink('lstn','')+
  row('protonSettings','Proton Calendar',protonLabel())+
  row('syncOverview','Appearance sharing','Review')+
  '<p class="explain">Connected widgets follow your KRNL theme. Android may ask you to approve each widget.</p>')
}
function lstnSettings(){
 const ready=phone.acceptsLstnTheme?.()
 const sync=ready||state.shareLstnTheme?row('lstnSharing','Sync theme',state.shareLstnTheme?(ready?'On ✓':'Paused · turn off'):'Off'):''
 show('lstn','LSTN',sync+'<p class="explain">'+(ready?
  'Share the applied theme name with LSTN. Previews and custom colors stay in KRNL.':
  'In LSTN, choose Themes → Follow KRNL. Then return here to turn on Sync theme.')+'</p>')
}
function odmtSettings(){
 let content='<p class="explain">Start and stop a business trip from Home. ODMT handles GPS and saves the mileage on this device.</p>'
 if(odmt.available){
  content+=row('zeroWidget:odmt','Trip widget',odmt.enabled?'On ✓':'Off')+
   '<p class="explain">Allow precise location and notifications in ODMT on first use. Review each trip in ODMT before starting another. Removing the widget leaves an active trip running.</p>'+
   row('open:odmtApp','Open ODMT','↗')
  if(odmt.enabled)content+=row('page:-1','View Home','→')
 }else content+='<p class="explain">Install the widget-enabled version of ODMT in this Android profile, then return here to enable it.</p>'
 const ready=phone.acceptsOdmtTheme?.()
 if(ready||state.shareOdmtTheme)content+=row('odmtSharing','Sync theme',state.shareOdmtTheme?(ready?'On ✓':'Paused · turn off'):'Off')
 content+='<p class="explain">'+(ready?'Share the active preset name with ODMT. Custom colors stay in KRNL.':'Choose Follow KRNL in the ODMT theme menu to allow preset sync.')+' Widget colors follow KRNL independently.</p>'
 const skyReady=phone.acceptsOdmtLandscape?.()
 if(skyReady||state.shareOdmtLandscape)content+=row('odmtLandscape','Share landscape',state.shareOdmtLandscape?(skyReady?'On ✓':'Paused · turn off'):'Off')
 content+='<p class="explain">'+(skyReady?'Send the selected landscape or None. Weather and location stay in KRNL.':'Choose Follow KRNL landscape in the ODMT theme menu first.')+'</p>'
 show('odmt','ODMT',content)
}
function zeroSettings(){
 const available=zero.hasClock||zero.hasAlarm
 let content='<p class="explain">The clock replaces KRNL’s clock on Home. Enable the next alarm separately. Tap either widget to open Zero Hour.</p>'
 if(zero.hasClock)content+=row('zeroWidget:clock','Clock',zero.clock?'On ✓':'Off')
 if(zero.hasAlarm)content+=row('zeroWidget:alarm','Next alarm',zero.alarm?'On ✓':'Off')
 if(available||state.shareTheme||phone.acceptsTheme?.())content+=themeSharing()
 if(available||state.shareLandscape||phone.acceptsLandscape?.())content+=landscapeSharing()
 if(available)content+=row('open:zeroApp','Open Zero Hour','↗')
 if(!zero.hasClock||!zero.hasAlarm)content+='<p class="explain">Install ZeroHour 2.1 or newer, then return here and enable your widgets. The previous app cannot supply these widgets.</p>'+row('open:zeroDownload','Get Zero Hour','GitHub ↗')
 if(zero.clock||zero.alarm)content+=row('page:-1','View Home','→')
 show('zero','Zero Hour',content)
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
function dashboard(d){
 readStatus()
 return periodHome(d)+dashboardGrid(k=>widgetMarkup(k,d))
}
function widgetMarkup(k,d){
 const s=statusData
 const card=(key,action,title,body)=>btn(action,'<h3>'+title+' <span>↗</span></h3>'+body,'tile w-'+key)
 const meter=n=>'<div class="meter"><div style="width:'+n+'%"></div></div>'
  if(k==='queue')return queueWidget()
  if(k==='reminders'){
   let pending=[]
   try{pending=JSON.parse(device?.reminders()||'[]').filter(([when])=>when>d.getTime()).sort((a,b)=>a[0]-b[0])}catch{}
   const next=pending[0]
   if(state.homeLayout.hide&&!next)return ''
   return card(k,'reminders','Reminders','<strong>'+pending.length+' pending</strong><small>'+esc(next?'Next · '+new Date(next[0]).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'}):'Add reminder')+'</small>')
  }
  const extra=forecastCard(k,d,card)||panelTile(k,s,card)
  if(extra)return extra
  if(k==='media')return transport()
  if(k==='notifications')return noticeWidget()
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
   return card(k,'open:power','Battery','<strong'+(level>=0&&level<=15&&!s.charge?' class="lowBattery"':'')+'>'+(level<0?'—':level+'%')+'</strong>'+meter(Math.max(0,level))+'<small>'+(s.charge?'Charging':s.saver?'Power saver':'On battery')+'</small>')
  }
  if(k==='system')return card(k,'system','System','<strong>'+esc(s.network||'Details')+'</strong><small>'+gb(s.space)+' free</small><small>RAM · '+pct(s.ram-s.free,s.ram)+'% used</small>')
  if(k==='weather'&&!cache.weather)return card(k,'feeds','Weather','<strong>'+(state.weather?esc(state.weather):'Set city')+'</strong><small>'+(state.weather?esc(weatherError||'Looking up weather…'):'Local forecast +')+'</small>')
  if(k==='agenda'&&!agenda)return card(k,'tile:agenda','Agenda','<b>Connect calendar</b><small>Show upcoming events</small>')
  return card(k,'tile:'+k,widgets[k],tile(k,d))
}
function refreshWidgets(){
 if(document.hidden||sleeping())return
 if(state.screenTime===true){
  if(dailyDate&&dailyDate!==new Date().toDateString())requestDaily()
  else if(daily.length&&!grants().usage)clearDaily()
 }
 if(index===-1&&!screen)render()
}
setInterval(refreshWidgets,10000)
const cmds={zero:'zero',apps:'apps',settings:'settings',theme:'appearance',widgets:'widgets',weather:'tile:weather',calendar:'tile:month',agenda:'tile:agenda',battery:'diagnostics',system:'system',sys:'system','next event':'nextEvent','weather tomorrow':'tomorrow',reminders:'reminders',alarm:'prefill:alarm',remind:'prefill:remind',define:'prefill:define',storage:'open:storage',network:'open:network',note:'tile:note',focus:'tile:focus',timer:'tile:focus',clock:'alarm',world:'tile:world',music:'music',media:'music',play:'media:toggle',next:'media:next',previous:'media:previous',louder:'media:up',quieter:'media:down',news:'tile:rss',feeds:'feeds',refresh:'refresh',playlist:'playlist',sleep:'timing',android:'open:system',home:'page:-1',help:'guide'}
Object.assign(cmds,{'quick tools':'quickTools',calculator:'calculator'})
cmds.macros='macros'
cmds.backup='backup:menu'
cmds['context home']='context:settings'
Object.assign(cmds,{astronomy:'sky:sun',sunrise:'sky:sun',sunset:'sky:sun',moon:'sky:sun',rain:'sky:rain',radar:'sky:rain',precipitation:'sky:rain',countdown:'tile:count',queue:'music'})
Object.assign(cmds,{'arrange home':'grid:edit','screen time':'panel:screenTime','quick controls':'panel:controls','system monitor':'panel:monitor','data privacy':'panel:privacyDash','device health':'diagnostics'})
cmds.notifications='notifications'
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
const privateActions=new Map([['unlock','open'],['private','open'],['private apps','open'],['private status','status'],['lock','lock']])
const privateCommand=/^(?:unlock(?: private(?: space| apps)?)?|private (?:space )?unlock|private space)$/
const lockTimes={0:'Off',30:'30 seconds',60:'1 minute',300:'5 minutes',900:'15 minutes'}
function sendSpaceConfig(){
 if(canSpace)phone.spaceConfig(spacePrefs.leave,spacePrefs.timeout,themeToken())
}
function privateSettings(){
 const toggle=(key,label)=>row('spaceToggle:'+key,label,spacePrefs[key]?'On ✓':'Off')
 show('privacy','Private Space',!canSpace?'<p class="explain">Private Space requires Android 15 or newer.</p>':
  '<p class="explain">Choose KRNL as your default Home app and set up Private Space in Android security settings. Android handles authentication.</p>'+
  row('space:open','Unlock and view private apps','↗')+row('space:status','Check status')+row('space:lock','Lock now')+
  '<p>Visibility</p>'+toggle('stealth','Stealth Mode')+
  '<p class="explain">Stealth Mode hides the All apps entry and suggestions until you type priv. Select Private Space or type unlock to authenticate. Use private status to check or lock to close the profile. Private apps stay out of normal search and favorites.</p>'+
  '<p>Gestures</p>'+toggle('swipe','Two-finger swipe up')+toggle('hold','Hold command bar')+toggle('double','Double-tap clock to lock')+
  '<p class="explain">Swipe or hold to open. Double-tap the date instead when Zero Hour replaces the clock.</p>'+
  '<p>Automatic locking</p>'+toggle('leave','Lock when leaving KRNL')+
  row('spaceTime','Idle in KRNL',lockTimes[spacePrefs.timeout])+
  '<p class="explain">Locking stops all private apps. If you launch a private app, KRNL waits until you return to Home before locking. Either option also requests a lock on screen off while KRNL is running. Configure Android’s own automatic lock for protection outside KRNL.</p>'+
  row('open:settings','Default Home app','↗')+row('open:system','Android settings','↗'))
}
function spaceAction(action){
 if(screen==='command'){
  $('#query').value=''
  $('#answers').replaceChildren()
 }
 goHome()
 if(!canSpace)return notice('Private Space requires Android 15 or newer')
 phone.spaceAction(action)
}
function privacyAnswer(q){
 // Resolve private requests before aliases, public app matching or web search.
 if(privateCommand.test(q))return row('space:open','Unlock Private Space','View apps ↗')
 if(q==='lock private space')return row('space:lock','Lock Private Space')
 const result=privateActions.get(q)
 if(result)return row('space:'+result,q,'Private Space')
 if(/^(private|unlock)\s/.test(q))return row('space:open','Open private search','↗')
 return ''
}
sendSpaceConfig()
function command(){
 show('command','Command',commandControls()+resumeMacroRow()+'<div id="answers"></div>')
 const input=$('#query')
 input.oninput=answers;input.focus();answers();bindResultGestures()
}
// One ordering for tap and Enter. A direct app name still beats a partial command.
function appRank(name,q){
 const n=name.toLowerCase()
 if(n===q)return 0
 if(n.startsWith(q))return 1
 if(n.includes(' '+q))return 2
 if(n.includes(q))return 3
 let j=0
 for(const c of n)if(c===q[j]&&++j===q.length)return 4
 return Infinity
}
function searchResults(q){
 const results=[]
 const privatePrefix=canSpace&&q.length>=4&&'private'.startsWith(q)
 // Suggest only the drawer action. Never query or enumerate the private profile here.
 if(privatePrefix)results.push([1,'space:open','Private Space','Unlock / Open ↗'])
 else if(canSpace&&!spacePrefs.stealth){
  for(const [name,action] of privateActions){
   if(name.startsWith(q))results.push([1,'space:'+action,name,'Private Space'])
  }
 }
 for(const name of Object.keys(cmds)){
  if(name.startsWith(q))results.push([name===q?0:1,'run:'+name,name,commandLabel(name)])
 }
 if(q){
  results.push(...macroMatches(q))
  const matches=[]
  for(const [id,name] of apps){
   const rank=appRank(name,q)
   if(Number.isFinite(rank))matches.push([rank,'open:'+id,name,'app'])
  }
  matches.sort(compareSuggestions)
  results.push(...matches.slice(0,8))
 }
 if(q)results.sort(compareSuggestions)
 else{
  const frequent=frequentChoices(results)
  const pins=pinnedChoices()
  if(pins.length||frequent.length){
   const shown=new Set([...pins,...frequent].map(item=>item[1]))
   const html=(pins.length?'<div id="pinned"><h3>Pinned</h3>'+resultRows(pins)+'</div>':'')+
    (frequent.length?'<div id="frequent"><h3>Frequently used</h3>'+resultRows(frequent)+'</div>':'')+'<h3>Commands</h3>'
   return {privatePrefix,html:html+resultRows(results.filter(item=>!shown.has(item[1])))}
  }
 }
 return {privatePrefix,html:resultRows(results.filter(item=>item[0]<=1)),loose:resultRows(results.filter(item=>item[0]>1))}
}
function resultRows(results){
 return results.map(([,action,name,label])=>{
  const item=searchRow(action,name,label)
  if(incognito||action.startsWith('space:'))return item
  const pinned=state.pins.includes(action)
  return '<div class="searchItem">'+item+'<button class="pinChoice" data-action="pinChoice:'+esc(action)+'" aria-label="'+(pinned?'Unpin ':'Pin ')+esc(name)+'">'+(pinned?'★':'☆')+'</button></div>'
 }).join('')
}
function answers(){
 resetCommandSelection()
 cancelSearch()
 let original=$('#query').value.trim(),q=original.toLowerCase().replace(/\s+/g,' ')
 const privateMatch=privacyAnswer(q)
 if(privateMatch){$('#answers').innerHTML=privateMatch;return}
 const terminal=terminalAnswer(original)
 if(terminal){$('#answers').innerHTML=terminal;return}
 const alias=state.aliases.find(a=>a[0]===q)
 if(alias?.[1].startsWith('open:')){
  const entry=publicChoice(alias[1])
  if(entry&&!incognito){$('#answers').innerHTML=resultRows([entry]);return}
 }else if(alias)q=alias[1]
 let html='',res=calculate(q)
 if(res!==undefined)html+='<h2>= '+esc(res)+'</h2>'
 const special=original.match(/^(call|sms|search|alias|unalias) +(.+)/i)
 if(special)html+=row('special',special[1]+' '+special[2],'↗')
 const results=searchResults(q)
 if(q&&results.html&&!results.privatePrefix)html+='<h3>Top matches</h3>'
 html+=results.html
 if(!special&&res===undefined&&!results.privatePrefix)html+=universalRows(q)
 if(results.loose)html+='<h3>More matches</h3>'+results.loose
 if(q&&!state.offline&&!special&&res===undefined&&!results.privatePrefix)html+=row('web','Search the web','↗')
 $('#answers').innerHTML=html
 updateCompletion()
}
function specialCommand(web){
 const text=$('#query').value.trim()
 const [,verb,arg]=web?['','search',text]:text.match(/^(\w+) +(.+)/)
 const kind=verb.toLowerCase()
 if(kind==='search'&&state.offline)return notice('Offline mode is on')
 if(kind==='alias'||kind==='unalias'){
  const [name,...words]=arg.toLowerCase().split(/\s+/),target=words.join(' ')
  if(!/^[a-z0-9_]+$/.test(name)||kind==='alias'&&!validAlias(name,target))return notice('Try alias w weather')
  state.aliases=state.aliases.filter(a=>a[0]!==name)
  if(kind==='alias')state.aliases.push([name,target])
 }else{
  if(kind!=='search'&&!/^[+0-9 ()-]{3,30}$/.test(arg))return notice('Enter a phone number')
  phone.external?.(kind,arg)
 }
 save();goHome()
}
let homeFocus=-1
function render(){
 if(lastPage!==index)wxSelection=null
 const pageScroll=lastPage===index?main.scrollTop:0
 const navScroll=lastPage===index?main.querySelector('nav')?.scrollLeft:undefined
 const hourScroll=lastPage===index?main.querySelector('.wxHours')?.scrollLeft:0
 const headlinesTop=main.querySelector('.w-rss')?.scrollTop
 const focused=main.contains(document.activeElement)?document.activeElement.dataset.action:''
 const weatherFocus=document.activeElement.matches('main .wxPlot input')?'.wxPlot input':document.activeElement.matches('main .wxHours')?'.wxHours':''
 configureNotices()
 const d=new Date,theme=styleHome(d),preview=screen==='preview',page=preview?-1:index,p=state.pages[page]||{name:"KRNL"},homeLook=preview?look:state,time=homeLook.twelve?((d.getHours()+11)%12+1)+':'+pad(d.getMinutes()):hm(d)
 const hide=sleeping()&&!preview
 main.className=hide?'sleep':page===-1?homeLook.cards?'homepage':'homepage terminal':p.weatherPage?'forecastView':''
 if(!hide&&page===-1&&contextPrefs.enabled&&periodAt(d)===3)main.classList.add('nightHome')
 updateHeader()
 phone.widgetBar?.(index===-1&&!screen&&!sleeping())
 refreshWidgetSample()
 if(hide){main.innerHTML=btn('wake','<h1>'+digits(time,theme)+'</h1>Tap to wake');return}
 main.dataset.density=state.homeLayout.density
 const pageTitle=isEva()?'<span class="sectionID">'+pad(page+2)+' / '+esc(page===-1?'HOME':p.name.toUpperCase())+'</span>':esc(p.name)
 main.innerHTML='<header>'+btn('launcherMenu',krnlMark+pageGlyph(p)+pageTitle)+noticeBell()+btn('settings','Settings ⚙')+'</header>'+
 (page===-1&&zero.clock?'':btn('alarm','<h1>'+digits(time,theme)+(homeLook.twelve?'<sup>'+(d.getHours()<12?'AM':'PM')+'</sup>':'')+'</h1>','clock'))+
 '<div class="date">'+date(d,{weekday:'long',month:'long',day:'numeric'})+'<span>'+phone.battery()+'% ▰</span></div>'+
 (preview?banner(look.scene):p.weatherPage?'':homeBanner())+(page===-1?dashboard(d):p.weatherPage?weatherPage(p,d):'<section class="'+(p.widths?'sizedPage ':'')+'n'+p.tiles.length+(p.tiles.join(',')==='month,agenda'?' calendarAgenda':'')+'">'+p.tiles.map((k,n)=>btn('tile:'+k,'<h3>'+(k==='month'?date(d,{month:'long'}):panels[k])+' <span>↗</span></h3>'+tile(k,d),'tile'+(p.widths&&slotWide(p,n)?' pageWide':''))) .join('')+'</section>')+
 (state.homeLayout.tabs?pageTabs():'<nav>'+btn('prev','‹')+btn('page:-1',page===-1?'◆':'◇')+(state.pages.length>4?'<span>'+(page+2)+' / '+(state.pages.length+1)+'</span>':state.pages.map((_,i)=>btn('page:'+i,i===page?'●':'○')).join(''))+btn('music','Media','mediaTab')+btn('next','›')+'</nav>')+
 '<footer>'+state.fav.map(id=>apps.find(a=>a[0]===id)).filter(Boolean).map(([id,name])=>btn('open:'+id,esc(name))).join('')+btn('apps','All apps ↑','primary')+'</footer>'+(page===-1||state.homeLayout.pin?btn('command','<b>›'+cursorGlyph(preview?look.design:state.design)+'</b> '+(incognito?'Incognito search':'Type a command or app')+' <span>↵</span>','prompt'):'')
 if(headlinesTop)main.querySelector('.w-rss')?.scrollTo(0,headlinesTop)
 fitHome(navScroll)
 main.scrollTop=pageScroll
 if(hourScroll)main.querySelector('.wxHours')?.scrollTo(hourScroll,0)
 if(focused&&!screen)Array.from(main.querySelectorAll('button')).find(el=>el.dataset.action===focused)?.focus({preventScroll:true})
 if(weatherFocus&&!screen&&lastPage===index)main.querySelector(weatherFocus)?.focus({preventScroll:true})
 const pageNames=['Previous page','Home',...state.pages.map(page=>page.name)]
 for(const button of main.querySelectorAll('nav button')){
  const action=button.dataset.action
  if(action==='prev'||action==='next')button.setAttribute('aria-label',action==='prev'?pageNames[0]:'Next page')
  if(action.startsWith('page:')){
   const n=Number(action.slice(5))
   button.setAttribute('aria-label',pageNames[n+2])
   if(n===page)button.setAttribute('aria-current','page')
  }
 }
 const logo=main.querySelector('[data-action="launcherMenu"]')
 logo.setAttribute('aria-label',p.name+' menu. Hold to edit Home')
 if(preview)for(const el of main.children)el.inert=true
 paintSky(main.querySelector('canvas.landscape'),d)
 if(lastPage!==index){lastPage=index;pulse(main.querySelector('header'))}
}
function show(s,title,html){
 if(!screen)homeFocus=focusedButton(main)
 const position=restoreMenu?.position??(screen===s?focusedButton(sheet):menuTrail.find(entry=>entry.id===s)?.position)
 rememberSetting(s)
 const top=menuTransition(s,title)
 sheet.dataset.screen=s
 sheet.requestedTop=top
 const leavingPreview=screen==='preview'&&s!=='preview'
 if(screen==='media'&&s!=='media')leaveMedia()
 if(screen==='command')cancelSearch()
 phone.widgetBar?.(false);screen=s;sheet.hidden=false;main.inert=true;updateHeader()
 if(leavingPreview)render()
 sheet.innerHTML='<header>'+btn('back','‹ Back')+'<h2 id="menuHeading" tabindex="-1">'+(s==='launcherMenu'?krnlMark:'')+esc(title)+'</h2>'+'<button data-action="close" aria-label="Close">×</button></header>'+breadcrumbs(s)+html
 configureNotices()
 sheet.scrollTop=top
 if(top)queueMicrotask(()=>{if(screen===s)sheet.scrollTop=top})
 focusMenu(position)
}
function goHome(){if(screen==='media')leaveMedia();if(['settings','calculator','quickNote','widgetInfo','widgets'].includes(screen))sheet.replaceChildren();clearMenuTrail();$('#discardDraft')?.remove();closePicker();if(backupScreens.includes(screen))leaveBackup();if(screen==='command'){cancelSearch();clearEvent();sheet.replaceChildren()}if(screen==='media'||screen==='protonEvents'||screen==='notices'||screen==='daily'||screen==='count'||screen==='rain')sheet.replaceChildren();if(modal.open)modal.close();sheet.hidden=true;main.inert=false;screen='';last=Date.now();render()
 if(homeFocus>=0)main.querySelectorAll('button')[homeFocus]?.focus({preventScroll:true})
 homeFocus=-1
}
function goBack(){requestExit()}
// Transfer visual preferences only. No text fields, links, app IDs, or permissions.
function layoutCode(){
 return JSON.stringify({version:1,homeLayout:homePrefs(state.homeLayout),pageSizes:state.pages.map(p=>pageSizing(p).widths||null),pageIcons:state.pages.map(p=>pageIcon(p.icon)),design:designPrefs(state.design),theme:state.theme,cards:!!state.cards,twelve:!!state.twelve,plain:!!state.plain,scene:state.scene,
  hostLayout:state.hostLayout,grid:state.grid?arrange(state.widgets,state.grid):undefined,fahrenheit:!!state.f,widgets:state.widgets,pages:state.pages.map(page=>page.weatherPage?{weatherPage:true,tiles:page.tiles,wx:wxLayout(page.wx)}:page.tiles)})
}
function layoutTransfer(){
 show('layoutTransfer','Share layout','<p class="explain">This code contains your theme, display preferences, widget order, sizes, positions and panel choices. Copy it to another KRNL installation, or paste a saved code below. Applying a layout keeps your existing page names and schedules. Additional pages are appended.</p>'+
  '<label>Layout code<textarea id="layoutCode" spellcheck="false" style="height:24vh">'+esc(layoutCode())+'</textarea></label>'+
  row('selectLayout','Select code to copy')+editButtons('applyLayout','Import layout'))
}
function applyLayout(){
 try{
  const raw=$('#layoutCode').value.trim()
  if(raw.length>32000)throw Error()
  const data=JSON.parse(raw)
  if(data.version!==1||!themes.includes(data.theme)||!Array.isArray(data.widgets)||
    !data.widgets.every(k=>known(k,widgets)||k==='tasks'||k==='progress')||new Set(data.widgets).size!==data.widgets.length||
    !Array.isArray(data.pages)||!data.pages.length||data.pages.length>100||
    !data.pages.every(a=>a?.weatherPage===true?validWeatherPanels(a.tiles):Array.isArray(a)&&a.length>0&&a.length<=4&&a.every(k=>known(k,panels)||k==='tasks'||k==='progress')))throw Error()
  data.pages=data.pages.map(a=>Array.isArray(a)?{tiles:a}:{tiles:a.tiles,weatherPage:true,wx:wxLayout(a.wx)})
  upgradeLayout(data)
  if(data.homeLayout)state.homeLayout=homePrefs(data.homeLayout)
  if(validHostLayout(data.hostLayout))state.hostLayout=data.hostLayout
  state.grid=data.grid?arrange(data.widgets,data.grid):undefined
  data.pages.forEach(({tiles,weatherPage,wx},n)=>{
   if(state.pages[n])Object.assign(state.pages[n],{tiles,weatherPage,wx})
   else state.pages.push({name:weatherPage?'Weather':'Page '+(n+1),tiles,weatherPage,wx})
   if(Array.isArray(data.pageSizes))state.pages[n].widths=pageSizing({tiles,widths:data.pageSizes[n],weatherPage}).widths
   if(Array.isArray(data.pageIcons))state.pages[n].icon=pageIcon(data.pageIcons[n])
  })
  Object.assign(state,{design:designPrefs(data.design),theme:data.theme,cards:!!data.cards,twelve:!!data.twelve,plain:!!data.plain,scene:Object.keys(scenes).slice(1).includes(data.scene)?data.scene:'MOUNTAINS',f:!!data.fahrenheit,widgets:data.widgets})
  save();ensureWeatherForecast();sendSpaceConfig();goHome();notice('Layout applied')
 }catch{notice('Invalid KRNL layout code')}
}
function playlist(){
 show('playlist','Home pages',row('page:-1','Home','◆')+row('widgets','Widget library')+row('studio:order','Arrange pages','Move or copy')+state.pages.map((p,i)=>row('edit:'+i,p.name,p.off?'Off':p.tiles.length+(p.tiles.length===1?' widget':' widgets'))).join('')+row('addpage','Add page','+')+row('pause',paused?'Resume rotation':'Pause rotation'))
}
let editing
function editor(i,copy){
 if(i>=100)return notice('Up to 100 pages')
 editing=i;let p=copy||state.pages[i]||{name:'New page',tiles:['month']}
 show('editor',state.pages[i]?'Edit page':'Add page',(state.pages[i]||copy?'':row('weatherPreset','Use Weather preset','Choose panels')+row('studio:templates','Page templates'))+
 '<div id="pageStudio"></div>'+
 field('name','Page name',p.name)+pageIconField(p)+'<div id="pageSlots">'+(p.weatherPage?weatherEditor(p.tiles,false,p.wx):[0,1,2,3].map(n=>select('slot'+n,'Widget slot '+(n+1),n?{'':'None',...panels}:panels,p.tiles[n]||'')).join(''))+'</div>'+
 select('days','Automatic rotation',{daily:'Every day',week:'Weekdays',off:'Manual only'},p.off?'off':p.week?'week':'daily')+
 field('from','Start',p.from,'time')+field('to','End',p.to,'time')+editButtons('savepage','Save page')+(state.pages[i]?row('studio:copy','Duplicate page'):'')+(i>0&&state.pages[i]?row('first','Move to front'):'')+(state.pages.length>1&&state.pages[i]?row('delete','Delete page'):''))
 startPageStudio(p,!!copy)
}
function filterApps(){
 const q=$('#search').value.trim().toLowerCase()
 $('#list').innerHTML=apps.filter(a=>a[1].toLowerCase().includes(q)).map(([id,name])=>'<div class="app">'+btn('open:'+id,esc(name))+btn('pin:'+id,state.fav.includes(id)?'★':'☆')+'</div>').join('')||'<p>No matching apps</p>'
}
function editTile(k){
 if(k==='astronomy'||k==='rain'||k==='wind')return skyPanel(k==='astronomy'?'sun':k)
 if(k==='count')return countEditor()
 if(feeds.includes(k)){
 if(!cache[k])return sources()
 return show('detail',panels[k],'<article>'+tile(k,new Date)+'</article>'+(k==='weather'?row('sky:rain','Precipitation & radar')+row('sky:sun','Sun & moon'):'')+row('refresh','Refresh feeds')+row('feeds','Edit sources'))
}
 if(k==='agenda'&&proton.active)return protonEvents()
 if(k==='agenda'&&agendaIssue){appConnections();return editSource('calendar')}
 if(k==='agenda'||k==='month')return phone.open(k==='agenda'&&!agenda?'permission':'calendar')
 if(k==='battery')return settings()
 show(k,panels[k],({note:'<textarea id="note" placeholder="Write a note">'+esc(state.note)+'</textarea>',world:field('zone','Time zone, e.g. Asia/Tokyo',state.zone),focus:field('minutes','Session minutes',state.minutes,'number')})[k]+editButtons('apply',k==='focus'?state.end?'Reset':'Start':'Save'))
}
const modal=$('dialog')
modal.addEventListener('close',()=>modal.classList.remove('gallery'))
modal.addEventListener('close',()=>{if(!modal.open&&$('#protonLink'))modal.replaceChildren()})
const sourceTitles={weather:'Weather city',units:'Temperature',rss:'RSS or Atom',custom:'Custom JSON',calendar:'Agenda calendars'}
const feedLabel=k=>state[k]?'Connected':'Set up'
function sources(){
 show('feeds','Weather & feeds','<p>Weather · Open-Meteo</p>'+
  row('source:weather','City',state.weather||'Set city')+
  (state.weather?'<div class="explain">'+esc(weatherError||cache.weather?.data.city||'Looking up weather…')+'</div>':'')+
  (weatherError?row('retryWeather','Retry weather'):'')+row('source:units','Temperature',state.f?'°F  Fahrenheit':'°C  Celsius')+
  '<p>Feeds</p>'+row('source:rss','RSS or Atom',feedLabel('rss'))+row('source:custom','Custom JSON',feedLabel('custom'))+
  '<p class="explain">Feeds refresh every 30 minutes while active. Show feeds on Home using the Widget library or Manage pages.</p>')
}
function editSource(k){
 if(k==='calendar'&&proton.active)return act('protonSettings')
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
    '<p class="explain">For a direct ICS subscription, use Proton Calendar under Connections & data.</p>'+
    row('calendarManage','Manage app permissions','↗')+'</div>')
 }else{
  const city=k==='weather'
  const hint=city?'Try Boston MA, Boston, MA or a ZIP code. Enter latitude, longitude (42.36, -71.06) to skip city lookup. Open-Meteo receives the location. No GPS required.':k==='rss'?'Use a public HTTPS link to an RSS or Atom feed.':'Use a public HTTPS link to a JSON object with title and message fields.'
  body='<p class="explain">'+hint+'</p>'+field('sourceInput',city?'City name':state[k]?'Replace saved feed URL':'Feed URL',city?state[k]:'',city?'text':'password')+
   '<div id="invalid" role="alert"></div><div class="dialogButtons">'+(state[k]?btn('disconnect:'+k,city?'Clear city':'Disconnect'):'')+btn('sourceSave:'+k,'Save','primary')+'</div>'
 }
 modal.innerHTML='<h2 id="dialogTitle">'+sourceTitles[k]+'</h2>'+body+btn('dismiss','Cancel','cancel')
 if(!modal.open)modal.showModal()
 const input=$('#sourceInput')
 if(input){
  input.autocomplete='off';input.spellcheck=false
  if(input.type==='password')input.dataset.initial=''
  input.focus()
 }
}
function commitSource(kind,input){
 if(!feeds.includes(kind))return
 let value
 try{value=normalizeSource(kind,input)}
 catch(error){$('#invalid').textContent=error.message;return}
 if(value!==state[kind])changeSource(kind,value)
 modal.close();sources()
}
let look
function appearance(reset=false){editDesign(reset||!look)}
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
 case 'crumb':return jumpMenu(i)
 case 'recentSetting':if(!incognito&&screen==='settings'&&recentSettings.includes(k))act(recentDestinations[k][1]);return
 case 'clearRecentSettings':recentSettings=[];return settings()
 case 'resetSetting':return resetSettingMenu()
 case 'resetField':return resetField(k)
 case 'syncOverview':return syncOverview()
 case 'syncReview':return reviewSync(k)
 case 'syncCommit':return commitSync(k,action.split(':')[2])
 case 'stopSharing':return styleDialog('Turn off appearance sharing?', '<p class="explain">Stop sending theme and landscape changes to all apps. Home widgets and calendar connections stay unchanged.</p>'+btn('syncCommit:all:off','Turn off sharing','primary'))
 case 'homeLayout':return layoutSettings()
 case 'saveHomeLayout':return saveLayoutSettings(val)
 case 'toggleSky':state.homeLayout.collapsed=!state.homeLayout.collapsed;save();return render()
 case 'close':return requestExit(true)
 case 'personalData':return personalData()
 case 'askErase':return askErase(k)
 case 'eraseData':return eraseData(k)
 case 'findSetting':return findSetting(i)
 case 'clearSettings':{
  const input=$('#settingsQuery')
  if(input){input.value='';input.oninput();input.focus()}
  return
 }
 case 'inspect':case 'arrangeWidget':case 'headerOption':case 'resetWidget':case 'resetOne':return widgetAction(a,k)
 case 'launcherMenu':return launcherMenu()
 case 'editHome':return editHome()
 case 'quickTools':return quickTools()
 case 'calculator':return calculator()
 case 'quickNote':return quickNote()
 case 'appendNote':return appendNote()
 case 'menu':return settingsMenu(action)
 case 'context':case 'periodPick':case 'periodOpen':case 'periodChoose':return periodAction(action)
 case 'sky':return skyPanel(k)
 case 'radarZoom':{
  const map=$('#radar .radarFrame')
  if(map)$('#radar .wxZoom').textContent=map.classList.toggle('zoomed')?'Zoom out':'Zoom in'
  return
 }
 case 'pickDate':return pickDate(i)
 case 'studio':return studioAction(k,action.split(':')[2])
 case 'grid':return gridAction(k)
 case 'panel':return devicePanel(k)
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
 case 'connections':return appConnections()
 case 'odmt':return odmtSettings()
 case 'lstn':return lstnSettings()
 case 'zero':return zeroSettings()
 case 'zeroWidget':return phone.zeroWidget?.(k)
 case 'source':return editSource(k)
 case 'unit':state.f=i===1;save();modal.close();return sources()
 case 'sourceSave':
  if(k!=='weather'&&!val('sourceInput'))return notice('Enter a replacement link or choose Disconnect')
  return commitSource(k,val('sourceInput'))
 case 'disconnect':return commitSource(k,'')
 case 'dismiss':return requestExit()
 case 'protonSettings':appConnections();return protonDialog()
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
  modal.close();modal.replaceChildren();receiveAgenda(null);phone.protonRemove();return appConnections()
 case 'selectCalendar':
  modal.close();agenda=[];calendarSource=k;agendaIssue='';render();appConnections()
  phone.selectCalendar?.(k);return
 case 'refreshCalendars':phone.reloadCalendar?.();return
 case 'calendarAccess':modal.close();return phone.open('permission')
 case 'calendarManage':modal.close();return phone.open('permissions')
 case 'flash':return phone.flashlight?.(k)
 case 'layout':look.cards=!look.cards;return appearance()
 case 'command':return command()
 case 'macro':return macroAction(k,action.split(':')[2])
 case 'macros':return macroList()
 case 'notifications':return openNotices()
 case 'noticeOptions':return noticeSettings()
 case 'alert':return noticeAction(action)
 case 'universal':return universalSettings()
 case 'searchToggle':return searchToggle(k)
 case 'event':return openSearchEvent(i)
 case 'match':
  if(i!==searchSerial||incognito)return
  sourcesBridge?.select(i,Number(action.split(':')[2]));return goHome()
 case 'bar':return barAction(k,action.split(':')[2])
 case 'pinChoice':return pinChoice(action.slice(10))
 case 'hiddenApps':return manageHidden()
 case 'hide':return toggleHidden(action.slice(5))
 case 'incognito':{
  const text=$('#query')?.value
  incognito=!incognito;recentSettings=[];macroPending=null;clearRecents();render()
  if(screen==='privacySettings')return privacySettings()
  command();$('#query').value=text;answers()
  return notice(incognito?'Learning paused until switched off or KRNL restarts':'Incognito off')
 }
 case 'offline':
  state.offline=!state.offline
  if(state.offline){stopProton();pending.clear();resetWeatherAlerts()}
  save();privacySettings()
  if(!state.offline){update();syncProton()}
  return notice(state.offline?'New feed requests paused · cached data remains':'Feeds enabled')
 case 'special':return specialCommand(false)
 case 'web':return specialCommand(true)
 case 'guide':return guide()
 case 'prefill':command();$('#query').value=k+' ';answers();return
 case 'execute':return executeTerminal()
 case 'executeConfirmed':return executeTerminal(true)
 case 'nextEvent':return nextEvent()
 case 'tomorrow':return tomorrow()
 case 'diagnostics':return diagnostics()
 case 'reminders':return reminderList()
 case 'cancelReminder':device?.cancelReminder(k);return reminderList()
 case 'run':commandChosen(k);goHome();return act(cmds[k])
 case 'system':return systemInfo()
 case 'music':return mediaPanel()
 case 'player':return switchPlayer(k)
 case 'media':
  if(k==='up'||k==='down'){
   phone.media?.(k,0);refreshVolumeSoon();return
  }
  if(playback.mode!=='session'||!playback[k])return notice('No supported media control')
  return phone.media?.(k,playback.id)
 case 'widgets':return customize()
 case 'widget':{
  if(state.grid?.[k]?.locked)return notice('Unlock this widget in Arrange Home first')
  if(k==='notifications'&&!noticePrefs.enabled&&!state.widgets.includes(k))return noticeSettings()
  let y=sheet.scrollTop
  if(state.widgets.includes(k))state.widgets=state.widgets.filter(w=>w!==k)
  else state.widgets.push(k)
  upgradeLayout(state)
  save();if(screen==='widgetInfo')widgetInfo(k);else customize();sheet.scrollTop=y;return
 }
 case 'adaptive':if(Object.values(state.grid||{}).some(p=>p.locked))return notice('Unlock widgets before switching to automatic layout')
  delete state.grid;upgradeLayout(state);save();return customize()
 case 'defaults':return styleDialog('Reset Home widgets?', '<p class="explain">Restore the default widgets and remove custom sizes and positions. Pages, favorites and app connections stay unchanged.</p>'+btn('resetWidgets','Reset widgets','primary'))
 case 'resetWidgets':
  if(!modal.open||!['backup','widgets'].includes(screen))return
  modal.close();delete state.grid;state.hostLayout=0;state.widgets=[...defaultWidgets];save()
  return screen==='backup'?backupMenu('Home widgets reset'):customize()
 case 'backup':return backupAction(k)
 case 'layoutTransfer':if(screen==='backup')leaveBackup();return layoutTransfer()
 case 'selectLayout':$('#layoutCode').focus();$('#layoutCode').select();return
 case 'applyLayout':return applyLayout()
 case 'settings':return settings()
 case 'learning':return learningSettings()
 case 'toggleLearning':state.learning=state.learning===false;if(!state.learning)clearRecents();save();return learningSettings()
 case 'confirmClearUsage':
  modal.innerHTML='<h2 id="dialogTitle">Clear learned scores?</h2><p class="explain">Reset app and command rankings and time-based scores. Favorites and aliases stay unchanged.</p><div class="dialogButtons">'+btn('dismiss','Cancel')+btn('clearUsage','Clear','primary')+'</div>'
  return modal.showModal()
 case 'clearUsage':
  modal.close()
  usage.clear();clearRecents()
  backupUndo=null
  const periodsCleared=clearPeriods()
  render()
  notice(storeUsage()&&periodsCleared?'Learned scores cleared':'Could not clear saved scores')
  return learningSettings()
 case 'apps':
  show('apps',screen==='homeSettings'?'Favorite apps':'All apps',(canSpace&&!spacePrefs.stealth?row('space:open','Private Space','Unlock / Open ↗'):'')+
   '<input id="search" type="search" placeholder="Search apps"><p>Star up to four favorites</p><div id="list"></div>')
  $('#search').oninput=filterApps;filterApps();return
 case 'open':phone.open(k);if(screen==='apps'||screen==='command')goHome();return
 case 'pin':if(state.fav.includes(k))state.fav=state.fav.filter(x=>x!==k);else if(state.fav.length<4)state.fav.push(k);else return notice('Four favorites already pinned');save();return filterApps()
 case 'alarm':return clockTap()
 case 'tile':return editTile(k)
 case 'cancelEdit':case 'back':return goBack()
 case 'playlist':return playlist()
 case 'option':case 'adjust':case 'color':case 'storeColor':case 'design':return designAction(action)
 case 'landscapeSharing':case 'odmtLandscape':case 'odmtSharing':case 'lstnSharing':case 'themeSharing':
  return toggleAppSharing(a)
 case 'appearance':return appearance(true)
 case 'filterLooks':return filterLooks(k)
 case 'colors':return gallery(true)
 case 'art':return gallery(false)
 case 'theme':if(look.slot==='theme')look.theme=themes[i];else look.design.dark=themes[i];modal.close();return appearance()
 case 'scene':look.scene=k;modal.close();return appearance()
 case 'cancelLook':return goBack()
 case 'applyLook':
  if(!validDesign())return
  state.cards=look.cards;state.twelve=look.twelve
  state.design=designPrefs(look.design);state.theme=look.theme;state.plain=look.scene==='NONE'
  if(!state.plain)state.scene=look.scene
  save();sendSpaceConfig();notice('Appearance applied');return appearance(true)
 case 'format':look.twelve=!look.twelve;return appearance()
 case 'feeds':return sources()
 case 'timing':return show('timing','Page rotation & sleep',select('interval','Page duration',{0:'Manual',15:'15 seconds',60:'1 minute',300:'5 minutes',900:'15 minutes',3600:'1 hour'},state.interval)+field('sleep','Sleep from',state.sleep,'time')+field('until','Wake at',state.until,'time')+row('clear','Clear sleep times')+row('resetSetting','Reset one setting')+editButtons('apply','Save schedule'))
 case 'clear':$('#sleep').value=$('#until').value='';return
 case 'retryWeather':fetchFeed('weather',true);notice('Retrying weather');return
 case 'refresh':if(state.offline)return notice('Offline mode is on');syncProton();update(true);notice('Requested feed refresh');if(screen==='connections')return;break
 case 'next':return move(1)
 case 'prev':return move(-1)
 case 'page':index=i;main.scrollTop=0;return goHome()
 case 'pause':paused=!paused;break
 case 'edit':return editor(i)
 case 'addpage':return editor(state.pages.length)
 case 'weatherPreset':{
  if(screen!=='editor'||state.pages[editing])return
  const name=$('#name')
  if(!name.value.trim()||name.value===name.defaultValue)name.value='Weather'
  $('#pageSlots').innerHTML=weatherEditor(weatherDefaults,true)
  studioPageChange()
  return
 }
 case 'wx':return weatherDetail(k)
 case 'wxAlerts':return requestWeatherAlerts()
 case 'wxGroup':return changeWeatherPanels('group')
 case 'wxChange':return changeWeatherPanels(k,action.split(':')[2])
 case 'first':
  if(hasDraft(false))return notice('Save your page before moving it')
  state.pages.unshift(...state.pages.splice(editing,1));index=0;break
 case 'delete':return styleDialog('Delete page?', '<p class="explain">This removes the page and its unsaved edits. Widget data is kept.</p>'+btn('confirmDeletePage','Delete page','primary'))
 case 'confirmDeletePage':
  if(screen!=='editor'||!modal.open||state.pages.length<=1||!state.pages[editing])return
  modal.close();state.pages.splice(editing,1);index=0;break
 case 'savepage':{
  const weatherPage=!!$('#wxOrder')
  const tiles=weatherPage?val('wxOrder').split(','):[0,1,2,3].map(n=>val('slot'+n)).filter(Boolean)
  if(weatherPage&&!validWeatherPanels(tiles))return notice('Choose at least one weather panel')
  state.pages[editing]={...(pageIcon(val('pageIcon'))?{icon:val('pageIcon')}:{}),name:val('name')||'Page',tiles,...studioSizing(),...(weatherPage?{weatherPage:true,wx:wxDraft()}:{}),from:val('from'),to:val('to'),week:val('days')==='week',off:val('days')==='off'}
  index=editing;main.scrollTop=0
  if(weatherPage)ensureWeatherForecast()
  break
 }
 case 'wake':wake=true;break
 case 'apply':
 if(screen==='timing'&&!!val('sleep')!==!!val('until'))return notice('Set both sleep and wake times or clear both')
 if(screen==='timing'){state.interval=+val('interval');state.sleep=val('sleep');state.until=val('until');wake=false}
 if(screen==='note')state.note=val('note')
 if(screen==='count'){state.event=val('event');state.target=val('target');state.targetTime=val('targetTime');state.targetInstant=Number($('#targetTime').dataset.instant)||null}
 if(screen==='world'){try{new Intl.DateTimeFormat('en',{timeZone:val('zone')})}catch{return notice('Unknown time zone')}state.zone=val('zone')}
 if(screen==='focus'){state.minutes=Math.max(1,Math.min(180,Math.round(+val('minutes'))));state.end=state.end?0:Date.now()+60000*state.minutes}
 break
 }
 save();goHome()
}
document.onclick=e=>{
 if(e.target.matches('[data-picker]'))return openPicker(e.target)
 if(screen==='preview'&&main.contains(e.target))return
 if(Date.now()<suppressUntil&&main.contains(e.target))return
 if(canSpace&&zero.clock&&index===-1&&spacePrefs.double&&e.target.closest('.date')){
  if(clockTimer){clearTimeout(clockTimer);clockTimer=null;return spaceAction('lock')}
  clockTimer=setTimeout(()=>clockTimer=null,340);return
 }
 const b=e.target.closest('button');if(b)act(b.dataset.action)}
document.onkeydown=e=>{if(e.isComposing||commandKey(e))return;if(e.target.matches?.('input[data-picker]')&&['Enter',' '].includes(e.key)){e.preventDefault();return openPicker(e.target)}if(e.key==='Escape'){e.preventDefault();return goBack()}if(e.key==='Enter'&&['protonLink','sourceInput'].includes(e.target.id)){e.preventDefault();return e.target.id==='protonLink'?act('protonConnect'):modal.querySelector('.primary').click()}if(e.key==='Enter'&&e.target.id==='query'){e.preventDefault();if(!modal.open)selectedCommand()?.click()}}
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
 if(screen==='preview')return
 clearTimeout(holdTimer)
 if(sleeping())return
 if(e.touches.length===2&&canSpace&&spacePrefs.swipe){
  pair=Array.from(e.touches,t=>[t.identifier,t.clientX,t.clientY])
  start=null;e.preventDefault();return
 }
 if(e.touches.length!==1)return stopGesture()
 start=e.touches[0]
 const logo=e.target.closest('[data-action="launcherMenu"]')
 const widget=index===-1?widgetAt(e.target):''
 if(logo||widget||canSpace&&spacePrefs.hold&&e.target.closest('.prompt')){
  holdTimer=setTimeout(()=>{
   if(screen||document.hidden||!start)return
   suppressUntil=Date.now()+850;stopGesture()
   if(logo)editHome();else if(widget)widgetInfo(widget);else spaceAction('open')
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
 if(e.target.closest('.wxHours,.wxPlot,nav')&&Math.abs(x)>Math.abs(y))return
 if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)){e.preventDefault();move(x<0?1:-1)}
 else if(y< -85&&!e.target.closest('.homepage:not(.terminal) .w-rss')&&main.scrollHeight<=main.clientHeight){e.preventDefault();act('apps')}
},{passive:false})
document.addEventListener('visibilitychange',()=>{
 configureNotices(true)
 paintDates()
 updateHeader();refreshWidgetSample()
 if(document.hidden){if(screen==='backupPass'||screen==='backupReview')backupMenu();clearSearchView();receiveMedia({mode:'off'});stopGesture();clearTimeout(clockTimer);clockTimer=null}
})
function resumeHome(){
 odmtSceneSent=sharedOdmt=sharedLstn=sharedName=sharedScene=''
 if(screen==='syncOverview'&&!modal.open)syncOverview()
 if(screen==='lstn')lstnSettings()
 if(screen==='connections')appConnections()
 if(screen==='odmt')odmtSettings()
 if(screen==='zero')zeroSettings()
 requestDaily();configureNotices(true)
 if(screen==='universal')universalSettings()
 stopGesture();checkProton();render();update()
}
let minute=-1
setInterval(()=>{
 if(document.hidden)return
 let now=new Date
 if(!range(state.sleep,state.until)||Date.now()-last>300000)wake=false
 if(!screen&&!sleeping()&&!paused&&state.interval&&Date.now()-last>=state.interval*1000)move(1,true)
 if(now.getMinutes()!==minute){
  minute=now.getMinutes();checkProton();render();update()
  if(screen==='weatherDetail'&&openWeatherPanel==='alerts'&&alertState?.items)weatherDetail('alerts')
  if(!proton.active&&agenda&&minute%5===0)phone.reloadCalendar?.()
 }
 else if(state.end&&state.end>=Date.now()-1500&&!screen&&(state.pages[index]?.tiles||state.widgets).includes('focus'))render()
},1000)
window.addEventListener('resize',()=>{fitClock();fitDashboard()})
resumeHome()
if(records.blocked?.size)notice('Protected storage unavailable. Unlock and restart KRNL to retry.')
