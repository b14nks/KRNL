const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:680}})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(4000)
  await p.addInitScript(()=>{
   if(!localStorage.krnl)localStorage.krnl=JSON.stringify({theme:'EVA-UI Mono',offline:true,learning:false,
    hiddenApps:['secret/Main'],pins:['run:battery'],fav:['mail/Main'],note:'Keep this',space:{stealth:true},widgets:['weather','media']})
   window.calls=[]
   let bits=0
   window.Phone={battery:()=>65,open:k=>calls.push(k),fetch:()=>calls.push('network'),
    zeroWidget:kind=>{
     bits^=({clock:1,alarm:2,odmt:4})[kind]
     zeroState(true,true,!!(bits&1),!!(bits&2),true,!!(bits&4))
    }}
  })
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=k=>p.locator('[data-action="'+k+'"]:visible').last().click()
  await p.evaluate(()=>zeroState(true,true,false,false,true,false))
  await click('settings');await click('connections')
  for(const k of ['zero','odmt','lstn','protonSettings'])assert(await p.locator('aside [data-action="'+k+'"]').isVisible())
  assert.equal(await p.locator('aside [data-action="odmt"] + [data-action="lstn"]').count(),1)
  const seen=new Set()
  let previous=0
  for(const expected of [1,3,2,6,7,5,4,0]){
   const changed=expected^previous
   await click(changed===4?'odmt':'zero')
   await click('zeroWidget:'+({1:'clock',2:'alarm',4:'odmt'})[changed])
   assert.equal(await p.evaluate(()=>Number(zero.clock)+Number(zero.alarm)*2+Number(odmt.enabled)*4),expected)
   if(expected===7){
    await click('open:zeroApp')
    await click('back');await click('odmt');await click('open:odmtApp')
   }
   seen.add(expected);previous=expected;await click('back')
   assert.equal(await p.evaluate(()=>screen),'connections')
  }
  assert.equal(seen.size,8)
  await click('protonSettings')
  assert(await p.locator('dialog').isVisible())
  await click('dismiss');await click('back');await click('menu:commands');await click('macros')
  await click('macro:new');await p.fill('#macroName','Offline refresh')
  await click('macro:step:0');await click('macro:kind:refresh');await click('macro:commit:0')
  await click('macro:save');await click('macro:test')
  assert.match(await p.locator('dialog').textContent(),/Offline mode/)
  assert.equal(await p.locator('[data-action="macro:run"]').count(),0)
  assert.deepEqual(await p.evaluate(()=>calls),['zeroApp','odmtApp'])
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[state.theme,state.offline,state.learning,state.hiddenApps,state.pins,state.fav,state.note,state.space.stealth,state.widgets,state.macros[0].name]),
   ['EVA-UI Mono',true,false,['secret/Main'],['run:battery'],['mail/Main'],'Keep this',true,['weather','media'],'Offline refresh'])
  assert.deepEqual(errors,[])
  console.log('App connections, all eight widget combinations, app launches, upgrade preferences and offline macro checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
