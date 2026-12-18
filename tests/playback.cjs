const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   window.events=[]
   window.NoticeDevice={configure:()=>{},dismissGroup:(v,id)=>events.push(['dismiss',v,id])}
   window.Phone={battery:()=>65,status:()=>JSON.stringify({volume:4,max:10}),media:(...args)=>events.push(args),
    mediaVolume:level=>events.push(['level',level]),mediaSeek:(...args)=>events.push(['seek',...args])}
  })
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const song={mode:'session',id:9,sessionCount:2,sessionIndex:0,title:'Across the Bay',player:'Sample player',artist:'Field Notes',state:'Playing',duration:240000,position:67000,seek:true,toggle:true,next:true,previous:true,art:11}
  const send=patch=>p.evaluate(m=>receiveMedia(m),{...song,...patch})
  const events=()=>p.evaluate(()=>events.splice(0))
  await p.evaluate(()=>{
   state.design.mode='manual';state.theme='EVA-UI Modern';state.cards=true
   state.widgets=['media','power'];state.grid={media:{x:0,y:0,size:'compact'},power:{x:1,y:0,size:'compact'}}
   render()
  })
  await send({})
  await click('media:toggle')
  assert.deepEqual(await events(),[['toggle',9]])
  await p.locator('main .track').click()
  await p.evaluate(()=>{
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=400
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#132743';ctx.fillRect(0,0,400,400)
   ctx.fillStyle='#edaf64';ctx.beginPath();ctx.arc(200,180,108,0,Math.PI*2);ctx.fill()
   for(let i=0;i<23;i++){
    ctx.strokeStyle=i%2?'#5fb7bb':'#ffe2b4';ctx.lineWidth=4;ctx.beginPath()
    ctx.moveTo(0,180+i*10);ctx.bezierCurveTo(160,70+i*14,240,300+i*6,400,144+i*12);ctx.stroke()
   }
   receiveArt(9,11,canvas.toDataURL('image/jpeg').split(',')[1])
  })
  await p.locator('.albumArt').waitFor({state:'visible'})
  assert.ok(await p.locator('.artFrame').evaluate(e=>getComputedStyle(e,':before').backgroundImage.includes('data:image/jpeg')))
  await p.screenshot({path:'build/126-media.png'})
  const volume=p.locator('#mediaVolume')
  const touch=await p.context().newCDPSession(p)
  async function dragVolume(from,to,dy=0){
   const box=await volume.boundingBox()
   for(const [type,f] of [['touchStart',0],['touchMove',.5],['touchMove',1],['touchEnd',1]]){
    const x=box.x+box.width*(from+(to-from)*f),y=box.y+box.height/2+dy*f
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
   }
   await p.waitForTimeout(65)
  }
  await dragVolume(.4,.8)
  assert.deepEqual((await events()).at(-1),['level',8])
  await dragVolume(.8,.2)
  assert.deepEqual((await events()).at(-1),['level',2])
  await dragVolume(.8,.8,-100)
  assert.deepEqual(await events(),[])
  await click('media:up');await click('media:down')
  assert.deepEqual(await events(),[['up',0],['down',0]])
  await p.evaluate(()=>sheet.scrollTop=0)
  const slider=p.locator('#mediaSeek')
  await slider.evaluate(el=>{el.value=120000;el.dispatchEvent(new Event('input'))})
  assert.equal(await p.innerText('#seekPosition'),'2:00')
  assert.deepEqual(await events(),[])
  await slider.dispatchEvent('change')
  assert.deepEqual(await events(),[['seek',9,120000]])
  await slider.press('ArrowRight')
  assert.deepEqual(await events(),[['seek',9,125000]])
  await slider.press('ArrowLeft')
  assert.deepEqual(await events(),[['seek',9,120000]])
  await click('player:sessionNext')
  assert.deepEqual(await events(),[['sessionNext',9]])
  await send({id:10,manual:true,sessionIndex:1,title:'Podcast',art:0,seek:false,state:'Paused'})
  assert.equal(await p.locator('.artFrame,#mediaSeek').count(),0)
  const b=await p.locator('.mediaDetails h2').boundingBox()
  const c=await p.context().newCDPSession(p)
  for(const [type,dx] of [['touchStart',10],['touchMove',55],['touchMove',140],['touchEnd',140]]){
   await c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:b.x+dx,y:b.y+10}]})
  }
  assert.deepEqual(await events(),[['sessionPrevious',10]])
  await click('close')
  assert.deepEqual(await events(),[['automatic',10]])
  await send({duration:0,sessionCount:1})
  await click('music')
  assert.equal(await p.locator('#mediaSeek,.sessionPicker').count(),0)
  await send({})
  await p.evaluate(()=>{const old=document.querySelector('#mediaSeek');receiveMedia({mode:'off'});old.dispatchEvent(new Event('change'))})
  assert.deepEqual(await events(),[])
  assert.doesNotMatch(await p.innerText('aside'),/Across the Bay|Field Notes/)
  await click('close')
  await p.evaluate(()=>{
   receiveApps([['mail/.Inbox','Mail'],['calendar/.Home','Calendar']])
   noticePrefs.enabled=true;noticePrefs.preview=true;state.widgets.push('notifications')
   render()
   window.batch=[
    {pkg:'mail',id:5,title:'Project notes',body:'Shared a new document',dismiss:true,open:true},
    {pkg:'mail',id:7,title:'Sync in progress',dismiss:false},
    {pkg:'calendar',id:8,title:'Lunch break',dismiss:true},
    {pkg:'excluded',id:9,title:'Private example',dismiss:true}]
  })
  await click('notifications')
  const deliver=(revision,mode='ready')=>p.evaluate(([v,m])=>receiveNotices(noticeConfig,v,m,batch),[revision,mode])
  await deliver(1)
  await p.screenshot({path:'build/126-notifications.png'})
  assert.doesNotMatch(await p.innerText('aside'),/Private example/)
  await click('alert:collapse')
  assert.equal(await p.locator('.alertGroup[open]').count(),0)
  await deliver(2)
  assert.equal(await p.locator('.alertGroup[open]').count(),0)
  await click('alert:expand')
  assert.equal(await p.locator('.alertGroup[open]').count(),2)
  await click('alert:group:2:0')
  await click('dismiss')
  assert.deepEqual(await events(),[])
  await click('alert:group:2:0')
  await deliver(3)
  assert.equal(await p.locator('#dismissGroupPrompt').count(),0)
  await p.evaluate(()=>noticeAction('alert:confirmGroup:2:0'))
  assert.deepEqual(await events(),[])
  await click('alert:group:3:0');await click('alert:confirmGroup:3:0')
  assert.deepEqual(await events(),[['dismiss',3,5]])
  await click('alert:group:3:0')
  await deliver(4,'locked')
  assert.equal(await p.locator('.alertItem,#dismissGroupPrompt').count(),0)
  assert.ok(await p.evaluate(()=>!/Across the Bay|Field Notes|Project notes|Shared a new document/.test(JSON.stringify(localStorage))))
  assert.deepEqual(errors,[])
  console.log('Media seek, compact controls, session swipes, stale events, notification grouping, confirmation and lock passed')
 }finally{await browser.close()}
})()
