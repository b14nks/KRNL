const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch({channel:'chrome'});try{const p=await b.newPage();await p.clock.setFixedTime(new Date(2026,11,18,23,58));await p.goto(require('url').pathToFileURL(require('path').resolve('assets/index.html')).href)
for(const [width,height] of [[320,740],[360,800],[740,320]]){
await p.setViewportSize({width,height})
const r=await p.evaluate(()=>{let bad={},n=0;const log=(k,t)=>{(bad[k]??=[]).push(t)}
for(const t of themes)for(const cards of [true,false])for(const twelve of [true,false])for(const page of [-1,1]){
 Object.assign(state,{theme:t,cards,twelve});Object.assign(state.design,{mode:'manual',size:2});index=page;render();n++
 const el=document.querySelector('.clock'),period=el.querySelector('sup'),rect=el.getBoundingClientRect()
 if(el.scrollWidth>el.clientWidth+1||main.scrollWidth>main.clientWidth)log('overflow',t)
 if(period&&(period.getBoundingClientRect().right>innerWidth-1||period.getBoundingClientRect().top<rect.top||period.getBoundingClientRect().bottom>rect.bottom||getComputedStyle(period).color==='rgba(0, 0, 0, 0)'))log('period',t)
 if([...main.querySelectorAll('.dashboard .tile')].some(e=>e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2))log('widget',t)
 if([...main.querySelectorAll('nav button')].some(e=>e.offsetWidth<48||e.offsetHeight<48))log('targets',t)
}return [n,Object.fromEntries(Object.entries(bad).map(([k,v])=>[k,[v.length,...new Set(v)] ]))]});assert.deepEqual(r,[160,{}],width+'px '+JSON.stringify(r))}

await p.setViewportSize({width:320,height:640})
assert.ok(await p.evaluate(()=>{
 const el=document.createElement('div')
 paintColors(el,{bg:'#ffffff',fg:'#767676',accent:'#111111',secondary:'#222222'})
 const color=k=>el.style.getPropertyValue('--'+k)
 return contrast(color('muted'),color('panel'))>=4.5&&contrast(color('fg'),color('panel'))>=4.5
}))
await p.evaluate(()=>{index=-1;state.cards=true;state.theme='EVA-UI Modern';state.plain=false;render()})
const click=action=>p.click('[data-action="'+action+'"]',{timeout:3000})
const pick=async(id,i)=>{await p.click('#'+id);await p.click('#settingPicker [data-index="'+i+'"]')}
await click('settings');await click('menu:home');await click('homeLayout')
await pick('pinCommand',1);await pick('hideEmpty',1);await pick('homeDensity',2)
assert.ok(await p.locator('[data-action=saveHomeLayout]').evaluate(e=>e.scrollWidth<=e.clientWidth))
await click('saveHomeLayout')
await click('toggleSky')
assert.equal(await p.locator('.skyToggle').getAttribute('aria-expanded'),'false')
await p.reload()
assert.deepEqual(await p.evaluate(()=>state.homeLayout),{tabs:true,pin:true,hide:true,collapsed:true,density:'spacious'})
await click('settings');await click('menu:home');await click('playlist');await click('edit:0')
await pick('pageIcon',1);await click('savepage')
assert.equal(await p.locator('nav [aria-current] .pageGlyph').count(),1)
assert.ok(await p.evaluate(()=>{
 const l=JSON.parse(layoutCode()),b=readProfile(profileData(false)).out
 return b.pages[0].icon==='calendar'&&l.pageIcons[0]==='calendar'&&l.homeLayout.pin&&b.homeLayout.hide
}))
await p.evaluate(()=>{state.pages.push(...Array.from({length:5},()=>({name:'Long page title',tiles:['month']})));render();main.scrollTop=80})
assert.ok(await p.evaluate(()=>{
 const pos=main.scrollTop;render()
 const bar=main.querySelector('.prompt').getBoundingClientRect()
 return pos>0&&main.scrollTop===pos&&bar.bottom<=innerHeight&&bar.top>=0&&main.querySelector('nav').getBoundingClientRect().bottom<=bar.top+1
}))
await click('command');assert.equal(await p.evaluate(()=>screen),'command')
await p.evaluate(()=>goHome())
assert.ok(await p.evaluate(()=>{
 const nav=main.querySelector('nav'),before=index
 const swipe=(type,x)=>nav.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,
  [type==='touchstart'?'touches':'changedTouches']:[new Touch({target:nav,identifier:1,clientX:x,clientY:200})]}))
 swipe('touchstart',260);swipe('touchend',30)
 nav.scrollLeft=90
 const left=nav.scrollLeft
 render()
 return index===before&&left>0&&main.querySelector('nav').scrollLeft===left
}))
await p.locator('nav [data-action="page:-1"]').click()
assert.ok(await p.evaluate(()=>{
 state.widgets=['note','power'];state.grid={note:{size:'full',x:0,y:0},power:{size:'half',x:0,y:2}}
 state.note='';render()
 const y=()=>main.querySelector('.w-power').parentElement.style.gridRowStart
 if(y()!=='1'||main.querySelector('.w-note'))return false
 state.note='Available';render()
 return y()==='3'&&!!main.querySelector('.w-note')&&state.grid.power.y===2
}))
await click('settings');await click('menu:home');await click('homeLayout')
await pick('pageNav',1);await click('saveHomeLayout')
assert.equal(await p.locator('nav [data-action=next]').count(),1)
await p.evaluate(()=>records.setItem('krnl',JSON.stringify({theme:'Blueprint',cards:true})))
await p.reload()
assert.equal(await p.locator('nav [data-action=next]').count(),1)
console.log('480 Home layouts, themed settings, tabs, pinned command, scroll, grid restoration, page icons and backup passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
