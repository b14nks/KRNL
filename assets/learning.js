'use strict'

// Store only aggregate weights for public launcher components and built-in commands.
// Each new choice fades older scores. No query text, timestamps or launch log.
const usage=new Map(Object.entries(readRecord('krnlUsage')).filter(([key,value])=>
 (key.startsWith('open:')||key.startsWith('run:'))&&Number.isFinite(value)&&value>0&&value<=101))
let incognito=false
const learningEnabled=()=>!incognito&&state.learning!==false
const ids=value=>Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'))]:[]
state.hiddenApps=ids(state.hiddenApps)
state.pins=ids(state.pins)
let installedApps=[]
function manageHidden(){
 show('hiddenApps','Hide apps','<p class="explain">Hides ordinary apps in KRNL only. This does not lock them or hide them from Android. Hiding removes favorites, pins and learned scores.</p>'+
  installedApps.map(([id,name])=>row('hide:'+id,name,state.hiddenApps.includes(id)?'Hidden · Show':'Hide')).join(''))
}
function toggleHidden(id,fromSearch=false){
 const top=sheet.scrollTop
 if(state.hiddenApps.includes(id))state.hiddenApps=state.hiddenApps.filter(x=>x!==id)
 else{
  state.hiddenApps.push(id)
  state.aliases=state.aliases.filter(([,target])=>target!=='open:'+id)
  state.pins=state.pins.filter(key=>key!=='open:'+id)
  state.fav=state.fav.filter(x=>x!==id)
 }
 receiveApps(installedApps)
 save()
 if(fromSearch){answers();return}
 manageHidden();sheet.scrollTop=top
}
function pinChoice(key){
 if(incognito)return
 if(state.pins.includes(key))state.pins=state.pins.filter(x=>x!==key)
 else state.pins.push(key)
 save();if(screen==='command')answers()
}
function pinnedChoices(){
 if(incognito)return []
 const publicNames=new Map(apps)
 const items=[]
 for(const key of state.pins){
  if(key.startsWith('macro:preview:')){
   const m=state.macros.find(m=>macroKey(m)===key)
   if(m&&macroVisible(m))items.push([1,key,m.name,'macro'])
   continue
  }
  const name=key.slice(4)
  if(key.startsWith('run:')&&known(name,cmds))items.push([1,key,name,commandLabel(name)])
  if(key.startsWith('open:')&&publicNames.has(key.slice(5)))items.push([1,key,publicNames.get(key.slice(5)),'app'])
 }
 return items
}

function storeUsage(){
 try{
  if(usage.size)records.setItem('krnlUsage',JSON.stringify(Object.fromEntries(usage)))
  else records.removeItem('krnlUsage')
  return true
 }catch{return false}
}
function pruneUsage(){
 pruneRecents()
 const installed=new Set(apps.map(([id])=>'open:'+id))
 const before=usage.size
 for(const key of usage.keys()){
  if(key.startsWith('open:')?!installed.has(key):!known(key.slice(4),cmds))usage.delete(key)
 }
 if(usage.size!==before)storeUsage()
}
function recordChoice(key){
 rememberRecent(key)
 if(!learningEnabled())return
 for(const [id,weight] of usage){
  const faded=weight*0.99
  if(faded<0.01)usage.delete(id)
  else usage.set(id,faded)
 }
 usage.set(key,(usage.get(key)||0)+1)
 storeUsage()
}
// Called by Android only after it accepts a launch from the ordinary app list.
function appLaunched(id){
 if(apps.some(([installed])=>installed===id)){
  recordChoice('open:'+id)
  learnPeriod(id,new Date())
 }
}
function commandChosen(name){
 if(known(name,cmds))recordChoice('run:'+name)
}
function compareSuggestions(a,b){
 const rank=a[0]-b[0]
 if(rank||a[0]===0||!learningEnabled())return rank
 // The drawer shortcut must stay ahead of learned prefixes without being tracked.
 const priority=Number(b[1].startsWith('space:'))-Number(a[1].startsWith('space:'))
 return priority||(usage.get(b[1])||0)-(usage.get(a[1])||0)
}
// Keep both kinds within reach, even when app launches dominate usage.
function frequentChoices(commands){
 if(!learningEnabled()||!usage.size)return []
 const top=items=>items.filter(item=>usage.has(item[1])&&!state.pins.includes(item[1])).sort(compareSuggestions).slice(0,3)
 const launches=apps.map(([id,name])=>[1,'open:'+id,name,'app'])
 return [...top(commands.filter(item=>item[1].startsWith('run:'))),...top(launches)].sort(compareSuggestions)
}
function learningSettings(){
 show('learning','Personalized suggestions',
  row('toggleLearning','Learn from selections',state.learning===false?'Off':'On ✓')+(incognito?'<p>Paused during incognito search</p>':'')+
  '<p class="explain">Tap the empty command bar to see up to three frequently used apps and three commands. Frequent choices also move up among similar matches as you type. Recent choices count more. Exact matches still come first.</p>'+
  '<p class="explain">Scores stay on this device. KRNL counts apps opened from Home, All apps and search, and built-in commands you select. It excludes Private Space activity, typed text and web searches.</p>'+
  row('confirmClearUsage','Clear learned scores','›')+
  '<p class="explain">Turning learning off pauses scoring and restores the original order. Turn it back on to use your saved scores again.</p>')
}
