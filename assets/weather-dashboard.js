'use strict'
const wxTopics={
 'Outlook':['weather','alerts','hourly','graph','week','history'],
 'Rain & wind':['rain','wind','rainTime','radar','snow'],
 'Sun & moon':['astronomy','moon','sunPath','golden','daylight'],
 'Air & comfort':['air','uv','pressure','humidity','visibility','cloud','pollen','comfort']
}
function wxLayout(raw){
 const widths={}
 for(const key of Object.keys(weatherPanels)){
  const size=raw?.widths?.[key]
  if(size==='wide'||size==='small')widths[key]=size
 }
 return {grouped:raw?.grouped===true,widths}
}
function wxWide(key,layout){
 return layout.widths[key]?layout.widths[key]==='wide':['weather','alerts','hourly','graph','week'].includes(key)
}
function wxSections(keys,layout){
 if(!layout.grouped)return [['',keys]]
 return Object.entries(wxTopics).map(([label,list])=>[label,keys.filter(k=>list.includes(k))]).filter(([,items])=>items.length)
}
function wxDraft(){return wxLayout(JSON.parse($('#wxLayout').value))}
function wxEditorRows(keys,layout){
 const control=(key,op,label,icon)=>'<button type="button" data-action="wxChange:'+op+':'+key+'" aria-label="'+esc(label+' '+weatherPanels[key])+'">'+icon+'</button>'
 const hidden=Object.keys(weatherPanels).filter(k=>!keys.includes(k))
 return '<button class="row" data-action="wxGroup" aria-pressed="'+layout.grouped+'"><span>Group by topic</span><b>'+(layout.grouped?'On':'Off')+'</b></button>'+
  '<p>Shown · '+keys.length+'</p><div class="explain">Drag the handle or use the arrows to reorder'+(layout.grouped?' within each topic':'')+'. Tap a width to change it.</div>'+
  wxSections(keys,layout).map(([label,items])=>(label?'<h3>'+label+'</h3>':'')+items.map((k,i)=>{
   const wide=wxWide(k,layout)
   return '<div class="wxChoice" data-key="'+k+'"><span class="wxGrip" aria-hidden="true">⠿</span><span>'+esc(weatherPanels[k])+'</span>'+
    control(k,'size','Change width of',wide?'Full':'Small')+
    (i?control(k,'up','Move up','↑'):'<i></i>')+(i<items.length-1?control(k,'down','Move down','↓'):'<i></i>')+
    control(k,'hide','Hide','−')+'</div>'
  }).join('')).join('')+
  (hidden.length?'<p>Available panels</p>'+hidden.map(k=>'<div class="wxChoice"><span>'+esc(weatherPanels[k])+'</span>'+control(k,'add','Show','＋')+'</div>').join(''):'')+
  '<div class="explain">Air quality and pollen use Open-Meteo’s air service. Alerts and radar require separate taps.</div>'
}
function wxMove(keys,items,from,to){
 if(from<0||to<0||to>=items.length)return
 const slots=items.map(k=>keys.indexOf(k))
 items=[...items]
 items.splice(to,0,items.splice(from,1)[0])
 slots.forEach((n,i)=>keys[n]=items[i])
}
function changeWeatherPanels(op,key,destination){
 const order=$('#wxOrder')
 if(!order||screen!=='editor'||op!=='group'&&!known(key,weatherPanels))return
 const layout=wxDraft(),keys=order.value.split(','),i=keys.indexOf(key)
 if(op==='group')layout.grouped=!layout.grouped
 else if(op==='add'&&i<0)keys.push(key)
 else if(i<0)return
 else if(op==='hide'){
  if(keys.length===1)return notice('Keep at least one panel')
  keys.splice(i,1)
 }else if(op==='size')layout.widths[key]=wxWide(key,layout)?'small':'wide'
 else{
  const items=wxSections(keys,layout).find(([,list])=>list.includes(key))[1]
  const from=items.indexOf(key)
  wxMove(keys,items,from,op==='drag'?items.indexOf(destination):from+(op==='up'?-1:1))
 }
 order.value=keys.join(',')
 $('#wxLayout').value=JSON.stringify(layout)
 $('#wxList').innerHTML=wxEditorRows(keys,layout)
 const next=op==='hide'?keys[Math.min(i,keys.length-1)]:key
 const target=op==='group'?$('[data-action=wxGroup]'):$('[data-action="wxChange:'+op+':'+next+'"]')||$('[data-action="wxChange:hide:'+next+'"]')
 studioPageChange()
 target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})
}
document.addEventListener('pointerdown',e=>{
 const grip=e.target.closest('.wxGrip')
 if(!grip||!e.isPrimary)return
 const key=grip.parentElement.dataset.key
 const items=wxSections($('#wxOrder').value.split(','),wxDraft()).find(([,list])=>list.includes(key))[1]
 grip.setPointerCapture(e.pointerId)
 let target
 grip.onpointermove=event=>{
  if(event.clientY>innerHeight-90)sheet.scrollTop+=14
  if(event.clientY<95)sheet.scrollTop-=14
  target?.classList.remove('wxDrop')
  target=document.elementFromPoint(event.clientX,event.clientY)?.closest('.wxChoice[data-key]')
  if(!items.includes(target?.dataset.key))target=null
  target?.classList.add('wxDrop')
 }
 grip.onpointerup=()=>{if(target)changeWeatherPanels('drag',key,target.dataset.key)}
 grip.onlostpointercapture=()=>{
  target?.classList.remove('wxDrop')
  grip.onpointermove=grip.onpointerup=grip.onlostpointercapture=null
 }
})

