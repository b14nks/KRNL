'use strict'

// Connected widgets are real Android host views. Never put their IDs into the web grid.
const providers={clock:'ZeroHour clock',alarm:'Next alarm',odmt:'ODMT trips'}
const libraryGroups=[
 ['Clock & time',['time','world','focus','count']],
 ['Productivity',['calendar','agenda','note','reminders']],
 ['Media',['media','queue']],
 ['Weather',['weather','rain','astronomy']],
 ['Device',['power','system','monitor','health','screenTime','controls','quickTools','privacyDash']],
 ['Connected apps',['clock','alarm','odmt']],
 ['Information',['notifications','rss','custom']]
]
const widgetName=k=>k==='time'?'Home clock':providers[k]||widgets[k]
const providerReady=k=>k==='odmt'?odmt.available:k==='clock'?zero.hasClock:zero.hasAlarm
const isHosted=k=>known(k,providers)
const widgetOn=k=>isHosted(k)?(k==='odmt'?odmt.enabled:zero[k]):k==='time'?!zero.clock:state.widgets.includes(k)
let inspected='',libraryFilter=''
const headerBits={clock:1,alarm:2,odmt:4}
function updateHeader(){
 const preview=screen==='widgetInfo'&&isHosted(inspected)&&widgetOn(inspected)&&!document.hidden?inspected:''
 phone.widgetHeader?.(state.hostLayout,preview)
}
function editHostedWidget(k){
 if(!screen&&!document.hidden&&index===-1&&!sleeping()&&isHosted(k)&&widgetOn(k))widgetInfo(k)
}
function libraryRow(k){
 const name=widgetName(k),on=widgetOn(k)
 const link=btn('inspect:'+k,'<span>'+esc(name)+'</span><b>›</b>','libraryName')
 if(k==='time'||isHosted(k)&&!providerReady(k)||k==='notifications'&&!noticePrefs.enabled&&!on){
  const status=k==='notifications'?btn('widget:notifications','Set up','libraryMore'):
   '<span class="libraryMore">'+(k==='time'?(on?'Default':'Replaced'):'Unavailable')+'</span>'
  return '<div class="libraryRow">'+link+status+'</div>'
 }
 const action=(isHosted(k)?'zeroWidget:':'widget:')+k
 return '<div class="libraryRow">'+link+'<button class="switchRow" role="switch" aria-label="Show '+esc(name)+' on Home" aria-checked="'+on+'" data-action="'+action+'"><b><i aria-hidden="true"></i></b></button></div>'
}
function libraryRows(){
 const q=libraryFilter.toLowerCase().trim()
 const list=libraryGroups.map(([name,keys])=>{
  const matches=keys.filter(k=>(name+' '+widgetName(k)+' '+k+(k==='alarm'?' zerohour':'')+(k==='rss'?' rss atom':'')).toLowerCase().includes(q))
  return matches.length?'<section class="widgetGroup"><h3>'+esc(name)+'</h3>'+matches.map(libraryRow).join('')+'</section>':''
 }).join('')
 $('#libraryList').innerHTML=list||'<p>No matching widgets.</p>'
}
function customize(){
 if(screen!=='widgets'&&!menuTrail.some(item=>item.id==='widgets')&&restoreMenu?.id!=='widgets')libraryFilter=''
 show('widgets','Widget library',
  (state.widgets.length?row('grid:edit','Arrange Home','Move & resize'):'<p class="explain">Show a widget below to begin arranging Home.</p>')+
  (state.grid?row('adaptive','Automatic layout','Keep widgets'):'')+
  '<p class="explain">Tap a name to preview and configure it. Switches change Home immediately.</p>'+
  '<input type="search" id="libraryFilter" aria-label="Find widgets" placeholder="Find widgets" autocomplete="off" value="'+esc(libraryFilter)+'">'+
  '<div id="libraryList"></div>'+row('defaults','Reset Home widgets'))
 const input=$('#libraryFilter')
 input.oninput=()=>{libraryFilter=input.value;libraryRows()}
 libraryRows()
}
function widgetLinks(k){
 const links={
  time:[['appearance','Clock format & appearance'],['zero','ZeroHour clock']],
  world:[['tile:world','Time zone']],focus:[['tile:focus','Session length & timer']],
  count:[['tile:count','Countdown date & label']],calendar:[['connections','Calendar sources'],['open:calendar','Open calendar']],
  agenda:[['connections','Agenda calendar & Proton Calendar']],note:[['tile:note','Edit notes'],['quickNote','Quick note']],
  reminders:[['reminders','Manage reminders']],media:[['music','Media & playback access']],queue:[['music','Media & queue']],
  weather:[['feeds','Location & temperature']],rain:[['feeds','Weather location'],['sky:rain','Precipitation & radar']],
  astronomy:[['feeds','Weather location'],['sky:sun','Sun & moon']],
  power:[['diagnostics','Battery health'],['open:power','Battery saver']],system:[['system','System information']],
  monitor:[['panel:monitor','System monitor']],health:[['diagnostics','Device health']],
  screenTime:[['panel:screenTime','Usage settings & access']],privacyDash:[['panel:privacyDash','Privacy dashboard']],
  controls:[['panel:controls','Device controls']],quickTools:[['quickTools','Quick Tools']],
  notifications:[['noticeOptions','Notification settings']],rss:[['feeds','RSS or Atom feed']],custom:[['feeds','Custom JSON feed']],
  clock:[['zero','ZeroHour settings']],alarm:[['zero','ZeroHour settings']],odmt:[['odmt','ODMT settings']]
 }
 return (links[k]||[]).map(([action,title])=>row(action,title)).join('')
}
function widgetInfo(k){
 if(!known(k,widgets)&&!isHosted(k)&&k!=='time')return
 inspected=k
 const on=widgetOn(k)
 let ui=''
 if(isHosted(k)){
  const ready=providerReady(k),trip=k==='odmt',bit=headerBits[k]
  const position=trip?16:8
  ui='<p class="explain">'+(on?'Live preview above. Taps are disabled in the preview. ':ready?'Enable this widget to see its live preview. Android may ask for approval. ':'Install a compatible version of '+(trip?'ODMT':'ZeroHour')+' in this profile first. ')+
    (trip?'Removing this widget does not stop a trip.':'ZeroHour supplies this widget in the header above your Home grid.')+'</p>'+
    (ready?row('zeroWidget:'+k,'Show on Home',on?'On':'Off'):'')+
    (on?row('headerOption:'+bit,'Height',state.hostLayout&bit?'Tall':'Standard')+
     row('headerOption:'+position,trip?'Trip widget position':'Clock & alarm order',trip?(state.hostLayout&position?'Above clocks':'Below clocks'):(state.hostLayout&position?'Alarm first':'Clock first')):'')
 }else{
  ui='<div id="widgetSample" aria-label="Widget preview" inert></div>'
  if(k==='time')ui+='<p class="explain">'+(on?'The main clock is above the grid.':'ZeroHour replaces this clock on Home. Turn off its clock widget to restore KRNL time.')+'</p>'
  else{
   const p=on&&state.grid?.[k]
   ui+=row('widget:'+k,'Show on Home',on?'On':'Off')+
    (on?row('arrangeWidget','Size & position',p?({full:'Full',half:'Half',compact:'Compact'})[p.size]+' · Row '+(p.y+1):'Automatic'):'<p class="explain">Show on Home to change size and position.</p>')
  }
 }
 if(k!=='time'&&on&&(isHosted(k)?state.hostLayout&(headerBits[k]|(k==='odmt'?16:8)):state.grid))ui+=row('resetWidget','Reset widget layout')
 show('widgetInfo',widgetName(k),ui+widgetLinks(k))
 refreshWidgetSample()
}
function refreshWidgetSample(){
 const sample=$('#widgetSample')
 if(screen!=='widgetInfo'||!sample)return
 if(document.hidden){sample.replaceChildren();return}
 const d=new Date()
 if(inspected==='time'){sample.textContent=state.twelve?d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):hm(d);return}
 const size=state.grid?.[inspected]?.size||(!state.cards||['media','notifications','agenda','rss','note'].includes(inspected)?'full':'half')
 sample.innerHTML='<div class="homepage"><div class="dashboard customGrid"><div class="slot '+size+'">'+widgetMarkup(inspected,d)+'</div></div></div>'
 sample.querySelectorAll('[data-action]').forEach(el=>el.removeAttribute('data-action'))
}
function resetSingleWidget(){
 const k=inspected
 if(screen!=='widgetInfo'||!widgetOn(k))return
 if(state.grid?.[k]?.locked)return notice('Unlock this widget in Arrange Home first')
 if(isHosted(k))state.hostLayout&=~(headerBits[k]|(k==='odmt'?16:8))
 else if(state.grid){
  const rest={...state.grid}
  delete rest[k]
  state.grid=arrange(state.widgets,rest)
  state.widgets=ordered(state.grid)
 }
 save();widgetInfo(k)
}
function widgetAt(target){
 const el=target.closest('.dashboard .tile,.dashboard .player')
 if(!el)return target.closest('.clock')?'time':''
 if(el.classList.contains('player'))return 'media'
 return Object.keys(widgets).find(k=>el.classList.contains('w-'+k))||''
}
function widgetAction(a,k){
 if(a==='inspect')return widgetInfo(k)
 if(screen!=='widgetInfo'||!widgetOn(inspected))return
 if(a==='arrangeWidget'&&known(inspected,widgets))return editGrid(inspected)
 if(a==='headerOption'&&isHosted(inspected)&&[headerBits[inspected],inspected==='odmt'?16:8].includes(+k)){
  state.hostLayout^=+k;save();return widgetInfo(inspected)
 }
 if(a==='resetWidget')return styleDialog('Reset widget layout?','<p class="explain">Restore the default size and placement. Your data and connections stay unchanged.'+
  (['clock','alarm'].includes(inspected)?' The clock and alarm share their order.':'')+'</p>'+btn('resetOne','Reset','primary'))
 if(a==='resetOne'&&modal.open){modal.close();resetSingleWidget()}
}
