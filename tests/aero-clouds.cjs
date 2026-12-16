const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:390,height:820},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.clock.setFixedTime(new Date('2026-06-15T12:00:00'))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  await click('settings');await click('appearance');await click('colors');await click('theme:19')
  await click('art');await click('scene:MOUNTAINS');await click('applyLook');await click('close')
  // The launcher's first clock tick replaces Home and its canvas.
  await p.waitForFunction(()=>minute===new Date().getMinutes(),null,{timeout:6000})
  await p.evaluate(()=>{
   state.weather='Sample'
   window.paintTest=(code,hour)=>{
    const d=new Date(2026,5,15,hour)
    cache.weather={time:+d,data:{current:{weather_code:code,temperature_2m:8},daily:{temperature_2m_min:[5],temperature_2m_max:[12]},city:'Sample'}}
    const c=main.querySelector('canvas')
    paintSky(c,d)
    return c.toDataURL()
   }
   paintTest(3,12)
  })
  const sky=p.locator('main canvas.landscape')
  await sky.screenshot({path:'build/Aero-clouds.png'})
  await p.evaluate(()=>paintTest(3,22))
  await sky.screenshot({path:'build/Aero-night.png'})
  const results=await p.evaluate(()=>{
   const c=main.querySelector('canvas'),ctx=c.getContext('2d')
   let blocks=0
   const rect=ctx.fillRect.bind(ctx)
   ctx.fillRect=(x,y,w,h)=>{if(w===37&&h===3)blocks++;rect(x,y,w,h)}
   const weather=[0,2,45,63,75,95].map(code=>paintTest(code,12))
   const aeroBlocks=blocks
   const still=c.dataset.motion
   state.design.motion='off'
   const disabled=paintTest(3,12)===weather[0]
   state.design.motion='system'
   c.dataset.scene='CITY'
   paintTest(3,12)
   c.dataset.scene='MOUNTAINS'
   return {aeroBlocks,cityBlocks:blocks-aeroBlocks,unique:new Set(weather).size,still,disabled}
  })
  assert.deepEqual(results,{aeroBlocks:0,cityBlocks:4,unique:6,still:'still',disabled:true})
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.evaluate(()=>{window.firstCloud=paintTest(3,12)})
  await p.waitForFunction(()=>main.querySelector('canvas').toDataURL()!==firstCloud)
  await p.waitForFunction(()=>main.querySelector('canvas').dataset.motion==='still',null,{timeout:8000})
  assert.ok(await p.evaluate(()=>main.querySelector('canvas').toDataURL()===firstCloud))
  assert.deepEqual(errors,[])
  console.log('Aero clouds, weather, motion, smooth redraw and pixel scene isolation passed')
 }finally{await browser.close()}
})()
