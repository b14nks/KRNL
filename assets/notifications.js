'use strict'

// Only opt-in and display preferences live in state. No notification payloads or keys.
const noticeDevice=window.NoticeDevice
const noticePrefs=state.notifications={
 enabled:state.notifications?.enabled===true,
 preview:state.notifications?.preview===true,
 excluded:ids(state.notifications?.excluded)
}
let noticeConfig=0,noticeRevision=-1,noticeSignature='',noticeMode='off',noticeGroups=[]
const packageOf=id=>id.split('/')[0]
const notificationApps=()=>{
 const hidden=new Set(state.hiddenApps.map(packageOf))
 const visible=new Map()
 for(const [id,name] of apps){
  const pkg=packageOf(id)
  if(!hidden.has(pkg)&&!visible.has(pkg))visible.set(pkg,name)
 }
 return visible
}
function noticeSources(){
 const included=notificationApps()
 for(const pkg of noticePrefs.excluded)included.delete(pkg)
 return included
}
function configureNotices(force=false){
 const enabled=noticePrefs.enabled&&!document.hidden
 const full=enabled&&screen==='notices'
 const packages=enabled?[...noticeSources().keys()]:[]
 const signature=JSON.stringify([enabled,full,full&&noticePrefs.preview,packages])
 if(!force&&signature===noticeSignature)return
 noticeSignature=signature
 noticeConfig++;noticeRevision=-1;noticeGroups=[]
 noticeMode=enabled?(noticeDevice?'loading':'unsupported'):'off'
 paintNotices()
 if(noticeDevice)noticeDevice.configure(noticeConfig,enabled,full,full&&noticePrefs.preview,JSON.stringify(packages))
}
function receiveNotices(config,revision,mode,items){
 if(config!==noticeConfig||revision<=noticeRevision||!noticePrefs.enabled||document.hidden)return
 noticeRevision=revision
 noticeMode=mode
 const sources=noticeSources(),groups=new Map()
 if(mode==='ready'&&Array.isArray(items)){
  for(const n of items){
   if(!n||!sources.has(n.pkg))continue
   if(!groups.has(n.pkg))groups.set(n.pkg,{pkg:n.pkg,name:sources.get(n.pkg),count:0,items:[]})
   const group=groups.get(n.pkg)
   group.count++
   if(screen==='notices'&&Number.isInteger(n.id)){
    const text=noticePrefs.preview
    group.items.push({id:n.id,time:n.time,open:n.open===true,dismiss:n.dismiss===true,
      title:text?n.title:'',body:text?n.body:''})
   }
  }
 }
 noticeGroups=[...groups.values()]
 paintNotices()
}
const noticeMessages={off:'Set up notifications',access:'Notification access needed',waiting:'Waiting for Android',locked:'Notifications hidden',loading:'Checking notifications…',unsupported:'Requires Android 10+ in the owner profile'}
function noticeCount(){return noticeGroups.reduce((sum,g)=>sum+g.count,0)}
function noticeBell(){
 if(!noticePrefs.enabled)return ''
 const n=noticeCount()
 return '<button class="noticeBell" data-action="notifications" aria-label="Notifications, '+n+' active"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20a2.5 2.5 0 0 0 4 0"/></svg>'+(n?'<b>'+Math.min(n,99)+(n>99?'+':'')+'</b>':'')+'</button>'
}
function noticeWidget(){
 const n=noticeCount()
 const text=noticeMode==='ready'?(n?n+' active':'All clear'):noticeMessages[noticeMode]||'Open center'
 const summary=noticeGroups.slice(0,3).map(g=>esc(g.name)+' · '+g.count).join('　')
 return btn('notifications','<h3>Alerts <span>↗</span></h3><strong>'+esc(text)+'</strong><small>'+
  (summary+(noticeGroups.length>3?'　+'+(noticeGroups.length-3):'')||(n?'':'Notification center'))+'</small>','tile w-notifications')
}
function paintNotices(){
 if(modal.querySelector('#dismissGroupPrompt')){
  modal.close();modal.replaceChildren()
 }
 if(index===-1&&!screen&&state.homeLayout.hide&&state.widgets.includes('notifications')&&!!$('.w-notifications')!==!!noticeCount())render()
 const widget=main.querySelector('.w-notifications'),bell=main.querySelector('.noticeBell')
 if(widget)widget.outerHTML=noticeWidget()
 if(bell)bell.outerHTML=noticeBell()
 if(screen==='widgetInfo'&&inspected==='notifications')refreshWidgetSample()
 if(screen==='notices')paintCenter()
 if(screen==='noticeSettings')paintNoticeSettings()
}
function noticeItem(n){
 const time=Number.isFinite(n.time)?hm(new Date(n.time)):''
 const open=n.open?btn('alert:open:'+noticeRevision+':'+n.id,'Open ↗'):''
 const dismiss=n.dismiss?btn('alert:dismiss:'+noticeRevision+':'+n.id,'Dismiss'):''
 const title=n.title||(!n.body?'Content hidden':'Notification')
 return '<article class="alertItem"><div class="alertTitle"><b>'+esc(title)+'</b><small>'+esc(time)+'</small></div>'+
  (n.body?'<details><summary>Message</summary><div>'+esc(n.body)+'</div></details>':'')+
  (open||dismiss?'<div class="alertActions">'+open+dismiss+'</div>':'')+'</article>'
}
function paintCenter(){
 const target=$('#noticeList')
 if(!target)return
 const top=sheet.scrollTop
 const collapsed=new Set([...target.querySelectorAll('.alertGroup:not([open])')].map(d=>d.dataset.pkg))
 const n=noticeCount()
 let body=''
 if(noticeMode!=='ready'){
  body='<p class="explain">'+esc(noticeMessages[noticeMode]||'Notifications unavailable')+'</p>'
  if(['access','waiting'].includes(noticeMode))body+=accessDisclosure()
 }else if(!n)body='<h2>All clear</h2><p class="explain">No active notifications from included apps.</p>'
 else{
  body='<div class="groupTools">'+btn('alert:expand','Expand all')+btn('alert:collapse','Collapse all')+'</div><p>'+n+' active · '+noticeGroups.length+(noticeGroups.length===1?' app':' apps')+'</p>'+
   noticeGroups.map((g,i)=>'<details class="alertGroup" data-pkg="'+esc(g.pkg)+'"'+(collapsed.has(g.pkg)?'':' open')+'><summary><span>'+esc(g.name)+'</span><b>'+g.count+'</b></summary>'+
    groupDismissButton(g,i)+g.items.map(noticeItem).join('')+'</details>').join('')
 }
 target.innerHTML=body
 sheet.scrollTop=top
}
function openNotices(){
 if(!noticePrefs.enabled)return noticeSettings()
 show('notices','Notifications','<div class="alertTools">'+btn('alert:settings','Preferences')+btn('alert:filters','Filter apps')+'</div><div id="noticeList"></div>')
 paintCenter()
}
function accessDisclosure(){
 return '<p class="explain">Android grants broad notification access, including personal messages. Media and the notification center share this Android permission. Select KRNL Media and Notifications to grant or revoke it. Home shows app counts only. Locking the phone clears the center.</p>'+
  row('open:mediaAccess','Android notification access','↗')
}
function noticeSettings(){
 show('noticeSettings','Notifications','<div id="noticeOptions"></div>')
 paintNoticeSettings()
}
function paintNoticeSettings(){
 const target=$('#noticeOptions')
 if(!target)return
 const on=noticePrefs.enabled
 const previousTop=sheet.scrollTop
 target.innerHTML=row('alert:toggle','Notification center',on?'On ✓':'Off')+
  '<p class="explain">The center is optional, even if Media already has Android access. KRNL groups active alerts from visible launcher apps in the owner profile. No history is saved or sent.</p>'+
  (on?row('notifications','Open center',noticeMode==='ready'?noticeCount()+' active':'›')+
    row('alert:widget','Home widget',state.widgets.includes('notifications')?'On ✓':'Off')+
    row('alert:filters','Filter apps',noticeSources().size+' included')+
    row('alert:preview','Public previews',noticePrefs.preview?'On ✓':'Off')+
    '<p class="explain">The widget shows app names and counts only. Public previews show text in the center when the posting app marks it public. Private content stays hidden. Secret alerts are excluded.</p>'+
    (noticeMode==='unsupported'?'<p>'+esc(noticeMessages.unsupported)+'</p>':accessDisclosure()):'')+
  '<p class="explain">Turning the center off clears it. Android access stays unchanged for Media. Revoking Android access disables both features.</p>'+
  (!on?row('open:mediaAccess','Manage Android access','↗'):'')
 sheet.scrollTop=previousTop
}
function noticeFilters(){
 show('noticeFilters','Filter apps','<input type="search" id="alertQuery" placeholder="Find an app" autocomplete="off"><p class="explain">Exclusions apply to both the center and widget. New visible apps are included by default.</p><div id="alertApps"></div>')
 $('#alertQuery').oninput=paintNoticeFilters
 paintNoticeFilters()
}
function paintNoticeFilters(){
 const q=$('#alertQuery').value.trim().toLowerCase()
 $('#alertApps').innerHTML=[...notificationApps()].filter(([,name])=>name.toLowerCase().includes(q))
  .map(([pkg,name])=>row('alert:filter:'+pkg,name,noticePrefs.excluded.includes(pkg)?'Excluded':'Included ✓')).join('')||'<p>No matching apps</p>'
}
function groupDismissButton(group,i){
 const count=group.items.filter(n=>n.dismiss).length
 if(!count||group.count<2||!noticeDevice?.dismissGroup)return ''
 return btn('alert:group:'+noticeRevision+':'+i,'Dismiss clearable ('+count+')','groupDismiss')
}
function groupDismiss(version,i,confirm){
 const group=noticeGroups[i]
 if(screen!=='notices'||noticeMode!=='ready'||version!==noticeRevision||!noticePrefs.enabled||document.hidden||!group)return
 const items=group.items.filter(n=>n.dismiss)
 if(!items.length||!noticeDevice?.dismissGroup)return
 const action='alert:confirmGroup:'+version+':'+i
 if(!confirm)return styleDialog('Dismiss from '+group.name+'?',
  '<p id="dismissGroupPrompt" class="explain">Dismiss '+items.length+' clearable notification'+(items.length===1?'':'s')+' from Android too. Ongoing and protected notifications stay in place.</p>'+
  btn(action,'Dismiss','primary'))
 if(!modal.open||!modal.querySelector('#dismissGroupPrompt')||modal.querySelector('.primary')?.dataset.action!==action)return
 modal.close();modal.replaceChildren()
 noticeDevice.dismissGroup(version,items[0].id)
}
function noticeAction(action){
 const [,op,arg,id]=action.split(':')
 switch(op){
 case 'expand':case 'collapse':
  if(screen==='notices')for(const el of sheet.querySelectorAll('.alertGroup'))el.open=op==='expand'
  return
 case 'group':case 'confirmGroup':return groupDismiss(+arg,+id,op==='confirmGroup')
 case 'settings':return noticeSettings()
 case 'toggle':
  if(noticePrefs.enabled){
   noticePrefs.enabled=false;noticePrefs.preview=false
   state.widgets=state.widgets.filter(k=>k!=='notifications')
  }else{
   modal.innerHTML='<h2 id="dialogTitle">Enable notifications?</h2><p class="explain">Android notification access can expose personal messages and other sensitive information. If you already granted it for Media, enabling the center starts immediately. Otherwise you can grant access in Android settings.</p><p class="explain">Home shows counts by app. Message previews start off. You can exclude apps in Preferences.</p><div class="dialogButtons">'+btn('dismiss','Cancel')+btn('alert:enable','Enable center','primary')+'</div>'
   return modal.showModal()
  }
  break
 case 'enable':
  if(!modal.open||screen!=='noticeSettings')return
  modal.close();noticePrefs.enabled=true;noticePrefs.preview=false
  if(!state.widgets.includes('notifications'))state.widgets.push('notifications')
  break
 case 'preview':noticePrefs.preview=!noticePrefs.preview;break
 case 'widget':
  if(state.widgets.includes('notifications'))state.widgets=state.widgets.filter(k=>k!=='notifications')
  else state.widgets.push('notifications')
  break
 case 'filters':return noticeFilters()
 case 'filter':
  if(!notificationApps().has(arg))return
  if(noticePrefs.excluded.includes(arg))noticePrefs.excluded=noticePrefs.excluded.filter(pkg=>pkg!==arg)
  else noticePrefs.excluded.push(arg)
  break
 case 'open':case 'dismiss':
  if(screen!=='notices'||noticeMode!=='ready'||+arg!==noticeRevision||!noticePrefs.enabled||document.hidden)return
  if(noticeGroups.some(g=>g.items.some(n=>n.id===+id&&n[op])))noticeDevice?.act(+arg,+id,op==='dismiss')
  return
 default:return
 }
 save();configureNotices(true)
 if(screen==='noticeFilters')paintNoticeFilters()
 else paintNoticeSettings()
}
