const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:690},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(3000)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const start=()=>p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  await start()
  const edit=async()=>{await click('settings');await click('menu:home');await click('widgets');await click('grid:edit')}
  await edit()
  assert.equal(await p.evaluate(()=>ordered(draft).join()===state.widgets.join()),true)
  await click('grid:compact')
  await click('grid:Right')
  assert.equal(await p.evaluate(()=>draft.media.x),1)
  await click('grid:0')
  const tile=await p.locator('.piece.chosen').boundingBox()
  const x=tile.x+30,y=tile.y+26
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x+150,y+66,{steps:6})
  assert.ok(await p.isVisible('#preview'))
  await p.mouse.up()
  assert.deepEqual(await p.evaluate(()=>draft.media),{x:1,y:1,size:'compact'})
  await click('grid:save')
  const saved=await p.evaluate(()=>JSON.parse(layoutCode()).grid)
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>state.grid),saved)
  await edit()
  await click('grid:media');await click('grid:half');await click('grid:Down')
  await click('back');await p.click('#discardDraft [data-discard]');await click('close')
  assert.deepEqual(await p.evaluate(()=>state.grid),saved)
  await click('settings');await click('backup:menu');await click('layoutTransfer')
  const code=await p.inputValue('#layoutCode')
  await click('close');await click('settings');await click('menu:home');await click('widgets');await click('adaptive')
  await click('back');await click('back');await click('backup:menu');await click('layoutTransfer')
  assert.equal(await p.evaluate(()=>!!state.grid),false)
  await p.fill('#layoutCode',code);await click('applyLayout')
  assert.deepEqual(await p.evaluate(()=>state.grid),saved)
  await edit()
  await p.locator('[data-action="grid:media"]').tap()
  const touch=await p.context().newCDPSession(p)
  const r=await p.locator('.piece.chosen').boundingBox()
  for(const [type,offset] of [['touchStart',0],['touchMove',-70],['touchMove',-145],['touchEnd',0]]){
   await touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:r.x+40+offset,y:r.y+30}]})
  }
  assert.equal(await p.evaluate(()=>draft.media.x),0)
  await click('close')
  assert.ok(await p.evaluate(()=>{
   const g=arrange(Object.keys(widgets),{media:{size:'bad'},calendar:{size:'half',x:1,y:0},agenda:{size:'full',x:0,y:0}})
   return ordered(g).length===Object.keys(widgets).length&&ordered(g).every(k=>{const rest={...g};delete rest[k];return fits(g[k],rest)})
  }))
  assert.ok(await p.evaluate(()=>{
   state.widgets=Object.keys(widgets)
   for(const theme of themes)for(const cards of [true,false]){
    state.theme=theme;state.cards=cards
    state.grid=arrange(state.widgets,Object.fromEntries(state.widgets.map((k,i)=>[k,{size:['compact','half','full'][i%3]}])))
    render()
    if(main.scrollWidth>main.clientWidth||main.querySelectorAll('.slot').length!==state.widgets.length)return false
   }
   return true
  }))
  console.log('Home widget editor, drag preview, resize, rollback, restart and theme checks passed')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
