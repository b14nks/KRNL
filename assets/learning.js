'use strict'

// Store only aggregate weights for public launcher components and built-in commands.
// Each new choice fades older scores. No query text, timestamps or launch log.
const usage=new Map(Object.entries(readRecord('krnlUsage')).filter(([key,value])=>
 (key.startsWith('open:')||key.startsWith('run:'))&&Number.isFinite(value)&&value>0&&value<=101))
const learningEnabled=()=>state.learning!==false

function storeUsage(){
 try{
  if(usage.size)localStorage.setItem('krnlUsage',JSON.stringify(Object.fromEntries(usage)))
  else localStorage.removeItem('krnlUsage')
  return true
 }catch{return false}
}
function pruneUsage(){
 const installed=new Set(apps.map(([id])=>'open:'+id))
 const before=usage.size
 for(const key of usage.keys()){
  if(key.startsWith('open:')?!installed.has(key):!known(key.slice(4),cmds))usage.delete(key)
 }
 if(usage.size!==before)storeUsage()
}
function recordChoice(key){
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
 if(apps.some(([installed])=>installed===id))recordChoice('open:'+id)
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
 const top=items=>items.filter(item=>usage.has(item[1])).sort(compareSuggestions).slice(0,3)
 const launches=apps.map(([id,name])=>[1,'open:'+id,name,'app'])
 return [...top(commands.filter(item=>item[1].startsWith('run:'))),...top(launches)].sort(compareSuggestions)
}
function learningSettings(){
 show('learning','Search learning',
  row('toggleLearning','Learn from selections',learningEnabled()?'On ✓':'Off')+
  '<p class="explain">Tap the empty command bar to see up to three frequently used apps and three commands. Frequent choices also move up among similar matches as you type. Recent choices count more. Exact matches still come first.</p>'+
  '<p class="explain">Scores stay on this device. KRNL counts apps opened from Home, All apps and search, and built-in commands you select. It excludes Private Space activity, typed text and web searches.</p>'+
  row('confirmClearUsage','Clear learned scores','›')+
  '<p class="explain">Turning learning off pauses scoring and restores the original order. Turn it back on to use your saved scores again.</p>')
}
