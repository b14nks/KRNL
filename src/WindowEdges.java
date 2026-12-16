package app.krnl.home;

import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.view.*;

// Paint the full window once. Its children occupy only the unobstructed area.
final class WindowEdges {
 static void attach(Window window,View root,int margin){
  if(Build.VERSION.SDK_INT>=28){
   WindowManager.LayoutParams params=window.getAttributes();
   params.layoutInDisplayCutoutMode=Build.VERSION.SDK_INT>=30?
    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS:
    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
   window.setAttributes(params);
   window.setNavigationBarDividerColor(Color.TRANSPARENT);
  }
  if(Build.VERSION.SDK_INT>=29){
   window.setStatusBarContrastEnforced(false);
   window.setNavigationBarContrastEnforced(false);
  }
  window.setStatusBarColor(Color.TRANSPARENT);
  window.setNavigationBarColor(Color.TRANSPARENT);
  if(Build.VERSION.SDK_INT>=30)window.setDecorFitsSystemWindows(false);
  else window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|
    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  root.setOnApplyWindowInsetsListener((v,i)->{
   int l,t,r,b;
   if(Build.VERSION.SDK_INT>=30){
    android.graphics.Insets safe=i.getInsets(WindowInsets.Type.systemBars()|
      WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    l=safe.left;t=safe.top;r=safe.right;b=safe.bottom;
   }else{
    l=i.getSystemWindowInsetLeft();t=i.getSystemWindowInsetTop();
    r=i.getSystemWindowInsetRight();b=i.getSystemWindowInsetBottom();
    if(Build.VERSION.SDK_INT>=28&&i.getDisplayCutout()!=null){
     DisplayCutout c=i.getDisplayCutout();
     l=Math.max(l,c.getSafeInsetLeft());t=Math.max(t,c.getSafeInsetTop());
     r=Math.max(r,c.getSafeInsetRight());b=Math.max(b,c.getSafeInsetBottom());
    }
   }
   v.setPadding(l+margin,t,r+margin,b);
   return i;
  });
  root.requestApplyInsets();
 }
 static void paint(Window window,View root,SurfaceColors colors){
  if(colors.aero)root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
   new int[]{colors.top(),0xffc3f7ff,0xff54c3f6,0xff9aeafa,colors.bottom()}));
  else root.setBackgroundColor(colors.bg);
  boolean status=SurfaceColors.darkIcons(colors.top()),nav=SurfaceColors.darkIcons(colors.bottom());
  if(Build.VERSION.SDK_INT>=30){
   WindowInsetsController controller=window.getInsetsController();
   if(controller!=null){
    int top=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
    int bottom=WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
    controller.setSystemBarsAppearance((status?top:0)|(nav?bottom:0),top|bottom);
   }
  }else{
   View decor=window.getDecorView();
   int top=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR,bottom=View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
   decor.setSystemUiVisibility((decor.getSystemUiVisibility()&~(top|bottom))|(status?top:0)|(nav?bottom:0));
  }
 }
}
