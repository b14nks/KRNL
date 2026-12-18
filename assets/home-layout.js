'use strict'
function layoutSettings(){
 const l=state.homeLayout,options={off:'Off',on:'On'}
 show('homeLayout','Layout & navigation','<div id="layoutSample" aria-label="Layout preview"></div>'+
  select('pageNav','Page navigation',{tabs:'Named tabs',dots:'Dots & arrows'},l.tabs?'tabs':'dots')+
  select('homeDensity','Widget spacing',{compact:'Compact',comfortable:'Comfortable',spacious:'Spacious'},l.density)+
  select('pinCommand','Keep command bar on every page',options,l.pin?'on':'off')+
  select('hideEmpty','Hide empty Home widgets',options,l.hide?'on':'off')+
  select('skySize','Landscape height',{full:'Expanded',small:'Minimized'},l.collapsed?'small':'full')+
  '<p class="explain">Tap the landscape to change its height. Choose icons in Manage pages.</p>'+
  row('resetSetting','Reset one setting')+editButtons('saveHomeLayout','Save'))
 paintLayoutSample()
}
function saveLayoutSettings(value){
 state.homeLayout=homePrefs({tabs:value('pageNav')==='tabs',density:value('homeDensity'),
  pin:value('pinCommand')==='on',hide:value('hideEmpty')==='on',collapsed:value('skySize')==='small'})
 save();goHome()
}
function pageIconField(p){
 const labels={'':'None'}
 for(const [key,glyph] of Object.entries(pageSymbols))labels[key]=glyph+'  '+key[0].toUpperCase()+key.slice(1)
 return select('pageIcon','Page icon',labels,pageIcon(p.icon))
}
function pageGlyph(p){
 const key=pageIcon(p.icon)
 return key?'<span class="pageGlyph" aria-hidden="true">'+pageSymbols[key]+'</span>':''
}
function pageTabs(){
 return '<nav class="pageTabs" aria-label="Pages">'+btn('page:-1','Home')+
  state.pages.map((p,i)=>btn('page:'+i,pageGlyph(p)+esc(p.name))).join('')+
  btn('music','Media','mediaTab')+'</nav>'
}
function homeBanner(){
 if(state.plain||state.scene==='NONE')return ''
 const small=state.homeLayout.collapsed
 return '<button class="skyToggle" data-action="toggleSky" aria-label="'+(small?'Expand':'Minimize')+
  ' landscape" aria-expanded="'+!small+'">'+banner(state.scene)+'</button>'
}
function fitClock(){
 const clock=main.querySelector('.clock'),title=clock?.querySelector('h1')
 if(!title||title.querySelector('svg'))return
 title.style.removeProperty('font-size')
 if(title.scrollWidth>clock.clientWidth+1&&clock.clientWidth){
  const size=parseFloat(getComputedStyle(title).fontSize)
  const fixed=title.querySelector('sup')?.offsetWidth||0
  title.style.fontSize=Math.floor(size*(clock.clientWidth-fixed-4)/(title.scrollWidth-fixed))+'px'
 }
}
function fitHome(previous){
 fitClock()
 const nav=main.querySelector('nav')
 if(nav.classList.contains('pageTabs'))nav.before(main.querySelector('footer'))
 if(previous!=null)nav.scrollLeft=previous
 else{
  const active=nav.querySelector('[data-action="page:'+index+'"]')
  if(active&&nav.scrollWidth>nav.clientWidth)
   nav.scrollLeft=active.getBoundingClientRect().left-nav.getBoundingClientRect().left+(active.offsetWidth-nav.clientWidth)/2
 }
 if(state.homeLayout.pin)main.classList.add('pinnedBar')
 fitDashboard()
}

// Recover a partially clipped command bar only when a short banner can fit the whole page.
function fitDashboard(){
 const sky=main.querySelector('.homepage .skyToggle[aria-expanded=true] canvas')
 if(!sky)return
 main.classList.remove('fitDashboard')
 sky.style.removeProperty('height')
 const extra=main.scrollHeight-main.clientHeight
 if(!extra||!sky.offsetHeight)return
 main.classList.add('fitDashboard')
 const needed=main.scrollHeight-main.clientHeight
 if(needed>sky.offsetHeight-48){main.classList.remove('fitDashboard');return}
 if(needed)sky.style.height=Math.max(48,Math.floor(sky.getBoundingClientRect().height)-needed-1)+'px'
}

function widgetAvailable(key){
 switch(key){
 case 'media':return playback.mode==='session'
 case 'queue':return !!playerQueue()
 case 'notifications':return noticeCount()>0
 case 'agenda':return !!agenda?.length
 case 'note':return typeof state.note==='string'&&!!state.note.trim()
 case 'count':return !!state.target
 case 'rss':return !!cache.rss?.data?.length
 case 'custom':return !!cache.custom?.data
 case 'rain':return !!outlook(new Date(),cache.weather?.data).length
 case 'weather':return !!cache.weather?.data
 case 'screenTime':return !!daily.length
 default:return true
 }
}
