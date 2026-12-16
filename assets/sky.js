function skyWeather(d,p){
 const entry=state.weather&&cache.weather
 if(!entry||entry.failed||Math.abs(+d-entry.time)>3600000||p.motion==='off')return ''
 const code=entry.data.current?.weather_code
 if(code>=95)return 'storm'
 if(code>=71&&code<=77||code===85||code===86)return 'snow'
 if(code>=51)return 'rain'
 if(code===45||code===48)return 'fog'
 if(code>=1&&code<=3)return 'cloud'
 return ''
}
function weatherLayer(ctx,kind,colors,frame,aero=false){
 const [,far,mid,,accent,glint]=colors
 ctx.save()
 const pixel=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),w,h)}
 ctx.globalAlpha=.78
 if(!aero&&kind==='fog'){
  for(let i=0;i<7;i++){
   const x=(i*53+Math.floor(frame/3))%300-60
   pixel(x,14+i*5,120,2,mid);pixel(x+16,16+i*5,64,1,far)
  }
 }else if(!aero){
  for(let i=0;i<4;i++){
   const x=(i*67+Math.floor(frame/3)+18)%290-35,y=5+(i*7)%12
   pixel(x,y,37,3,far);pixel(x+6,y-3,23,3,far);pixel(x+13,y-5,9,2,far)
   pixel(x+5,y+3,27,1,mid)
  }
 }
 if(kind==='storm'){
  ctx.globalAlpha=1
  for(let i=0;i<10;i++){
   pixel(51-i,11+i,4,1,accent);pixel(52-i,21+i,3,1,glint)
  }
  pixel(42,20,13,2,accent)
 }
 if(['rain','storm','snow'].includes(kind)){
  const snow=kind==='snow'
  for(let i=0;i<(snow?57:86);i++){
   const y=(i*37+Math.floor(i*i/5)+(snow?frame:frame*3))%60
   const x=(240+i*47+(snow?Math.sin((frame+i)/6)*3:-y*.4))%240
   const c=i%3===0?accent:i%2?glint:mid
   pixel(x,y,1,snow?1:2,c)
   if(!snow)pixel(x-1,y+2,1,2,c)
   else if(i%6===0)pixel(x-1,y,3,1,c)
  }
 }
 ctx.restore()
}
let skyTimer
function weatherFrames(canvas,ctx,kind,colors,p,renderAero){
 clearTimeout(skyTimer)
 canvas.dataset.weather=kind
 canvas.dataset.motion='still'
 if(!kind){renderAero?.(kind,0);return}
 const still=p.motion!=='system'||reduceQuery.matches||phone.reducedMotion?.()||document.hidden||!main.contains(canvas)||screen&&screen!=='preview'
 const base=still||renderAero?null:ctx.getImageData(0,0,canvas.width,canvas.height)
 let frame=0
 function tick(){
  if(frame&&(!canvas.isConnected||document.hidden||reduceQuery.matches||screen&&screen!=='preview'))return
  if(renderAero)renderAero(kind,frame)
  else if(frame)ctx.putImageData(base,0,0)
  weatherLayer(ctx,kind,colors,frame++,!!renderAero)
  if(!still&&frame<30){
   canvas.dataset.motion='steps'
   skyTimer=setTimeout(tick,140)
  }else canvas.dataset.motion='still'
 }
 tick()
}
