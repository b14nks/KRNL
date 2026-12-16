'use strict'
let agenda=null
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
 paintDates()
}
function protonChanged(){
 protonDisplay()
 refreshEvents()
 render()
 if(screen==='feeds'&&!modal.open)sources()
 if(screen==='connections'){
  appConnections()
  if(modal.open&&$('#protonDialog')&&!$('#protonLink'))protonDialog()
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
 if(state.offline)return link?notice('Offline mode is on'):undefined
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
 if(Date.now()-proton.attempt>=refreshMs)syncProton()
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
 refreshEvents()
 render()
 if(screen==='connections'){
  if(a===null&&modal.querySelector('.calendarList')){modal.close();modal.replaceChildren()}
  appConnections()
  if(modal.open&&modal.querySelector('.calendarList'))editSource('calendar')
 }
}
