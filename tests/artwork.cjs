const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:360,height:780}})
  p.setDefaultTimeout(3000)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').first().click()
  const send=m=>p.evaluate(data=>receiveMedia(data),m)
  const song={mode:'session',id:4,art:15,title:'Across the Bay',artist:'Field Notes',player:'Sample player',state:'Playing',position:67000,duration:240000,toggle:true,next:true,previous:true}
  await p.evaluate(()=>{
   window.requests=[]
   phone.mediaArt=(...args)=>requests.push(args)
   phone.status=()=>JSON.stringify({volume:6,max:10})
   state.theme='EVA-UI'
   render()
   // A synthetic embedded JPEG, without external resources or a real listening history.
   const c=document.createElement('canvas')
   c.width=c.height=480
   const ctx=c.getContext('2d')
   ctx.fillStyle='#172933';ctx.fillRect(0,0,480,480)
   ctx.fillStyle='#ff9846';ctx.beginPath();ctx.arc(240,198,138,0,Math.PI*2);ctx.fill()
   for(let i=0;i<26;i++){
    ctx.strokeStyle=i%3===0?'#ffdbae':'#71a9b2';ctx.lineWidth=5
    ctx.beginPath();ctx.moveTo(0,240+i*10);ctx.bezierCurveTo(240,88+i*19,260,375+i*4,480,194+i*14);ctx.stroke()
   }
   window.jpg=c.toDataURL('image/jpeg').split(',')[1]
  })
  await send(song)
  assert.equal(await p.evaluate(()=>requests.length),0)
  await p.locator('main .track').click()
  assert.deepEqual(await p.evaluate(()=>requests),[[4,15]])
  const img=p.locator('.albumArt')
  await p.evaluate(()=>{receiveArt(3,15,jpg);receiveArt(4,14,jpg);receiveArt(4,15,'https://example.org/a.jpg')})
  assert.equal(await img.count(),0)
  await p.evaluate(()=>receiveArt(4,15,jpg))
  await img.waitFor({state:'visible'})
  assert.equal(await img.evaluate(el=>el.naturalWidth),480)
  await p.screenshot({path:'build/album-preview.png'})
  await send({...song,state:'Paused'})
  assert.equal(await img.count(),1)
  assert.equal(await p.evaluate(()=>requests.length),1)
  await send({...song,art:16,title:'Another track'})
  await p.evaluate(()=>receiveArt(4,15,jpg))
  assert.equal(await img.count(),0)
  await send({...song,id:5,art:19,player:'Podcast'})
  await p.evaluate(()=>receiveArt(4,16,jpg))
  assert.equal(await img.count(),0)
  await p.evaluate(()=>receiveArt(5,19,jpg))
  await img.waitFor({state:'visible'})
  for(const [width,height] of [[320,568],[820,390]]){
   await p.setViewportSize({width,height})
   assert(await p.evaluate(()=>sheet.scrollWidth<=sheet.clientWidth))
  }
  await send({...song,art:undefined})
  assert.equal(await img.count(),0)
  await send(song)
  await p.evaluate(()=>receiveArt(4,15,jpg))
  await send({mode:'off'})
  await p.evaluate(()=>receiveArt(4,15,jpg))
  assert.equal(await img.count(),0)
  await send(song)
  await click('close')
  await p.evaluate(()=>receiveArt(4,15,jpg))
  assert.equal(await img.count(),0)
  assert(await p.evaluate(()=>!JSON.stringify(localStorage).includes(jpg.slice(0,45))))
  assert.deepEqual(errors,[])
  console.log('Media tab art, pause, session/track replacement, stale callbacks, no art, access loss, close, and privacy passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
