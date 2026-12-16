const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:680},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(3500)
  await p.addInitScript(()=>{
   window.calls=[];window.options=[]
   window.Phone={battery:()=>70,open:id=>calls.push(id)}
   window.NoticeDevice={configure:(...args)=>options=args,act:(...args)=>calls.push(args)}
   window.sample=[
    {pkg:'mail',id:0,time:1000,title:'SecretExample <img src=x>',body:'Message example',open:true,dismiss:true},
    {pkg:'calendar',id:1,time:900,open:false,dismiss:false},
    {pkg:'mail',id:2,time:800,open:false,dismiss:true},
    {pkg:'hidden',id:3,time:700,title:'Excluded'},
    {pkg:'unknown',id:4,time:600,title:'Other profile'}
   ]
  })
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const install=()=>p.evaluate(()=>{
   state.hiddenApps=['hidden/Main']
   receiveApps([['mail/Main','Mail'],['calendar/Main','Calendar'],['hidden/Main','Hidden'],['hidden/Other','Hidden 2']])
  })
  const send=(rev,mode='ready')=>p.evaluate(([rev,mode])=>receiveNotices(options[0],rev,mode,sample),[rev,mode])
  const hasText=()=>p.evaluate(()=>document.body.textContent.includes('SecretExample'))
  await install()
  await p.evaluate(()=>receiveMedia({mode:'idle'}))
  await send(1)
  assert.equal(await p.evaluate(()=>options[1]),false)
  assert.equal(await p.locator('.noticeBell,.w-notifications').count(),0)
  await click('command');await p.fill('#query','notifications');await p.press('#query','Enter')
  await click('alert:toggle')
  assert.match(await p.locator('dialog').textContent(),/personal messages/)
  await click('dismiss')
  assert.equal(await p.evaluate(()=>options[1]),false)
  await click('alert:toggle');await click('alert:enable')
  assert.deepEqual(await p.evaluate(()=>options.slice(1,4)),[true,false,false])
  assert.deepEqual(await p.evaluate(()=>JSON.parse(options[4])),['calendar','mail'])
  assert.deepEqual(await p.evaluate(()=>calls),[])
  await send(2,'access');await click('open:mediaAccess')
  assert.deepEqual(await p.evaluate(()=>calls),['mediaAccess'])
  await click('close');await send(3)
  assert.match(await p.locator('.w-notifications').textContent(),/3 active.*Mail · 2.*Calendar · 1/)
  assert.equal(await hasText(),false)
  await p.locator('.w-notifications').click();await send(4)
  assert.deepEqual(await p.evaluate(()=>options.slice(1,4)),[true,true,false])
  assert.equal(await p.locator('.alertGroup').count(),2)
  assert.equal(await p.locator('.alertItem').count(),3)
  assert.equal(await hasText(),false)
  assert.equal(await p.locator('.alertActions button').count(),3)
  await click('alert:open:4:0');await click('alert:dismiss:4:2')
  assert.deepEqual(await p.evaluate(()=>calls.slice(1)),[[4,0,false],[4,2,true]])
  await click('alert:settings');await click('alert:preview');await click('notifications')
  await send(5)
  assert.equal(await hasText(),true)
  assert.equal(await p.locator('aside img').count(),0)
  assert.equal(await p.locator('.w-notifications').textContent().then(s=>s.includes('SecretExample')),false)
  await p.locator('.alertItem summary').click()
  assert(await p.locator('.alertItem details div').isVisible())
  const serial=await p.evaluate(()=>options[0])
  await send(6,'locked');await send(5)
  assert.equal(await hasText(),false)
  assert.equal(await p.locator('.alertItem').count(),0)
  await p.evaluate(()=>act('alert:open:4:0'))
  assert.equal(await p.evaluate(()=>calls.length),3)
  await send(7);await send(8,'access')
  assert(!await hasText())
  await send(9);await click('alert:filters')
  assert.equal(await p.locator('#alertApps .row').count(),2)
  await click('alert:filter:mail')
  await click('back');assert.equal(await p.evaluate(()=>screen),'notices');await send(10)
  await p.evaluate(serial=>receiveNotices(serial,999,'ready',sample),serial)
  assert.equal(await p.locator('.alertItem').count(),1)
  assert.equal(await hasText(),false)
  await p.evaluate(()=>receiveNotices(options[0],11,'ready',[]))
  assert.match(await p.locator('#noticeList').textContent(),/All clear/)
  await click('close')
  assert(!await p.evaluate(()=>/SecretExample|Message example|Other profile/.test(JSON.stringify(localStorage))))
  await p.reload();await install();await send(12)
  assert.deepEqual(await p.evaluate(()=>JSON.parse(options[4])),['calendar'])
  for(const theme of await p.evaluate(()=>themes)){
   assert(await p.evaluate(theme=>{
    state.theme=theme
    for(const cards of [false,true]){
     state.cards=cards;render()
     if(main.scrollWidth>main.clientWidth)return false
    }
    return true
   },theme),theme)
  }
  await p.locator('.noticeBell').click();await send(13)
  await click('alert:settings');await click('alert:toggle')
  await send(14);await click('close')
  assert.equal(await p.locator('.w-notifications,.noticeBell,.alertItem').count(),0)
  assert.equal(await p.evaluate(()=>options[1]),false)
  assert.deepEqual(errors,[])
  console.log('Notification opt-in, groups, Home, 20 themes, redaction, lock, access, filters, actions and stale UI passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
