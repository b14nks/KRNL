'use strict'
const feeds=['weather','rss','custom']
const refreshMs=30*60*1000
const retryMs=5*60*1000
const pending=new Map(),retryAfter=new Map()
let weatherError=''

function normalizeSource(kind,input){
 if(input==='')return ''
 const value=typeof input==='string'?input.trim():''
 if(/calendar\.(?:proton\.me|protonmail\.com)\b/i.test(value))
  throw Error('Use Proton Calendar to keep your sharing link encrypted.')
 if(kind==='weather'){
  if(!value||value.includes('://')||value.length>160)
   throw Error('Enter a city, ZIP code or coordinates. Do not enter a URL.')
  return value
 }
 try{
  const url=new URL(value)
  if(url.protocol!=='https:'||url.username||url.password)throw Error()
  return url.href
 }catch{throw Error('Enter an HTTPS URL without a username or password.')}
}
// Apply the same rules to older saved values before any request is made.
for(const kind of feeds){
 if(state[kind]===undefined)continue
 try{state[kind]=normalizeSource(kind,state[kind])}
 catch{delete state[kind]}
}

function validFeed(kind,data){
 if(kind==='rss')return Array.isArray(data)&&data.every(title=>typeof title==='string')
 if(!isRecord(data))return false
 if(kind==='custom')return true
 const {current,daily}=data
 if(!isRecord(daily))return false
 if(daily.time!==undefined&&(!Array.isArray(daily.time)||!daily.time.every(Number.isFinite)))return false
 const count=daily.time?.length||1
 return typeof data.city==='string'&&Number.isFinite(current?.temperature_2m)&&
  Number.isFinite(current.weather_code)&&['temperature_2m_min','temperature_2m_max'].every(key=>
   Array.isArray(daily?.[key])&&daily[key].length>=count&&daily[key].every(Number.isFinite))
}
function feedText(value,limit){
 const text=typeof value==='object'?JSON.stringify(value):String(value)
 return text.slice(0,limit)
}
function loadCache(){
 const stored=readRecord('cache'),result={}
 for(const kind of feeds){
  const entry=stored[kind]
  if(state[kind]&&Number.isFinite(entry?.time)&&validFeed(kind,entry.data))result[kind]=entry
 }
 return result
}
const cache=loadCache()
function persistCache(){
 try{records.setItem('cache',JSON.stringify(cache))}
 catch{
  try{records.removeItem('cache')}catch{}
  notice('Feed cache unavailable. Using memory only.')
 }
}
function fetchFeed(kind,force=false){
 const source=state[kind],now=Date.now()
 if(state.offline||!source||pending.get(kind)===source)return
 const age=now-cache[kind]?.time
 const needsExtended=kind==='weather'&&needsWeatherForecast()
 if(!force&&(now<retryAfter.get(kind)||(!needsExtended&&age>=0&&age<refreshMs)))return
 pending.set(kind,source)
 try{phone.fetch(kind==='weather'?weatherFeedKind():kind,source)}catch{receiveData(kind,source,null)}
}
function update(force=false){
 if(!sleeping())for(const kind of feeds)fetchFeed(kind,force)
}
function receiveData(kind,source,data){
 if(state.offline||!feeds.includes(kind)||state[kind]!==source||!source)return
 pending.delete(kind)
 const valid=validFeed(kind,data)
 if(kind==='weather')weatherError=valid?'':data?.error||'Weather request failed. Check network.'
 if(valid){
  retryAfter.delete(kind)
  cache[kind]={time:Date.now(),data}
 }else{
  retryAfter.set(kind,Date.now()+retryMs)
  if(cache[kind])cache[kind].failed=true
  notice(kind==='weather'?weatherError:panels[kind]+' unavailable')
 }
 persistCache()
 render()
 if(kind==='weather'&&['sun','rain','wind'].includes(screen))skyPanel(screen)
 if(kind==='weather'&&screen==='weatherDetail')weatherDetail(openWeatherPanel)
 if(kind==='weather'&&screen==='feeds'&&!modal.open)sources()
}
function changeSource(kind,value){
 pending.delete(kind)
 retryAfter.delete(kind)
 if(kind==='weather'){weatherError='';resetWeatherAlerts()}
 state[kind]=value
 delete cache[kind]
 persistCache()
 save()
 update()
}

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
