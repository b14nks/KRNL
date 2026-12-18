'use strict'

// Restore only known menu builders. Never replay a previously tapped action or cache a screen.
const menuBuilders={
 launcherMenu:()=>launcherMenu(),quickTools:()=>quickTools(),
 settings:()=>settings(),appearance:()=>appearance(),homeSettings:()=>homeSettings(),
 commandSettings:()=>commandSettings(),connections:()=>appConnections(),syncOverview:()=>syncOverview(),noticeSettings:()=>noticeSettings(),
 personalData:()=>personalData(),privacySettings:()=>privacySettings(),backup:()=>backupMenu(),systemSettings:()=>systemSettings(),
 widgetInfo:()=>widgetInfo(inspected),widgets:()=>customize(),playlist:()=>playlist(),context:()=>contextSettings(),aliases:()=>aliasList(),
 macros:()=>macroList(),tools:()=>toolsMenu(),controls:()=>devicePanel('controls'),reminders:()=>reminderList(),
 privacyDash:()=>devicePanel('privacyDash'),notices:()=>openNotices(),monitor:()=>devicePanel('monitor'),
 feeds:()=>sources(),zero:()=>zeroSettings(),odmt:()=>odmtSettings(),lstn:()=>lstnSettings(),privacy:()=>privateSettings(),
 universal:()=>universalSettings(),learning:()=>learningSettings()
}
let menuTrail=[],menuTitle='',settingsQuery='',restoreMenu=null
function clearMenuTrail(){
 menuTrail=[];menuTitle='';settingsQuery='';restoreMenu=null;libraryFilter=''
}
// Remember positions within a menu, never its text, search terms or private identifiers.
function focusedButton(root){
 if(root===sheet&&document.activeElement.closest('#recentSettings'))return -2
 return Array.from(root.querySelectorAll('button:not(#recentSettings button)')).indexOf(document.activeElement)
}
function focusMenu(position){
 const heading=sheet.querySelector('#menuHeading')
 queueMicrotask(()=>{
  if(!heading.isConnected||sheet.hidden||modal.open||sheet.contains(document.activeElement))return
  const button=position===-2?$('#recentSettings summary'):sheet.querySelectorAll('button:not(#recentSettings button)')[position]
  const target=button&&!button.disabled&&button.getClientRects().length?button:heading
  target.focus({preventScroll:true})
 })
}
function menuTransition(next,title){
 const top=sheet.scrollTop
 if(next===screen)return top
 const previous=menuTrail.findIndex(item=>item.id===next)
 let scroll=0
 if(restoreMenu){
  scroll=restoreMenu.top;restoreMenu=null
 }else if(previous>=0){
  scroll=menuTrail[previous].top
  menuTrail.length=previous
 }else if(!screen||next==='settings'&&screen!=='launcherMenu'){
  clearMenuTrail()
 }else if(known(screen,menuBuilders)){
  menuTrail.push({id:screen,title:menuTitle,top,position:focusedButton(sheet)})
 }
 menuTitle=title
 return scroll
}
function returnToMenu(){
 if(!menuTrail.length)return false
 restoreMenu=menuTrail.pop()
 menuBuilders[restoreMenu.id]()
 restoreMenu=null
 return true
}
function breadcrumbs(next){
 if(!menuTrail.length||next==='preview'||next==='command')return ''
 const titles=menuTrail.map(item=>item.title)
 return '<div class="menuPath" aria-label="Menu path">'+titles.map((label,i)=>btn('crumb:'+i,esc(label))).join(' › ')+'</div>'
}

