'use strict'

// Navigation only. A page jump never changes a rotation rule or the saved page order.
function launcherMenu(){
 const pageLink=(i,label)=>'<button class="row pageLink" data-action="page:'+i+'"'+
  (index===i?' aria-current="page"':'')+'><span>'+(i<0?'':pageGlyph(state.pages[i]))+esc(label)+'</span><b>'+(index===i?'Current':'›')+'</b></button>'
 show('launcherMenu','KRNL',
  '<div class="launcherActions">'+btn('quickTools',toolIcon('tools')+'Quick Tools','primary')+
  btn('editHome',toolIcon('grid')+'Edit Home')+'</div>'+
  '<h3>Pages</h3>'+pageLink(-1,'Home')+state.pages.map((page,i)=>pageLink(i,page.name)).join('')+
  row('addpage','Add page','＋')+row('playlist','Manage pages')+
  '<h3>Shortcuts</h3>'+row('appearance','Change appearance')+row('panel:controls','Device controls')+
  row('menu:tools','Tools & reminders')+row('settings','Settings')+
  '<p class="explain">Hold the logo at the top left of Home to arrange widgets.</p>')
}
function editHome(){
 if(state.widgets.length)return editGrid()
 customize()
 notice('Choose a widget to start arranging Home')
}

const toolPaths={
 tools:'M14 2 4 14h7l-1 8 10-13h-7z',
 grid:'M3 3h8v8H3zM15 3h6v8h-6zM3 15h8v6H3zM15 15h6v6h-6z',
 light:'M5 3h14v4l-4 5v9H9v-9L5 7ZM5 7h14M12 14v2',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 sound:'M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6M18 6q6 6 0 12',
 calc:'M5 2h14v20H5zM8 6h8M9 11h.1M12 11h.1M15 11h.1M9 15h.1M12 15h.1M15 15v3M9 18h3',
 alarm:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 9v4l3 1M2 6l4-4m12 0 4 4M7 19l-2 3m12-3 2 3',
 timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 14l3-4M9 2h6m-3 0v4m6 2 2-2',
 bell:'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4Zm5 3q2 3 4 0M12 2v2',
 note:'M14 4H4v16h16v-9M9 15l1-4 9-9 3 3-9 9z'
}
function toolIcon(key){
 return '<svg viewBox="0 0 24 24" class="toolIcon" aria-hidden="true"><path d="'+toolPaths[key]+'"/></svg>'
}
const quickActions=[
 ['flash:toggle','Flashlight','light'],['menu:brightness','Brightness','sun'],
 ['menu:volume','Volume','sound'],['calculator','Calculator','calc'],
 ['menu:alarm','Alarm','alarm'],['menu:timer','Timer','timer'],
 ['menu:remind','Reminder','bell'],['quickNote','Quick note','note']
]
function quickTools(){
 show('quickTools','Quick Tools','<div class="quickGrid">'+
  quickActions.map(([action,label,icon])=>btn(action,toolIcon(icon)+'<span>'+label+'</span>')).join('')+'</div>'+
  row('panel:controls','Device controls')+row('system','System information')+
  row('menu:tools','Tools & reminders'))
}
function quickNote(){
 show('quickNote','Quick note','<label>Append to Notes<textarea id="appendText" rows="5" autocomplete="off" placeholder="Write a note"></textarea></label>'+
  editButtons('appendNote','Add to Notes'))
 $('#appendText').focus()
}
function appendNote(){
 if(screen!=='quickNote')return
 const value=$('#appendText').value.trim()
 if(!value)return notice('Write a note first')
 const old=state.note
 state.note=old?old+'\n'+value:value
 if(!save()){state.note=old;render();return notice('Could not save. Your draft is still here.')}
 $('#appendText').value=''
 requestExit()
 notice('Added to Notes')
}

// Use the command bar arithmetic parser. Expressions and results live only in this screen.
function calculator(){
 const keys=['C','(',')','⌫','7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+']
 show('calculator','Calculator',
  '<input id="expression" maxlength="100" aria-label="Expression" inputmode="none" autocomplete="off" spellcheck="false">'+
  '<div id="calcResult" role="status"></div><div class="calcKeys">'+keys.map((key,i)=>
   '<button type="button" class="'+(key==='='?'primary':'')+'" data-key="'+i+'" aria-label="'+
   ({C:'Clear','⌫':'Backspace','÷':'Divide','×':'Multiply','−':'Subtract','+':'Add','=':'Equals'}[key]||key)+'">'+key+'</button>').join('')+'</div>')
 const input=$('#expression'),result=$('#calcResult')
 let finished=false
 function update(equals=false){
  const raw=input.value.replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-')
  const answer=calculate(raw)
  result.textContent=answer===undefined?(equals?'Check the expression':''):answer
  finished=equals&&answer!==undefined
  input.scrollLeft=input.scrollWidth
 }
 input.oninput=()=>update()
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();update(true)}}
 $('.calcKeys').onclick=e=>{
  e.stopPropagation()
  const b=e.target.closest('[data-key]')
  if(!b)return
  const key=keys[b.dataset.key]
  if(key==='=')return update(true)
  if(key==='C')input.value=''
  else if(key==='⌫')input.value=input.value.slice(0,-1)
  else{
   if(finished){
    const value=result.textContent
    if(/^[+−×÷]$/.test(key)){
     input.value=/^-?[0-9.]+$/.test(value)?value:'('+input.value+')'
    }else input.value=''
   }
   if(input.value.length<input.maxLength)input.value+=key
   else return notice('Expression is too long')
  }
  update()
 }
}
