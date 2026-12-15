package app.krnl.home;

import android.app.*;
import android.app.usage.*;
import android.content.*;
import android.content.pm.*;
import android.os.*;
import android.os.Process;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.json.*;

final class DevicePanels {
 private final Home home;
 private volatile boolean active;
 private volatile int generation;
 DevicePanels(Home home){this.home=home;}
 void foreground(boolean on){
  active=on;
  generation++;
  if(!on)home.js("window.clearDaily?.()");
 }
 private boolean allowed(){
  try{
   UserManager u=home.getSystemService(UserManager.class);
   return active&&u.isSystemUser()&&!u.isManagedProfile()&&u.isUserUnlocked()
    &&home.getSystemService(PowerManager.class).isInteractive()
    &&!home.getSystemService(KeyguardManager.class).isDeviceLocked()
    &&!home.getSystemService(KeyguardManager.class).isKeyguardLocked()
    &&home.getSystemService(AppOpsManager.class).checkOpNoThrow(
     AppOpsManager.OPSTR_GET_USAGE_STATS,Process.myUid(),home.getPackageName())==AppOpsManager.MODE_ALLOWED;
  }catch(Exception ignored){return false;}
 }
 @JavascriptInterface public String grants(){
  JSONObject o=new JSONObject();
  try{
   NotificationManager n=home.getSystemService(NotificationManager.class);
   o.put("usage",allowed());
   o.put("Calendar",home.checkSelfPermission("android.permission.READ_CALENDAR")==0);
   o.put("Contacts",home.checkSelfPermission("android.permission.READ_CONTACTS")==0);
   o.put("Post notifications",n.areNotificationsEnabled());
   o.put("Change settings",Settings.System.canWrite(home));
   o.put("Do Not Disturb",n.isNotificationPolicyAccessGranted());
   if(Build.VERSION.SDK_INT>=27)o.put("Read notifications",n.isNotificationListenerAccessGranted(new ComponentName(home,MediaNotices.class)));
  }catch(Exception ignored){}
  return o.toString();
 }
 @JavascriptInterface public void settings(){
  home.runOnUiThread(()->{
   try{if(active)home.startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));}
   catch(Exception e){home.js("notice('Usage settings unavailable')");}
  });
 }
 @JavascriptInterface public void today(int ticket,String packages){
  home.runOnUiThread(()->{
   if(!active||home.isDestroyed())return;
   int id=++generation;
   Map<String,ComponentName> snapshot=home.searchApps();
   home.pool.execute(()->{
    JSONObject result=null;
    try{
     if(id==generation&&allowed())result=read(snapshot,new JSONArray(packages),id);
    }catch(Exception ignored){}
    JSONObject totals=result;
    home.runOnUiThread(()->{
     if(id==generation&&active&&!home.isDestroyed())
      home.js("window.receiveDaily?.("+ticket+","+(allowed()?totals:null)+")");
    });
   });
  });
 }
 private JSONObject read(Map<String,ComponentName> apps,JSONArray list,int id)throws Exception{
  Set<String> launchable=new HashSet<>(),verified=new HashSet<>();
  for(ComponentName c:apps.values())launchable.add(c.getPackageName());
  PackageManager pm=home.getPackageManager();
  for(int i=0;i<list.length();i++){
   if(id!=generation)return null;
   String pkg=list.getString(i);
   if(!launchable.contains(pkg))continue;
   try{
    int uid=pm.getApplicationInfo(pkg,0).uid;
    String[] names=pm.getPackagesForUid(uid);
    if(Process.myUserHandle().equals(UserHandle.getUserHandleForUid(uid))
      &&names!=null&&names.length==1&&pkg.equals(names[0]))verified.add(pkg);
   }catch(PackageManager.NameNotFoundException ignored){}
  }
  if(!allowed())return null;
  long now=System.currentTimeMillis();
  long midnight=LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli();
  UsageDay day=new UsageDay(midnight,now,verified);
  UsageEvents events=home.getSystemService(UsageStatsManager.class).queryEvents(midnight-3600000L,now);
  if(events==null)return null;
  UsageEvents.Event e=new UsageEvents.Event();
  while(id==generation&&events.getNextEvent(e)){
   long at=e.getTimeStamp();
   switch(e.getEventType()){
    case UsageEvents.Event.MOVE_TO_FOREGROUND:day.resume(e.getPackageName(),at);break;
    case UsageEvents.Event.MOVE_TO_BACKGROUND:day.pause(e.getPackageName(),at);break;
    case UsageEvents.Event.SCREEN_NON_INTERACTIVE:day.screen(false,at);break;
    case UsageEvents.Event.SCREEN_INTERACTIVE:day.screen(true,at);break;
    case UsageEvents.Event.KEYGUARD_SHOWN:day.keyguard(true,at);break;
    case UsageEvents.Event.KEYGUARD_HIDDEN:day.keyguard(false,at);break;
    case UsageEvents.Event.DEVICE_SHUTDOWN:day.close(at);break;
   }
  }
  // Only count completed intervals. Missing background events must not fill the day.
  return new JSONObject(day.results());
 }
}
