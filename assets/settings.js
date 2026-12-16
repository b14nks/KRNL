'use strict'

// Menu entry points use the same settings and Android request paths as search.
function commandSettings(){
 show('commandSettings','Command bar',
  row('menu:aliases','Command aliases',state.aliases.length)+
  row('menu:pins','Pinned items',incognito?'Paused':pinnedChoices().length)+
  row('incognito','Incognito search',incognito?'On ✓':'Off')+
  '<p class="explain">Incognito hides pins and personal suggestions and pauses learning until switched off or KRNL restarts.</p>'+
  row('guide','Command guide'))
}
function validAlias(name,target){
 return /^[a-z0-9_]{1,180}$/.test(name)&&!privacyAnswer(name)&&
  !(name.length>=4&&'private'.startsWith(name))&&known(target,cmds)
}
function aliasList(){
 show('aliases','Command aliases',row('menu:alias','Add alias','＋')+
  '<p class="explain">Use a short name to find a command. Tap an alias to change or remove it.</p>'+
  state.aliases.map(([name,target],i)=>row('menu:alias:'+i,name,target)).join(''))
}
function aliasEditor(index){
 const pair=state.aliases[index]
 const names=Object.keys(cmds).sort()
 show('aliasEditor',pair?'Edit alias':'Add alias',
  field('aliasName','Short name',pair?.[0])+
  select('aliasTarget','Command',Object.fromEntries(names.map(name=>[name,name])),pair?.[1]||'weather')+
  row('menu:saveAlias','Save alias','✓')+(pair?row('menu:removeAlias','Remove alias','×'):''))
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
  if(!validAlias(name,target))return notice('Choose another name or command')
  if(state.aliases.some(a=>a!==pair&&a[0]===name))return notice('That alias already exists')
 }
 const previous=state.aliases
 state.aliases=previous.filter(a=>a!==pair)
 if(!remove)state.aliases.splice(pair?previous.indexOf(pair):previous.length,0,[name,target])
 if(!save()){state.aliases=previous;return notice('Could not save aliases')}
 sheet.aliasPair=null
 aliasList()
}
function pinMenu(group='pinned'){
 if(incognito)return show('pins','Pinned items','<p>Turn off incognito search to view or change pins.</p>')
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
