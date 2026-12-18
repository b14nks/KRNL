// Serve both APKs under the same intercepted origin. No traffic leaves the browser.
const {chromium}=require('../../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  let dir=process.argv[2]
  const p=await browser.newPage({viewport:{width:360,height:740}})
  p.setDefaultTimeout(4500)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.route('**/*',route=>{
   const url=new URL(route.request().url())
   if(url.origin!=='https://krnl.invalid'||!/^\/(old|new)\/[\w-]+\.(js|css|html)$/.test(url.pathname))return route.abort()
   return route.fulfill({path:path.join(dir,path.basename(url.pathname)),headers:{'Cache-Control':'no-store'}})
  })
  await p.addInitScript(()=>{window.Phone={battery:()=>81,supportsSpace:()=>true,spaceConfig:()=>{},open:()=>{}}})
  await p.goto('https://krnl.invalid/old/index.html')
  const previous=await p.evaluate(()=>{
   receiveApps([['pkg/Main','Mail'],['hide/Main','Hidden']])
   Object.assign(state,{offline:true,theme:'Frutiger Aero',scene:'CITY',cards:true,twelve:true,
    widgets:['power','weather','media'],pages:[{name:'Work',tiles:['month','agenda']}],
    fav:['pkg/Main'],hiddenApps:['hide/Main'],aliases:[['forecast','weather']],pins:['run:weather'],
    macros:[{id:'a',name:'Quiet',steps:[{kind:'volume',value:'20'}]}],note:'Sample note'})
   state.space.stealth=true
   state.grid=arrange(state.widgets,{},'power',{x:1,y:1,size:'compact'})
   state.design.cursor='block'
   save()
   return {profile:profileData(false),prefs:JSON.parse(localStorage.krnl)}
  })
  dir=process.argv[3]
  // Simulate only the Android storage transport, not cryptography. Cipher tests run on the JVM.
  await p.addInitScript(()=>{
   const saved=JSON.parse(window.name||'{}')
   window.KrnlVault={
    read:key=>saved[key]||'',
    write:(key,value)=>{
     if(value===null)delete saved[key];else saved[key]=value
     window.name=JSON.stringify(saved)
     return true
    }
   }
  })
  await p.goto('https://krnl.invalid/new/index.html')
  assert.deepEqual(errors,[])
  assert.equal(await p.evaluate(()=>typeof homeSettings),'function')
  await p.click('[data-action="settings"]')
  await p.click('[data-action="menu:home"]')
  await p.click('[data-action="widgets"]')
  assert.equal(await p.innerText('#menuHeading'),'Widget library')
  await p.click('[data-action="widget:reminders"]')
  await p.click('[data-action="widget:reminders"]')
  await p.reload()
  const current=await p.evaluate(old=>{
   receiveApps([['pkg/Main','Mail'],['hide/Main','Hidden']])
   readProfile(old)
   return {prefs:JSON.parse(records.getItem('krnl')),profile:profileData(false),legacy:localStorage.getItem('krnl')}
  },previous.profile)
  assert.equal(current.legacy,null)
  assert.equal(current.prefs.hostLayout,0)
  for(const key of Object.keys(previous.prefs))assert.deepEqual(current.prefs[key],previous.prefs[key],key)
  if(previous.profile.config.hostLayout===undefined)delete current.profile.config.hostLayout
  if(previous.profile.config.homeLayout===undefined){
   const legacyLayout={collapsed:false,density:'comfortable',hide:false,pin:false,tabs:false}
   assert.deepEqual(current.prefs.homeLayout,legacyLayout)
   previous.profile.config.homeLayout=legacyLayout
  }
  assert.deepEqual(current.profile,previous.profile)
  assert.deepEqual(errors,[])
  console.log('Signed APK assets passed same-origin upgrade, backup compatibility and save/restart checks')
 }finally{await browser.close()}
})()
