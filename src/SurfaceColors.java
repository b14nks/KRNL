package app.krnl.home;

// Match the WebView palette on Android system bars and the secure app drawer.
final class SurfaceColors {
 final int bg,fg,accent,secondary,radius;
 final boolean light,aero;
 int top(){return aero?0xff6dccfa:bg;}
 int bottom(){return aero?0xffddffc3:bg;}
 static boolean darkIcons(int color){return lightness(color)>.179;}
 private SurfaceColors(int bg,int fg,int accent,int secondary,int radius,boolean light){
  this(bg,fg,accent,secondary,radius,light,false);
 }
 private SurfaceColors(int bg,int fg,int accent,int secondary,int radius,boolean light,boolean aero){
  this.aero=aero;
  this.bg=bg;this.fg=fg;this.accent=accent;this.secondary=secondary;this.radius=radius;this.light=light;
 }
 static SurfaceColors forTheme(String name){
  if(name==null)return preset("Paper");
  if(name.indexOf('|')<0)return preset(name);
  String[] fields=name.split("\\|",-1);
  SurfaceColors base=preset(fields[0]);
  if(fields.length!=5)return base;
  int[] colors=new int[4];
  for(int i=0;i<4;i++){
   if(!fields[i+1].matches("#[0-9a-fA-F]{6}"))return base;
   colors[i]=0xff000000|Integer.parseInt(fields[i+1].substring(1),16);
  }
  double bg=lightness(colors[0]);
  for(int i=1;i<4;i++){
   double channel=lightness(colors[i]);
   if((Math.max(bg,channel)+.05)/(Math.min(bg,channel)+.05)<(i==1?4.5:3))return base;
  }
  return new SurfaceColors(colors[0],colors[1],colors[2],colors[3],base.radius,bg>.179);
 }
 private static double lightness(int color){
  return .2126*linear(color>>16)+.7152*linear(color>>8)+.0722*linear(color);
 }
 private static double linear(int value){
  double c=(value&255)/255.0;
  return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
 }
 private static SurfaceColors preset(String name){
  switch(name){
   default:return new SurfaceColors(0xfff6f5ed,0xff20221e,0xff595e53,0xff20221e,3,true);
   case "Frutiger Aero":return new SurfaceColors(0xffd9f7ff,0xff063458,0xff005b99,0xff29610e,18,true,true);
   case "Nothing":return new SurfaceColors(0xff101010,0xfff6f6f6,0xffff493e,0xfff6f6f6,24,false);
   case "EVA-UI":return new SurfaceColors(0xff090c0d,0xffffefcf,0xffff702e,0xff78ffce,0,false);
   case "Frost":return new SurfaceColors(0xfff0faff,0xff153245,0xff125d88,0xff006570,12,true);
   case "Phosphor":return new SurfaceColors(0xff050a06,0xffb6ffca,0xff39ff70,0xff9effb8,1,false);
   case "Amber":return new SurfaceColors(0xff140d06,0xffffe8bb,0xffffb337,0xffffd583,4,false);
   case "Blueprint":return new SurfaceColors(0xff082b59,0xfff0faff,0xff82d9ff,0xfff0faff,0,false);
   case "Sakura":return new SurfaceColors(0xfffff4f4,0xff4d2038,0xff9b345a,0xff703556,19,true);
   case "Midnight":return new SurfaceColors(0xff101022,0xffe8e6ff,0xffac9cff,0xffcec8ff,16,false);
   case "Monochrome":return new SurfaceColors(0xff000000,0xffffffff,0xffffffff,0xffdcdcdc,6,false);
   case "Solaris":return new SurfaceColors(0xfffff1cf,0xff402717,0xffa93e0b,0xff805100,10,true);
   case "Industrial":return new SurfaceColors(0xff161616,0xffeeeeee,0xffffd400,0xffeeeeee,0,false);
   case "Ocean":return new SurfaceColors(0xff051c29,0xffdbfff7,0xff48ddd8,0xff9af4cb,20,false);
   case "Bonsai":return new SurfaceColors(0xffecf0dd,0xff1a392d,0xff336147,0xff284d40,9,true);
   case "Vapor":return new SurfaceColors(0xff190c32,0xfffff1ff,0xffff61ca,0xff57f4ff,7,false);
   case "Oxide":return new SurfaceColors(0xff241913,0xfff4dec0,0xffef905d,0xffe5c498,2,false);
   case "EVA-UI Modern":return new SurfaceColors(0xff09090b,0xfffafafa,0xffd5b465,0xff8f9bdc,0,false);
   case "EVA-UI Mono":return new SurfaceColors(0xff0a0a0a,0xffffffff,0xffe9e9e9,0xffb4b4b4,0,false);
   case "Gameboy":return new SurfaceColors(0xff9bbc0f,0xff0f380f,0xff0f380f,0xff306230,0,true);
  }
 }
}
