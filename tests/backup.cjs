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
  await p.addInitScript(()=>{
   window.actions=[]
   window.Phone={battery:()=>80,open:id=>actions.push(id)}
   window.MacroDevice={control:(...a)=>actions.push(a),launch:(...a)=>actions.push(a)}
   window.BackupDevice={
    cancel:()=>{},
    write:(id,pw,data)=>{window.record=data;backupResult(id,'saved','')},
    pick:id=>backupResult(id,'password',''),
    unlock:(id,pw)=>backupResult(id,pw==='sample-password'?'ready':'invalid',record)
   }
  })
  await start()
  const setup=()=>p.evaluate(()=>{
   receiveApps([['pkg/Main','Sample'],['old/Main','Gone'],['hide/Main','Hidden']])
   state.theme='Nothing';state.design.cursor='block';state.note='secret-content'
   state.widgets=['media','weather'];state.grid=arrange(state.widgets)
   state.pages=[{name:'Desk',tiles:['focus','note']}]
   state.weather='secret-location';state.rss='https://example.org/token';state.space.stealth=false
   state.notifications.enabled=true;state.screenTime=true;state.shareLandscape=true
   state.hiddenApps=['hide/Main'];state.fav=['pkg/Main','old/Main']
   state.aliases=[['w','weather']];state.pins=['open:pkg/Main','run:weather','macro:preview:a']
   state.macros=[{id:'a',name:'Quiet',steps:[{kind:'volume',value:'20'},{kind:'note',value:'secret-note'}]},
    {id:'b',name:'Missing',steps:[{kind:'app',value:'old/Main'}]}]
   usage.set('open:pkg/Main',4)
   save()
  })
  await setup()
  await click('settings');await click('backup:menu');await click('backup:export')
  const pass=()=>p.fill('#backupSecret','sample-password')
  await pass();await click('backup:write')
  assert.match(await p.textContent('#backupWarning'),/match/)
  await p.fill('#backupRepeat','sample-password');await p.check('#withScores');await click('backup:write')
  const record=await p.evaluate(()=>record)
  assert.doesNotMatch(record,/secret-|example.org|notifications":|screenTime":|shareLandscape|space":\{|sample-password/)
  assert.equal(JSON.parse(record).scores.search[0][1],4)
  assert.equal(await p.evaluate(()=>!!profileData(false).scores),false)
  await p.evaluate(()=>{
   state.theme='Paper';state.macros=[];state.pins=[];state.aliases=[];state.fav=[]
   state.grid=null;state.widgets=['power'];state.note='recipient';state.offline=true
   state.shareLandscape=false;state.notifications.enabled=false;state.screenTime=false
   usage.clear();storeUsage();receiveApps([['pkg/Main','Sample'],['hide/Main','Hidden']]);save()
  })
  const before=await p.evaluate(()=>localStorage.krnl)
  const preview=async()=>{await click('backup:import');await pass();await click('backup:unlock')}
  await click('backup:import');await p.fill('#backupSecret','incorrect-pass');await click('backup:unlock')
  assert.match(await p.textContent('aside'),/Wrong password/)
  await pass();await click('backup:unlock')
  assert.match(await p.textContent('aside'),/unavailable app/)
  assert.match(await p.textContent('aside'),/w → weather/)
  assert.match(await p.textContent('aside'),/Media player/)
  assert.doesNotMatch(await p.textContent('aside'),/secret-note|secret-content/)
  assert.equal(await p.evaluate(()=>localStorage.krnl),before)
  await click('backup:menu');assert.equal(await p.evaluate(()=>localStorage.krnl),before)
  await preview()
  await p.check('#withScores')
  await p.evaluate(()=>{
   window.real=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){if(k==='krnl')throw Error('quota');return real.call(this,k,v)}
  })
  await click('backup:apply')
  assert.equal(await p.evaluate(()=>localStorage.krnl),before)
  assert.equal(await p.evaluate(()=>localStorage.krnlUsage),undefined)
  await p.evaluate(()=>Storage.prototype.setItem=real)
  await click('backup:apply')
  assert.deepEqual(await p.evaluate(()=>[state.theme,state.offline,state.note,state.screenTime,state.shareLandscape,state.notifications.enabled]),['Nothing',true,'recipient',false,false,false])
  assert.deepEqual(await p.evaluate(()=>[state.fav,state.macros.length,state.macros[0].steps[1].value,usage.get('open:pkg/Main'),actions]),[['pkg/Main'],1,'',4,[]])
  await click('backup:undo');await click('backup:rollback')
  assert.deepEqual(await p.evaluate(()=>[state.theme,state.widgets,state.macros.length,usage.size]),['Paper',['power'],0,0])
  assert.ok(await p.evaluate(()=>{
   for(const change of [d=>d.version=7,d=>d.config.theme='missing',d=>d.config.grid.media.x=50,d=>d.config.macros[0].steps[0].kind='shell',d=>d.config.pins=['space:open'],d=>d.config.context.times=[],d=>d.scores.search[0][1]=-1]){
    const data=JSON.parse(record);change(data)
    try{readProfile(data);return false}catch{}
   }
   return true
  }))
  await preview();await click('backup:apply');await p.reload()
  assert.deepEqual(await p.evaluate(()=>[state.theme,state.design.cursor,state.fav,usage.size,actions]),['Nothing','block',['pkg/Main'],0,[]])
  console.log('Encrypted backup UI, exclusions, previews, scores, missing apps, quota rollback, undo, restart and inert macros passed')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
