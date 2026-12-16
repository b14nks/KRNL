const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:640}})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.addInitScript(()=>{
   window.calls=[];window.grant=false
   window.Phone={battery:()=>70,open:id=>calls.push(id),supportsSpace:()=>true,spaceConfig:()=>{},external:()=>calls.push('external')}
   window.SearchSources={contactsAllowed:()=>grant,shortcutsAllowed:()=>true,
    allowContacts:()=>contactPermission(false),cancel:()=>{},
    find:(n,q,c,s,hidden)=>{
     calls.push([q,c,s,hidden])
     if(q==='slow'){window.old=n;return}
     receiveMatches(n,[['Compose letter','mail/Main'],['Hidden shortcut','hidden/Main'],['Unknown','work/Main'],['Jamie <Jones>','']])
    },select:(n,i)=>calls.push(['launch',i])}
  })
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const type=q=>p.fill('#query',q)
  const read=()=>p.locator('#answers').innerText()
  const configure=async()=>{await click('settings');await click('menu:commands');await click('universal')}
  await p.evaluate(()=>{
   receiveApps([['mail/Main','Mailbox'],['hidden/Main','Hidden']])
   receiveAgenda([['Lunch with Jamie',Date.now()+3600000,0]])
  })
  await click('command');await type('jamie')
  assert(!/Lunch|Jones/.test(await read()))
  await type('disturb');await click('open:dnd')
  assert.deepEqual(await p.evaluate(()=>calls),['dnd'])
  await configure();await click('searchToggle:contacts')
  assert.equal(await p.evaluate(()=>state.searchContacts),false)
  await p.evaluate(()=>{window.grant=true;contactPermission(true)})
  await click('searchToggle:events');await click('searchToggle:shortcuts')
  await click('back');await click('back');await click('menu:privacy');await click('hiddenApps');await click('hide:hidden/Main');await click('close')
  await click('command');await type('jamie')
  await p.waitForSelector('#localMatches button')
  assert.match(await read(),/Lunch with Jamie/)
  assert.match(await read(),/Jamie <Jones>/)
  assert(!/Hidden shortcut|Unknown/.test(await read()))
  assert.deepEqual(await p.evaluate(()=>calls.at(-1)),['jamie',true,true,'["hidden/Main"]'])
  await click('event:0')
  assert.match(await p.locator('dialog').innerText(),/Lunch with Jamie/i)
  await p.evaluate(()=>receiveAgenda(null))
  assert(!/Lunch/.test(await read()))
  assert.equal(await p.locator('dialog[open]').count(),0)
  await type('slow');await p.waitForFunction(()=>window.old)
  await type('priv');await p.evaluate(()=>receiveMatches(window.old,[['Stale contact','']]))
  assert(!/Stale|Jones/.test(await read()))
  assert.equal(await p.locator('#answers button').first().getAttribute('data-action'),'space:open')
  await type('compose')
  await p.locator('#localMatches button').first().click()
  assert.deepEqual(await p.evaluate(()=>calls.at(-1)),['launch',0])
  await click('command');await type('jamie')
  await p.locator('#localMatches button').last().click()
  assert.deepEqual(await p.evaluate(()=>calls.at(-1)),['launch',3])
  await click('command');await click('incognito');await type('jamie')
  assert.equal(await p.locator('#localMatches').count(),0)
  await click('incognito');await p.waitForSelector('#localMatches button')
  await p.evaluate(()=>clearSearchView())
  assert.equal(await p.locator('#query,#localMatches').count(),0)
  assert(!await p.evaluate(()=>/Jamie|Jones|Compose letter/.test(JSON.stringify(localStorage))))
  assert.deepEqual(errors,[])
  console.log('Universal search opt-in, sources, launches, stale results, hidden apps, private prefix and incognito passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
