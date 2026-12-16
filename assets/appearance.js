'use strict'
// Adapted from b14nks/Zero-Hour 2.3, Landscape.Artist and ThemedDigits.
const themes=["Paper","Nothing","EVA-UI","Frost","Phosphor","Amber","Blueprint","Sakura","Midnight","Monochrome","Solaris","Industrial","Ocean","Bonsai","Vapor","Oxide","Gameboy","EVA-UI Modern","EVA-UI Mono","Frutiger Aero"]
const scenes={"NONE":"None","MOUNTAINS":"Mountain sunset","CITY":"City skyline","FOREST":"Pine forest","WAVES":"Ocean waves","DUNES":"Desert dunes","TORII":"Japanese torii gate","LUNAR":"Lunar surface","SYNTH":"Synthwave grid","CASTLE":"Pixel-art castle"}
function banner(scene){
 return scene==='NONE'?'':'<canvas class="landscape" width="240" height="60" aria-hidden="true" data-scene="'+scene+'"></canvas>'
}
function paintSky(canvas,d){
 if(!canvas)return
 const {night,phase}=skyAt(d,state.weather?cache.weather?.data:null)
 const scene=canvas.dataset.scene,ctx=canvas.getContext('2d')
 canvas.dataset.sky=night?'moon':'sun'
 canvas.dataset.phase=phase.toFixed(5)
 const style=getComputedStyle(canvas)
 const colors=['bg','line','muted','fg','accent','secondary'].map(k=>style.getPropertyValue('--'+k).trim())
 const lunar=moonAt(d)
 const prefs=['appearance','preview'].includes(screen)&&look?look.design:state.design
 canvas.dataset.moon=lunar.name
 const aero=scene==='MOUNTAINS'&&canvas.closest('[data-theme]')?.dataset.theme==='Frutiger Aero'&&colors[0]==='#d9f7ff'
 const scale=aero?4:1
 if(canvas.width!==240*scale){canvas.width=240*scale;canvas.height=60*scale}
 ctx.setTransform(scale,0,0,scale,0,0)
 if(!aero)drawScene(ctx,scene,night,phase,colors,lunar.phase)
 const renderAero=aero?(kind,frame)=>drawAero(ctx,night,phase,lunar.phase,kind,frame):null
 weatherFrames(canvas,ctx,skyWeather(d,prefs),colors,prefs,renderAero)
}
function drawScene(ctx,scene,night,phase,[sky,far,mid,near,sun,glint],lunar){
  let seed=731
  const rand=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  function box(x,y,w,h,color){
   ctx.fillStyle=color
   ctx.fillRect(Math.trunc(x),Math.trunc(y),Math.trunc(w),Math.trunc(h))
  }
  function disk(x,y,r,color){
   for(let i=-r;i<=r;i++){
    let a=Math.floor(Math.sqrt(r*r-i*i));
    box(x-a,y+i,2*a+1,1,color);
   }
  }
  function line(x,y,u,v,color){
   let n=Math.max(1,Math.max(Math.abs(u-x),Math.abs(v-y)));
   for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,1,1,color);
  }
  function stars(){
   for(let i=0;i<60;i++){
    let x=rand(240),y=rand(34);
    box(x,y,1,1,i%3==0?glint:mid);
    if(i%14==0){box(x-1,y,3,1,glint);box(x,y-1,1,3,glint);}
   }
  }
  function birds(x,y){
   for(let i=0;i<3;i++){
    let a=x+i*11,b=y+(i==1?-5:2*i);
    line(a-3,b-1,a,b+1,mid);line(a,b+1,a+3,b-1,mid);
   }
  }
  function ridge(y,seed,color){
   for(let x=0;x<240;x++){
    let h=y+Math.trunc(8*Math.sin(x*.049+seed)+4*Math.cos(x*.13+2*seed)+2*Math.sin(x*.29)+rand(3));
    box(x,h,1,60,color);
   }
  }
  function pine(x,y,height,color){
   box(x-1,y-height,2,height,color);
   for(let j=0;j<3;j++){
    let top=y-height+j*height/5;
    for(let i=0;i<height*2/5;i++){
     let w=Math.floor(i/3)+j;
     box(x-w,top+i,1+2*w,1,color);
    }
   }
  }
  function tower(x,y,w,color){
   box(x,y,w,60,color);box(x-1,y, w+2,3,color);
   for(let j=0;j<w;j+=4)box(x+j,y-2,2,2,color);
   for(let j=0;j<8;j++)box(x+Math.floor(w/2)-j,y-11+j,1+j*2,1,color);
   box(x+Math.floor(w/2),y-18,1,9,color);box(x+Math.floor(w/2)+1,y-18,6,3,sun);
   for(let i=0;i<2;i++)box(x+3+i*(w-7),y+5,2,4,sky);
  }
  box(0,0,240,60,sky)
   if(night||scene==='SYNTH'||scene==='LUNAR'||scene==='CASTLE')stars()
   // Keep the terrain fixed when stars appear or disappear.
   seed=731
   const radius=scene==='SYNTH'?14:scene==='FOREST'?9:12
   const margin=scene==='FOREST'?72:scene==='SYNTH'?78:scene==='TORII'?48:21
   const orbX=Math.round(margin+(240-2*margin)*phase)
   const orbY=Math.round((scene==='CITY'||scene==='FOREST'?16:24)-(scene==='CITY'||scene==='FOREST'?6:11)*Math.sin(Math.PI*phase))
   disk(orbX,orbY,radius,sun)
   if(night){
    const edge=Math.cos(lunar*Math.PI*2)
    for(let y=-radius;y<=radius;y++){
     const width=Math.floor(Math.sqrt(radius*radius-y*y))
     const shadow=Math.round((1+edge)*(width+.5))
     box(orbX+(lunar<.5?-width:width+1-shadow),orbY+y,shadow,1,far)
    }
   }
   else if(scene==='SYNTH')for(let y=orbY-5;y<orbY+radius;y+=4)box(orbX-radius,y,2*radius+1,1,sky)
   switch(scene){
    case 'MOUNTAINS':
     if(!night)birds(38,14);
     ridge(30,2,far);ridge(39,5,mid);ridge(53,8,near);
     for(let x=0;x<55;x+=6)pine(x,60,15+rand(20),near);
     break;
    case 'CITY':

     for(let depth=0;depth<3;depth++){
      let color=depth==0?far:depth==1?mid:near;
      for(let x=-4;x<240;){
       let w=6+rand(12),y=13+depth*11+rand(23);
       box(x,y,w,60,color);box(x+2,y-2,Math.floor(w/2),2,color);
       if(x%3==0)box(x+Math.floor(w/2),y-8,1,8,color);
       for(let a=x+2;a<x+w-1;a+=3)for(let b=y+3;b<60;b+=4)
        if(rand(4)==0)box(a,b,1,2,depth==2?sky:glint);
       x+=w+1;
      }
     }
     box(158,21,10,39,near);box(161,10,4,13,near);box(162,2,1,10,near);
     box(156,16,14,3,near);box(162,1,2,2,sun);
     break;
    case 'FOREST':
     ridge(34,4,far);
     for(let i=0;i<3;i++){
      for(let x=-2;x<248;x+=4+i*3){
       let height=Math.trunc(Math.abs(x-120)*.21)+rand(14)+15-i*5;
       pine(x,48+i*6,height,i==0?far:i==1?mid:near);
      }
     }
     box(0,56,240,4,near);pine(33,60,56,near);pine(210,60,49,near);
     break;
    case 'WAVES':
     if(!night)birds(50,12);box(0,28,240,32,far);
     for(let i=0;i<5;i++)for(let x=0;x<240;x++){
      let y=30+i*7+Math.trunc((1+i*.7)*Math.sin(x*.16-i)+Math.cos(x*.28));
      box(x,y,1,5,i%2==0?mid:near);
      if(Math.abs(x-orbX)<rand(17)+i)box(x,y,1,2,sun);
      if((x+13*i)%37<6)box(x,y,1,1,sky);
     }
     box(62,13,1,20,near);
     for(let i=1;i<16;i++)box(61-Math.floor(i/2),13+i,Math.floor(i/2),1,near);
     for(let i=0;i<4;i++)box(51+i,31+i,23-2*i,1,near);
     break;
    case 'DUNES':

     for(let j=0;j<3;j++)for(let x=0;x<240;x++){
      let y=31+j*11+Math.trunc(9*Math.sin(x*.035+j*2)+3*Math.sin(x*.07+j));
      box(x,y,1,40,j==0?far:j==1?mid:near);
      if(x%19<12)box(x,y+2,1,1,j==2?mid:sky);
     }
     for(const x of [179,202]){
      let y=x==179?10:21;
      box(x,y,4,40,near);box(x-7,y+6,3,10,near);box(x-6,y+14,7,3,near);
      box(x+9,y+10,3,12,near);box(x+3,y+20,8,3,near);
     }
     break;
    case 'TORII':
     ridge(36,3,far);ridge(47,1,mid);
     box(0,47,240,13,far);
     for(let i=0;i<100;i++)box(rand(240),47+rand(13),rand(9)+1,1,mid);
     for(let j=0;j<4;j++){
      line(97+j,14,94+j,52,near);line(140+j,14,143+j,52,near);
      box(79,10+j,82,1,near);line(70,6+j,80,10+j,near);line(160,10+j,170,6+j,near);
     }
     box(85,15,70,2,near);box(87,23,66,3,near);box(117,16,6,8,near);
     for(let i=0;i<5;i++)box(102-i*4,50+i*2,36+i*8,2,near);
     pine(16,60,51,near);pine(30,60,37,near);pine(219,60,44,near);
     break;
    case 'LUNAR':

     ridge(46,1,far);
     for(let x=0;x<240;x++)box(x,34+(x-95)*(x-95)/1100,1,60,mid);
     for(let i=0;i<25;i++){
      let x=rand(240),y=36+(x-95)*(x-95)/1100+rand(20),w=3+rand(8);
      box(x-w,y,2*w,2,far);box(x-w+2,y+2,2*w-4,1,near);
     }
     box(83,17,1,22,near);box(84,17,12,7,glint);box(87,19,7,1,sky);
     break;
    case 'SYNTH':


     box(0,36,240,24,sky);
     for(let i=-12;i<=12;i++)line(120+i*6,36,120+i*28,59,mid);
     for(const y of [36,38,41,46,54])box(0,y,240,1,glint);
     for(let x=0;x<92;x++){
      let y=Math.trunc(12+x*.28+Math.sin(x*.16)*4);
      if(y<36){box(x,y,1,36-y,far);box(239-x,y,1,36-y,far);box(x,y,1,1,glint);box(239-x,y,1,1,glint);}
     }
     break;
    case 'CASTLE':
     ridge(34,1,far);ridge(49,5,mid);
     tower(130,19,17,mid);tower(107,28,14,near);tower(155,26,14,near);
     box(118,34,40,23,near);
     for(let x=119;x<155;x+=5)box(x,31,3,4,near);
     disk(137,45,5,sky);box(132,45,11,10,sky);
     for(let x=0;x<240;x++)box(x,49+Math.trunc(Math.abs(x-138)*.11),1,15,near);
     for(let i=0;i<11;i++)box(132-Math.floor(i/2),49+i,11+i,1,far);
     pine(92,60,25,near);pine(188,60,32,near);pine(201,60,23,near);
     break;
    default:break;
   }
}

