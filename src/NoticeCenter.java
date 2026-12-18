package app.krnl.home;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.os.*;
import android.service.notification.StatusBarNotification;
import android.webkit.JavascriptInterface;
import org.json.*;
import java.util.*;

/** Foreground snapshots only. Native keys and PendingIntents never enter the WebView. */
public final class NoticeCenter {
 private final Home home;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final ComponentName component;
 private final Runnable update=this::refresh;
 private final Set<String> included=new HashSet<>();
 private final List<Target> targets=new ArrayList<>();
 private int revision,config;
 private boolean visible,enabled,details,previews,screenOff;
 private final BroadcastReceiver lock=new BroadcastReceiver(){
  @Override public void onReceive(Context c,Intent intent){
   screenOff=Intent.ACTION_SCREEN_OFF.equals(intent.getAction());
   if(screenOff)clear("locked");else changed();
  }
 };
 NoticeCenter(Home h){
  home=h;
  component=new ComponentName(home,MediaNotices.class);
  IntentFilter f=new IntentFilter(Intent.ACTION_SCREEN_OFF);
  f.addAction(Intent.ACTION_SCREEN_ON);f.addAction(Intent.ACTION_USER_PRESENT);
  if(Build.VERSION.SDK_INT>=33)home.registerReceiver(lock,f,Context.RECEIVER_NOT_EXPORTED);
  else home.registerReceiver(lock,f);
 }
 void resume(){
  visible=true;
  screenOff=false;
  observe();
 }
 void pause(){
  visible=false;
  if(MediaNotices.center==this)MediaNotices.center=null;
  clear("locked");
 }
 void destroy(){pause();home.unregisterReceiver(lock);}
 private void observe(){
  if(visible&&enabled){MediaNotices.center=this;changed();}
  else if(MediaNotices.center==this)MediaNotices.center=null;
 }
 @JavascriptInterface public void configure(int version,boolean on,boolean center,boolean text,String packages){
  home.runOnUiThread(()->{
   if(home.isDestroyed())return;
   config=version;enabled=false;details=false;previews=false;included.clear();
   handler.removeCallbacks(update);targets.clear();revision++;
   if(on)try{
    JSONArray allowed=new JSONArray(packages);
    for(int i=0;i<allowed.length();i++)included.add(allowed.getString(i));
    enabled=true;details=center;previews=center&&text;
   }catch(JSONException|RuntimeException e){included.clear();}
   observe();
   if(!enabled)clear("off");
  });
 }
 void changed(){
  if(!enabled||!visible||screenOff)return;
  handler.removeCallbacks(update);handler.post(update);
 }
 void disconnected(){clear("access");}
 private void clear(String mode){
  handler.removeCallbacks(update);targets.clear();revision++;
  deliver(mode,new JSONArray());
 }
 private void deliver(String mode,JSONArray rows){
  if(home.isDestroyed())return;
  home.js("window.receiveNotices?.("+config+","+revision+",'"+mode+"',JSON.parse("+JSONObject.quote(rows.toString())+"))");
 }
 private String status(){
  if(!enabled)return "off";
  if(Build.VERSION.SDK_INT<29)return "unsupported";
  UserManager users=home.getSystemService(UserManager.class);
  boolean owner=users.isSystemUser()&&!users.isManagedProfile();
  if(!owner)return "unsupported";
  KeyguardManager keys=home.getSystemService(KeyguardManager.class);
  boolean unlocked=!screenOff&&users.isUserUnlocked()&&!keys.isDeviceLocked()&&!keys.isKeyguardLocked()
    &&home.getSystemService(PowerManager.class).isInteractive();
  if(!visible||!unlocked)return "locked";
  boolean granted=home.getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(component);
  if(NoticePolicy.allowed(enabled,owner,visible,unlocked,granted,MediaNotices.connected!=null))return "ready";
  return granted?"waiting":"access";
 }
 private static final class Target {
  final String key,pkg;
  final long time;
  final int uid;
  final boolean clearable;
  Target(StatusBarNotification n){
   clearable=dismissible(n);
   key=n.getKey();pkg=n.getPackageName();time=n.getPostTime();uid=n.getUid();
  }
  boolean matches(StatusBarNotification n){
   return key.equals(n.getKey())&&pkg.equals(n.getPackageName())&&time==n.getPostTime()&&uid==n.getUid();
  }
 }
 private Set<String> visiblePackages(){
  Set<String> packages=new HashSet<>();
  for(ComponentName app:home.searchApps().values())if(included.contains(app.getPackageName()))packages.add(app.getPackageName());
  return packages;
 }
 static boolean eligible(StatusBarNotification n,Set<String> apps,PackageManager pm){
  if(n==null||n.getKey()==null||n.getUid()<0||!apps.contains(n.getPackageName()))return false;
  UserHandle me=android.os.Process.myUserHandle();
  if(!me.equals(n.getUser())||!me.equals(UserHandle.getUserHandleForUid(n.getUid())))return false;
  try{
   String pkg=n.getPackageName();
   if(!NoticePolicy.origin(me,n.getUser(),UserHandle.getUserHandleForUid(n.getUid()),n.getUid(),
     pm.getApplicationInfo(pkg,0).uid,pkg,n.getOpPkg(),pm.getPackagesForUid(n.getUid()),true))return false;
   Notification item=n.getNotification();
   if(item==null||(item.flags&Notification.FLAG_GROUP_SUMMARY)!=0||
     (item.visibility!=Notification.VISIBILITY_PUBLIC&&item.visibility!=Notification.VISIBILITY_PRIVATE))return false;
   PendingIntent pi=item.contentIntent;
   return pi==null||NoticePolicy.creator(me,pi.getCreatorUserHandle(),n.getUid(),pi.getCreatorUid(),pkg,pi.getCreatorPackage());
  }catch(PackageManager.NameNotFoundException|RuntimeException ignored){return false;}
 }
 static boolean openable(Notification item){
  return Build.VERSION.SDK_INT>=31&&item.contentIntent!=null&&item.contentIntent.isActivity();
 }
 static boolean dismissible(StatusBarNotification n){
  return n.isClearable()&&(n.getNotification().flags&(Notification.FLAG_ONGOING_EVENT|Notification.FLAG_FOREGROUND_SERVICE|Notification.FLAG_NO_CLEAR))==0;
 }
 private static String text(Notification item,String key,int limit){
  CharSequence value=item.extras==null?null:item.extras.getCharSequence(key);
  return value==null?"":value.subSequence(0,Math.min(value.length(),limit)).toString().trim();
 }
 static JSONObject row(StatusBarNotification n,boolean details,boolean previews,int slot)throws JSONException{
  JSONObject out=new JSONObject().put("pkg",n.getPackageName());
  if(!details)return out;
  Notification item=n.getNotification();
  out.put("id",slot).put("time",n.getPostTime()).put("open",openable(item)).put("dismiss",dismissible(n));
  if(NoticePolicy.preview(details,previews,item.visibility==Notification.VISIBILITY_PUBLIC)){
   String body=text(item,Notification.EXTRA_BIG_TEXT,500);
   out.put("title",text(item,Notification.EXTRA_TITLE,120))
      .put("body",body.isEmpty()?text(item,Notification.EXTRA_TEXT,500):body);
  }
  return out;
 }
 private void refresh(){
  try{
   String mode=status();
   if(!"ready".equals(mode)){clear(mode);return;}
   StatusBarNotification[] pending=MediaNotices.connected.getActiveNotifications();
   if(pending==null){clear("waiting");return;}
   Set<String> apps=visiblePackages();
   targets.clear();revision++;
   JSONArray rows=new JSONArray();
   List<StatusBarNotification> sorted=new ArrayList<>();
   for(StatusBarNotification n:pending)if(n!=null)sorted.add(n);
   sorted.sort((a,b)->Long.compare(b.getPostTime(),a.getPostTime()));
   for(StatusBarNotification n:sorted){
    if(!eligible(n,apps,home.getPackageManager()))continue;
    try{
     rows.put(row(n,details,previews,targets.size()));
     if(details)targets.add(new Target(n));
    }catch(JSONException|RuntimeException ignored){}
   }
   mode=status();
   if("ready".equals(mode))deliver(mode,rows);else clear(mode);
  }catch(RuntimeException e){clear("access");}
 }
 // Only cancel eligible keys from the reviewed snapshot, never an entire Android package.
 @JavascriptInterface public void dismissGroup(int version,int slot){
  home.runOnUiThread(()->{
   if(!details||version!=revision||slot<0||slot>=targets.size())return;
   try{
    String mode=status();
    if(!"ready".equals(mode)){clear(mode);return;}
    String pkg=targets.get(slot).pkg;
    MediaNotices service=MediaNotices.connected;
    Map<String,Target> reviewed=new HashMap<>();
    for(Target t:targets)if(t.clearable&&pkg.equals(t.pkg))reviewed.put(t.key,t);
    if(reviewed.isEmpty())return;
    StatusBarNotification[] live=service.getActiveNotifications(reviewed.keySet().toArray(new String[0]));
    Set<String> apps=visiblePackages();
    List<String> keys=new ArrayList<>();
    if(live!=null)for(StatusBarNotification n:live){
     if(!eligible(n,apps,home.getPackageManager()))continue;
     Target t=reviewed.get(n.getKey());
     if(t!=null&&NoticePolicy.sameBatch(pkg,n.getPackageName(),t.clearable,dismissible(n),t.matches(n)))keys.add(t.key);
    }
    mode=status();
    if(!"ready".equals(mode)){clear(mode);return;}
    if(!keys.isEmpty())service.cancelNotifications(keys.toArray(new String[0]));
    changed();
   }catch(RuntimeException denied){clear("access");}
  });
 }
 @JavascriptInterface public void act(int version,int slot,boolean dismiss){
  home.runOnUiThread(()->{
   if(!details||version!=revision||slot<0||slot>=targets.size())return;
   try{
    String mode=status();
    if(!"ready".equals(mode)){clear(mode);return;}
    Target target=targets.get(slot);
    MediaNotices service=MediaNotices.connected;
    StatusBarNotification[] live=service.getActiveNotifications(new String[]{target.key});
    if(live!=null&&live.length==1&&live[0]!=null&&target.matches(live[0])&&
       eligible(live[0],visiblePackages(),home.getPackageManager())){
     StatusBarNotification n=live[0];
     if(dismiss&&dismissible(n)){service.cancelNotification(target.key);changed();return;}
     if(!dismiss&&openable(n.getNotification())){n.getNotification().contentIntent.send();return;}
    }
   }catch(PendingIntent.CanceledException|RuntimeException ignored){}
   home.js("window.notice?.('Notification no longer available')");changed();
  });
 }
}
