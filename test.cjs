const {chromium}=require('./.tools/node_modules/playwright-core')
const assert=require('node:assert')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:390,height:820}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(String(e))})
 await p.goto(require('url').pathToFileURL(__dirname+'/assets/index.html').href)
 assert.equal(await p.title(),'KRNL')
 assert((await p.locator('main header').innerText()).includes('KRNL'))
 const click=a=>p.locator('[data-action="'+a+'"]:visible').first().click({timeout:2000})
 await p.evaluate(()=>receiveApps([['a','Phone'],['b','Maps'],['c','Camera']]))
 await click('command')
 await p.fill('#query','(8 + 2) * 3')
 assert.equal(await p.locator('#answers').innerText(),'= 30')
 await p.fill('#query','72 f to c')
 assert((await p.locator('#answers').innerText()).includes('22.22222'))
 await p.fill('#query','alias w weather');await p.press('#query','Enter')
 await click('command');await p.fill('#query','w');await click('run:weather');await click('close')
 await click('settings');await click('appearance');await click('layout');await click('close')
 assert.equal(await p.locator('.terminal').count(),0)
 await click('settings');await click('appearance');await click('layout');await click('close')
 await click('apps');await click('pin:a');await click('pin:c');await click('close')
 assert.equal(await p.locator('.dashboard .tile').count(),5)
 await p.evaluate(()=>{
  window.keys=[]
  phone.media=k=>keys.push(k)
  phone.status=()=>JSON.stringify({network:'Wi-Fi',online:true,playing:true,ram:8589934592,free:3221225472,space:46800000000,disk:128000000000,volume:6,max:15})
  receiveAgenda([['Lunch with Alex',Date.now()+3600000,0]])
  state.weather='Boston'
  receiveData('weather','Boston',{city:'Boston',current:{temperature_2m:8,weather_code:2},daily:{temperature_2m_min:[3],temperature_2m_max:[11]}})
 })
 for(let k of ['previous','toggle','next'])await click('media:'+k)
 await click('music');await click('media:up');await click('close')
 assert.deepEqual(await p.evaluate(()=>keys),['previous','toggle','next','up'])
 await click('system');assert((await p.locator('aside').innerText()).includes('Wi-Fi'));await click('back')
 await click('settings');await click('widgets');await click('widget:tasks');await click('close')
 assert.equal(await p.locator('.dashboard .w-tasks').count(),1)
 await click('settings');await click('widgets');await click('widget:tasks');await click('close')
 await click('next')
 await click('tile:tasks');await p.fill('#task','Walk the dog');await click('addtask');await click('close')
 for(let i=0;i<3;i++){
 await click('settings');await click('appearance');await click('theme:'+i);await click('close')
 await p.evaluate(()=>homePage());await p.screenshot({path:'build/theme'+i+'.png'})
 }
await click('playlist');await click('addpage');await p.selectOption('#slot1','world');await p.selectOption('#slot2','weather');await p.selectOption('#slot3','rss');await click('savepage')
 assert.equal(await p.locator('.tile').count(),4)
 await p.reload()
 assert.equal(await p.evaluate(()=>state.pages.length),4)
 assert.equal(await p.evaluate(()=>index),-1)
 assert.equal(await p.evaluate(()=>state.fav.length),2)
 assert.equal(await p.evaluate(()=>state.theme),'EVA-UI')
 assert(await p.evaluate(()=>range('21:00','06:00','02:00')&&!range('21:00','06:00','17:00')))
 for(const [width,height] of [[320,568],[360,740],[412,915],[820,390]]){
  await p.setViewportSize({width,height})
  for(let i=0;i<3;i++){
   await p.evaluate(i=>{state.theme=themes[i];render()},i)
   assert(await p.evaluate(()=>main.scrollWidth<=main.clientWidth),'width '+width)
  }
 }
 await p.evaluate(()=>{state.rss='https://example.org';receiveData('rss',state.rss,['<img src=x>']);index=3;render();editTile('rss')})
 assert.equal(await p.locator('img').count(),0)
 assert.equal(await p.locator('article .item').count(),1)
 assert.deepEqual(errors,[])
 console.log('UI tests passed')
 }finally{await browser.close()}
})()
