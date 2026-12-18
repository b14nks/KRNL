'use strict'
// Approximate phase from the 6 January 2000 new moon and the mean synodic month.
function moonAt(d){
 const turns=(+d-Date.UTC(2000,0,6,18,14))/(29.530588853*86400000)
 const phase=turns-Math.floor(turns)
 const names=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']
 return {phase,name:names[Math.round(phase*8)%8],light:Math.round(50*(1-Math.cos(phase*Math.PI*2)))}
}
function cityTime(sec,v){
 const options={timeZone:v.timezone||'UTC',hour:'2-digit',minute:'2-digit',hour12:!!state.twelve}
 try{return new Date(sec*1000).toLocaleTimeString('en-GB',options)}
 catch{return hm(new Date(sec*1000))+' local'}
}
function sunAt(d,v){
 const i=forecastDay(d,v),day=v?.daily,now=+d/1000
 const start=day?.time?.[i],rise=day?.sunrise?.[i],set=day?.sunset?.[i]
 if(!Number.isFinite(start)||now<start||now>=(day.time[i+1]||start+86400))return null
 if(!Number.isFinite(rise)||!Number.isFinite(set)||set<=rise)return null
 const left=Math.ceil(Math.max(0,set-Math.max(now,rise))/60)
 return {rise:cityTime(rise,v),set:cityTime(set,v),label:left?Math.floor(left/60)+'h '+left%60+'m '+(now<rise?'today':'left'):'After sunset'}
}
function outlook(d,v){
 const h=v?.hourly,now=+d/1000,result=[]
 if(!Array.isArray(h?.time))return result
 for(let i=0;i<h.time.length;i++){
  const t=h.time[i],chance=h.precipitation_probability?.[i],mm=h.precipitation?.[i],code=h.weather_code?.[i]
  // Open-Meteo precipitation describes the hour ending at this timestamp.
  if(!Number.isFinite(t)||t<=now||t>now+43200)continue
  if(!Number.isFinite(chance)||chance<0||chance>100)continue
  const type=code>=95?'Storm':code===45||code===48?'Fog':
   (code>=71&&code<=77)||code===85||code===86?'Snow':code>=51?'Rain':'Precip.'
  result.push({at:cityTime(t,v),chance,mm:Number.isFinite(mm)&&mm>=0?mm:null,type,soon:chance>=50||mm>0||type==='Storm'||type==='Fog'})
 }
 return result
}
function windReadings(current){
 const speed=n=>Number.isFinite(n)&&n>=0?Math.round(state.f?n/1.609344:n)+(state.f?' mph':' km/h'):null
 const deg=current?.wind_direction_10m
 const points=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']
 const direction=Number.isFinite(deg)&&deg>=0&&deg<=360&&current.wind_speed_10m>0?
  points[Math.round(deg/22.5)%16]+' · '+Math.round(deg)+'°':null
 return {speed:speed(current?.wind_speed_10m),gust:speed(current?.wind_gusts_10m),direction}
}
function windTile(entry){
 const {speed,gust,direction}=windReadings(entry?.data.current)
 if(!speed)return '<small>'+(!state.weather?'Set weather city':state.offline?'Wind unavailable offline':'Refresh forecast')+'</small>'
 return '<strong>'+speed+'</strong>'+(direction?'<small>From '+direction+'</small>':'')+
  (gust?'<small>Gusts '+gust+'</small>':'')+(staleForecast(entry)?'<small>Cached</small>':'')
}
function forecastCard(k,d,card){
 const entry=cache.weather,v=entry?.data
 if(k==='astronomy'){
  const sun=sunAt(d,v),moon=moonAt(d)
  return card(k,'sky:sun','Astronomy','<strong>'+esc(sun?sun.label:moon.name)+'</strong><small>'+esc(sun?'↑ '+sun.rise+' · ↓ '+sun.set:'Moon · '+moon.light+'%')+'</small><small>'+esc(sun?moon.name:v?'Solar times unavailable':'Set weather city')+'</small>')
 }
 if(k==='rain'){
  const hours=outlook(d,v),next=hours.find(x=>x.soon)
  const headline=next?next.type+' by '+next.at:hours.length?'Peak '+Math.max(...hours.map(x=>x.chance))+'%':v?'Refresh forecast':'Set weather city'
  return card(k,'sky:rain','Precipitation','<strong>'+esc(headline)+'</strong>'+bars(hours)+'<small>'+esc((staleForecast(entry)?'Cached · ':'')+(next&&next.type!=='Fog'?next.chance+'% · ':'')+'Hourly & radar')+'</small>')
 }
}
function bars(hours){
 return hours.length?'<div class="rainBars" aria-hidden="true">'+hours.map(x=>'<i style="height:'+x.chance+'%"></i>').join('')+'</div>':''
}
const staleForecast=entry=>entry&&(entry.failed||Date.now()-entry.time>3600000||state.offline)
function skyPanel(which){
 if(which!=='radar')radarJob++
 const entry=cache.weather,v=entry?.data,d=new Date(),sun=sunAt(d,v),moon=moonAt(d)
 const source=v?'<p class="explain">'+esc(v.city)+' · '+esc(v.timezone||'UTC')+'<br>Open-Meteo · '+(staleForecast(entry)?'Cached ':'')+esc(new Date(entry.time).toLocaleString())+'</p>':''
 const manage=(state.weather&&!state.offline?row('sky:update','Refresh forecast','↻'):'')+row('feeds','Weather settings')
 if(which==='wind'){
  const {speed,gust,direction}=windReadings(v?.current)
  return show('wind','Wind',source+(speed?stat('Wind speed',speed)+(direction?stat('From',direction):'')+
   (gust?stat('Gusts',gust):''):'<p>'+(!state.weather?'Set a weather city to see wind conditions':'Wind unavailable in this forecast')+'</p>')+manage)
 }
 if(which==='sun')return show('sun','Astronomy',source+
  (sun?stat('Sunrise',sun.rise)+stat('Sunset',sun.set)+stat('Daylight',sun.label):'<p>'+(v?'Solar times unavailable for today':'Set a weather location for solar times')+'</p>')+
  stat('Moon phase',moon.name)+stat('Illuminated','≈ '+moon.light+'%')+manage)
 if(which==='update'){
  fetchFeed('weather',true)
  return notice(pending.has('weather')?'Updating forecast…':'Check weather settings')
 }
 if(which==='radar')return loadRadar(v)
 const hours=outlook(d,v),next=hours.find(x=>x.soon)
 const summary=next?next.type+' possible by '+next.at:hours.length?'Peak chance '+Math.max(...hours.map(x=>x.chance))+'%':'Hourly forecast unavailable'
 show('rain','Precipitation',source+'<h2>'+esc(summary)+'</h2>'+bars(hours)+
  (v?'<div id="radar">'+radarPrompt(v)+'</div>':'')+
  (hours.length?'<p>Hour ending · chance / amount</p>'+hours.map(x=>stat(x.at+(x.soon?' · '+x.type:''),x.chance+'%'+(x.mm==null?'':' · '+x.mm+' mm'))).join(''):'')+manage)
}
function stat(a,b){return '<div class="row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>'}
let radarJob=0,radarOrigin=''
function radarPoint(v){
 return [Math.round((v.pointLat??v.latitude)*10),Math.round((v.pointLon??v.longitude)*10)]
}
function radarPrompt(v){
 if(state.offline)return '<p>Radar unavailable offline</p>'
 const [lat,lon]=radarPoint(v)
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>850||Math.abs(lon)>1800)return '<p>Radar location unavailable</p>'
 return '<h3>'+esc(v.city)+'</h3><p class="explain">Loading a snapshot shares the forecast location rounded to 0.1° with RainViewer. Coverage varies.</p>'+row('sky:radar','Load RainViewer radar')
}
function loadRadar(v){
 const target=$('#radar')
 if(!['rain','radarMap'].includes(screen)||!target||!v||state.offline||!phone.radar)return notice('Radar unavailable')
 target.innerHTML='<p>Loading radar…</p>'
 const point=radarPoint(v)
 radarOrigin=point.join(',')
 phone.radar(++radarJob,...point)
}
function receiveRadar(id,time,image){
 const target=$('#radar')
 if(id!==radarJob||!target||!['rain','radarMap'].includes(screen)||document.hidden||state.offline||!cache.weather?.data)return
 if(radarOrigin!==radarPoint(cache.weather.data).join(',')){target.innerHTML=radarPrompt(cache.weather.data);return}
 if(!Number.isFinite(time)||Math.abs(Date.now()/1000-time)>3600||typeof image!=='string'||image.length>700000||!/^iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(image)){
  target.innerHTML='<p>Recent radar unavailable</p>'+radarPrompt(cache.weather.data);return
 }
 target.innerHTML='<div class="radarFrame"><img alt="Radar centered near forecast location" src="data:image/png;base64,'+image+'"></div>'+btn('radarZoom','Zoom in','wxZoom')+
  '<p class="explain">RainViewer · '+esc(cache.weather.data.city)+' · '+esc(cityTime(time,cache.weather.data))+' · North up. Center marks approximate location. Blank areas may lack coverage.</p>'
}
function countdown(d){
 if(!state.target)return 'Choose a date'
 if(!state.targetTime){
  const days=Math.round((Date.parse(state.target)-Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))/86400000)
  return !Number.isFinite(days)?'Choose a date':days===0?'Today':Math.abs(days)+(Math.abs(days)===1?' day':' days')+(days<0?' ago':'')
 }
 const at=state.targetInstant||Date.parse(state.target+'T'+state.targetTime)
 if(!Number.isFinite(at))return 'Choose a date'
 const minutes=Math.ceil((at-Number(d))/60000)
 if(minutes<=0)return 'Reached'
 return minutes<60?minutes+'m':minutes<1440?Math.floor(minutes/60)+'h '+minutes%60+'m':Math.floor(minutes/1440)+'d '+Math.floor(minutes%1440/60)+'h'
}
function countEditor(){
 show('count','Countdown',field('event','Label',state.event)+field('target','Date',state.target,'date')+
  field('targetTime','Time (optional)',state.targetTime,'time')+editButtons('apply','Save')+
  '<p class="explain">Pick an upcoming Agenda event to copy its date and time. Add your own label. Changes in the calendar won’t move this countdown.</p><div id="dates"></div>')
 const input=$('#targetTime')
 if(state.targetInstant)input.dataset.instant=state.targetInstant
 input.oninput=$('#target').oninput=()=>delete input.dataset.instant
 paintDates()
}
function futureDate(n,all){
 if(!Number.isFinite(n))return false
 if(!all)return n>Date.now()
 const now=new Date()
 return n>Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())
}
function paintDates(){
 if(screen!=='count')return
 const list=$('#dates')
 if(!list)return
 if(document.hidden){list.replaceChildren();return}
 const items=agendaIssue?'':(agenda||[]).map(([title,n,all],i)=>futureDate(n,all)?row('pickDate:'+i,title||'Event',eventTime(n,all)):'').join('')
 list.innerHTML=items||row('feeds','Agenda settings')
}
function pickDate(i){
 if(screen!=='count'||agendaIssue||!agenda?.[i])return
 const [,n,all]=agenda[i],d=new Date(n)
 if(!futureDate(n,all))return paintDates()
 $('#target').value=all?d.toISOString().slice(0,10):d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
 $('#targetTime').value=all?'':hm(d)
 $('#targetTime').dataset.instant=all?'':String(n)
 $('#event').value=''
 sheet.scrollTop=0
}
