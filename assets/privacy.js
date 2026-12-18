'use strict'
const personalGroups={
 notes:['Notes and countdown','Erase the saved note, countdown label, date and time. Macro definitions stay in place.'],
 feeds:['Weather and feeds','Remove the weather location, RSS and JSON links, and their cached content.'],
 proton:['Proton Calendar','Disconnect the subscription and clear its events. Revoke the link in Proton Calendar if needed. Android calendars remain available.'],
 reminders:['Scheduled reminders','Cancel pending KRNL reminders and delete their text. Android notification history is separate.'],
 scores:['Search and time-based rankings','Forget learned scores. Learning preferences, pins and favorites stay unchanged.']
}
function personalData(){
 show('personalData','Clear personal data',
  '<p class="explain">Choose what to remove from this device. Your layout, macros, hidden apps and external backup files stay unchanged.</p>'+
  Object.entries(personalGroups).map(([k,[title]])=>row('askErase:'+k,title)).join('')+
  row('askErase:all','Clear all five categories')+
  '<p class="explain">Clearing these items also removes the option to undo a previous backup restore.</p>')
}
function askErase(k){
 if(k!=='all'&&!known(k,personalGroups))return
 const all=k==='all'
 const message=all?Object.values(personalGroups).map(([title])=>title).join(' · '):personalGroups[k][1]
 modal.innerHTML='<h2 id="dialogTitle">'+esc(all?'Clear all five categories?':personalGroups[k][0])+'</h2>'+
  '<p class="explain">'+esc(message)+'</p><p>Cannot be undone.</p><div class="dialogButtons">'+
  btn('dismiss','Cancel')+btn('eraseData:'+k,'Clear','primary')+'</div>'
 modal.showModal()
}
function eraseData(k){
 if(screen!=='personalData'||!modal.open||!known(k,personalGroups)&&k!=='all'||
    !modal.querySelector('[data-action="eraseData:'+k+'"]'))return
 modal.close();modal.replaceChildren()
 backupUndo=null
 const selected=group=>k==='all'||k===group
 let ok=true
 if(selected('notes')){
  for(const name of ['note','target','targetTime','targetInstant','event'])delete state[name]
 }
 if(selected('feeds')){
  radarJob++;resetWeatherAlerts();pending.clear();retryAfter.clear();weatherError=''
  for(const name of feeds){delete cache[name];delete state[name]}
  try{records.removeItem('cache')}catch{ok=false}
 }
 if((selected('notes')||selected('feeds'))&&!save())ok=false
 if(selected('scores')){
  usage.clear()
  if(!clearPeriods())ok=false
  if(!storeUsage())ok=false
 }
 if(selected('proton')){
  stopProton()
  if(proton.active){
   if(!phone.protonRemove||phone.protonRemove()===false)ok=false
   else{
    Object.assign(proton,{active:false,rows:[],last:0,attempt:0,error:''})
    receiveAgenda(null)
   }
  }
 }
 if(selected('reminders')&&phone.clearReminders?.()!==true)ok=false
 render()
 personalData()
 notice(ok?'Selected data cleared':'Some data could not be cleared. Check storage and retry.')
}
