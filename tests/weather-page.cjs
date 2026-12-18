const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},colorScheme:'light'})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  const click=k=>p.locator('[data-action="'+k+'"]:visible').last().click()
  const tile=k=>p.locator('section [data-action="tile:'+k+'"]')
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  await click('launcherMenu');await click('addpage');await click('weatherPreset')
  assert.equal(await p.inputValue('#name'),'Weather')
  assert.equal(await p.evaluate(()=>state.pages.length),2)
  await click('savepage')
  const keys=await p.evaluate(()=>weatherDefaults)
  assert.deepEqual(await p.evaluate(()=>state.pages[index].tiles),keys)
  assert.match(await tile('wind').innerText(),/Set.*weather city/i)
  await click('tile:wind');await click('feeds');await click('close')
  await p.reload()
  await click('launcherMenu');await click('page:2')
  assert.deepEqual(await p.evaluate(()=>state.pages[2].tiles),keys)
  await p.evaluate(()=>{
   const now=Math.floor(Date.now()/1000)
   state.weather='Boston'
   const days=Array.from({length:8},(_,i)=>now-36000+86400*(i-1))
   const temps=Array.from({length:30},(_,i)=>Math.round(15+7*Math.sin(i*.25)))
   receiveData('weather','Boston',{city:'Boston',country:'US',extended:true,airRequested:true,timezone:'America/New_York',
    pointLat:42.36,pointLon:-71.06,latitude:42.36,longitude:-71.06,
    air:{us_aqi:43,pm2_5:8,pm10:18,ozone:31},
    daily:{time:days,sunrise:days.map(t=>t+28800),sunset:days.map(t=>t+50400),temperature_2m_min:days.map(()=>10),temperature_2m_max:days.map(()=>20),
     weather_code:[0,2,61,1,65,0,2,3],precipitation_probability_max:[0,70,90,10,80,0,20,40],daylight_duration:days.map((_,i)=>21600+i*180),snowfall_sum:days.map(()=>0),uv_index_max:days.map(()=>6)},
    current:{temperature_2m:16,weather_code:2,apparent_temperature:14,relative_humidity_2m:58,wind_speed_10m:32,wind_gusts_10m:48,wind_direction_10m:315},
    hourly:{time:temps.map((_,i)=>now-12600+i*3600),temperature_2m:temps,apparent_temperature:temps.map(t=>t-2),
     precipitation_probability:[0,0,0,0,5,20,35,70,80,55,40,30,10,5,0,0,...Array(14).fill(0)],weather_code:temps.map(()=>61),
     rain:temps.map((_,i)=>i===7?1:0),showers:temps.map(()=>0),pressure_msl:temps.map((_,i)=>1010+i),
     dew_point_2m:temps.map(()=>10),visibility:temps.map(()=>12000),uv_index:temps.map(()=>4),
     cloud_cover:temps.map(()=>30),freezing_level_height:temps.map(()=>1800)}})
   render()
  })
  assert.match(await tile('weather').innerText(),/Humidity 58%/i)
  assert.match(await tile('wind').innerText(),/32 km\/h.*NW.*48 km\/h/is)
  assert.equal(await tile('rain').locator('.rainBars i').count(),12)
  assert.equal(await p.locator('.wxDay').count(),7)
  assert(await p.locator('.wx-weather').evaluate(el=>el.offsetHeight<215))
  assert.equal(await p.locator('.wxHours>div').count(),24)
  assert.match(await p.innerText('.wx-pressure'),/1013 hPa/)
  assert.match(await p.innerText('.wx-rainTime'),/2h 30m/)
  await p.screenshot({path:'build/weather-page.png'})
  await click('edit:2');await click('wxChange:hide:graph');await click('wxChange:up:hourly')
  await click('cancelEdit');await p.click('[data-discard]')
  assert.deepEqual(await p.evaluate(()=>state.pages[2].tiles),keys)
  await click('edit:2')
  for(const key of await p.evaluate(()=>Object.keys(weatherPanels).filter(k=>!weatherDefaults.includes(k))))await click('wxChange:add:'+key)
  await click('wxChange:up:hourly');await click('savepage')
  const order=await p.evaluate(()=>state.pages[2].tiles)
  assert.equal(order.length,24);assert.equal(order[1],'hourly')
  await p.reload();await click('launcherMenu');await click('page:2')
  assert.deepEqual(await p.evaluate(()=>readProfile(profileData(false)).out.pages[2].tiles),order)
  assert.deepEqual(await p.evaluate(()=>JSON.parse(layoutCode()).pages[2].tiles),order)
  assert.deepEqual(await p.evaluate(()=>{
   const profile=readProfile(profileData(false)),code=layoutCode()
   state.pages.pop()
   if(!restoreProfile(profile.out,profile.scores))throw Error('Restore failed')
   const restored=state.pages[2].tiles
   state.pages.pop();layoutTransfer();document.querySelector('#layoutCode').value=code;applyLayout()
   return [restored,state.pages[2].tiles]
  }),[order,order])
  await click('launcherMenu');await click('page:2')
  assert.match(await p.innerText('.wx-pollen'),/European coverage/)
  const scroll=await p.evaluate(()=>{
   main.scrollTop=500
   const hours=document.querySelector('.wxHours');hours.scrollLeft=260
   const offset=hours.scrollLeft;render()
   return [offset,document.querySelector('.wxHours').scrollLeft]
  })
  assert(scroll[0]>0&&scroll[1]===scroll[0])
  assert.equal(await p.evaluate(()=>main.scrollTop),500)
  await p.evaluate(()=>{phone.weatherAlerts=t=>window.ticket=t})
  await click('wx:alerts')
  assert.equal(await p.evaluate(()=>window.ticket),undefined)
  await click('wxAlerts')
  await p.evaluate(()=>receiveWeatherAlerts(window.ticket,[{event:'Test warning',expires:new Date(Date.now()+3600000).toISOString(),description:'<img src=x>'}]))
  assert.match(await p.innerText('aside'),/Test warning/)
  assert.equal(await p.locator('aside img').count(),0)
  await click('close')
  await p.evaluate(()=>{alertState.time-=700000;render()})
  assert.match(await p.innerText('.wx-alerts'),/Check again/)
  await p.evaluate(()=>{resetWeatherAlerts();receiveWeatherAlerts(window.ticket,[]);render()})
  assert.doesNotMatch(await p.innerText('.wx-alerts'),/None reported/)
  await click('wx:radar')
  assert.match(await p.innerText('#radar'),/RainViewer/)
  await p.evaluate(()=>{phone.radar=id=>{window.radarTicket=id}})
  await click('sky:radar')
  await p.evaluate(()=>receiveRadar(window.radarTicket,Date.now()/1000,'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='))
  await click('radarZoom');assert.equal(await p.locator('.radarFrame.zoomed').count(),1)
  await click('radarZoom');await click('close')
  await p.waitForSelector('output',{state:'hidden'})
  for(const theme of ['Nothing','EVA-UI Modern','Frutiger Aero']){
   await p.evaluate(t=>{state.theme=t;render();main.scrollTop=document.querySelector('.wx-hourly').offsetTop-8},theme)
   await p.screenshot({path:'build/wx-'+theme+'.png'})
  }
  for(const [key,heading] of [['wind','Wind'],['astronomy','Astronomy'],['rain','Precipitation'],['weather','Weather']]){
   await click('tile:'+key)
   assert.equal(await p.textContent('#menuHeading'),heading)
   await click('close')
  }
  await p.evaluate(()=>{state.f=true;state.offline=true;render()})
  assert.match(await tile('wind').innerText(),/20 mph.*30 mph.*Cached/is)
  await click('wx:alerts');assert.equal(await p.locator('[data-action=wxAlerts]').count(),0);await click('close')
  await click('wx:radar');assert.equal(await p.locator('[data-action="sky:radar"]').count(),0);await click('close')
  for(const width of [320,390]){
   await p.setViewportSize({width,height:700})
   const issues=await p.evaluate(()=>{
    const failures=[]
    state.design.size=2
    for(const theme of themes)for(const cards of [true,false]){
     Object.assign(state,{theme,cards});render()
     for(const el of document.querySelectorAll('section .tile')){
      if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)failures.push([theme,cards,el.dataset.action])
     }
    }
    return failures
   })
   assert.deepEqual(issues,[])
  }
  await p.evaluate(()=>{delete cache.weather.data.current.wind_speed_10m;render()})
  assert.match(await tile('wind').innerText(),/unavailable offline/i)
  assert.deepEqual(errors,[])
  console.log('Weather page preset, persistence, detail panels, unit conversion, offline cache and 20 themes passed')
 }finally{await browser.close()}
})()
