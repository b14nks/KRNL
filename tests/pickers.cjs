const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:690},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  await p.click('main [data-action=launcherMenu]')
  await p.click('aside [data-action=playlist]')
  await p.click('[data-action="edit:1"]')
  assert.equal(await p.inputValue('#name'),'Desk')
  await p.fill('#name','Draft')
  await p.click('#slot2')
  assert.equal(await p.textContent('#settingTitle'),'Widget slot 3')
  assert.equal(await p.locator('select,input[type=time],input[type=date]').count(),0)
  const count=await p.evaluate(()=>{
   const d=document.querySelector('#settingPicker'),old=document.body.dataset.theme
   for(const t of themes){
    document.body.dataset.theme=t
    if(getComputedStyle(d).backgroundColor!==getComputedStyle(document.body).backgroundColor||d.scrollWidth>d.clientWidth)throw Error(t)
   }
   document.body.dataset.theme=old
   return themes.length
  })
  await p.keyboard.press('Escape')
  assert.equal(await p.inputValue('#name'),'Draft')
  assert.equal(await p.locator('#slot2').evaluate(b=>b.value),'')
  await p.click('#slot2')
  await p.click('#settingPicker [data-index="1"]')
  assert.ok(await p.locator('#slot2').evaluate(b=>b.value))
  await require('./set-time')(p,'#from','23:45')
  assert.equal(await p.inputValue('#from'),'23:45')
  await p.evaluate(()=>countEditor())
  await p.click('#target')
  const inputs=p.locator('#settingPicker input')
  for(const [i,v] of ['2027','02','29'].entries())await inputs.nth(i).fill(v)
  await p.click('[data-set]')
  assert.ok(await p.textContent('#settingPicker [role=alert]'))
  await inputs.first().fill('2028')
  await p.click('[data-set]')
  assert.equal(await p.inputValue('#target'),'2028-02-29')
  await p.click('#target')
  assert.equal(await p.locator('.monthDays [aria-pressed=true]').textContent(),'29')
  await p.click('[aria-label="Next month"]')
  await p.click('[data-day="31"]')
  await p.keyboard.press('Escape')
  assert.equal(await p.inputValue('#target'),'2028-02-29')
  await p.click('#target')
  await inputs.nth(1).fill('01')
  await p.click('[aria-label="Previous month"]')
  await p.click('[data-day="31"]')
  for(const [width,height] of [[320,550],[650,230]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>{
    const picker=document.querySelector('#settingPicker')
    document.body.style.fontSize='24px'
    for(const t of themes){
     document.body.dataset.theme=t
     if(picker.scrollWidth>picker.clientWidth||picker.offsetHeight>innerHeight||
        [...picker.querySelectorAll('[data-day]')].some(b=>b.scrollWidth>b.clientWidth))throw Error(t+' calendar overflow')
    }
   })
  }
  await p.click('[data-set]')
  assert.equal(await p.inputValue('#target'),'2027-12-31')
  assert.deepEqual(errors,[])
  console.log('Desk Widget slot 3, cancellation, time and leap dates passed across '+count+' themes')
 }finally{await browser.close()}
})()
