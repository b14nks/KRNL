'use strict'
const macroDevice=window.MacroDevice
const stepNames={app:'Open app',volume:'Media volume',brightness:'Brightness',dnd:'Do Not Disturb',note:'Append to Notes',refresh:'Request feed refresh',view:'Open KRNL view'}
const macroViews={agenda:'Agenda',media:'Media',home:'Home',system:'System status',weather:'Weather',notes:'Notes'}
let macroDraft=null,macroPending=null,macroPreview=null,macroSerial=0
const macroKey=m=>'macro:preview:'+m.id
const copyMacro=m=>({...m,steps:m.steps.map(s=>({...s}))})
const newMacroId=()=>Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('')
const macroVisible=m=>!m.steps.some(s=>s.kind==='app'&&state.hiddenApps.includes(s.value))
const stepShape=s=>isRecord(s)&&known(s.kind,stepNames)&&typeof s.value==='string'
state.macros=(Array.isArray(state.macros)?state.macros:[]).filter(m=>isRecord(m)&&
 typeof m.id==='string'&&/^[a-z0-9]+$/.test(m.id)&&typeof m.name==='string'&&
 Array.isArray(m.steps)&&m.steps.length&&m.steps.every(stepShape))

function macroMatches(q){
 if(incognito)return []
 return state.macros.filter(m=>macroVisible(m)&&m.name.toLowerCase().includes(q))
  .map(m=>[appRank(m.name,q),macroKey(m),m.name,'macro'])
}
function macroList(){
 macroDraft=null
 show('macros','Macros',row('macro:new','New macro','＋')+
  row('macro:bedtime','Start with Bedtime','Template')+
  '<p class="explain">Build an ordered list of actions. Search by name or pin a macro. Review each run before it starts.</p>'+
  state.macros.map(m=>row('macro:edit:'+m.id,m.name,m.steps.length+' steps ›')).join(''))
}
function macroDialog(title,body){
 modal.innerHTML='<h2 id="dialogTitle">'+esc(title)+'</h2>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function describeStep(s){
 switch(s.kind){
 case 'app':return 'Open '+(new Map(apps).get(s.value)||'unavailable app')
 case 'dnd':return 'Do Not Disturb · '+(s.value==='1'?'On':'Off')
 case 'view':return 'Open '+(macroViews[s.value]||'unavailable view')
 case 'note':return 'Append note · '+s.value
 case 'refresh':return stepNames.refresh
 default:return stepNames[s.kind]+' · '+s.value+'%'
 }
}
function macroEditor(){
 const m=macroDraft,existing=state.macros.some(x=>x.id===m.id)
 const steps=m.steps.map((s,i)=>'<div class="macroStep">'+
  btn('macro:step:'+i,'<b>'+pad(i+1)+'</b> '+esc(describeStep(s)),'macroTitle')+
  (i?btn('macro:up:'+i,'↑'):'')+(i<m.steps.length-1?btn('macro:down:'+i,'↓'):'')+
  btn('macro:remove:'+i,'×')+'</div>').join('')
 show('macroEditor',existing?'Edit macro':'New macro',
  '<label>Command name<input id="macroName" maxlength="40" autocomplete="off" placeholder="Bedtime" value="'+esc(m.name)+'"></label>'+
  '<h3>Actions <span>'+m.steps.length+'</span></h3>'+steps+row('macro:step:'+m.steps.length,'Add action','＋')+
  '<div class="dialogButtons">'+btn('macro:test','Test steps')+btn('macro:save','Save macro','primary')+'</div>'+
  (existing?row('macro:preview:'+m.id,'Run saved macro','›')+
   row('macro:pin',state.pins.includes(macroKey(m))?'Unpin macro':'Pin macro','★')+
   row('macro:copy','Duplicate')+row('macro:delete','Delete macro'):''))
 $('#macroName').oninput=e=>m.name=e.target.value
 for(const b of sheet.querySelectorAll('.macroStep button:not(.macroTitle)')){
  const [,action,i]=b.dataset.action.split(':')
  b.setAttribute('aria-label',action+' step '+(+i+1))
 }
}
function editAction(i,kind){
 const old=macroDraft.steps[i]
 if(!kind&&!old){
  macroDialog('Add action',Object.entries(stepNames).map(([k,title])=>row('macro:kind:'+k,title)).join('')+btn('dismiss','Cancel','cancel'))
  return
 }
 kind=kind||old.kind
 const value=old?.value??''
 const done=btn('macro:commit:'+i,old?'Update action':'Add action','primary')
 let form=''
 switch(kind){
 case 'app':form='<input id="macroFilter" placeholder="Find an app" autocomplete="off"><div id="macroApps"></div>';break
 case 'refresh':form='<p class="explain">Request updates for configured feeds. Downloads finish independently.</p>';break
 case 'note':form=field('stepValue','Text to append',value);break
 case 'dnd':form=select('stepValue','Interruptions',{'1':'On · Priority only','0':'Off'},value||'1')+
  '<p class="explain">Requires Do Not Disturb access. On Android 15 and later this changes KRNL’s rule. Other rules can remain active.</p>';break
 case 'view':form=select('stepValue','View',macroViews,value||'agenda');break
 default:form=field('stepValue',kind==='volume'?'Percent · 0–100':'Percent · 1–100',value||'40','number')
 }
 macroDialog(stepNames[kind],'<div id="stepForm" data-kind="'+kind+'">'+form+'</div>'+
  (old?row('macro:duplicateStep:'+i,'Duplicate this step','＋'):'')+
  '<div class="dialogButtons">'+btn('dismiss','Cancel')+(kind==='app'?'':done)+'</div>')
 if(kind==='app'){
  const input=$('#macroFilter')
  input.oninput=()=>{
   const q=input.value.trim().toLowerCase()
   $('#macroApps').innerHTML=apps.filter(a=>a[1].toLowerCase().includes(q))
    .map(([id,name])=>'<button class="row" data-id="'+esc(id)+'"><span>'+esc(name)+'</span><b>'+(id===value?'✓':'＋')+'</b></button>').join('')||'<p>No available apps</p>'
  }
  input.oninput()
  $('#macroApps').onclick=e=>{
   const b=e.target.closest('button')
   if(b){e.stopPropagation();commitStep(i,b.dataset.id)}
  }
 }
}
function stepError(s){
 if(!stepShape(s))return 'Unknown action'
 const {kind,value}=s
 if(kind==='app'&&!apps.some(a=>a[0]===value))return 'App unavailable or hidden'
 if(kind==='view'&&!known(value,macroViews))return 'Choose a view'
 if(kind==='dnd'&&!['0','1'].includes(value))return 'Choose On or Off'
 if(kind==='note'&&(!value.trim()||value.length>180))return 'Enter 1–180 characters'
 if(['brightness','volume'].includes(kind)&&(!/^\d{1,3}$/.test(value)||+value>100||kind==='brightness'&&+value<1))return 'Enter a percentage in range'
 return ''
}
function commitStep(i,appId){
 const kind=$('#stepForm').dataset.kind
 const s={kind,value:appId??$('#stepValue')?.value.trim()??''}
 const error=stepError(s)
 if(error){
  const feedback=$('#stepForm [role=alert]')||document.createElement('p')
  feedback.setAttribute('role','alert');feedback.textContent=error;$('#stepForm').append(feedback);return
 }
 macroDraft.steps[i]=s
 modal.close();macroEditor()
}
function persistMacro(){
 const m=macroDraft
 m.name=m.name.trim().replace(/\s+/g,' ')
 const name=m.name.toLowerCase()
 if(!name||name.length>40)return notice('Enter a command name')
 if(known(name,cmds)||privacyAnswer(name)||/^(priv|unlock|lock|sms |call |search |alias |unalias )/.test(name)||
    parseTerminal(name)||state.aliases.some(a=>a[0]===name)||state.macros.some(x=>x.id!==m.id&&x.name.toLowerCase()===name))
  return notice('Choose a unique name outside built-in commands')
 if(!m.steps.length)return notice('Add an action first')
 const error=m.steps.map(stepError).find(Boolean)
 if(error)return notice(error)
 const i=state.macros.findIndex(x=>x.id===m.id)
 state.macros[i<0?state.macros.length:i]=copyMacro(m)
 const saved=save()
 macroEditor()
 if(saved)notice('Macro saved')
}

