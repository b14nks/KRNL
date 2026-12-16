// A continuous, high resolution version of the mountain scene for Aero.
function drawAero(ctx,night,phase,lunar,kind='',frame=0){
 const gradient=(y,h,...colors)=>{
  const g=ctx.createLinearGradient(0,y,0,h)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  return g
 }
 const fill=(path,c)=>{ctx.fillStyle=c;ctx.fill(new Path2D(path))}
 const circle=(x,y,r,c)=>{
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill()
 }
 const sky=night?['#061451','#175ab4','#51d8ed']:['#0074dc','#21caff','#eafff6']
 ctx.fillStyle=gradient(0,41,...sky);ctx.fillRect(0,0,240,60)
 const x=20+200*phase,y=30-16*Math.sin(Math.PI*phase)
 const halo=ctx.createRadialGradient(x,y,5,x,y,39)
 halo.addColorStop(0,night?'#afffffbb':'#ffffdc');halo.addColorStop(1,'#ffffff00')
 circle(x,y,39,halo)
 if(night){
  for(let i=0;i<60;i++)circle(i*73%240,i*i*7%29,.15+i%4*.07,'#ffffffce')
  circle(x,y,8,'#244e99')
  const edge=Math.cos(2*Math.PI*lunar)
  for(let j=-8;j<8;j+=.25){
   const w=Math.sqrt(64-j*j)
   ctx.fillStyle='#ffffec';ctx.fillRect(x+(lunar<.5?edge*w:-w),y+j,w*(1-edge),.3)
  }
 }else{
  circle(x,y,7,'#ffffec')
  ctx.save();ctx.translate(x,y)
  for(let i=0;i<16;i++){ctx.rotate(Math.PI/8);fill('M-1 6L0 29L1 6','#ffffff38')}
  ctx.restore()
 }
 // Weather belongs behind the hills and glass bubbles. End the short
 // animation at the starting position so a redraw cannot snap the sky.
 const drift=2.5*Math.sin(Math.PI*frame/29)
 const cloudy=kind&&kind!=='fog'
 function cloud(a,b,s){
  ctx.save();ctx.translate(a+drift*s,b);ctx.scale(s,s)
  fill('M-28 0 Q-23 -4 -18 -3 Q-15 -10 -8 -7 C-5 -17 7 -17 9 -8 Q17 -11 20 -4 Q28 -5 31 0Z',gradient(-14,1,night?'#76b5da':'#ffffff','#e4ffff00'))
  ctx.restore()
 }
 if(cloudy){
  ctx.fillStyle=gradient(0,32,kind==='storm'?'#203865aa':'#6896c045','#b3e6ff00')
  ctx.fillRect(0,0,240,32)
  cloud(44,16,.88);cloud(86,21,.6);cloud(155,14,.72);cloud(215,16,.91)
 }
 cloud(19,23,.86);cloud(59,28,.55);cloud(185,24,1.15);cloud(229,18,.6)
 fill('M0 37 Q24 22 59 32 L87 22 L97 26 L111 21 L148 34 Q177 16 204 27 L231 17 L240 22 V60H0Z',gradient(21,41,night?'#2846a1':'#60becc','#b7f8ef'))
 fill('M0 40 Q54 30 117 36 Q168 30 240 34 V60H0Z',gradient(34,59,'#c5ffff','#09bef1','#007dca'))
 ctx.fillStyle='#ffffff70'
 for(let i=0;i<68;i++)ctx.fillRect((17*i)%240,36+17*i%23,2+i%11,.3)
 fill('M0 30 Q42 22 105 39 Q70 37 0 52Z',gradient(27,47,'#edf95e','#6abc13','#148530'))
 fill('M240 22 C184 22 185 43 112 46 Q209 43 240 60Z',gradient(23,50,'#ddff46','#73cc12','#16833e'))
 fill('M0 37 C47 32 83 56 171 60 H0Z',gradient(37,60,'#e1ff3b','#81d600','#279509'))
 fill('M240 37 Q225 51 136 60 H240Z',gradient(44,60,'#eaff5d','#99db00','#30a800'))
 for(let i=0;i<115;i++){
  const a=i*17%76,h=2+(i*7%17)*(1-a/76)
  fill('M'+a+' 60q-1 -'+(h*.75)+' -'+(h*.46)+' -'+h+'q4 4 4 '+h+'Z',i%3?'#338e0b98':'#e2ff45c4')
 }
 if(night){ctx.fillStyle=gradient(22,60,'#14218a00','#052267ae');ctx.fillRect(0,22,240,38)}
 if(kind==='fog'){
  ctx.fillStyle=gradient(8,56,'#eafaff00','#eafaffac','#eafaff00')
  ctx.fillRect(0,8,240,48)
 }
 for(const [a,b,r] of [[204,17,10],[219,29,4],[186,7,2.2],[34,33,5],[26,19,2.2],[14,44,3.5]]){
  const g=ctx.createRadialGradient(a-r*.16,b-r*.2,r*.36,a,b,r)
  g.addColorStop(0,'#ffffff08');g.addColorStop(.75,'#98fbff77');g.addColorStop(.91,'#1874b970');g.addColorStop(1,'#ffffffed')
  circle(a,b,r,g)
  ctx.save();ctx.translate(a,b);ctx.scale(r,r)
  fill('M-.79 -.36 Q-.29 -1.2 .56 -.62 Q-.2 -.72 -.79 -.36','#fff')
  fill('M-.46 .7 Q.47 .94 .79 .14 Q.5 1.13 -.46 .7','#fff')
  circle(-.59,-.18,.11,'white');ctx.restore()
 }
}
