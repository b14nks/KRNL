const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:360,height:740}})
  p.setDefaultTimeout(3000)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  await p.evaluate(()=>{
   localStorage.krnl=JSON.stringify({theme:'Vapor',note:'Keep me',pages:[null],widgets:['calendar','agenda','world','weather','invalid'],zone:'bad/zone',fav:null,aliases:[null]})
   localStorage.cache='{'
  })
  await p.reload()
  await p.locator('.clock').waitFor()
  assert.deepEqual(await p.evaluate(()=>[state.note,state.theme,state.zone,state.pages.length,state.widgets.length]),['Keep me','Vapor','Europe/London',2,4])
  await p.evaluate(()=>{
   localStorage.krnl=JSON.stringify({...state,weather:'Boston MA',rss:'https://calendar.proton.me/api/calendar/v1/url/test/calendar.ics?Key=fake'})
   localStorage.cache=JSON.stringify({weather:{time:Date.now(),data:{current:{temperature_2m:1,weather_code:0},daily:{},city:'Boston'}}})
  })
  await p.reload()
  assert(await p.evaluate(()=>!cache.weather&&!state.rss&&!!document.querySelector('.clock')))
  await click('settings');await click('connections');await click('feeds')
  for(const kind of ['weather','rss','custom']){
   await click('source:'+kind)
   await p.fill('#sourceInput','https://calendar.proton.me/api/calendar/v1/url/test/calendar.ics?Key=sample')
   await click('sourceSave:'+kind)
   assert.match(await p.innerText('#invalid'),/Proton Calendar/)
   await click('dismiss')
   assert.doesNotMatch(await p.innerText('#discardDraft'),/Key=sample/)
   await p.click('#discardDraft [data-discard]')
  }
  assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('Key=sample')))
  await p.evaluate(()=>{
   window.calls=[]
   phone.fetch=(kind,source)=>calls.push([kind,source])
   state.rss='https://example.org/first'
   update()
   receiveData('rss',state.rss,null)
   resumeHome();resumeHome()
  })
  assert.equal(await p.evaluate(()=>calls.length),1)
  await p.evaluate(()=>{
   update(true)
   changeSource('rss','https://example.org/second')
   receiveData('rss','https://example.org/first',['old'])
   update()
  })
  assert.deepEqual(await p.evaluate(()=>[calls.filter(c=>c[0]==='rss').length,!!cache.rss]),[3,false])
  await p.evaluate(()=>{
   receiveData('rss',state.rss,['new'])
   const set=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k==='krnl'&&this.getItem('cache'))throw new Error('quota')
    set.call(this,k,v)
   }
   state.note='Persist first';save()
  })
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.krnl).note),'Persist first')
  await p.evaluate(()=>{localStorage.krnl='{'})
  await p.reload()
  await p.locator('.clock').waitFor()
  assert.deepEqual(errors,[])
  console.log('Cache and preference recovery, feed retries, source replacement, private URL handling and quota passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
