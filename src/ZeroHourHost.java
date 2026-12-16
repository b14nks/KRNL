package app.krnl.home;

import android.app.Activity;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.view.View;
import android.view.MotionEvent;
import android.widget.LinearLayout;
import android.widget.Toast;
import java.util.*;

/** Android owns the bindings. Zero Hour and ODMT supply content and tap actions. */
final class ZeroHourHost {
 static final int REQUEST=610;
 private final Home home;
 private final AppWidgetHost host;
 private final AppWidgetManager manager;
 final LinearLayout strip;
 private final Map<String,Integer> active=new LinkedHashMap<>();
 private final Map<String,ComponentName> providers=new LinkedHashMap<>();
 private boolean visible;
 private int pending;
 private String requested;

 ZeroHourHost(Home home,Bundle saved){
  this.home=home;
  host=new AppWidgetHost(home,1401){
   @Override protected AppWidgetHostView onCreateView(Context context,int id,AppWidgetProviderInfo info){
    return new ThemedWidget(context,info.provider.getPackageName());
   }
  };
  manager=AppWidgetManager.getInstance(home);
  strip=new LinearLayout(home);
  strip.setOrientation(LinearLayout.VERTICAL);
  strip.setVisibility(View.GONE);
  strip.setPadding(dp(8),0,dp(8),0);
  if(saved!=null){
   pending=saved.getInt("bindingId");
   requested=saved.getString("bindingType");
  }
 }
 private final List<ThemedWidget> bound=new ArrayList<>();
 private SurfaceColors colors=SurfaceColors.forTheme("Paper");
 void theme(SurfaceColors palette){
  colors=palette;
  strip.setBackgroundColor(android.graphics.Color.TRANSPARENT);
  for(ThemedWidget widget:bound)widget.style();
 }

