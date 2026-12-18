'use strict'
// Weather pages share the existing forecast cache and refresh cadence.
function weatherFeedKind(){
 const pages=state.pages.filter(p=>p.weatherPage)
 return !pages.length?'weather':pages.some(p=>p.tiles.includes('air')||p.tiles.includes('pollen'))?'weatherAir':'weatherPage'
}
function needsWeatherForecast(){
 const data=cache.weather?.data
 const kind=weatherFeedKind()
 return kind!=='weather'&&(!data?.extended||kind==='weatherAir'&&!data.airRequested)
}
function ensureWeatherForecast(){
 if(needsWeatherForecast())fetchFeed('weather')
}
function weatherEditor(keys,fresh=false){
 const value=keys.join(',')
 return '<input id="wxOrder" type="hidden" data-initial="'+(fresh?'':value)+'" value="'+value+'">'+
  '<div id="wxList">'+weatherChoices(keys)+'</div>'
}
function weatherChoices(keys){
 const control=(key,op,label,icon)=>'<button type="button" data-action="wxChange:'+op+':'+key+'" aria-label="'+esc(label+' '+weatherPanels[key])+'">'+icon+'</button>'
 const hidden=Object.keys(weatherPanels).filter(k=>!keys.includes(k))
 return '<p>Shown · '+keys.length+'</p><div class="explain">Move panels with the arrows. Changes apply when you save the page.</div>'+
  keys.map((k,i)=>'<div class="wxChoice"><span>'+esc(weatherPanels[k])+'</span>'+
   (i?control(k,'up','Move up','↑'):'<i></i>')+(i<keys.length-1?control(k,'down','Move down','↓'):'<i></i>')+
   control(k,'hide','Hide','−')+'</div>').join('')+
  (hidden.length?'<p>Available panels</p>'+hidden.map(k=>'<div class="wxChoice"><span>'+esc(weatherPanels[k])+'</span>'+control(k,'add','Show','＋')+'</div>').join(''):'')+
  '<div class="explain">Air quality and pollen use Open-Meteo’s air service. Alerts and radar require separate taps.</div>'
}
function changeWeatherPanels(op,key){
 const order=$('#wxOrder')
 if(!order||screen!=='editor'||!known(key,weatherPanels))return
 const keys=order.value.split(','),i=keys.indexOf(key)
 if(op==='add'&&i<0)keys.push(key)
 else if(op==='hide'&&i>=0){
  if(keys.length===1)return notice('Keep at least one panel')
  keys.splice(i,1)
 }else if(i>=0&&(op==='up'||op==='down')){
  const n=i+(op==='up'?-1:1)
  if(n<0||n>=keys.length)return
  keys.splice(n,0,keys.splice(i,1)[0])
 }else return
 order.value=keys.join(',')
 $('#wxList').innerHTML=weatherChoices(keys)
 const next=op==='hide'?keys[Math.min(i,keys.length-1)]:key
 const target=$('[data-action="wxChange:'+op+':'+next+'"]')||$('[data-action="wxChange:hide:'+next+'"]')
 target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})
}
const wxNum=Number.isFinite
const wxTemp=t=>wxNum(t)?Math.round(state.f?t*1.8+32:t)+'°':'—'
const wxPct=n=>wxNum(n)?Math.round(n)+'%':'—'
const wxLength=(n,unit,ratio,imperial)=>wxNum(n)?Math.round(n*(state.f?ratio:1)*10)/10+' '+(state.f?imperial:unit):'—'
function wxClock(t,v){return wxNum(t)?cityTime(t,v):'—'}
function wxHours(d,v){
 const h=v?.hourly,now=+d/1000
 if(!Array.isArray(h?.time))return []
 return h.time.flatMap((t,i)=>wxNum(t)&&t<=now+86400&&t>now-3600?[{t,i}]:[])
}
const wxSmall=s=>'<small>'+esc(s)+'</small>'
const wxBig=s=>'<strong>'+esc(s)+'</strong>'
const wxSvg=(w,h,body)=>'<svg class="wxArt" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'+body+'</svg>'
function wxGraph(hours,h,now){
 const a=hours.map(x=>h.temperature_2m?.[x.i]),b=hours.map(x=>h.apparent_temperature?.[x.i])
 const vals=a.concat(b).filter(wxNum)
 if(vals.length<2||hours.length<2)return wxSmall('Temperature curve unavailable')
 const min=Math.min(...vals),max=Math.max(...vals)
 const x=i=>6+288*i/(hours.length-1),y=t=>max===min?38:65-54*(t-min)/(max-min)
 function series(arr,cls){
  return '<g class="'+cls+'"><path d="'+arr.map((t,i)=>wxNum(t)?(wxNum(arr[i-1])?'L':'M')+x(i)+' '+y(t):'').join(' ')+'"/>'+
   arr.map((t,i)=>wxNum(t)?'<circle cx="'+x(i)+'" cy="'+y(t)+'" r="1.8" fill="currentColor" stroke="none"/>':'').join('')+'</g>'
 }
 const mark=x((now-hours[0].t)/3600)
 return wxSvg(300,76,'<path class="wxGrid" d="M6 11H294 M6 38H294 M6 65H294"/>'+
  (mark>=6&&mark<=294?'<path d="M'+mark+' 3V73" stroke-dasharray="2 3"/>':'')+series(b,'wxFeels')+series(a,'wxActual'))+
  wxSmall('Range '+wxTemp(min)+' – '+wxTemp(max)+' · '+(document.body.dataset.theme==='Nothing'?'faint dots':'dashes')+' show feels like')
}
function wxCompass(current){
 const n=current.wind_direction_10m
 if(!windReadings(current).direction)return ''
 return wxSvg(100,100,'<circle cx="50" cy="50" r="38" class="wxGrid"/>'+
  Array.from({length:32},(_,i)=>'<path transform="rotate('+i*11.25+' 50 50)" d="M50 12v'+(i%4?3:7)+'"/>').join('')+
  '<text x="50" y="10" font-size="10" text-anchor="middle" fill="currentColor" stroke="none">N</text>'+
  '<path transform="rotate('+n+' 50 50)" class="wxActual" d="M50 77V23L43 41M50 23L57 41" stroke-width="4"/>')
}
function wxMoon(m){
 const a=Math.cos(2*Math.PI*m.phase),r=Math.abs(a)*28
 return wxSvg(80,66,'<circle cx="40" cy="33" r="28" opacity=".35"/><path transform="'+(m.phase>.5?'translate(80 0) scale(-1 1)':'translate(0 0)')+
  '" fill="currentColor" stroke="none" d="M40 5A28 28 0 0 1 40 61A'+r+' 28 0 0 '+(a<0?1:0)+' 40 5Z"/>')
}
function wxSun(now,rise,set){
 const f=Math.min(1,Math.max(0,(now-rise)/(set-rise)))
 return wxSvg(160,72,'<path class="wxGrid" d="M5 62H155"/><path stroke-dasharray="3 4" d="M10 62Q80 -42 150 62"/>'+
  (now>=rise&&now<=set?'<circle class="wxActual" fill="currentColor" cx="'+(10+140*f)+'" cy="'+(62-208*f*(1-f))+'" r="7"/>':''))
}
// Estimate -4° to +6° solar elevation from the forecast's solar noon and observer latitude.
function wxGolden(d,v,rise,set){
 const latitude=v.pointLat??v.latitude
 if(!wxNum(latitude))return null
 const rad=Math.PI/180,lat=latitude*rad,noon=(rise+set)/2
 const day=(noon*1000-Date.UTC(d.getUTCFullYear(),0,0))/86400000
 const decl=23.44*rad*Math.sin(2*Math.PI*(day-81)/365.2422)
 const offset=h=>Math.acos((Math.sin(h*rad)-Math.sin(lat)*Math.sin(decl))/(Math.cos(lat)*Math.cos(decl)))*43200/Math.PI
 const first=offset(-4),last=offset(6)
 if(!wxNum(first)||!wxNum(last))return null
 const span=(a,b)=>cityTime(a,v)+' – '+cityTime(b,v)
 return [span(noon-first,noon-last),span(noon+last,noon+first)]
}
function wxAqi(n){
 return n<=50?'Good':n<=100?'Moderate':n<=150?'Unhealthy for sensitive groups':n<=200?'Unhealthy':n<=300?'Very unhealthy':'Hazardous'
}
function wxUv(n){
 return n<3?'Low':n<6?'Moderate':n<8?'High':n<11?'Very high':'Extreme'
}
function wxRainTime(d,h,hours){
 const now=+d/1000,forecast=hours.filter(x=>x.t>now)
 const wet=i=>{
  const rain=h.rain?.[i],showers=h.showers?.[i]
  return wxNum(rain)&&wxNum(showers)?rain+showers>0:null
 }
 if(!forecast.length||wet(forecast[0].i)===null)return ''
 const raining=wet(forecast[0].i)
 for(const {t,i} of forecast){
  if(wet(i)===null)return ''
  if(wet(i)!==raining){
   const mins=Math.ceil((t-3600-now)/60)
   return wxBig('~'+Math.floor(mins/60)+'h '+mins%60+'m')+wxSmall(raining?'Until a dry hour':'Until a wet hour')
  }
 }
 return wxBig(raining?'Rain each hour':'No rain forecast')+wxSmall('Next '+forecast.length+' hours')
}
function wxPanel(k,d,v,detail=false){
 const moon=moonAt(d),now=+d/1000
 if(k==='alerts')return wxAlerts(v,detail)
 if(k==='radar')return wxBig('Radar snapshot')+wxSmall(state.offline?'Offline':v?'Tap to load · RainViewer':'Set weather city')
 if(k==='moon'){
  const next=now+((1.5-moon.phase)%1)*29.530588853*86400
  return wxMoon(moon)+wxBig(moon.name)+wxSmall('≈ '+moon.light+'% illuminated')+
   wxSmall('Full moon ≈ '+new Date(next*1000).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:v?.timezone||'UTC'}))
 }
 if(!v)return wxSmall(!state.weather?'Set weather city':weatherError||'Forecast unavailable')
 if(k==='weather')return tile(k,d)
 if(k==='wind')return wxCompass(v.current)+windTile(cache.weather)
 if(k==='astronomy'||k==='rain')return tile(k,d)
 const h=v.hourly||{},daily=v.daily,c=v.current,air=v.air||{},idx=forecastDay(d,v)
 const hours=wxHours(d,v),i=hours.find(x=>x.t<=now)?.i,at=key=>h[key]?.[i]
 const today=key=>daily[key]?.[idx],rise=today('sunrise'),set=today('sunset')
 const validSun=!!sunAt(d,v)
 const missing=wxSmall('Forecast unavailable')
 if(k==='week'){
  const days=daily.time?.slice(idx,idx+7)||[]
  return days.map((time,j)=>{
   const n=idx+j,label=new Date((time+43200)*1000).toLocaleDateString('en-US',{weekday:'short',timeZone:v.timezone||'UTC'})
   const code=daily.weather_code?.[n]
   return '<div class="wxDay"><b>'+esc(label)+'</b><span>'+esc(wxNum(code)?conditions(code):'—')+'</span><span>'+wxPct(daily.precipitation_probability_max?.[n])+'</span><b>'+
    wxTemp(daily.temperature_2m_min[n])+' / '+wxTemp(daily.temperature_2m_max[n])+'</b></div>'
  }).join('')||missing
 }
 if(k==='hourly'||k==='graph'){
  if(!hours.length)return missing
  const data=hours.slice(0,24)
  const graph=wxGraph(data,h,now)
  if(k==='graph'&&!detail)return graph+'<div class="wxEnds">'+[0,Math.floor(data.length/2),data.length-1].map(n=>'<span>'+esc(cityTime(data[n].t,v))+'</span>').join('')+'</div>'
  if(detail)return graph+'<p>Hour · temperature / feels like · precipitation</p>'+data.map(x=>stat(cityTime(x.t,v),wxTemp(h.temperature_2m?.[x.i])+' / '+wxTemp(h.apparent_temperature?.[x.i])+' · '+wxPct(h.precipitation_probability?.[x.i]))).join('')
  return '<div class="wxHours">'+data.map(x=>'<div>'+wxSmall(cityTime(x.t,v))+wxBig(wxTemp(h.temperature_2m?.[x.i]))+
   wxSmall(wxNum(h.weather_code?.[x.i])?conditions(h.weather_code[x.i]):'—')+wxSmall(wxPct(h.precipitation_probability?.[x.i]))+'</div>').join('')+'</div>'
 }
 if(k==='rainTime')return (wxRainTime(d,h,hours)||missing)+wxSmall('Hourly estimate')
 if(k==='golden'){
  const windows=validSun&&wxGolden(d,v,rise,set)
  return windows?wxSmall('Morning · approx.')+wxBig(windows[0])+wxSmall('Evening · approx.')+wxBig(windows[1]):wxSmall('No complete windows available')
 }
 if(k==='sunPath')return validSun?wxSun(now,rise,set)+wxSmall('↑ '+cityTime(rise,v)+' · ↓ '+cityTime(set,v))+wxSmall(now<rise||now>set?'Below horizon':'Daylight progress'):missing
 if(k==='daylight'){
  const seconds=today('daylight_duration'),before=daily.daylight_duration?.[idx-1]
  if(!wxNum(seconds))return missing
  const minutes=Math.round(seconds/60),diff=Math.round((seconds-before)/60)
  return wxBig(Math.floor(minutes/60)+'h '+minutes%60+'m')+wxSmall(wxNum(before)?(diff>0?'+':'')+diff+' min vs yesterday':'No comparison')
 }
 if(k==='pressure'){
  const pressure=at('pressure_msl'),prev=h.pressure_msl?.[i-3]
  if(!wxNum(pressure))return missing
  const delta=Math.round((pressure-prev)*10)/10
  return wxBig(Math.round(pressure)+' hPa')+wxSmall('Sea level')+(wxNum(prev)?wxSmall((delta>0?'↑ +':delta<0?'↓ ':'Steady ')+delta+' hPa · 3h'):'')
 }
 if(k==='uv'){
  const uv=at('uv_index'),peak=today('uv_index_max')
  if(!wxNum(uv))return missing
  const level=Math.round(uv)
  return wxBig(level+' · '+wxUv(level))+(wxNum(peak)?wxSmall('Peak '+Math.round(peak)):'')+
   wxSmall(level>=8?'Limit midday sun · cover up':level>=3?'Shade · sunscreen · hat':'Low UV exposure')
 }
 if(k==='air'){
  if(!wxNum(air.us_aqi))return wxSmall('Air quality unavailable')
  const aqi=Math.round(air.us_aqi)
  return wxBig(aqi+' US AQI')+wxSmall(wxAqi(aqi))+
   [['PM2.5',air.pm2_5],['PM10',air.pm10],['Ozone',air.ozone]].map(([label,n])=>wxNum(n)?wxSmall(label+' '+n+' μg/m³'):'').join('')
 }
 if(k==='pollen'){
  const types=['Alder','Birch','Olive','Grass','Mugwort','Ragweed']
  const rows=types.map(name=>[name,air[name.toLowerCase()+'_pollen']]).filter(([,n])=>wxNum(n))
  return rows.length?wxSmall('Grains/m³')+rows.map(([name,n])=>wxSmall(name+' · '+n)).join(''):wxSmall('No local data · seasonal European coverage')
 }
 if(k==='humidity'){
  const dew=at('dew_point_2m')
  return wxBig(wxPct(c.relative_humidity_2m))+wxSmall('Dew point '+wxTemp(dew))+(wxNum(dew)?wxSmall(dew>20?'Very humid':dew>16?'Humid':dew<5?'Dry':'Comfortable'):'')
 }
 if(k==='visibility'){
  const meters=at('visibility')
  return wxNum(meters)?wxBig(wxLength(meters/1000,'km',.621371,'mi'))+wxSmall([45,48].includes(c.weather_code)?'Fog':meters<1000?'Low visibility':'Horizontal visibility'):missing
 }
 if(k==='cloud')return wxBig(wxPct(at('cloud_cover')))+['low','mid','high'].map(level=>wxSmall(level+' · '+wxPct(at('cloud_cover_'+level)))).join('')
 if(k==='snow'){
  const cm=today('snowfall_sum'),height=at('freezing_level_height')
  const next=hours.find(x=>x.t>now&&h.snowfall?.[x.i]>0)
  return wxBig(wxLength(cm,'cm',1/2.54,'in'))+wxSmall('Snowfall today')+
   (next?wxSmall('Snow by '+cityTime(next.t,v)):'')+wxSmall('Freezing level '+wxLength(height,'m',3.28084,'ft'))
 }
 if(k==='comfort'){
  const feels=c.apparent_temperature,humidity=c.relative_humidity_2m,wind=c.wind_speed_10m
  const chance=h.precipitation_probability?.[hours.find(x=>x.t>now)?.i]
  if(![feels,humidity,wind,chance].every(wxNum))return missing
  const factors=[feels<8?'Cold':feels>28?'Hot':'Mild',humidity>=75?'Humid':'',wind>=30?'Windy':'',chance>=50?'Precipitation likely':''].filter(Boolean)
  return wxBig(factors.join(' · '))+wxSmall('Feels '+wxTemp(feels)+' · '+wxPct(humidity)+' RH')+wxSmall(windReadings(c).speed+' · '+wxPct(chance)+' precip.')
 }
 if(k==='history'){
  const pair=n=>wxTemp(daily.temperature_2m_min[n])+' / '+wxTemp(daily.temperature_2m_max[n])
  return idx>0?wxSmall('Today · low / high')+wxBig(pair(idx))+wxSmall('Yesterday · model')+wxBig(pair(idx-1)):missing
 }
 return missing
}
let alertTicket=0,alertState=null,openWeatherPanel=''
function resetWeatherAlerts(){alertTicket++;alertState=null}
function wxAlerts(v,detail){
 if(!v)return wxSmall('Set a weather city and refresh')
 if(v.country&&!['US','PR','GU','VI','AS','MP'].includes(v.country))return wxSmall('Outside U.S. alert coverage')
 if(state.offline)return wxSmall('Alerts unavailable offline')
 const a=alertState?.source===state.weather?alertState:null
 const action=detail?'<p class="explain">Check U.S. National Weather Service alerts for the forecast location, rounded to 3 decimal places. On demand only. Keep official emergency alerts enabled.</p>'+row('wxAlerts','Check NWS alerts','↻'):''
 if(a?.pending)return wxSmall('Checking alerts…')
 if(!a?.items)return wxBig(a?'Check unavailable':'Check U.S. alerts')+wxSmall('National Weather Service')+action
 const fresh=Date.now()>=a.time&&Date.now()-a.time<600000
 const active=a.items.filter(e=>Date.parse(e.expires)>Date.now()&&(!e.ends||Date.parse(e.ends)>Date.now()))
 const text=!fresh||active.length!==a.items.length?'Check again':active.length?active.length+' active · '+active[0].event:'None reported at check'
 return wxBig(text)+wxSmall('NWS · checked '+new Date(a.time).toLocaleString())+action+
  (detail&&fresh?active.map(e=>'<article><h3>'+esc(e.headline||e.event)+'</h3><p>'+esc(e.description||'')+'</p><p>'+esc(e.instruction||'')+'</p>'+wxSmall('Expires '+new Date(e.expires).toLocaleString())+'</article>').join(''):'')
}
function requestWeatherAlerts(){
 const v=cache.weather?.data
 if(state.offline||screen!=='weatherDetail'||openWeatherPanel!=='alerts'||alertState?.pending)return
 if(!phone.weatherAlerts||!wxNum(v?.pointLat)||!wxNum(v?.pointLon))return notice('Alerts unavailable. Refresh the forecast.')
 alertState={source:state.weather,pending:true}
 weatherDetail('alerts')
 const ticket=++alertTicket
 try{phone.weatherAlerts(ticket,v.pointLat,v.pointLon)}catch{receiveWeatherAlerts(ticket,null)}
}
function receiveWeatherAlerts(ticket,items){
 if(ticket!==alertTicket||state.offline||!alertState||alertState.source!==state.weather)return
 const valid=Array.isArray(items)&&items.every(e=>typeof e?.event==='string'&&wxNum(Date.parse(e.expires)))
 alertState={source:state.weather,time:Date.now(),items:valid?items:null}
 render()
 if(screen==='weatherDetail'&&openWeatherPanel==='alerts')weatherDetail('alerts')
}
function weatherPage(page,d){
 const entry=cache.weather,v=entry?.data
 const source=v?v.city+' · '+(staleForecast(entry)?'Cached '+new Date(entry.time).toLocaleDateString()+' ':'')+cityTime(entry.time/1000,v)+' · '+(v.timezone||'UTC').replaceAll('_',' '):
  !state.weather?'Set a weather city':weatherError||(state.offline?'Offline · no cached forecast':'Waiting for forecast')
 const full=['alerts','weather','hourly','graph','week']
 return '<div class="wxTools">'+btn('feeds',esc(source),'wxSource')+btn('edit:'+index,'Edit panels')+'</div>'+
  '<section class="wxPage">'+page.tiles.map((k,i)=>{
   const title='<h3><span class="wxTitle">'+(isEva()?pad(i+1)+' / ':'')+esc(weatherPanels[k])+'</span><span>↗</span></h3>'
   const classes='tile wxCard wx-'+k+(full.includes(k)?' wxWide':'')
   const content=wxPanel(k,d,v)
   if(k==='hourly')return '<div class="'+classes+'">'+btn('wx:hourly',title,'wxExpand')+content+'</div>'
   const action=!v&&k!=='moon'&&k!=='astronomy'&&k!=='wind'?'feeds':['weather','astronomy','wind','rain'].includes(k)?'tile:'+k:'wx:'+k
   return btn(action,title+content,classes)
  }).join('')+'</section><div class="wxSources">'+wxSmall('Open-Meteo'+(page.tiles.some(k=>k==='air'||k==='pollen')?' · CAMS air forecasts':''))+
  (state.weather&&!state.offline?btn('sky:update','Refresh forecast ↻'):'')+'</div>'
}
function weatherDetail(key){
 if(!known(key,weatherPanels))return
 openWeatherPanel=key
 const entry=cache.weather,v=entry?.data
 if(key==='radar'){
  radarJob++
  return show('radarMap','Radar map','<div id="radar">'+(v?radarPrompt(v):'<p>Set a weather city first.</p>')+'</div>'+row('feeds','Weather settings'))
 }
 const source=v?'<p class="explain">'+esc(v.city)+' · '+esc(v.timezone||'UTC')+'<br>Open-Meteo · '+(staleForecast(entry)?'Cached ':'')+esc(new Date(entry.time).toLocaleString())+'</p>':''
 const hint={
  pollen:'CAMS via Open-Meteo. Seasonal European coverage. Missing species have no reading.',
  air:'CAMS via Open-Meteo. The U.S. AQI is a model estimate.',
  rainTime:'Estimated from hourly rain and showers. Times refer to the start of an hourly interval.',
  sunPath:'Position shows progress between sunrise and sunset, not compass bearing.',
  golden:'Approximate intervals from −4° to +6° solar elevation. Local terrain can shift them.',
  comfort:'An estimate from apparent temperature, humidity, wind and precipitation probability.',
  history:'Daily model estimates for the forecast location. Values are low / high.',
  moon:'Approximate phase and next full moon based on the mean lunar cycle.',
  week:'Forecast city dates · precipitation probability · low / high'
 }
 show('weatherDetail',weatherPanels[key],source+'<div class="wxDetail">'+wxPanel(key,new Date(),v,true)+'</div>'+
  (hint[key]?'<p class="explain">'+esc(hint[key])+'</p>':'')+
  (state.weather&&!state.offline?row('sky:update','Refresh forecast','↻'):'')+row('feeds','Weather settings'))
}
