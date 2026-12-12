const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:390,height:820},timezoneId:'Asia/Tokyo'})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  const midnight=Date.parse('2026-12-12T05:00:00Z')
  const at=minute=>new Date(midnight+minute*60000)
  await p.clock.install({time:at(410)})
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const sky=()=>p.locator('.landscape').getAttribute('data-sky')
  const position=()=>p.locator('main .landscape').getAttribute('data-phase')
  assert.equal(await sky(),'moon') // 20:50 on the device
  await p.evaluate(start=>{
   const days=[-1,0,1,2].map(n=>start+n*86400)
   window.requests=0
   phone.fetch=()=>window.requests++
   state.weather='Boston MA'
   receiveData('weather',state.weather,{city:'Boston, MA',current:{temperature_2m:6,weather_code:0,is_day:0},
    daily:{time:days,sunrise:days.map(n=>n+411*60),sunset:days.map(n=>n+990*60),
     temperature_2m_min:[-7,2,3,4],temperature_2m_max:[0,11,12,13]}})
  },midnight/1000)
  assert.equal(await sky(),'moon')
  assert.match(await p.innerText('.w-weather'),/2° \/ 11°/)
  await p.clock.fastForward(61000)
  assert.equal(await sky(),'sun')
  const first=await position()
  await p.clock.fastForward(60000)
  assert.notEqual(await position(),first)
  assert.equal(await p.evaluate(()=>window.requests),0)
  const go=async minute=>{
   await p.clock.setFixedTime(at(minute))
   await p.evaluate(()=>render())
  }
  await p.evaluate(()=>{state.theme='EVA-UI';homePage()})
  for(const [minute,body,label] of [[700,'sun','day'],[989,'sun','sunset'],[990,'moon','dusk'],[1439,'moon','night'],[1440,'moon','midnight'],[1851,'sun','dawn']]){
   await go(minute)
   assert.equal(await sky(),body)
   if(minute===1440)assert.match(await p.innerText('.w-weather'),/3° \/ 12°/)
   if(['day','night','sunset'].includes(label))await p.screenshot({path:'build/sky-'+label+'.png'})
  }
  for(const width of [320,390]){
   await p.setViewportSize({width,height:width===320?568:820})
   for(const theme of ['Paper','Nothing','EVA-UI']){
    await p.evaluate(t=>{state.theme=t;render()},theme)
    assert(await p.locator('.landscape').isVisible())
    assert(await p.evaluate(()=>main.scrollWidth<=main.clientWidth))
   }
  }
  await p.evaluate(()=>{state.plain=true;render()})
  assert.equal(await p.locator('.landscape').count(),0)
  assert.deepEqual(await p.evaluate(()=>{
   const d=new Date(),t=d.getTime()/1000-3600
   const polar={daily:{time:[t],sunrise:[t],sunset:[t]},current:{is_day:1}}
   const day=skyAt(d,polar).night
   polar.current.is_day=0
   return [day,skyAt(d,polar).night,skyAt(new Date(2026,1,1,12),null).night,skyAt(new Date(2026,1,1,20),{}).night]
  }),[false,true,false,true])
  assert.deepEqual(errors,[])
  console.log('Landscape timing, night transition, forecast day, fallback, polar conditions and theme checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
