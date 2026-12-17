const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:320,height:650}})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(4500)
  await p.addInitScript(()=>{
   // A synchronous in-memory fake survives reload via the test tab's name.
   const db=JSON.parse(window.name||'{}')
   window.KrnlVault={
    read:k=>db[k]||'',
    write:(k,v)=>{
     if(window.failWrites)return false
     if(v===null)delete db[k];else db[k]=v
     window.name=JSON.stringify(db);return true
    }
   }
   window.Phone={battery:()=>90,clearReminders:()=>{window.cancelled=true;return true},
    protonEnabled:()=>true,protonRemove:()=>{window.removed=true;return true}}
   if(!window.name){
    localStorage.krnl=JSON.stringify({offline:true,note:'Test note',theme:'Nothing',hiddenApps:['test/Main'],
     custom:'https://example.org/private',rss:'https://example.org/feed',weather:'Boston',event:'Event'})
    localStorage.cache=JSON.stringify({custom:{time:Date.now(),data:{message:'Sample'}}})
    localStorage.krnlUsage=JSON.stringify({'run:weather':2})
    localStorage.krnlPeriods='{}'
   }
  })
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  await p.goto(url)
  assert.equal(await p.evaluate(()=>localStorage.length),0)
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[state.note,state.theme,cache.custom.data.message,usage.size]),['Test note','Nothing','Sample',1])
  await p.evaluate(()=>{sources();editSource('custom')})
  assert.equal(await p.inputValue('#sourceInput'),'')
  await click('dismiss');await click('close')
  await click('settings');await click('menu:privacy');await click('personalData')
  await click('askErase:all');await click('dismiss')
  assert.equal(await p.evaluate(()=>state.note),'Test note')
  await click('askErase:notes');await click('eraseData:notes')
  assert.equal(await p.evaluate(()=>state.note),undefined)
  assert.equal(await p.evaluate(()=>state.weather),'Boston')
  await click('askErase:all');await click('eraseData:all')
  assert.ok(await p.evaluate(()=>cancelled&&removed))
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[state.offline,state.theme,state.hiddenApps,usage.size,Object.keys(cache)]),[true,'Nothing',['test/Main'],0,[]])
  assert(!await p.evaluate(()=>/Test note|Boston|example\.org|Sample|Event/.test(window.name)))
  assert.deepEqual(errors,[])
  const q=await browser.newPage()
  await q.addInitScript(()=>{
   localStorage.krnl='{"note":"Legacy","offline":true}'
   window.KrnlVault={read:()=>'',write:()=>false}
  })
  await q.goto(url)
  assert.deepEqual(await q.evaluate(()=>{state.note='New';return [save(),JSON.parse(localStorage.krnl).note]}),[false,'Legacy'])
  console.log('Migration, masked feed editor, restart, cancel, selective and bulk deletion, failure preservation passed')
 }finally{await browser.close()}
})()
