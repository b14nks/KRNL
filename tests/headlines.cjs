const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:640},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(3500)
  await p.addInitScript(()=>localStorage.krnl=JSON.stringify({cards:true,theme:'Frutiger Aero',offline:true,widgets:['weather','power','rss'],rss:'https://example.org/news'}))
  // Let the initial clock redraw finish before locating the touch target.
  // The explicit redraw below still checks retention after the swipe.
  await p.clock.setFixedTime(new Date('2026-12-14T09:41:00'))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  await p.waitForFunction(()=>minute!==-1)
  await p.evaluate(()=>{
   cache.rss={time:Date.now(),data:['A long title with several words that wrap onto another line for narrow layouts','Second item','Third item','Fourth item','Final '+'x'.repeat(57)]}
   render()
  })
  const tile=p.locator('main .w-rss')
  const cdp=await p.context().newCDPSession(p)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await tile.scrollIntoViewIfNeeded()
  const box=await tile.boundingBox()
  const point=i=>[{x:box.x+30,y:box.y+box.height-10-i*12,id:1}]
  await touch('touchStart',point(0))
  for(let i=1;i<=9;i++){await touch('touchMove',point(i));await p.waitForTimeout(24)}
  await touch('touchEnd',[])
  await p.waitForTimeout(600)
  assert.equal(await p.evaluate(()=>screen),'')
  assert.ok(await tile.evaluate(el=>el.scrollTop>0),'upward swipe must scroll Headlines')
  const bad=await p.evaluate(()=>{
   const issues=[]
   state.design.size=2
   for(const theme of themes)for(const size of ['auto','compact','half','full']){
    state.theme=theme
    if(size==='auto')delete state.grid
    else state.grid=arrange(state.widgets,{},'rss',{x:0,y:2,size})
    render()
    const card=main.querySelector('.w-rss')
    card.scrollTop=card.scrollHeight
    const end=card.querySelector('.item:last-of-type')
    if(card.scrollTop<1||end.getBoundingClientRect().bottom>card.getBoundingClientRect().bottom+1||
       end.clientHeight<1||end.scrollWidth>end.clientWidth+1||card.scrollWidth>card.clientWidth+1)issues.push([theme,size])
   }
   return issues
  })
  assert.deepEqual(bad,[])
  const pos=await tile.evaluate(el=>el.scrollTop)
  await p.evaluate(()=>render())
  assert.equal(await tile.evaluate(el=>el.scrollTop),pos)
  await tile.tap()
  assert.equal(await p.locator('article .item').count(),5)
  await p.locator('article .item').last().scrollIntoViewIfNeeded()
  assert.match(await p.locator('article .item').last().innerText(),/Final/)
  await p.evaluate(()=>{goHome();state.cards=false;delete state.grid;render()})
  await tile.tap()
  assert.equal(await p.locator('article .item').count(),5)
  assert.deepEqual(errors,[])
  console.log('Dashboard Headlines swipe, 20 themes, four layouts, redraw, detail and Terminal passed')
 }finally{await browser.close()}
})()