 // Style the local RemoteViews instance only. Keep the provider's time, alarm
 // state, accessibility and PendingIntents intact. Unknown layouts stay native.
 private android.graphics.drawable.GradientDrawable glass(int... stops){
  android.graphics.drawable.GradientDrawable glass=new android.graphics.drawable.GradientDrawable(
   android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,stops);
  glass.setStroke(dp(1),0xffffffff);
  glass.setCornerRadius(dp(colors.radius));
  return glass;
 }
 private final class ThemedWidget extends AppWidgetHostView {
  private android.content.res.Resources resources;
  private android.graphics.drawable.GradientDrawable frame;
  private SurfaceColors applied;
  private final String pkg;
  ThemedWidget(Context context,String pkg){
   super(context);
   this.pkg=pkg;
   try{resources=context.getPackageManager().getResourcesForApplication(pkg);}
   catch(android.content.pm.PackageManager.NameNotFoundException|RuntimeException ignored){}
  }
  private float downX,downY;
  private boolean held;
  private final Runnable openEditor=()->{
   String type=typeOf(getAppWidgetInfo());
   if(type==null||!visible||!isShown()||!home.hasWindowFocus()||
       !Integer.valueOf(getAppWidgetId()).equals(active.get(type)))return;
   held=true;
   long now=android.os.SystemClock.uptimeMillis();
   MotionEvent cancel=MotionEvent.obtain(now,now,MotionEvent.ACTION_CANCEL,downX,downY,0);
   try{super.dispatchTouchEvent(cancel);}finally{cancel.recycle();}
   home.js("window.editHostedWidget?.("+org.json.JSONObject.quote(type)+")");
  };
  @Override public boolean dispatchTouchEvent(MotionEvent event){
   if(!preview.isEmpty())return true;
   int action=event.getActionMasked();
   if(action==MotionEvent.ACTION_DOWN){
    removeCallbacks(openEditor);
    held=false;downX=event.getX();downY=event.getY();
    postDelayed(openEditor,600);
   }else if(action!=MotionEvent.ACTION_MOVE||event.getPointerCount()!=1||
     Math.hypot(event.getX()-downX,event.getY()-downY)>android.view.ViewConfiguration.get(getContext()).getScaledTouchSlop()){
    removeCallbacks(openEditor);
   }
   if(held)return true;
   return super.dispatchTouchEvent(event)||action==MotionEvent.ACTION_DOWN;
  }
  @Override protected void onDetachedFromWindow(){
   removeCallbacks(openEditor);
   super.onDetachedFromWindow();
  }
  private View part(String name){
   int id=resources.getIdentifier(name,"id",pkg);
   return id==0?null:findViewById(id);
  }
  private void textColor(String name,int color){
   View v=part(name);
   if(v instanceof android.widget.TextView){
    android.widget.TextView text=(android.widget.TextView)v;
    if(text.getCurrentTextColor()!=color)text.setTextColor(color);
   }
  }
  void style(){
   if(resources==null||getChildCount()==0)return;
   try{
    String type=typeOf(getAppWidgetInfo());
    if(type==null)return;
    boolean clock="clock".equals(type);
    boolean trip="odmt".equals(type);
    View root=part(trip?"trip_root":clock?"widget_root":"alarm_root");
    if(root==null)return;
    if(frame==null||applied!=colors||root.getBackground()!=frame){
     if(colors.aero)frame=glass(0xfaffffff,0xebeffdff,0xdfcbf1ff,0xf0eefffc);
     else{
      frame=new android.graphics.drawable.GradientDrawable();
      frame.setColor(colors.bg);
      frame.setCornerRadius(dp(colors.radius));
     }
     root.setBackground(frame);
    }
    if(trip){
     textColor("trip_title",colors.secondary);
     textColor("trip_miles",colors.fg);
     View action=part("trip_action");
     if(action instanceof android.widget.TextView){
      CharSequence label=((android.widget.TextView)action).getText();
      android.graphics.drawable.GradientDrawable button;
      if(colors.aero){
       if("Stop trip".contentEquals(label))button=glass(0xffc54128,0xffae260d,0xff921d0d,0xffaf310e);
       else if("Start trip".contentEquals(label))button=glass(0xff397b16,0xff246607,0xff145407,0xff32750c);
       else button=glass(0xff1674ac,0xff00518d,0xff004879,0xff006fa3);
      }else{
       button=new android.graphics.drawable.GradientDrawable();
       button.setColor(colors.accent);
       button.setCornerRadius(dp(colors.radius));
      }
      textColor("trip_action",colors.aero?0xffffffff:colors.bg);
      action.setBackground(button);
     }
    }else if(clock){
     View stripe=part("widget_stripe");
     if(stripe!=null)stripe.setBackgroundColor(colors.accent);
     textColor("widget_time",colors.fg);
    }else{
     textColor("next_time",colors.fg);
     textColor("state",colors.secondary);
     View field=part("field");
     if(field instanceof android.widget.ImageView){
      android.widget.ImageView image=(android.widget.ImageView)field;
      android.content.res.ColorStateList tint=android.content.res.ColorStateList.valueOf(colors.accent);
      if(!tint.equals(image.getImageTintList()))image.setImageTintList(tint);
     }
    }
    applied=colors;
   }catch(RuntimeException ignored){/* Provider layout changed. Leave its native rendering. */}
  }
  @Override public void updateAppWidget(android.widget.RemoteViews views){
   super.updateAppWidget(views);
   style();
  }
  @Override protected void onLayout(boolean changed,int l,int t,int r,int b){
   super.onLayout(changed,l,t,r,b);
   if(applied!=colors||frame==null||getChildCount()>0&&getChildAt(0).getBackground()!=frame)style();
  }
 }
 private int dp(int n){return Math.round(n*home.getResources().getDisplayMetrics().density);}
 private void message(String text){Toast.makeText(home,text,Toast.LENGTH_SHORT).show();}
 private String typeOf(AppWidgetProviderInfo info){
  if(info==null||info.provider==null)return null;
  return ZeroTarget.type(info.provider.getPackageName(),info.provider.getClassName(),
    android.os.Process.myUserHandle().equals(info.getProfile()));
 }
 void save(Bundle out){out.putInt("bindingId",pending);out.putString("bindingType",requested);}
 void start(){
  try{host.startListening();sync();}catch(RuntimeException e){unavailable();}
 }
 void stop(){try{host.stopListening();}catch(RuntimeException ignored){}}
 // Only reflow existing, verified host views. No provider data crosses into the WebView.
 private int layout;
 private String preview="";
 void configure(int options,String type){
  if(options<0||options>31)return;
  String next=active.containsKey(type)?type:"";
  if(layout!=options||!preview.equals(next)){
   layout=options;preview=next;arrangeStrip();
  }
  display(visible);
 }
 private void arrangeStrip(){
  strip.removeAllViews();
  LinearLayout clocks=new LinearLayout(home);
  for(ThemedWidget v:bound){
   if(v.getParent() instanceof android.view.ViewGroup)
    ((android.view.ViewGroup)v.getParent()).removeView(v);
   String key=typeOf(v.getAppWidgetInfo());
   if(key==null||!Integer.valueOf(v.getAppWidgetId()).equals(active.get(key)))continue;
   if(!preview.isEmpty()&&!preview.equals(key))continue;
   v.setImportantForAccessibility(preview.isEmpty()?View.IMPORTANT_FOR_ACCESSIBILITY_AUTO:View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
   if("odmt".equals(key)){
    strip.addView(v,new LinearLayout.LayoutParams(-1,dp((layout&4)==0?76:104)));
   }else{
    int bit="clock".equals(key)?1:2;
    int at=(layout&8)!=0&&bit==2?0:clocks.getChildCount();
    clocks.addView(v,at,new LinearLayout.LayoutParams(0,dp((layout&bit)==0?80:104),1));
   }
  }
  if(clocks.getChildCount()>0)strip.addView(clocks,(layout&16)==0?0:strip.getChildCount(),new LinearLayout.LayoutParams(-1,-2));
 }
 void display(boolean show){
  visible=show;
  strip.setVisibility((visible||!preview.isEmpty())&&!active.isEmpty()?View.VISIBLE:View.GONE);
 }
 void report(){
  home.js("window.zeroState?.("+providers.containsKey("clock")+","+providers.containsKey("alarm")+","+
    active.containsKey("clock")+","+active.containsKey("alarm")+","+providers.containsKey("odmt")+","+active.containsKey("odmt")+")");
 }
 private void unavailable(){
  preview="";active.clear();providers.clear();bound.clear();strip.removeAllViews();display(visible);report();
 }
 void sync(){
  try{
   providers.clear();
   for(AppWidgetProviderInfo info:manager.getInstalledProviders()){
    String type=typeOf(info);
    if(type!=null)providers.put(type,info.provider);
   }
   Map<String,Integer> next=new LinkedHashMap<>();
   for(int id:host.getAppWidgetIds()){
    if(id==pending)continue;
    AppWidgetProviderInfo info=manager.getAppWidgetInfo(id);
    String type=typeOf(info);
    // This dedicated host accepts only known providers in this profile. Never reuse a stale ID.
    if(type==null||!providers.containsKey(type)||next.containsKey(type)){
     host.deleteAppWidgetId(id);continue;
    }
    next.put(type,id);
   }
   if(!next.equals(active)){
    bound.clear();strip.removeAllViews();active.clear();

    for(String type:new String[]{"clock","alarm","odmt"}){
     Integer id=next.get(type);
     if(id==null)continue;
     AppWidgetProviderInfo info=manager.getAppWidgetInfo(id);
     if(!type.equals(typeOf(info)))continue;
     AppWidgetHostView widget=host.createView(home,id,info);
     widget.setPadding(dp(3),dp(4),dp(3),dp(4));
     widget.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{
      if(r-l==or-ol&&b-t==ob-ot)return;
      float density=v.getResources().getDisplayMetrics().density;
      int w=Math.round((r-l)/density),h=Math.round((b-t)/density);
      if(w>0&&h>0)widget.updateAppWidgetSize(null,w,h,w,h);
     });
     bound.add((ThemedWidget)widget);
     active.put(type,id);
    }
    if(!active.containsKey(preview))preview="";
    arrangeStrip();
   }
   display(visible);report();
  }catch(RuntimeException e){unavailable();}
 }
 void toggle(String type){
  if(pending!=0)return;
  sync();
  if(!providers.containsKey(type)){message("odmt".equals(type)?"Install ODMT 1.3 or newer, then enable the widget again":"Install ZeroHour 2.1 or newer, then enable the widget again");return;}
  try{
   if(active.containsKey(type)){
    host.deleteAppWidgetId(active.get(type));sync();return;
   }
   requested=type;
   pending=host.allocateAppWidgetId();
   ComponentName provider=providers.get(type);
   if(manager.bindAppWidgetIdIfAllowed(pending,provider)){finish(true);return;}
   Intent intent=new Intent(AppWidgetManager.ACTION_APPWIDGET_BIND)
     .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,pending)
     .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER,provider);
   home.startActivityForResult(intent,REQUEST);
  }catch(RuntimeException e){finish(false);}
 }
 void finish(boolean accepted){
  int id=pending;
  if(id==0)return;
  pending=0;
  try{
   AppWidgetProviderInfo info=manager.getAppWidgetInfo(id);
   if(!accepted||requested==null||!requested.equals(typeOf(info))){
    host.deleteAppWidgetId(id);message("Widget was not added");
   }
  }catch(RuntimeException e){message("Widget unavailable");}
  requested=null;
  sync();
 }
}
