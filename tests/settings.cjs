const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const setTime=require('./set-time')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:660},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(3200)
  await p.addInitScript(()=>{
   window.calls=[]
   window.Phone={battery:()=>79,flashlight:k=>calls.push(['flash',k])}
   window.TerminalDevice={canWrite:()=>false,zeroHandles:()=>false,
    clock:(...a)=>calls.push(a),volume:n=>calls.push(['volume',n]),brightness:n=>calls.push(['brightness',n]),
    reminders:()=>'[]',remind:(time,text)=>calls.push(['remind',text])}
  })
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const choose=async(id,text)=>{
   await p.click('#'+id)
   await p.locator('#settingPicker .row span').getByText(text,{exact:true}).first().click()
  }
  const open=async a=>{await click('settings');await click(a)}
  const last=()=>p.evaluate(()=>calls.at(-1))
  await open('menu:commands')
  await click('menu:aliases');await click('menu:alias')
  await p.fill('#aliasName','unlock');await click('menu:saveAlias')
  assert.ok(await p.isVisible('#aliasName'))
  await p.fill('#aliasName','Sky')
  await p.click('#aliasTarget')
  await p.evaluate(()=>{
   const old=document.body.dataset.theme,d=document.querySelector('#settingPicker')
   for(const theme of themes){
    document.body.dataset.theme=theme
    if(getComputedStyle(d).backgroundColor!==getComputedStyle(document.body).backgroundColor||d.scrollWidth>d.clientWidth)throw Error(theme)
   }
   document.body.dataset.theme=old
  })
  await p.keyboard.press('Escape')
  await choose('aliasTarget','weather tomorrow')
  await click('menu:saveAlias')
  await p.reload()
  await click('command');await p.fill('#query','sky')
  assert.ok(await p.isVisible('[data-action="run:weather tomorrow"]'))
  await click('close')
  await open('menu:commands');await click('menu:aliases')
  assert.deepEqual(await p.evaluate(()=>state.aliases),[['sky','weather tomorrow']])
  await click('menu:alias:0');await p.fill('#aliasName','tom');await click('menu:saveAlias')
  assert.equal(await p.evaluate(()=>state.aliases[0][0]),'tom')
  await click('menu:alias:0');await click('menu:removeAlias')
  assert.equal(await p.evaluate(()=>state.aliases.length),0)
  await click('back')
  await p.evaluate(()=>{state.hiddenApps=['hidden'];receiveApps([['hidden','Secret'],['reader','Reader']])})
  await click('menu:pins')
  await choose('pinGroup','Commands');await click('menu:pin:run:weather')
  await choose('pinGroup','Apps')
  assert.doesNotMatch(await p.textContent('aside'),/Secret/)
  await click('menu:pin:open:reader')
  await choose('pinGroup','Pinned')
  assert.deepEqual(await p.evaluate(()=>state.pins),['run:weather','open:reader'])
  await click('menu:pin:open:reader')
  assert.deepEqual(await p.evaluate(()=>state.pins),['run:weather'])
  await click('back');await click('back');await click('menu:privacy');await click('incognito');await click('back');await click('menu:commands');await click('menu:pins')
  assert.equal(await p.locator('[data-action^="menu:pin:"]').count(),0)
  await click('back');await click('back');await click('menu:privacy');await click('incognito');await click('back');await click('menu:system')
  await click('panel:controls')
  assert.ok(await p.evaluate(()=>systemPanels.every(k=>sheet.querySelector('[data-action="open:'+k+'"]'))))
  await click('flash:status');assert.deepEqual(await last(),['flash','status'])
  await click('menu:brightness');await p.fill('#toolValue','45');await click('menu:submit:brightness')
  await click('dismiss');assert.deepEqual(await last(),['flash','status'])
  await click('back');await click('menu:volume');await p.fill('#toolValue','101');await click('menu:submit:volume')
  assert.deepEqual(await last(),['flash','status'])
  await p.fill('#toolValue','0');await click('menu:submit:volume');assert.deepEqual(await last(),['volume',0])
  await open('menu:system');await click('menu:tools');await click('menu:alarm');await setTime(p,'#toolValue','07:45')
  await click('menu:submit:alarm');await click('executeConfirmed');assert.deepEqual(await last(),[false,465,false])
  await open('menu:system');await click('menu:tools');await click('menu:timer');await p.fill('#toolValue','15')
  await click('menu:submit:timer');await click('executeConfirmed');assert.deepEqual(await last(),[true,900,false])
  await open('menu:system');await click('menu:tools');await click('reminders');await click('menu:remind')
  await setTime(p,'#toolValue','18:00');await p.fill('#toolText','Laundry')
  await click('menu:submit:remind');await click('executeConfirmed');assert.deepEqual(await last(),['remind','Laundry'])
  assert.deepEqual(errors,[])
  console.log('Settings navigation, aliases, pins, privacy, device controls, clocks and reminders passed')
 }finally{await browser.close()}
})()
