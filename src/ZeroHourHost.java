package app.krnl.home;

import android.app.Activity;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.Toast;
import java.util.*;

/** Android owns the bindings. Zero Hour supplies all displayed times and tap actions. */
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
  host=new AppWidgetHost(home,1401);
  manager=AppWidgetManager.getInstance(home);
  strip=new LinearLayout(home);
  strip.setVisibility(View.GONE);
  strip.setPadding(dp(8),0,dp(8),0);
  if(saved!=null){
   pending=saved.getInt("bindingId");
   requested=saved.getString("bindingType");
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
 void display(boolean show){
  visible=show;
  strip.setVisibility(visible&&!active.isEmpty()?View.VISIBLE:View.GONE);
 }
 void report(){
  home.js("window.zeroState?.("+providers.containsKey("clock")+","+providers.containsKey("alarm")+","+
    active.containsKey("clock")+","+active.containsKey("alarm")+")");
 }
 private void unavailable(){
  active.clear();providers.clear();strip.removeAllViews();display(visible);report();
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
    // This dedicated host owns only the two ZeroHour widgets. Never reuse a stale ID.
    if(type==null||!providers.containsKey(type)||next.containsKey(type)){
     host.deleteAppWidgetId(id);continue;
    }
    next.put(type,id);
   }
   if(!next.equals(active)){
    strip.removeAllViews();active.clear();
    for(String type:new String[]{"clock","alarm"}){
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
     strip.addView(widget,new LinearLayout.LayoutParams(0,dp(80),1));
     active.put(type,id);
    }
   }
   display(visible);report();
  }catch(RuntimeException e){unavailable();}
 }
 void toggle(String type){
  if(pending!=0)return;
  sync();
  if(!providers.containsKey(type)){message("Install ZeroHour 2.1 or newer, then enable the widget again");return;}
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
