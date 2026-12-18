const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.setFixedTime(new Date(2026,11,18,23,58))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  await p.setViewportSize({width:360,height:688})
  assert.ok(await p.evaluate(()=>{
   state.design.mode='manual';state.theme='Paper';state.cards=false
   phone.status=()=>JSON.stringify({network:'Wi-Fi',ram:8000,free:3200,space:35000000000})
   render()
   return main.querySelector('.prompt').getBoundingClientRect().bottom<=innerHeight&&
    main.querySelector('.skyToggle').offsetHeight>=48
  }))
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>{
   phone.status=()=>JSON.stringify({volume:5,max:10,network:'Wi-Fi',ram:8000,free:3200,space:35000000000})
   state.weather='Boston'
   receiveData('weather','Boston',{city:'Boston, MA',current:{temperature_2m:9,weather_code:2},daily:{temperature_2m_min:[3],temperature_2m_max:[12]}})
   receiveAgenda([['Coffee with Sam',Date.now()+3600000,0]])
   receiveMedia({mode:'session',state:'Playing',id:1,player:'Sample player',title:'Across the Bay',artist:'Field Notes',toggle:true,next:true,previous:true})
   state.design.mode='manual';state.twelve=true;state.cards=true
  })
  const presets=['Paper','Monochrome','Nothing','EVA-UI','EVA-UI Modern','EVA-UI Mono','Frutiger Aero']
  for(const theme of presets){
   const r=await p.evaluate(theme=>{
    state.theme=theme;render()
    const style=selector=>getComputedStyle(main.querySelector(selector))
    const tile=style('.w-power'),active=style('nav [aria-current]')
    const marker={
     Paper:style('.clock h1').fontFamily.includes('serif')&&tile.boxShadow!=='none',
     Monochrome:tile.backgroundColor==='rgb(0, 0, 0)'&&tile.boxShadow!=='none',
     Nothing:style('.meter').webkitMaskImage.includes('radial-gradient'),
     'EVA-UI':tile.clipPath.includes('polygon')&&tile.backgroundImage.includes('repeating-linear-gradient'),
     'EVA-UI Modern':tile.backgroundSize.includes('2px 21px'),
     'EVA-UI Mono':tile.backgroundSize.includes('12px 2px')&&active.color!==active.backgroundColor,
     'Frutiger Aero':tile.backgroundImage.includes('radial-gradient')&&tile.backgroundImage.includes('linear-gradient')
    }
    return {marker:marker[theme],fits:main.querySelector('.prompt').getBoundingClientRect().bottom<=innerHeight,
     sky:main.querySelector('.skyToggle').offsetHeight>=48,scroll:main.scrollWidth<=main.clientWidth}
   },theme)
   assert.deepEqual(r,{marker:true,fits:true,sky:true,scroll:true},theme+' '+JSON.stringify(r))
  }
  for(const [width,height] of [[320,600],[390,844],[740,320]]){
   await p.setViewportSize({width,height})
   const bad=await p.evaluate(()=>{
    const failures=[]
    const colors={bg:'#102030',fg:'#ffffff',accent:'#eecc99',secondary:'#99eecc'}
    for(const theme of themes)for(const cards of [true,false]){
     state.theme=theme;state.cards=cards;state.design.colors[theme]=colors
     render()
     const css=getComputedStyle(document.body),panel=getComputedStyle(main.querySelector('.w-power'))
     if(Object.keys(colors).some(k=>css.getPropertyValue('--'+k).trim()!==colors[k])||
      !document.body.classList.contains('customPalette')||main.scrollWidth>main.clientWidth+1||
      theme==='Frutiger Aero'&&panel.backgroundImage!=='none'||
      main.querySelector('.clock sup').getBoundingClientRect().right>innerWidth||
      main.querySelector('.prompt').offsetHeight<48)failures.push([theme,cards])
    }
    return failures
   })
   assert.deepEqual(bad,[])
  }
  assert.ok(await p.evaluate(()=>{
   state.cards=true;state.homeLayout.collapsed=true;render()
   return !main.classList.contains('fitDashboard')&&main.querySelector('.skyToggle').getAttribute('aria-expanded')==='false'
  }))
  assert.deepEqual(errors,[])
  console.log('Seven theme treatments, command bar fit, 120 custom palette layouts, reduced motion and banner state passed')
 }finally{await browser.close()}
})()
