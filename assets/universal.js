'use strict'
const sourcesBridge=window.SearchSources
let searchSerial=0,searchTimer
const searchSettings={
 'Default launcher':'settings','Android settings':'system','App permissions':'permissions',
 'Battery saver':'power','Wireless networks':'network','Wi-Fi settings':'wifi',
 'Bluetooth settings':'bluetooth','Display settings':'display','Sound settings':'sound',
 'Do not disturb':'dnd','Location settings':'location','Airplane mode':'airplane',
 'Storage settings':'storage','VPN settings':'vpn','NFC settings':'nfc'
}
const settingsNames=Object.keys(searchSettings)
function universalSettings(){
 const contacts=sourcesBridge?.contactsAllowed()
 if(!contacts&&state.searchContacts){state.searchContacts=false;save()}
 const host=sourcesBridge?.shortcutsAllowed()
 show('universal','Universal search',
  '<p class="explain">Apps and commands are always searchable. Other sources appear after two letters. Incognito skips personal sources. Results stay out of learned scores.</p>'+
  row('searchToggle:settings','Android settings',state.noSettings?'Off':'On')+
  row('searchToggle:events','Calendar events',state.searchEvents?'On':'Off')+
  '<p class="explain">Search the upcoming events already shown by Agenda, including a connected Proton calendar.</p>'+
  row('searchToggle:shortcuts','App shortcuts',state.searchShortcuts?'On':'Off')+
  '<p class="explain">Apps may publish personal actions such as conversations. Hidden apps are excluded.</p>'+
  (host?'':row('open:settings','Make KRNL default Home','Android ↗'))+
  row('searchToggle:contacts','Contacts',state.searchContacts&&contacts?'On':'Off')+
  '<p class="explain">Android grants access to contacts. KRNL matches names on this device and opens the chosen contact in Android. Turning this off stops lookups. Revoke access in Android settings.</p>'+
  row('open:permissions','App permissions','Android ↗'))
}
function searchToggle(key){
 if(key==='contacts'){
  if(!sourcesBridge)return notice('Open KRNL on Android')
  if(!sourcesBridge.contactsAllowed()){sourcesBridge.allowContacts();return}
  state.searchContacts=!state.searchContacts
 }else if(key==='events')state.searchEvents=!state.searchEvents
 else if(key==='shortcuts')state.searchShortcuts=!state.searchShortcuts
 else if(key==='settings')state.noSettings=!state.noSettings
 save();universalSettings()
}
function contactPermission(ok){
 state.searchContacts=!!ok;save()
 if(screen==='universal')universalSettings()
 if(!ok)notice('Contacts access declined')
}
function cancelSearch(){
 clearTimeout(searchTimer)
 searchSerial++
 sourcesBridge?.cancel()
}
function clearSearchView(){
 clearEvent()
 if(screen==='command'){goHome();modal.replaceChildren()}
 if(screen==='reminders'){goHome();sheet.replaceChildren()}
}
function clearEvent(){
 if(modal.querySelector('#searchEvent')){
  modal.close();modal.replaceChildren()
 }
}
function refreshEvents(){
 paintDates()
 clearEvent()
 if(screen==='command'&&$('#query')&&state.searchEvents)answers()
}
function eventTime(n,all){
 const d=new Date(n)
 return date(d,{month:'short',day:'numeric',timeZone:all?'UTC':undefined})+' · '+(all?'All day':hm(d))
}
function universalRows(q){
 if(q.length<2||/^(?:priv|unlock|lock|call |sms |search |alias |unalias )/.test(q))return ''
 let html=''
 if(!state.noSettings){
  const matches=settingsNames.filter(name=>name.toLowerCase().includes(q)&&!cmds[q])
  if(matches.length)html+='<h3>Android settings</h3>'+matches.map(name=>row('open:'+searchSettings[name],name,'↗')).join('')
 }
 if(incognito)return html
 if(state.searchEvents&&agenda&&!agendaIssue){
  const rows=agenda.map(([title,n,all],i)=>title&&title.toLowerCase().includes(q)?row('event:'+i,title,eventTime(n,all)):'').filter(Boolean)
  if(rows.length)html+='<h3>Agenda</h3>'+rows.join('')
 }
 if(sourcesBridge&&(state.searchContacts||state.searchShortcuts)){
  const serial=searchSerial
  searchTimer=setTimeout(()=>{
   if(serial!==searchSerial||screen!=='command'||document.hidden)return
   sourcesBridge.find(serial,q,!!state.searchContacts,!!state.searchShortcuts,JSON.stringify(state.hiddenApps))
  },180)
  html+='<div id="localMatches"></div>'
 }
 return html
}
function receiveMatches(serial,matches){
 const target=$('#localMatches')
 if(serial!==searchSerial||screen!=='command'||incognito||!target||document.hidden)return
 let people='',shortcuts=''
 const visible=new Map(apps)
 matches.forEach(([name,id],i)=>{
  const action='match:'+serial+':'+i
  if(!id&&state.searchContacts)people+=row(action,name,'Contact ↗')
  if(id&&state.searchShortcuts&&visible.has(id))shortcuts+=row(action,name,visible.get(id)+' ↗')
 })
 target.innerHTML=(shortcuts?'<h3>App shortcuts</h3>'+shortcuts:'')+(people?'<h3>Contacts</h3>'+people:'')
}
function openSearchEvent(i){
 const item=agenda?.[i]
 if(!item||!state.searchEvents||incognito)return
 const [title,n,all]=item
 modal.innerHTML='<h2 id="dialogTitle"><span id="searchEvent">'+esc(title)+'</span></h2><p>'+esc(eventTime(n,all))+'</p>'+btn('dismiss','Close','cancel')
 modal.showModal()
}
