// Isolated worker. No calendar URL, Android bridge, or network access.
function runAgendaParser(){
 self.onmessage=({data:{text,now}})=>{
  try{
   if(!text.trim().startsWith('BEGIN:VCALENDAR')||!text.trim().endsWith('END:VCALENDAR'))throw Error()
   const root=new ICAL.Component(ICAL.parse(text.trim()))
   if(root.name!=='vcalendar')throw Error()
   const limit=now+7*86400000,items=[],overrides=new Set(),formatters=new Map()
   const when=t=>Date.UTC(t.year,t.month-1,t.day,t.hour,t.minute,t.second)
   function value(t,zone){
    if(t.isDate||!zone||t.zone.tzid!=='floating')return +t.toJSDate()
    // Some feeds use IANA TZID without an embedded VTIMEZONE.
    if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{
     timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'
    }))
    const local=when(t)
    let ms=local
    for(let i=0;i<3;i++){
     const p={}
     for(const a of formatters.get(zone).formatToParts(ms))p[a.type]=Number(a.value)
     const adjust=local-Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute,p.second)
     if(!adjust)break
     ms+=adjust
    }
    return ms
   }
   const zone=(c,key)=>c.getFirstProperty(key)?.getParameter('tzid')
   const events=root.getAllSubcomponents('vevent')
   const key=(uid,t,z)=>JSON.stringify([uid,value(t,z)])
   for(const c of events){
    const recurrence=c.getFirstPropertyValue('recurrence-id')
    if(recurrence)overrides.add(key(c.getFirstPropertyValue('uid'),recurrence,zone(c,'recurrence-id')))
   }
   let steps=0
   for(const c of events){
    if(c.getFirstPropertyValue('status')==='CANCELLED')continue
    const e=new ICAL.Event(c,{exceptions:[]})
    if(!e.startDate)throw Error()
    const z=zone(c,'dtstart'),single=e.isRecurrenceException()||!e.isRecurring()
    const iter=single?null:e.iterator()
    const title=String(e.summary||'Busy').slice(0,256)
    for(let t=single?e.startDate:iter.next();t;t=single?null:iter.next()){
     if(++steps>120000)throw Error()
     const start=value(t,z)
     if(start>=limit)break
     if(!e.isRecurrenceException()&&overrides.has(key(e.uid,t,z)))continue
     const endTime=single?e.endDate:t.clone()
     if(!single)endTime.addDuration(e.duration)
     const end=value(endTime,zone(c,'dtend')||z)
     if(!Number.isFinite(start)||!Number.isFinite(end))throw Error()
     if(Math.max(start+1,end)<=now)continue
     items.push([title,t.isDate?when(t):start,t.isDate?1:0,Math.max(start+1,end),start])
    }
   }
   postMessage(items.sort((a,b)=>a[4]-b[4]).slice(0,100))
  }catch{postMessage(null)}
 }
}
function agendaWorker(){
 const url=URL.createObjectURL(new Blob(['(',installIcal.toString(),')();(',runAgendaParser.toString(),')()'],{type:'text/javascript'}))
 try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