const glyphs=[[14,17,17,17,17,17,14],[4,12,4,4,4,4,14],[14,17,1,2,4,8,31],[30,1,1,14,1,1,30],[2,6,10,18,31,2,2],[31,16,16,30,1,1,30],[14,16,16,30,17,17,14],[31,1,2,4,8,8,8],[14,17,17,14,17,17,14],[14,17,17,15,1,1,14]]
function digits(time,theme){
 const eva=theme==='EVA-UI',dot=theme==='Nothing'
 if(!eva&&!dot&&!['Phosphor','Amber','Gameboy'].includes(theme))return time
 let x=0,marks=''
 for(const c of time){
  if(c===':'){
   for(const y of [24,54])marks+='<circle cx="'+(x+7)+'" cy="'+y+'" r="4.6" fill="var(--accent)"/>'
   x+=18
  }else if(eva){
   const mask=[63,6,91,79,102,109,125,7,127,111][c]
   for(let k=0;k<7;k++){
    const [a,b]=[[23,5],[40,22],[40,56],[23,73],[6,56],[6,22],[23,39]][k]
    marks+='<path transform="translate('+(x+a)+' '+b+') rotate('+(k%3?90:0)+')" fill="'+(mask&(1<<k)?'var(--fg)':'var(--panel)')+'" d="M-15 0l4 -4h22l4 4 -4 4h-22Z"/>'
   }
   x+=48
  }else{
   glyphs[c].forEach((bits,row)=>{
    for(let col=0;col<5;col++)if(bits&(16>>col)){
     const a=x+col*11+5,b=row*11+6
     marks+=dot?'<circle cx="'+a+'" cy="'+b+'" r="4.5"/>':'<rect x="'+(a-5)+'" y="'+(b-5)+'" width="10" height="10"/>'
    }
   })
   x+=66
  }
 }
 return '<svg class="digits" role="img" aria-label="'+time+'" viewBox="0 0 '+x+' 78" fill="var(--fg)">'+marks+'</svg>'
}
