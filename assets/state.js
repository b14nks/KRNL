'use strict'
const phone=window.Phone||{battery:()=>83,open:()=>notice('Android only'),fetch:()=>{}}
const panels={agenda:'Agenda',month:'Calendar',note:'Notes',weather:'Weather',rss:'Headlines',count:'Countdown',world:'World clock',custom:'Custom JSON',focus:'Focus timer',battery:'Battery'}
Object.assign(panels,{astronomy:'Astronomy',rain:'Precipitation',wind:'Wind'})
const weatherPanels={
 weather:'Current conditions',alerts:'Weather alerts',hourly:'Hourly forecast',graph:'Temperature graph',
 rain:'Precipitation',wind:'Wind compass',rainTime:'Rain countdown',radar:'Radar map',
 astronomy:'Astronomy',moon:'Moon tracker',sunPath:'Sun trajectory',golden:'Golden hour',
 daylight:'Daylight comparison',air:'Air quality',uv:'UV index',pressure:'Air pressure',
 humidity:'Humidity & dew point',visibility:'Visibility',cloud:'Cloud cover',snow:'Snow conditions',
 pollen:'Pollen',comfort:'Outdoor comfort',history:'Yesterday',week:'7-day forecast'
}
const weatherDefaults=['weather','alerts','hourly','graph','rain','wind','rainTime','radar','astronomy','moon','sunPath','golden','air','uv','pressure','humidity','week']
function validWeatherPanels(keys){
 return Array.isArray(keys)&&keys.length>0&&keys.length<=Object.keys(weatherPanels).length&&
  keys.every(k=>known(k,weatherPanels))&&new Set(keys).size===keys.length
}
const widgets={astronomy:'Astronomy',rain:'Precipitation',queue:'Media queue',monitor:'System monitor',health:'Device health',controls:'Device controls',quickTools:'Quick Tools',privacyDash:'Privacy dashboard',screenTime:'Screen time',media:'Media player',notifications:'Notifications',weather:'Weather',calendar:'Calendar',power:'Battery',system:'System status',agenda:'Agenda',note:'Notes',reminders:'Reminders',world:'World clock',count:'Countdown',rss:'Headlines',focus:'Focus timer',custom:'Custom JSON'}
const defaultWidgets=['media','weather','calendar','agenda','power','system']
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const known=(value,map)=>typeof value==='string'&&Object.prototype.hasOwnProperty.call(map,value)

function readRecord(key){
 try{
  const value=JSON.parse(records.getItem(key))
  if(isRecord(value))return value
 }catch{} // Preferences and replaceable feed data must fail independently.
 return {}
}
const pageSymbols={calendar:'▦',clock:'◷',star:'☆',weather:'☀︎',music:'♫',desk:'▣',heart:'♡',list:'☰',moon:'☾'}
const pageIcon=value=>known(value,pageSymbols)?value:''
function homePrefs(raw){
 return {tabs:raw?.tabs===true,pin:raw?.pin===true,collapsed:raw?.collapsed===true,hide:raw?.hide===true,
  density:['compact','spacious'].includes(raw?.density)?raw.density:'comfortable'}
}
function loadPreferences(){
 if(!records)throw Error('Storage initialization failed')
 const saved=readRecord('krnl')
 const defaults={
  pages:[{name:'Today',tiles:['month','agenda']},{name:'Desk',tiles:['note','focus']}],
  fav:[],widgets:[...defaultWidgets],aliases:[],interval:0,theme:'Paper',zone:'Europe/London',minutes:25
 }
 const prefs={...defaults,...saved}
 prefs.homeLayout=homePrefs(Object.keys(saved).length?saved.homeLayout:{tabs:true})
 // Older installs may have a saved preset without a switching preference.
 if(!themes.includes(saved.theme)&&!saved.design?.mode)
  prefs.design={...(isRecord(saved.design)?saved.design:{}),mode:'system'}
 if(!themes.includes(prefs.theme))prefs.theme=defaults.theme
 if(!known(prefs.scene,scenes)||prefs.scene==='NONE')prefs.scene='MOUNTAINS'
 if(!isRecord(prefs.space))delete prefs.space
 for(const key of ['fav','widgets','aliases','pages']){
  if(!Array.isArray(prefs[key]))prefs[key]=defaults[key]
 }
 prefs.fav=prefs.fav.filter(id=>typeof id==='string').slice(0,4)
 prefs.aliases=prefs.aliases.filter(pair=>Array.isArray(pair)&&typeof pair[0]==='string'&&typeof pair[1]==='string'&&pair[1]!=='tasks')
 prefs.pages=prefs.pages.filter(page=>isRecord(page)&&Array.isArray(page.tiles))
 if(!prefs.pages.length)prefs.pages=defaults.pages
 try{new Intl.DateTimeFormat('en',{timeZone:prefs.zone})}catch{prefs.zone=defaults.zone}
 upgradeLayout(prefs)
 return prefs
}
function save(){
 if(state.grid)state.grid=arrange(state.widgets,state.grid)
 let written=true
 try{
  records.setItem('krnl',JSON.stringify(state))
 }catch{
  // A large cached feed should never prevent saving a layout or note.
  try{
   records.removeItem('cache')
   records.setItem('krnl',JSON.stringify(state))
  }catch{written=false;notice('Changes are temporary. Check device storage.')}
 }
 render()
 return written
}
const state=loadPreferences()
const validHostLayout=v=>Number.isInteger(v)&&v>=0&&v<=31
if(!validHostLayout(state.hostLayout))state.hostLayout=0

// Upgrade the old two-page layout while retaining unrelated pages and stored task text.
function upgradeLayout(layout){
 layout.widgets=[...new Set(layout.widgets.filter(k=>known(k,widgets)))]
 if(!isRecord(layout.grid))delete layout.grid
 if(!layout.grid&&layout.widgets.includes('calendar')&&layout.widgets.includes('agenda')){
  layout.widgets=layout.widgets.filter(k=>k!=='agenda')
  layout.widgets.splice(layout.widgets.indexOf('calendar')+1,0,'agenda')
 }
 const today=layout.pages.find(p=>p.tiles.join(',')==='month,tasks')
 const overview=layout.pages.find(p=>p.tiles.join(',')==='agenda,progress')
 if(today&&overview){
  today.tiles=['month','agenda']
  layout.pages.splice(layout.pages.indexOf(overview),1)
 }
 for(const page of layout.pages){
  if(page.tiles.join(',')==='weather,astronomy,rain,wind')page.weatherPage=true
  if(page.weatherPage===true){
   page.tiles=[...new Set(page.tiles.filter(k=>known(k,weatherPanels)))]
  }else page.tiles=page.tiles.filter(k=>known(k,panels)).slice(0,4)
 }
 layout.pages=layout.pages.filter(p=>p.tiles.length)
 if(!layout.pages.length)layout.pages.push({name:'Today',tiles:['month','agenda']})
}
