'use strict'
// Session history is optional. Retain only identifiers from the public launcher list.
let recentEnabled=false,recentKeys=[],resultSelection=null,actionKey=''
function publicChoice(key){
 if(!key)return
 if(key.startsWith('run:')&&known(key.slice(4),cmds))return [0,key,key.slice(4),'command']
 if(key.startsWith('open:')){
  const app=apps.find(([id])=>id===key.slice(5))
  if(app)return [0,key,app[1],'app']
 }
}
const visibleAliasApp=key=>key.startsWith('open:')&&!!publicChoice(key)
const aliasLabel=key=>key.startsWith('open:')?publicChoice(key)?.[2]||'Unavailable app':key
function clearRecents(){recentKeys=[];recentEnabled=false}
function pruneRecents(){recentKeys=recentKeys.filter(publicChoice)}
function rememberRecent(key){
 if(!recentEnabled||!learningEnabled()||!publicChoice(key))return
 recentKeys=[key,...recentKeys.filter(k=>k!==key)].slice(0,12)
}
function commandControls(){
 return '<div class="queryLine"><input id="query" maxlength="180" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="App, command or calculation" aria-label="Search KRNL" aria-controls="answers">'+
  '<button aria-label="Clear search" data-action="bar:clear">×</button></div>'+
  '<div class="searchTools">'+btn('incognito',incognito?'Incognito · On':'Incognito · Off',incognito?'privateSearch':'')+
  (!incognito?btn('bar:recent','Recent'):'')+btn('bar:help','Help')+'</div>'+
  (incognito?'<small class="incognitoHint">Learning and personal results paused</small>':'')+
  '<button id="completeChoice" data-action="bar:fill" hidden></button>'+
  '<div id="selectionHint" role="status" class="barHint"></div>'
}
function searchRow(action,name,label){
 const type=action.split(':')[0]
 const path=type==='open'?toolPaths.grid:type==='macro'?'M3 6h18M3 12h18M3 18h18':type==='space'?'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3':'M4 6l6 6-6 6m9 0h7'
 return '<button class="row" data-action="'+esc(action)+'"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg><span>'+esc(name)+'</span><b>'+esc(label)+'</b></button>'
}
function commandRows(){
 return [...document.querySelectorAll('#answers button:not(.pinChoice):not([data-action="web"]):not(:disabled)')]
}
function selectedCommand(){
 return resultSelection?.isConnected?resultSelection:commandRows()[0]
}
function resetCommandSelection(){
 resultSelection=null
 $('#selectionHint').textContent=''
 $('#completeChoice').hidden=true
}
function completion(){
 const row=selectedCommand(),q=$('#query').value.trim().toLowerCase()
 if(!q||!row?.closest('#answers')||!row.querySelector('svg'))return
 const item=publicChoice(row.dataset.action)
 if(item&&item[2].toLowerCase().startsWith(q)&&item[2].length>q.length)return item[2]
}
function updateCompletion(){
 const name=completion(),button=$('#completeChoice')
 button.hidden=!name
 button.textContent=name?'Complete → '+name:''
}
function setQuery(text){
 const input=$('#query')
 input.value=text
 answers();input.focus();input.setSelectionRange(text.length,text.length)
}
function commandKey(e){
 if(modal.open||$('#settingPicker')||e.altKey||e.metaKey)return false
 const key=e.key.toLowerCase()
 if(e.ctrlKey&&key==='k'&&!screen&&!sleeping()){
  e.preventDefault();command();return true
 }
 if(screen!=='command')return false
 const row=e.target.closest('#answers .row')
 if(row&&(key==='contextmenu'||key==='f10'&&e.shiftKey)){
  e.preventDefault();showChoiceMenu(row);return true
 }
 if(e.target.id!=='query')return false
 if(e.ctrlKey&&['i','h','k'].includes(key)){
  e.preventDefault()
  if(key==='i')act('incognito')
  else if(key==='h'&&!incognito)showRecent()
  else if(key==='k')e.target.select()
  return true
 }
 if(key==='arrowdown'||key==='arrowup'){
  e.preventDefault()
  const rows=commandRows()
  if(!rows.length)return true
  const n=rows.indexOf(resultSelection)
  resultSelection?.classList.remove('barSelected')
  resultSelection=rows[n<0?(key==='arrowdown'?0:rows.length-1):(n+(key==='arrowdown'?1:-1)+rows.length)%rows.length]
  resultSelection.classList.add('barSelected')
  resultSelection.scrollIntoView({block:'nearest'})
  $('#selectionHint').textContent=resultSelection.innerText
  updateCompletion()
  return true
 }
 if(!e.shiftKey&&(key==='tab'||key==='arrowright'&&e.target.selectionStart===e.target.value.length)&&completion()){
  e.preventDefault();setQuery(completion());return true
 }
 if(key==='f10'&&e.shiftKey&&selectedCommand()){
  e.preventDefault();showChoiceMenu(selectedCommand());return true
 }
 return false
}
function showRecent(){
 if(incognito||screen!=='command')return
 pruneRecents()
 const content='<p class="explain">Up to 12 recent public apps and commands, held in memory only. No typed searches. Incognito or restarting KRNL clears this list.</p>'+
  (!learningEnabled()?row('bar:learning','Personalized suggestions','Off'):
   row('bar:toggle','Remember this session',recentEnabled?'On':'Off'))+
  recentKeys.map((key,n)=>'<div class="searchItem">'+row('bar:recall:'+n,publicChoice(key)[2],'Fill')+
   '<button class="barForget" aria-label="Forget '+esc(publicChoice(key)[2])+'" data-action="bar:forget:'+n+'">×</button></div>').join('')+
  (recentKeys.length?row('bar:erase','Clear recent selections'):'')
 styleDialog('Recent selections',content)
 modal.querySelector('[data-action=dismiss]').textContent='Done'
}
function showChoiceMenu(button){
 if(incognito||screen!=='command'||modal.open||!button.isConnected||!button.querySelector('svg'))return
 const item=publicChoice(button.dataset.action)
 if(!item)return
 actionKey=item[1]
 styleDialog(item[2],row('bar:pin',state.pins.includes(actionKey)?'Unpin':'Pin')+
  row('bar:alias','Create shortcut')+
  (item[3]==='app'?row('bar:info','App info','Android ↗')+row('bar:hide','Hide app'):''))
}
function barAction(op,arg){
 if(screen!=='command')return
 if(op==='clear')return setQuery('')
 if(op==='fill'){const name=completion();if(name)setQuery(name);return}
 if(op==='help')return styleDialog('Search controls',
  '<p class="explain">Tap Complete or swipe right on an app or command to fill the bar. Hold a result or swipe left for actions outside incognito.</p>'+
  stat('Open search','Ctrl + K')+stat('Select result','↑ / ↓')+stat('Complete','Tab or →')+stat('Run selection','Enter')+
  stat('Result actions','Shift + F10')+stat('Recent','Ctrl + H')+stat('Incognito','Ctrl + I'))
 if(incognito)return
 if(op==='recent')return showRecent()
 if(!modal.open)return
 const key=actionKey,item=publicChoice(key)
 modal.close()
 if(op==='learning')return learningSettings()
 if(op==='recall'){
  const entry=publicChoice(recentKeys[+arg])
  if(entry)setQuery(entry[2])
  return
 }
 if(['toggle','forget','erase'].includes(op)){
  if(op==='toggle'&&learningEnabled()){recentEnabled=!recentEnabled;recentKeys=[]}
  if(op==='forget')recentKeys.splice(+arg,1)
  if(op==='erase')recentKeys=[]
  return showRecent()
 }
 if(!item)return notice('Result unavailable')
 if(op==='pin')return pinChoice(key)
 if(op==='alias')return aliasEditor(-1,key.startsWith('run:')?key.slice(4):key)
 if(item[3]!=='app')return
 if(op==='info')return phone.appInfo?phone.appInfo(key.slice(5)):notice('App info is available on Android')
 if(op==='hide')return styleDialog('Hide '+item[2]+'?',
  '<p class="explain">Removes its favorites, pins, shortcuts and learned scores in KRNL. This does not lock the app. Restore visibility in Privacy & security.</p>'+btn('bar:confirmHide','Hide app','primary'))
 if(op==='confirmHide'){toggleHidden(key.slice(5),true);setQuery('')}
}
function bindResultGestures(){
 const list=$('#answers')
 let start,timer,suppressed
 const stop=()=>{clearTimeout(timer);start=null}
 // WebView may synthesize a click at the release point on the newly opened dialog.
 list.addEventListener('touchend',e=>{
  if(suppressed?.contains(e.target)&&e.cancelable)e.preventDefault()
 },{passive:false})
 list.oncontextmenu=e=>{
  const row=e.target.closest('.row')
  if(row){e.preventDefault();suppressed=row;stop();showChoiceMenu(row)}
 }
 list.onpointerdown=e=>{
  stop();suppressed=null
  const row=e.target.closest('.row')
  if(!e.isPrimary||e.button!==0||!row?.querySelector('svg')||!publicChoice(row.dataset.action))return
  row.setPointerCapture(e.pointerId)
  start={row,x:e.clientX,y:e.clientY,id:e.pointerId}
  timer=setTimeout(()=>{
   suppressed=row;stop();showChoiceMenu(row)
  },550)
 }
 list.onpointermove=e=>{
  if(!start)return
  if(Math.abs(e.clientY-start.y)>14)return stop()
  if(Math.abs(e.clientX-start.x)>10)clearTimeout(timer)
 }
 list.onpointercancel=stop
 list.onpointerup=e=>{
  if(!start)return
  const {row,x,y,id}=start
  stop()
  if(e.pointerId!==id||Math.abs(e.clientX-x)<55||Math.abs(e.clientY-y)>14||!row.isConnected)return
  suppressed=row
  if(e.clientX<x)showChoiceMenu(row)
  else setQuery(publicChoice(row.dataset.action)[2])
 }
 list.onclick=e=>{
  if(e.detail&&suppressed?.contains(e.target)){e.preventDefault();e.stopPropagation()}
  suppressed=null
 }
}
