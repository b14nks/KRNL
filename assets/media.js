'use strict'
let playback={mode:'off'}
const isEva=()=>['EVA-UI','EVA-UI Modern','EVA-UI Mono'].includes(document.body.dataset.theme||state.theme)
function pulse(el){
 if(el&&isEva()&&!phone.reducedMotion?.()&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.classList.add('stateFlash')
}
function playerQueue(){
 const q=playback.mode==='session'&&playback.queue
 if(!Array.isArray(q)||!Array.isArray(q[1]))return null
 const titles=q[1].filter(t=>typeof t==='string'&&t.trim()).slice(0,8)
 return titles.length?{title:q[0]==='Up next'?'Up next':'Player queue',titles}:null
}
function queueWidget(){
 const q=playerQueue()
 return btn('music','<h3>'+ (q?q.title:'Media queue') +' <span>↗</span></h3><strong>'+esc(q?q.titles[0]:'Open Media')+'</strong><small>'+esc(q?q.titles[1]||'':'No shared queue')+'</small>','tile w-queue')
}
function queueDetails(){
 const q=playerQueue()
 return q?'<h3>'+q.title+'</h3><ol class="songList">'+q.titles.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>':''
}
function receiveMedia(value){
 const old=playback,hadQueue=!!playerQueue()
 playback=document.hidden?{mode:'off'}:value
 const changed=old.mode==='session'&&playback.mode==='session'&&old.state!==playback.state
 const status=main.querySelector('.periodCards [data-action="music"] strong')
 if(status)status.textContent=playback.mode==='session'?playback.state:'Open'
 if(screen==='widgetInfo'&&['media','queue'].includes(inspected))refreshWidgetSample()
 if(index===-1&&!screen&&state.homeLayout.hide&&((old.mode==='session')!==(playback.mode==='session')||hadQueue!==!!playerQueue()))render()
 const player=main.querySelector('.player')
 if(player)player.outerHTML=transport()
 const queue=main.querySelector('.w-queue')
 if(queue)queue.outerHTML=queueWidget()
 if(screen==='media'){
  const position=sheet.scrollTop
  mediaPanel(false)
  sheet.scrollTop=position
 }
 if(changed)pulse(document.querySelector((screen==='media'?'aside':'main')+' .statePlate'))
}
function transport(full=false){
 const m=playback,live=m.mode==='session',playing=m.state==='Playing'
 const label=live?m.state:'Media'
 const fallback={off:'Set up Now Playing',waiting:'Waiting for access',idle:'Nothing playing',unsupported:'Music apps'}
 const icon=(key,title,path)=>'<button '+(m[key]?'':'disabled ')+'aria-label="'+title+'" data-action="media:'+key+'"><svg viewBox="0 0 24 24"><path fill="currentColor" d="'+path+'"/></svg></button>'
 const info='<span class="trackCopy"><small class="statePlate">'+esc(label)+'</small><b>'+esc(live?m.title||m.player||'Title unavailable':fallback[m.mode])+'</b>'+(live?'<span class="artist">'+esc(m.artist||m.player)+'</span>':'')+'</span>'
 const controls=live?icon('previous','Previous track','M4 5h3v14H4zM19 5v14L8 12Z')+
 icon('toggle',playing?'Pause':'Play',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z')+
 icon('next','Next track','M17 5h3v14h-3zM5 5v14l11-7Z'):''
 if(full)return '<div class="player fullPlayer">'+controls+'</div>'
 return '<div class="player">'+btn('music','<span class="record">♫</span>'+info,'track')+(controls||btn('music','↗','openMedia'))+'</div>'
}
function receiveArt(id,revision,jpeg){
 if(screen!=='media'||document.hidden||playback.mode!=='session'||playback.id!==id||
    !revision||playback.art!==revision||typeof jpeg!=='string'||jpeg.length>349528||
    !jpeg.startsWith('/9j/')||!/^[A-Za-z0-9+/]+=*$/.test(jpeg))return
 const card=sheet.querySelector('.mediaDetails')
 if(!card||card.querySelector('img'))return
 const image=new Image()
 image.className='albumArt'
 image.alt=''
 image.dataset.key=id+':'+revision
 image.hidden=true
 const frame=document.createElement('div')
 frame.className='artFrame'
 image.onload=()=>{
  if(!image.isConnected||document.hidden||screen!=='media'||playback.id!==id||playback.art!==revision)return
  image.hidden=false
  frame.style.setProperty('--cover','url("'+image.src+'")')
 }
 image.onerror=()=>frame.remove()
 image.src='data:image/jpeg;base64,'+jpeg
 frame.append(image);card.prepend(frame)
}
function hasPlayers(m){
 return m.mode==='session'&&Number.isInteger(m.sessionCount)&&m.sessionCount>1&&
  Number.isInteger(m.sessionIndex)&&m.sessionIndex>=0&&m.sessionIndex<m.sessionCount
}
function switchPlayer(action){
 const m=playback
 if(screen!=='media'||document.hidden||!hasPlayers(m))return
 phone.media?.(action,m.id)
}
function leaveMedia(){
 if(hasPlayers(playback))phone.media?.('automatic',playback.id)
}
function mediaSwitcher(m){
 if(!hasPlayers(m))return ''
 return '<div class="sessionPicker"><button aria-label="Previous player" data-action="player:sessionPrevious">‹</button>'+
  '<span>'+esc(m.player||'Player')+'<small>Session '+(m.sessionIndex+1)+' of '+m.sessionCount+'</small></span>'+
  '<button aria-label="Next player" data-action="player:sessionNext">›</button></div>'+
  (m.manual?row('player:automatic','Follow active player','Auto'):'')
}
function seekable(m){
 return m.mode==='session'&&m.seek===true&&Number.isInteger(m.id)&&Number.isSafeInteger(m.duration)&&
  m.duration>0&&Number.isSafeInteger(m.position)&&m.position>=0&&m.position<=m.duration
}
function playbackTime(ms){
 const s=Math.floor(ms/1000),minutes=Math.floor(s/60)
 return (minutes>=60?Math.floor(minutes/60)+':'+pad(minutes%60):minutes)+':'+pad(s%60)
}
// Native ranges can jump on touch-down before Android recognizes a vertical scroll.
function rangeTouch(input){
 if(input.parentElement.classList.contains('touchTrack'))return
 const track=document.createElement('div')
 track.className='touchTrack'
 input.replaceWith(track)
 track.append(input)
 let start
 function slide(x){
  const rect=input.getBoundingClientRect()
  const fraction=Math.max(0,Math.min(1,(x-rect.left-8)/(rect.width-16)))
  input.value=Math.round(+input.min+fraction*(input.max-input.min))
  if(input.value===start.last)return
  start.last=input.value
  input.oninput()
 }
 track.onpointerdown=e=>{
  if(!e.isPrimary||e.target===input||input.disabled)return
  e.preventDefault()
  track.setPointerCapture(e.pointerId)
  start={x:e.clientX,y:e.clientY,id:e.pointerId,last:input.value}
 }
 track.onpointermove=e=>{
  if(start?.id!==e.pointerId)return
  const dx=Math.abs(e.clientX-start.x),dy=Math.abs(e.clientY-start.y)
  if(!start.drag){
   if(Math.max(dx,dy)<8)return
   if(dy>=dx){start=null;return}
   start.drag=true
  }
  slide(e.clientX)
 }
 track.onpointerup=e=>{
  if(start?.id!==e.pointerId)return
  slide(e.clientX)
  start=null
  input.onchange()
 }
 track.onpointercancel=()=>{start=null;input.oncancelDrag?.()}
}
function bindPlayer(m){
 const card=sheet.querySelector('.mediaDetails'),seek=$('#mediaSeek')
 if(seek){
  rangeTouch(seek)
  seek.oncancelDrag=()=>{seek.value=m.position;seek.oninput()}
  seek.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return
   e.preventDefault()
   const delta=['ArrowLeft','ArrowDown'].includes(e.key)?-5000:5000
   seek.value=Math.min(m.duration,Math.max(0,Number(seek.value)+delta))
   seek.oninput()
   seek.onchange()
  }
  seek.oninput=()=>{
   const value=playbackTime(+seek.value)
   seek.setAttribute('aria-valuetext',value+' of '+playbackTime(m.duration))
   $('#seekPosition').textContent=value
   const fill=card.querySelector('.segments i')
   if(fill)fill.style.width=100*seek.value/m.duration+'%'
  }
  seek.onchange=()=>{
   if(screen==='media'&&!document.hidden&&seek.isConnected&&playback===m&&seekable(m))
    phone.mediaSeek?.(m.id,Number(seek.value))
  }
 }
 if(!hasPlayers(m))return
 let start
 card.onpointerdown=e=>{
  start=e.isPrimary&&e.button===0&&!e.target.closest('button,input,.touchTrack')?[e.clientX,e.clientY,e.pointerId]:null
  if(start)card.setPointerCapture(e.pointerId)
 }
 card.onpointercancel=()=>{start=null}
 card.onpointerup=e=>{
  if(!start||start[2]!==e.pointerId||playback!==m)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1]
  start=null
  if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))switchPlayer(dx<0?'sessionNext':'sessionPrevious')
 }
}
let volumeTimer
function refreshVolumeSoon(){
 clearTimeout(volumeTimer)
 volumeTimer=setTimeout(()=>{
  if(screen!=='media')return
  readStatus()
  updateVolume()
 },250)
}
function updateVolume(){
 const slider=$('#mediaVolume')
 if(!slider||slider.matches(':active')||slider.closest('.touchTrack:active'))return
 const {volume,max,minVolume=0,fixedVolume}=statusData
 const valid=Number.isInteger(volume)&&Number.isInteger(max)&&max>minVolume&&volume>=minVolume&&volume<=max
 slider.min=minVolume
 slider.max=valid?max:1
 slider.value=valid?volume:0
 slider.disabled=!valid||!!fixedVolume||!phone.mediaVolume
 for(const button of slider.closest('.volume').querySelectorAll('button'))button.disabled=!!fixedVolume
 const label=()=>{
  const value=valid?pct(Number(slider.value),max)+'%':'Unavailable'
  slider.setAttribute('aria-valuetext',value)
  $('#volumeLabel').textContent='Volume · '+value
 }
 label()
 slider.oninput=()=>{
  if(slider.disabled||!slider.isConnected||screen!=='media'||document.hidden)return
  clearTimeout(volumeTimer)
  label()
  phone.mediaVolume(Number(slider.value))
 }
 rangeTouch(slider)
 slider.onchange=slider.oncancelDrag=refreshVolumeSoon
}
function mediaPanel(selected=true){
 readStatus()
 const m=playback,active=m.mode==='session'
 const cover=active&&Number.isInteger(m.art)&&m.art>0
 const previous=cover&&sheet.querySelector('.albumArt')
 const key=m.id+':'+m.art
 const canSeek=seekable(m)
 const progress=(isEva()||canSeek)&&m.duration>0&&m.position>=0&&m.position<=m.duration?
 '<div class="timeRow"><span id="seekPosition">'+playbackTime(m.position)+'</span>'+
 (isEva()?'<div class="segments"><i style="width:'+(100*m.position/m.duration)+'%"></i></div>':'')+
 '<span>'+playbackTime(m.duration)+'</span></div>'+
 (canSeek?'<input id="mediaSeek" type="range" min="0" max="'+m.duration+'" value="'+m.position+'" aria-label="Seek in track" aria-valuetext="'+playbackTime(m.position)+' of '+playbackTime(m.duration)+'">':''):''
 const empty={off:'Now Playing is off',unsupported:'Now Playing unavailable',waiting:'Waiting for a connection',idle:'Nothing playing'}
 const guide={off:'Enable notification access below to see tracks and playback controls.',unsupported:'Available in the owner profile on Android 10 or newer.',waiting:'Check notification access and return to KRNL.',idle:'Start playback in a supported app with a media notification.'}
 const source=hasPlayers(m)?'':'<p>'+esc(m.player||'Player unavailable')+'</p>'
 const detail=active?'<small class="statePlate">'+esc(m.state)+'</small><h2>'+esc(m.title||'Title unavailable')+'</h2><div>'+esc(m.artist||'Artist or show unavailable')+'</div>'+source+progress+transport(true):
 '<h2>'+empty[m.mode]+'</h2><div class="explain">'+guide[m.mode]+'</div>'
 show('media',isEva()?'02 / MEDIA':'Media',mediaSwitcher(m)+'<div class="mediaDetails">'+detail+'</div>'+
 '<div class="volume"><button data-action="media:down" aria-label="Volume down">−</button><div class="volumeLevel"><span id="volumeLabel"></span><input id="mediaVolume" aria-label="Media volume" type="range" step="1"></div><button data-action="media:up" aria-label="Volume up">+</button></div>'+
 queueDetails()+row('open:music','Open music app')+row('apps','Choose from all apps')+
 (m.mode==='unsupported'?'':'<p class="explain">Android grants broad notification access, including personal messages. Select KRNL Media and Notifications in Android. Now Playing uses verified media sessions and embedded artwork in the owner profile. The notification center stays off until you enable it separately. Revoking access stops both features. KRNL does not save or send notifications or listening history.</p>'+row('open:mediaAccess',m.mode==='off'?'Review notification access':'Manage notification access','↗')))
 if(cover){
  if(previous&&previous.dataset.key===key)sheet.querySelector('.mediaDetails').prepend(previous.parentElement)
  else phone.mediaArt?.(m.id,m.art)
 }
 bindPlayer(m)
 updateVolume()
 if(selected)pulse(sheet.querySelector('header'))
}
