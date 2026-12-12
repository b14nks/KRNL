package app.krnl.home;

// Match the WebView palette on Android system bars and the secure app drawer.
final class SurfaceColors {
 final int bg,fg,accent;
 final boolean light;
 private SurfaceColors(int bg,int fg,int accent,boolean light){
  this.bg=bg;this.fg=fg;this.accent=accent;this.light=light;
 }
 static SurfaceColors forTheme(String name){
  switch(name){
   default:return new SurfaceColors(0xfff6f5ed,0xff20221e,0xff595e53,true);
   case "Nothing":return new SurfaceColors(0xff101010,0xfff6f6f6,0xffff493e,false);
   case "EVA-UI":return new SurfaceColors(0xff090c0d,0xffffefcf,0xffff702e,false);
   case "Frost":return new SurfaceColors(0xfff0faff,0xff153245,0xff125d88,true);
   case "Phosphor":return new SurfaceColors(0xff050a06,0xffb6ffca,0xff39ff70,false);
   case "Amber":return new SurfaceColors(0xff140d06,0xffffe8bb,0xffffb337,false);
   case "Blueprint":return new SurfaceColors(0xff082b59,0xfff0faff,0xff82d9ff,false);
   case "Sakura":return new SurfaceColors(0xfffff4f4,0xff4d2038,0xff9b345a,true);
   case "Midnight":return new SurfaceColors(0xff101022,0xffe8e6ff,0xffac9cff,false);
   case "Monochrome":return new SurfaceColors(0xff000000,0xffffffff,0xffffffff,false);
   case "Solaris":return new SurfaceColors(0xfffff1cf,0xff402717,0xffa93e0b,true);
   case "Industrial":return new SurfaceColors(0xff161616,0xffeeeeee,0xffffd400,false);
   case "Ocean":return new SurfaceColors(0xff051c29,0xffdbfff7,0xff48ddd8,false);
   case "Bonsai":return new SurfaceColors(0xffecf0dd,0xff1a392d,0xff336147,true);
   case "Vapor":return new SurfaceColors(0xff190c32,0xfffff1ff,0xffff61ca,false);
   case "Oxide":return new SurfaceColors(0xff241913,0xfff4dec0,0xffef905d,false);
   case "Gameboy":return new SurfaceColors(0xff9bbc0f,0xff0f380f,0xff0f380f,true);
  }
 }
}