function stepCheck(s,apply=false){
 const error=stepError(s)
 if(error)return error
 const {kind,value}=s
 try{
  if(['volume','brightness','dnd'].includes(kind))
   return macroDevice?.control(kind,+value,apply)??'Android control unavailable'
  if(kind==='app'&&!macroDevice?.launch)return 'Android launcher unavailable'
  if(kind==='refresh'&&state.offline)return 'Offline mode is on'
  if(kind==='view'&&value==='agenda'&&!agenda)return 'Connect Agenda first'
 }catch{return 'Control unavailable'}
 return ''
}
function previewMacro(m,test=false){
 if(!m?.steps.length)return notice('Add an action first')
 const checks=m.steps.map(s=>stepCheck(s))
 const blocked=checks.some(Boolean)
 macroPreview={m:copyMacro(m),test}
 const rows=m.steps.map((s,i)=>{
  const error=checks[i]
  const fix=error&&['brightness','dnd'].includes(s.kind)?row('macro:access:'+s.kind,'Android settings','↗'):''
  return '<div class="macroSummary"><b>'+pad(i+1)+'</b> '+esc(describeStep(s))+
   (error?'<p>'+esc(error)+'</p>'+fix:'')+'</div>'
 }).join('')
 const launches=m.steps.slice(0,-1).some(s=>s.kind==='app'||s.kind==='view')
 macroDialog(m.name||'Test macro',rows+
  '<p class="explain">'+(blocked?'Resolve the issues above before running.':(test?'Testing performs these actions without saving the macro. ':'')+
   (launches?'After opening an app or view, return to the command bar to continue. ':'')+'If a step fails, earlier changes stay in effect.')+'</p>'+
  '<div class="dialogButtons">'+btn('dismiss','Cancel')+(blocked?btn('macro:recheck','Check again'):btn('macro:run',test?'Run test':'Run','primary'))+'</div>')
}
function resumeMacroRow(){
 if(!macroPending||incognito||macroPending.waiting)return ''
 if(macroPending.until<Date.now()){macroPending=null;return ''}
 return '<div class="macroStep">'+btn('macro:continue','Continue · '+esc(macroPending.m.name||'Test macro'),'macroTitle')+
  btn('macro:stop','Stop')+'</div>'
}
function macroLaunched(serial,ok){
 if(macroPending?.waiting!==serial)return
 if(!ok){macroPending=null;notice('Macro stopped. App unavailable.');return}
 if(!macroPending.m.steps.length)macroPending=null
 else macroPending.waiting=0
}
function runMacro(){
 if(!modal.open||!macroPreview)return
 const {m,test}=macroPreview
 if(m.steps.some(s=>stepCheck(s)))return previewMacro(m,test)
 modal.close();modal.replaceChildren();macroPreview=null;macroPending=null
 if(screen==='command')goHome()
 for(const [i,s] of m.steps.entries()){
  const failed=stepCheck(s,true)
  if(failed)return notice('Stopped at step '+(i+1)+' · '+failed)
  if(s.kind==='note'){
   const previous=state.note
   state.note=previous?previous+'\n'+s.value:s.value
   if(!save()){state.note=previous;render();return notice('Macro stopped. Could not save note.')}
  }
  if(s.kind==='refresh'){syncProton();update(true)}
  if(s.kind==='app'||s.kind==='view'){
   const rest=m.steps.slice(i+1)
   const serial=++macroSerial
   if(rest.length||s.kind==='app')macroPending={m:{...m,steps:rest},test,until:Date.now()+300000,waiting:s.kind==='app'?serial:0}
   if(s.kind==='app'){
    try{macroDevice.launch(s.value,serial)}catch{macroLaunched(serial,false)}
    return
   }
   if(s.value==='agenda'){
    const today=state.pages.findIndex(page=>page.tiles.includes('agenda'))
    return today>=0?act('page:'+today):nextEvent()
   }
   return act(({media:'music',home:'page:-1',weather:'tile:weather',system:'system',notes:'tile:note'})[s.value])
  }
 }
 notice(test?'Test completed':'Macro completed')
}
function macroAction(action,arg){
 const i=Number(arg),m=state.macros.find(x=>x.id===arg)
 switch(action){
 case 'new':case 'bedtime':{
  const steps=[]
  if(action==='bedtime'){
   steps.push({kind:'brightness',value:'10'},{kind:'dnd',value:'1'},{kind:'volume',value:'15'})
   const clock=apps.find(a=>a[0].startsWith('app.zerohour.android/'))
   if(clock)steps.push({kind:'app',value:clock[0]})
  }
  macroDraft={id:newMacroId(),name:steps.length?'Bedtime':'',steps}
  return macroEditor()
 }
 case 'edit':if(m){macroDraft=copyMacro(m);macroEditor()}return
 case 'step':return editAction(i)
 case 'kind':return editAction(macroDraft.steps.length,arg)
 case 'commit':return commitStep(i)
 case 'duplicateStep':
  macroDraft.steps.splice(i+1,0,{...macroDraft.steps[i]})
  modal.close();return macroEditor()
 case 'remove':macroDraft.steps.splice(i,1);return macroEditor()
 case 'up':case 'down':{
  const a=macroDraft.steps,j=i+(action==='up'?-1:1)
  if(i>=0&&i<a.length&&j>=0&&j<a.length)[a[i],a[j]]=[a[j],a[i]]
  return macroEditor()
 }
 case 'save':return persistMacro()
 case 'test':return previewMacro(macroDraft,true)
 case 'preview':if(m)return previewMacro(m);return
 case 'access':return macroDevice?.access(arg)
 case 'recheck':return previewMacro(macroPreview.m,macroPreview.test)
 case 'run':return runMacro()
 case 'continue':if(macroPending&&!macroPending.waiting&&macroPending.until>Date.now())previewMacro(macroPending.m,macroPending.test);return
 case 'stop':macroPending=null;return command()
 case 'copy':macroDraft.id=newMacroId();macroDraft.name=macroDraft.name.slice(0,35)+' copy';return macroEditor()
 case 'pin':{
  const key=macroKey(macroDraft)
  state.pins=state.pins.includes(key)?state.pins.filter(k=>k!==key):[...state.pins,key]
  save();return macroEditor()
 }
 case 'delete':return macroDialog('Delete macro?', '<p>'+esc(macroDraft.name)+'</p><div class="dialogButtons">'+btn('dismiss','Keep')+btn('macro:erase','Delete','primary')+'</div>')
 case 'erase':
  state.macros=state.macros.filter(x=>x.id!==macroDraft.id)
  state.pins=state.pins.filter(key=>key!==macroKey(macroDraft))
  if(macroPending?.m.id===macroDraft.id)macroPending=null
  modal.close();save();return macroList()
 }
}
