'use strict'

// Keep command and preference keys stable when changing the visible menu hierarchy.
const categoryIcons={
 appearance:'M12 3a9 9 0 1 0 0 18c3 0 3-2 2-3.5S14 14 16 14h2c5 0 4-11-6-11ZM7 12h.1M9 8h.1M14 7h.1M17 10h.1',
 'menu:home':'M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10',
 'menu:commands':'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0Zm-2 4 6 6',
 connections:'M10 14l4-4m-6 1-3 3a4 4 0 0 0 5 6l4-4m2-3 3-3a4 4 0 0 0-5-6l-4 4',
 noticeOptions:'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4Zm5 3q2 3 4 0M12 2v2',
 'menu:privacy':'M12 2 4 5v6q0 6 8 11 8-5 8-11V5ZM9 12l2 2 4-5',
 'backup:menu':'M3 5h18v4H3Zm2 4v11h14V9m-9 4h4',
 'menu:system':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v6m0-10v.5'
}
function categoryIcon(action){
 return '<svg class="categoryIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+categoryIcons[action]+'"/></svg>'
}
function settings(){
 const category=(action,name,summary)=>btn(action,categoryIcon(action)+'<span>'+esc(name)+'<small>'+esc(summary)+'</small></span><b aria-hidden="true">›</b>','row category')
 show('settings','Settings',
  '<div class="settingsSearch"><input id="settingsQuery" type="search" placeholder="Search settings" aria-label="Search settings" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false">'+btn('clearSettings','Clear')+'</div><div id="settingsMatches" aria-live="polite" hidden></div>'+recentSettingsView()+'<div id="categories">'+
  category('appearance','Appearance',themeAt(state.theme,state.design,new Date())+' · Landscape, text and clock')+
  category('menu:home','Home screen','Widgets, pages, favorites and rotation')+
  category('menu:commands','Search & commands','Search sources, shortcuts, pins and macros')+
  category('connections','Connections & data','Connected apps, calendars, weather and feeds')+
  category('noticeOptions','Notifications','Notification center, filters and previews')+
  category('menu:privacy','Privacy & security','Hidden apps, incognito, offline mode and permissions')+
  category('backup:menu','Backup & restore','Encrypted backups and layout sharing')+
  category('menu:system','System & about','Device controls, tools and launcher settings')+'</div>')
 setupSettingsSearch()
}
function homeSettings(){
 show('homeSettings','Home screen',
  row('homeLayout','Layout & navigation',state.homeLayout.tabs?'Tabs':'Dots')+
  row('widgets','Widget library',state.widgets.length+' on Home')+
  row('apps','Favorite apps',state.fav.length+'/4')+
  row('context:settings','Smart Home layout',contextPrefs.enabled?periods[periodAt(new Date())]:'Off')+
  '<p>Home pages</p>'+row('playlist','Manage pages',state.pages.length)+
  row('timing','Page rotation & sleep',state.interval?'Auto':'Manual'))
}
function commandSettings(){
 show('commandSettings','Search & commands',
  row('universal','Search sources')+
  row('learning','Personalized suggestions',incognito?'Paused':learningEnabled()?'On':'Off')+
  '<p>Command bar</p>'+
  row('menu:aliases','Custom shortcuts',state.aliases.length)+
  row('menu:pins','Pinned items',incognito?'Paused':pinnedChoices().length)+
  row('macros','Macros',state.macros.length)+row('guide','Command guide'))
}
function privacySettings(){
 show('privacySettings','Privacy & security',
  (canSpace?row('privacy','Private Space'):'')+
  row('hiddenApps','Hide apps',state.hiddenApps.length)+
  row('incognito','Incognito search',incognito?'On ✓':'Off')+
  '<p class="explain">Incognito hides pins and personal suggestions and pauses learning until switched off or KRNL restarts.</p>'+
  row('offline','Offline mode',state.offline?'On ✓':'Off')+
  '<p class="explain">Pauses new feed requests and web searches. Cached data stays available.</p>'+
  row('personalData','Clear personal data')+
  row('panel:privacyDash','Privacy dashboard')+row('open:permissions','App permissions','Android ↗'))
}
function systemSettings(){
 show('systemSettings','System & about',
  row('open:settings','Default home app','Android ↗')+
  row('panel:controls','Device controls')+row('menu:tools','Tools & reminders')+
  row('open:system','Android settings','↗')+
  '<p>Diagnostics</p>'+row('system','System status')+row('diagnostics','Battery health')+
  '<p>About KRNL</p><div class="row"><span>Version</span><b>'+esc(phone.versionName?.()||'Web preview')+'</b></div>'+
  row('open:krnlProject','KRNL on GitHub','↗'))
}
function validAlias(name,target){
 return /^[a-z0-9_]{1,180}$/.test(name)&&!privacyAnswer(name)&&
  !(name.length>=4&&'private'.startsWith(name))&&(known(target,cmds)||visibleAliasApp(target))
}
function aliasList(){
 show('aliases','Custom shortcuts',row('menu:alias','Add shortcut','＋')+
  '<p class="explain">Use a short name to find a command. Tap a shortcut to change or remove it.</p>'+
  state.aliases.map(([name,target],i)=>row('menu:alias:'+i,name,aliasLabel(target))).join(''))
}
function aliasEditor(index,suggested){
 const pair=state.aliases[index]
 const names=Object.keys(cmds).sort()
 const targets=Object.fromEntries([...names.map(name=>[name,name]),...apps.map(([id,label])=>['open:'+id,label+' · app'])])
 if(pair&&!known(pair[1],targets))targets[pair[1]]='Unavailable target'
 show('aliasEditor',pair?'Edit shortcut':'Add shortcut',
  field('aliasName','Short name',pair?.[0])+
  select('aliasTarget','Command or app',targets,pair?.[1]||suggested||'weather')+
  editButtons('menu:saveAlias','Save shortcut')+(pair?row('menu:removeAlias','Remove shortcut','×'):''))
 $('#aliasName').maxLength=180
 $('#aliasName').autocapitalize='none'
 sheet.aliasPair=pair
}
function updateAlias(remove){
 const pair=sheet.aliasPair
 if(screen!=='aliasEditor'||(pair&&!state.aliases.includes(pair)))return aliasList()
 const name=$('#aliasName').value.trim().toLowerCase(),target=$('#aliasTarget').value
 if(!remove){
  if(!/^[a-z0-9_]{1,180}$/.test(name))return notice('Use letters, numbers or underscores')
  if(!validAlias(name,target))return notice('Choose another name, command or app')
  if(state.aliases.some(a=>a!==pair&&a[0]===name))return notice('That shortcut already exists')
 }
 const previous=state.aliases
 state.aliases=previous.filter(a=>a!==pair)
 if(!remove)state.aliases.splice(pair?previous.indexOf(pair):previous.length,0,[name,target])
 if(!save()){state.aliases=previous;return notice('Could not save shortcuts')}
 sheet.aliasPair=null
 aliasList()
}
function pinMenu(group='pinned'){
 if(incognito)return show('pins','Pinned items','<p>Turn off incognito search in Privacy & security to view or change pins.</p>')
 const tabs={pinned:'Pinned',commands:'Commands',apps:'Apps',macros:'Macros'}
 const items=group==='pinned'?pinnedChoices().map(([,key,name,type])=>[key,name,type]):
  group==='commands'?Object.keys(cmds).sort().map(name=>['run:'+name,name,'command']):
  group==='apps'?apps.map(([id,name])=>['open:'+id,name,'app']):
  state.macros.filter(macroVisible).map(m=>[macroKey(m),m.name,'macro'])
 show('pins','Pinned items',select('pinGroup','Show',tabs,group)+
  '<p class="explain">Choose a group above. Tap an item to pin or unpin it in the command bar.</p>'+
  (items.map(([key,name,type])=>row('menu:pin:'+key,name,state.pins.includes(key)?'★ '+type:'＋')).join('')||'<p>No items in this group.</p>'))
 $('#pinGroup').onchange=()=>pinMenu($('#pinGroup').value)
}
function toolsMenu(){
 show('tools','Tools & reminders',row('menu:alarm','Set alarm')+row('menu:timer','Start timer')+
  row('reminders','Reminders')+row('tile:focus','Focus timer')+row('tile:world','World clock')+
  row('tile:count','Countdown')+row('tile:note','Notes'))
}
const toolTitles={alarm:'Set alarm',timer:'Start timer',remind:'New reminder',brightness:'Screen brightness',volume:'Media volume'}
function toolEditor(kind){
 let body
 if(kind==='alarm'||kind==='remind'){
  body=field('toolValue','Time','','time')+'<p class="explain">Uses the next occurrence of this time.</p>'
  if(kind==='remind')body+=field('toolText','Reminder')
 }else if(kind==='timer'){
  body=field('toolValue','Duration','','number')+select('toolUnit','Units',{s:'Seconds',m:'Minutes',h:'Hours'},'m')+'<p>Up to 24 hours.</p>'
 }else{
  body=field('toolValue',kind==='volume'?'Percent (0–100)':'Percent (1–100)','','number')
  if(kind==='brightness')body+='<p class="explain">Requires manual brightness and Android permission to modify system settings.</p>'
 }
 show('toolEditor',toolTitles[kind],body+btn('menu:submit:'+kind,kind==='remind'?'Review':kind==='alarm'||kind==='timer'?toolTitles[kind]:'Apply','primary'))
 if($('#toolText'))$('#toolText').maxLength=160
 sheet.toolKind=kind
}
function submitTool(kind){
 if(screen!=='toolEditor'||kind!==sheet.toolKind)return
 const value=$('#toolValue').value,text=$('#toolText')?.value.trim()
 if(!value||kind==='remind'&&!text)return notice('Complete all fields')
 const request=parseTerminal(kind+' '+value+(kind==='timer'?$('#toolUnit').value:kind==='remind'?' '+text:''))
 if(!request||request.error)return notice(kind==='timer'?'Use whole units up to 24 hours':'Enter a valid value within the range')
 executeTerminal(false,request)
}
function settingsMenu(action){
 const [,kind,arg]=action.split(':')
 switch(kind){
 case 'home':return homeSettings()
 case 'privacy':return privacySettings()
 case 'system':return systemSettings()
 case 'commands':return commandSettings()
 case 'aliases':return aliasList()
 case 'alias':return aliasEditor(Number(arg))
 case 'saveAlias':case 'removeAlias':return updateAlias(kind==='removeAlias')
 case 'pins':return pinMenu()
 case 'pin':{
  if(screen!=='pins'||incognito)return
  const top=sheet.scrollTop,group=$('#pinGroup').value
  pinChoice(action.slice('menu:pin:'.length))
  pinMenu(group);sheet.scrollTop=top;return
 }
 case 'tools':return toolsMenu()
 case 'submit':return submitTool(arg)
 default:if(known(kind,toolTitles))return toolEditor(kind)
 }
}