function wxFresh(entry){
 const minutes=Math.floor((Date.now()-entry.time)/60000)
 const age=!Number.isFinite(minutes)||minutes<0?'Time unknown':minutes<1?'Just now':minutes<60?minutes+' min ago':minutes<1440?Math.floor(minutes/60)+' h ago':Math.floor(minutes/1440)+' d ago'
 return (state.offline?'Offline · ':'')+(staleForecast(entry)?'Cached · ':'')+age
}
function wxHero(v,d){
 const c=v.current,day=forecastDay(d,v),daily=v.daily,w=c.weather_code
 const rise=daily.sunrise?.[day],set=daily.sunset?.[day]
 const night=wxNum(rise)&&wxNum(set)&&rise<set&&(+d/1000<rise||+d/1000>=set)
 const sun=night?'<path d="M46 8A21 21 0 1 0 68 35A23 23 0 0 1 46 8Z"/>':
  '<circle cx="43" cy="33" r="16"/>'+Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+' 43 33)" d="M43 6v5"/>').join('')
 const cloud='<path fill="var(--panel)" d="M22 59a13 13 0 1 1 4-25 21 21 0 0 1 40 5 10 10 0 1 1 0 20Z"/>'
 const precip=w>=95?'<path d="M46 53l-9 14h9l-4 11 13-16h-9Z" fill="currentColor"/>':
  [71,73,75,77,85,86].includes(w)?'<path d="M27 65v10m-5-5h10m15-5v10m-5-5h10m15-5v10m-5-5h10"/>':
  w>=50?'<path d="M31 65l-5 10m24-10-5 10m24-10-5 10"/>':w>=40?'<path d="M14 67h52M25 74h50"/>':''
 const art=wxNum(w)?wxSvg(86,82,(w<3?sun:'')+(w?cloud:'')+precip):''
 return '<div class="wxHero"><div>'+wxBig(wxTemp(c.temperature_2m)+(wxNum(c.temperature_2m)?state.f?'F':'C':''))+
  '<b>'+esc(wxNum(w)?conditions(w):'Conditions unavailable')+'</b></div>'+art+'</div>'+
  wxSmall('High '+wxTemp(daily.temperature_2m_max[day])+' · Low '+wxTemp(daily.temperature_2m_min[day]))+
  wxSmall('Feels like '+wxTemp(c.apparent_temperature)+' · Humidity '+wxPct(c.relative_humidity_2m))
}

let wxSelection=null
function wxChart(data,h,v,graph){
 const readings=data.map(({t,i})=>({t,label:cityTime(t,v),temp:wxTemp(h.temperature_2m?.[i]),feels:wxTemp(h.apparent_temperature?.[i]),rain:wxPct(h.precipitation_probability?.[i])}))
 const selected=Math.max(0,data.findIndex(x=>x.t===wxSelection))
 const read=readings[selected]
 return '<div class="wxChart"><div class="wxPlot">'+graph+
  '<input type="range" min="0" max="'+(data.length-1)+'" value="'+selected+'" aria-label="Forecast hour" aria-valuetext="'+esc(wxRead(read))+'" data-hours="'+esc(JSON.stringify(readings))+'"></div>'+
  '<div class="wxEnds">'+[0,Math.floor(data.length/2),data.length-1].map(n=>'<span>'+esc(readings[n].label)+'</span>').join('')+'</div>'+
  '<div class="wxRead">'+esc(wxRead(read))+'</div></div>'
}
function wxRead(r){return r.label+' · '+r.temp+' · Feels '+r.feels+' · Precip. '+r.rain}
document.addEventListener('input',e=>{
 if(!e.target.matches('.wxPlot input'))return
 const r=JSON.parse(e.target.dataset.hours)[e.target.value]
 last=Date.now()
 wxSelection=r.t
 e.target.setAttribute('aria-valuetext',wxRead(r))
 e.target.closest('.wxChart').querySelector('.wxRead').textContent=wxRead(r)
})