// Search only public setting names and synonyms. No contact, calendar, app or alias values.
const settingsIndex=[
 ['Appearance','Theme','appearance','colors','palette colors colours scheme paper nothing eva aero'],
 ['Appearance','Custom colors','appearance','design:palette','accent background contrast'],
 ['Appearance','Landscape','appearance','art','scene sunset wallpaper moon scenery'],
 ['Appearance','Automatic theme','appearance','design:mode','dark light switch schedule solar day night'],
 ['Appearance','Weather effects','appearance','design:motion','animation motion rain snow'],
 ['Appearance','Text & cursor','appearance','design:type','font size weight spacing'],
 ['Appearance','Home layout','appearance','layout','dashboard terminal'],
 ['Appearance','Clock format','appearance','format','12 24 time hour'],
 ['Home screen','Layout & navigation','homeLayout','','page tabs dots spacing density pin command bar hide empty widgets collapse landscape'],
 ['Home screen','Widget library','widgets','grid:edit','home widgets arrange resize move grid position'],
 ['Home screen','Favorite apps','menu:home','apps','star favourites'],
 ['Home screen','Smart Home layout','context:settings','context:toggle','context aware morning periods'],
 ['Home screen','Manage pages','playlist','addpage','playlist widget slots panels add desk'],
 ['Home screen','Page rotation & sleep','timing','','schedule interval wake automatic'],
 ['Home screen','Screen time','panel:screenTime','panel:toggle','usage access'],
 ['Search & commands','Search sources','universal','','universal contacts shortcuts calendar android'],
 ['Search & commands','Personalized suggestions','learning','toggleLearning','frequent learning history scores reset'],
 ['Search & commands','Custom shortcuts','menu:aliases','menu:alias','aliases alias rename'],
 ['Search & commands','Pinned items','menu:pins','','pins apps commands'],
 ['Search & commands','Macros','macros','macro:new','chains actions'],
 ['Search & commands','Command guide','guide','','help examples'],
 ['Connections & data','Appearance sharing','syncOverview','','sync theme landscape apps follow zero hour odmt lstn stop'],
 ['Connections & data','Weather location','feeds','source:weather','city forecast zip open meteo'],
 ['Connections & data','Temperature units','feeds','source:units','weather fahrenheit celsius degrees'],
 ['Connections & data','RSS & Atom','feeds','source:rss','headlines news feeds'],
 ['Connections & data','Custom JSON','feeds','source:custom','data feeds'],
 ['Connections & data','Agenda calendar','connections','source:calendar','events android'],
 ['Connections & data','Proton Calendar','connections','protonSettings','ics subscription'],
 ['Connections & data','Zero Hour','zero','','zerohour alarm clock sync theme landscape'],
 ['Connections & data','ODMT','odmt','','trip mileage tracking'],
 ['Connections & data','LSTN','lstn','','audiobook player sync theme'],
 ['Connections & data','Refresh feeds','connections','refresh','update'],
 ['Notifications','Notification center','noticeOptions','alert:toggle','widget alerts access previews filters'],
 ['Privacy & security','Private Space','privacy','','stealth unlock lock gestures'],
 ['Privacy & security','Hide apps','hiddenApps','','hidden'],
 ['Privacy & security','Incognito search','menu:privacy','incognito','pause learning'],
 ['Privacy & security','Offline mode','menu:privacy','offline','network internet'],
 ['Privacy & security','Clear personal data','personalData','','erase delete notes reminders feeds scores history'],
 ['Privacy & security','Privacy dashboard','panel:privacyDash','','permissions access grants'],
 ['Privacy & security','App permissions','menu:privacy','open:permissions','android'],
 ['Backup & restore','Encrypted backup','backup:menu','backup:export','export password'],
 ['Backup & restore','Restore from file','backup:menu','backup:import','import undo'],
 ['Backup & restore','Share layout','layoutTransfer','','transfer import layout code'],
 ['Backup & restore','Reset Home widgets','backup:menu','defaults','defaults'],
 ['KRNL','Quick Tools','quickTools','','calculator quick note flashlight'],
 ['System & about','Device controls','panel:controls','','quick bluetooth wifi vpn'],
 ['System & about','Tools & reminders','menu:tools','','countdown notes'],
 ['System & about','System status','menu:system','system','battery health diagnostics storage'],
 ['System & about','Default home app','menu:system','open:settings','android launcher'],
 ['System & about','About KRNL','menu:system','open:krnlProject','version github android settings'],
 ['Home screen','Time-based app suggestions','context:settings','context:learn','learn by time period'],
 ['System & about','Flashlight','panel:controls','flash:toggle','torch'],
 ['System & about','Media volume','panel:controls','menu:volume','sound audio'],
 ['System & about','Screen brightness','panel:controls','menu:brightness','display'],
 ['System & about','Alarm','menu:tools','menu:alarm','clock'],
 ['System & about','Timer','menu:tools','menu:timer','clock'],
 ['System & about','Reminders','menu:tools','reminders','new reminder'],
 ['System & about','World clock','menu:tools','tile:world','time zone'],
 ['System & about','Focus timer','menu:tools','tile:focus','session minutes'],
 ...Object.entries(widgets).map(([key,name])=>['Home screen',name+' widget','inspect:'+key,'','show hide dashboard'])
]
function setupSettingsSearch(){
 const input=$('#settingsQuery'),results=$('#settingsMatches')
 const top=sheet.requestedTop
 input.value=settingsQuery
 function filter(){
  settingsQuery=input.value
  const q=settingsQuery.trim().toLowerCase(),words=q.split(/\s+/)
  $('#categories').hidden=!!q
  if($('#recentSettings'))$('#recentSettings').hidden=!!q
  sheet.querySelector('[data-action="clearSettings"]').hidden=!settingsQuery
  results.hidden=!q
  results.innerHTML=q?settingsIndex.map(([group,label,route,,tags],i)=>{
   if(route==='privacy'&&!canSpace)return ''
   const text=(group+' '+label+' '+tags).toLowerCase()
   return words.every(word=>text.includes(word))?btn('findSetting:'+i,'<span>'+esc(label)+'<small>'+esc(group)+'</small></span><b>›</b>','row category'):''
  }).join('')||'<p>No settings found. Try a shorter search.</p>':''
 }
 input.oninput=()=>{filter();sheet.scrollTop=0}
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click()}}
 filter()
 sheet.scrollTop=top
}
function findSetting(i){
 if(screen!=='settings'||!settingsIndex[i])return
 const [,,route,target]=settingsIndex[i]
 if(route==='privacy'&&!canSpace)return
 act(route)
 const row=target&&sheet.querySelector('[data-action="'+target+'"]')
 if(row){
  row.classList.add('foundSetting')
  row.scrollIntoView({block:'center'})
  row.focus({preventScroll:true})
 }
}
function settingRow(action,title,value){
 const toggle=/^(?:offline|incognito|toggleLearning|themeSharing|odmtSharing|lstnSharing|odmtLandscape|landscapeSharing|panel:toggle|alert:(?:toggle|widget|preview)|context:(?:toggle|learn)|spaceToggle:.+|searchToggle:.+|zeroWidget:.+|widget:.+)$/.test(action)
 if(action==='widget:notifications'&&!noticePrefs.enabled&&!state.widgets.includes('notifications'))return btn(action,'<span>Notifications</span><b>Set up ›</b>','row')
 if(!toggle)return btn(action,'<span>'+esc(title)+'</span><b>'+esc(value)+'</b>','row')
 const paused=String(value).startsWith('Paused')
 const on=paused||value==='✓'||value==='On'||value==='On ✓'
 return '<button class="row switchRow" role="switch" aria-checked="'+on+'" data-action="'+esc(action)+'"><span>'+esc(title)+'</span><b>'+(paused?'Paused ':'')+'<i aria-hidden="true"></i></b></button>'
}
// Only inspect editable fields in place. Passwords, subscription URLs and backup
// content never enter the trail or the discard confirmation.
function editButtons(action,label){
 return '<div class="editButtons">'+btn('cancelEdit','Cancel')+btn(action,esc(label),'primary')+'</div>'
}
function changedFields(root){
 return Array.from(root.querySelectorAll('input:not([type=search]):not([type=password]),textarea,[data-initial]')).some(el=>
  el.dataset.initial!==undefined?el.value!==el.dataset.initial:el.value!==el.defaultValue)
}
function hasDraft(closing){
 if(modal.open)return !!modal.querySelector('#stepForm,#hex,#dayTime,#period0,#sourceInput')&&changedFields(modal)
 if(screen==='appearance'||closing&&['preview','palette','type'].includes(screen))
  return appearanceChanged()
 if(screen==='pageOrder'||screen==='editor')return studioChanged()
 if(screen==='grid')return JSON.stringify(draft)!==JSON.stringify(arrange(state.widgets,state.grid))
 if(screen==='toolEditor'&&sheet.toolKind==='remind')return changedFields(sheet)
 if(screen==='macroEditor'){
  const old=state.macros.find(m=>m.id===macroDraft.id)
  return old?JSON.stringify(copyMacro(old))!==JSON.stringify(copyMacro(macroDraft)):!!(macroDraft.name||macroDraft.steps.length)
 }
 return ['homeLayout','timing','aliasEditor','note','quickNote','world','count','focus','layoutTransfer'].includes(screen)&&changedFields(sheet)
}
function discardPrompt(leave){
 const ask=document.createElement('dialog')
 ask.id='discardDraft'
 ask.setAttribute('aria-labelledby','discardTitle')
 ask.innerHTML='<h2 id="discardTitle">Discard changes?</h2><p class="explain">Your unsaved edits will be lost.</p><div class="dialogButtons"><button autofocus>Keep editing</button><button class="primary" data-discard>Discard</button></div>'
 const origin=screen,wasOpen=modal.open
 ask.onclick=e=>{
  e.stopPropagation()
  const button=e.target.closest('button')
  if(!button)return
  ask.close();ask.remove()
  if(button.hasAttribute('data-discard')&&origin===screen&&wasOpen===modal.open)leave()
 }
 ask.oncancel=e=>{e.preventDefault();ask.close();ask.remove()}
 document.body.append(ask);ask.showModal()
}
function requestExit(closing=false){
 const ask=$('#discardDraft')
 if(ask){ask.close();ask.remove();return}
 if($('#settingPicker'))return closePicker()
 const leave=()=>{
  if(modal.open){
   modal.close()
   if($('#sourceInput'))modal.replaceChildren()
   return
  }
  if(closing)return goHome()
  if(backupScreens.includes(screen)&&screen!=='backup')return backupMenu()
  if(screen==='backup')leaveBackup()
  if(returnToMenu())return
  if(screen==='settings'&&settingsQuery){act('clearSettings');return}
  if(!screen)return homePage()
  goHome()
 }
 if(hasDraft(closing))return discardPrompt(leave)
 leave()
}
