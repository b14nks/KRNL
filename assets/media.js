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
 const old=playback
 playback=document.hidden?{mode:'off'}:value
 const changed=old.mode==='session'&&playback.mode==='session'&&old.state!==playback.state
 const status=main.querySelector('.periodCards [data-action="music"] strong')
 if(status)status.textContent=playback.mode==='session'?playback.state:'Open'
 if(screen==='widgetInfo'&&['media','queue'].includes(inspected))refreshWidgetSample()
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
 image.onload=()=>{if(image.isConnected)image.hidden=false}
 image.onerror=()=>image.remove()
 image.src='data:image/jpeg;base64,'+jpeg
 card.prepend(image)
}
function mediaPanel(selected=true){
 readStatus()
 const m=playback,active=m.mode==='session'
 const cover=active&&Number.isInteger(m.art)&&m.art>0
 const previous=cover&&sheet.querySelector('.albumArt')
 const key=m.id+':'+m.art
 const time=ms=>Math.floor(ms/60000)+':'+pad(Math.floor(ms/1000)%60)
 const progress=isEva()&&m.duration>0&&m.position>=0&&m.position<=m.duration?
 '<div class="timeRow">'+time(m.position)+'<div class="segments"><i style="width:'+(100*m.position/m.duration)+'%"></i></div>'+time(m.duration)+'</div>':''
 const empty={off:'Now Playing is off',unsupported:'Now Playing unavailable',waiting:'Waiting for a connection',idle:'Nothing playing'}
 const guide={off:'Enable notification access below to see tracks and playback controls.',unsupported:'Available in the owner profile on Android 10 or newer.',waiting:'Check notification access and return to KRNL.',idle:'Start playback in a supported app with a media notification.'}
 const detail=active?'<small class="statePlate">'+esc(m.state)+'</small><h2>'+esc(m.title||'Title unavailable')+'</h2><div>'+esc(m.artist||'Artist or show unavailable')+'</div><p>'+esc(m.player||'Player unavailable')+'</p>'+progress+transport(true):
 '<h2>'+empty[m.mode]+'</h2><div class="explain">'+guide[m.mode]+'</div>'
 show('media',isEva()?'02 / MEDIA':'Media','<div class="mediaDetails">'+detail+'</div>'+
 '<div class="volume">'+btn('media:down','−')+'<span>Volume · '+pct(statusData.volume,statusData.max)+'%</span>'+btn('media:up','+')+'</div>'+
 queueDetails()+row('open:music','Open music app')+row('apps','Choose from all apps')+
 (m.mode==='unsupported'?'':'<p class="explain">Android grants broad notification access, including personal messages. Media uses session information and embedded artwork from this profile. Select KRNL Media and Notifications in Android. The center requires a separate opt-in in KRNL Settings. KRNL does not save or send notifications or listening history.</p>'+row('open:mediaAccess',m.mode==='off'?'Review notification access':'Manage notification access','↗')))
 if(cover){
  if(previous&&previous.dataset.key===key)sheet.querySelector('.mediaDetails').prepend(previous)
  else phone.mediaArt?.(m.id,m.art)
 }
 if(selected)pulse(sheet.querySelector('header'))
}
