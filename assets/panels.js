'use strict'
const panelDevice=window.PanelDevice
function grants(){
 try{return JSON.parse(panelDevice.grants())}catch{return {}}
}
let daily=[],dailyTicket=0,dailyDate='',dailyStatus='Off'
function elapsed(ms){
 const minutes=Math.floor(ms/60000)
 return minutes>=60?Math.floor(minutes/60)+'h '+minutes%60+'m':minutes?minutes+'m':ms?'<1 min':'0m'
}
const dailyTotal=()=>dailyStatus||elapsed(daily.reduce((sum,a)=>sum+a[1],0))
function clearDaily(){
 dailyTicket++;daily=[];dailyDate='';dailyStatus=state.screenTime===true?'Unavailable':'Off'
 if(screen==='daily')dailyPanel()
 if(main.querySelector('.w-screenTime')||screen==='widgetInfo'&&inspected==='screenTime')render()
}
function requestDaily(){
 dailyTicket++;daily=[];dailyDate=new Date().toDateString()
 dailyStatus=state.screenTime!==true?'Off':!grants().usage?'Access needed':'Loading…'
 if(dailyStatus==='Loading…'){
  try{panelDevice.today(dailyTicket,JSON.stringify([...notificationApps().keys()]))}catch{dailyStatus='Unavailable'}
 }
 if(screen==='daily')dailyPanel()
}
function receiveDaily(ticket,result){
 if(ticket!==dailyTicket||document.hidden||state.screenTime!==true)return
 if(!grants().usage||!isRecord(result)||dailyDate!==new Date().toDateString())return clearDaily()
 const visible=notificationApps()
 daily=Object.entries(result).filter(([pkg,t])=>visible.has(pkg)&&Number.isSafeInteger(t)&&t>0&&t<=26*3600000)
  .map(([pkg,t])=>[visible.get(pkg),t]).sort((a,b)=>b[1]-a[1])
 dailyStatus=''
 if(screen==='daily')dailyPanel()
 render()
}
function dailyPanel(){
 const on=state.screenTime===true
 show('daily','Screen time','<p class="explain">Android usage access exposes app activity across your user account. KRNL estimates today’s foreground time for visible, individually identified apps in the owner profile. Hidden apps and other profiles are excluded. No history is saved or sent. Split screen and missing events can affect totals.</p>'+
 row('panel:toggle','Show daily usage',on?'On ✓':'Off')+
 (on?row('panel:access','Android usage access',grants().usage?'Manage':'Review')+
 row('panel:refresh','Today · refresh',dailyTotal())+
 daily.map(([name,ms])=>row('panel:refresh',name,elapsed(ms))).join('')+
 (!dailyStatus&&!daily.length?'<p>No completed sessions today.</p>':''):''))
}
function devicePanel(k){
 readStatus()
 const s=statusData
 switch(k){
 case 'access':return panelDevice?.settings()
 case 'toggle':state.screenTime=state.screenTime!==true;requestDaily();save();return
 case 'refresh':case 'screenTime':requestDaily();render();return dailyPanel()
 case 'monitor':return show('monitor','System monitor',row('open:system','RAM available',gb(s.free)+' / '+gb(s.ram))+
  row('open:storage','Free storage',gb(s.space)+' / '+gb(s.disk))+row('diagnostics','Battery temperature',batteryTemp(s))+
  row('panel:monitor','Uptime · refresh',s.uptime==null?'—':elapsed(s.uptime*60000)))
 case 'controls':return show('controls','Device controls',row('menu:brightness','Screen brightness','%')+
  row('menu:volume','Media volume','%')+row('media:down','Volume down','−')+row('media:up','Volume up','＋')+
  '<p>Flashlight</p>'+row('flash:toggle','Flashlight','Toggle')+row('flash:on','Turn on')+row('flash:off','Turn off')+row('flash:status','Check status')+
  '<p>Android settings</p>'+Object.entries({wifi:'Wi-Fi',internet:'Internet',bluetooth:'Bluetooth',display:'Display',volume:'Volume mixer',sound:'Sound',dnd:'Do Not Disturb',location:'Location',airplane:'Airplane mode',nfc:'NFC',vpn:'VPN',network:'Network',storage:'Storage',power:'Battery saver',system:'Android settings'}).map(([key,label])=>row('open:'+key,label,'↗')).join(''))
 case 'privacyDash':return show('privacyDash','Privacy dashboard',
  row('open:network',s.network||'Network',s.online?'Connected':'Unverified')+
  row('feeds','KRNL feed updates',state.offline?'Offline':'Enabled')+
  feeds.map(name=>row('feeds',widgets[name],state[name]?'Configured':'Off')).join('')+
  row('connections','Proton Calendar',proton.active?'Connected':'Off')+
  Object.entries(grants()).map(([name,on])=>row(name==='usage'?'panel:screenTime':'open:permissions',name==='usage'?'Usage access':name,on?'Allowed':'Off')).join(''))
 }
}
const batteryTemp=s=>Number.isFinite(s.temp)?(state.f?(s.temp*1.8+32).toFixed(1)+'°F':s.temp+'°C'):'—'
function panelTile(k,s,card){
 const tile=(a,b,action='panel:'+k)=>card(k,action,widgets[k],'<strong>'+esc(a)+'</strong><small>'+esc(b)+'</small>')
 switch(k){
 case 'monitor':return tile(s.ram?pct(s.ram-s.free,s.ram)+'% RAM':'Memory',gb(s.space)+' free · '+batteryTemp(s))
 case 'health':return tile(s.charge?'Charging':s.charge===false?'On battery':'Battery',batteryTemp(s)+' · '+gb(s.space)+' free','diagnostics')
 case 'privacyDash':return tile(state.offline?'Offline':s.online?'Online':'No internet',Object.values(grants()).filter(Boolean).length+' grants · Review')
 case 'controls':return tile('Flashlight','Volume · Settings')
 case 'quickTools':return tile('Open tools','Timer · Calculator · Notes','quickTools')
 case 'screenTime':return tile(dailyTotal(),daily[0]?.[0]||'Today')
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearDaily()})
