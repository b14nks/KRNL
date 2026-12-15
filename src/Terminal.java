package app.krnl.home;

import android.content.*;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.provider.*;
import android.webkit.JavascriptInterface;

public final class Terminal {
 private final Home home;
 Terminal(Home home){this.home=home;}
 private void notifyUser(String text){home.js("window.notice?.("+org.json.JSONObject.quote(text)+")");}
 private Intent clockIntent(boolean timer){
  return new Intent(timer?AlarmClock.ACTION_SET_TIMER:AlarmClock.ACTION_SET_ALARM);
 }
 @JavascriptInterface public boolean zeroHandles(boolean timer){
  return clockIntent(timer).setPackage(ZeroTarget.PACKAGE).resolveActivity(home.getPackageManager())!=null;
 }
 @JavascriptInterface public void clock(boolean timer,int value,boolean zero){
  home.runOnUiThread(()->{
   try{
    if(timer?(value<1||value>86400):(value<0||value>=1440))return;
    Intent i=clockIntent(timer).putExtra(AlarmClock.EXTRA_SKIP_UI,false);
    if(timer)i.putExtra(AlarmClock.EXTRA_LENGTH,value);
    else i.putExtra(AlarmClock.EXTRA_HOUR,value/60).putExtra(AlarmClock.EXTRA_MINUTES,value%60);
    if(zero)i.setPackage(ZeroTarget.PACKAGE);
    home.startActivity(i);
   }catch(RuntimeException e){notifyUser("No compatible clock available");}
  });
 }
 @JavascriptInterface public void volume(int percent){
  if(percent<0||percent>100)return;
  try{
   AudioManager a=home.getSystemService(AudioManager.class);
   if(a.isVolumeFixed()){notifyUser("Volume is fixed on this device");return;}
   int stream=AudioManager.STREAM_MUSIC;
   a.setStreamVolume(stream,Math.round(a.getStreamMaxVolume(stream)*percent/100f),AudioManager.FLAG_SHOW_UI);
  }catch(RuntimeException e){notifyUser("Media volume unavailable");}
 }
 @JavascriptInterface public boolean canWrite(){return Settings.System.canWrite(home);}
 @JavascriptInterface public void brightness(int percent){
  home.runOnUiThread(()->{
   try{
    if(percent<1||percent>100)return;
    if(!canWrite()){
     home.startActivity(new Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS,Uri.parse("package:"+home.getPackageName())));
     return;
    }
    ContentResolver cr=home.getContentResolver();
    if(Settings.System.getInt(cr,Settings.System.SCREEN_BRIGHTNESS_MODE,0)==Settings.System.SCREEN_BRIGHTNESS_MODE_AUTOMATIC){
     notifyUser("Turn off adaptive brightness first");
     home.startActivity(new Intent(Settings.ACTION_DISPLAY_SETTINGS));return;
    }
    boolean ok=Settings.System.putInt(cr,Settings.System.SCREEN_BRIGHTNESS,Math.round(255f*percent/100));
    notifyUser(ok?"Brightness set to "+percent+"%":"Brightness change declined");
   }catch(RuntimeException e){notifyUser("Brightness control unavailable");}
  });
 }
 private static final String POST="android.permission.POST_NOTIFICATIONS";
 private long pendingTime;
 private String pendingText;
 @JavascriptInterface public void remind(long when,String text){
  home.runOnUiThread(()->{
   try{
    if(Build.VERSION.SDK_INT>=33&&home.checkSelfPermission(POST)!=0){
     pendingTime=when;pendingText=text;
     home.requestPermissions(new String[]{POST},43);return;
    }
    if(!Reminders.enabled(home)){
     notifyUser("Enable reminder notifications, then retry");
     home.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,home.getPackageName()));return;
    }
    Reminders.add(home,when,text);notifyUser("Reminder saved");
   }catch(Exception e){pendingText=null;notifyUser("Could not schedule reminder");}
  });
 }
 void permissionResult(){
  String text=pendingText;pendingText=null;
  if(text!=null&&home.checkSelfPermission(POST)==0)remind(pendingTime,text);
  else notifyUser("Reminder not saved. Check notification access.");
 }
 @JavascriptInterface public String reminders(){return Reminders.list(home);}
 @JavascriptInterface public void cancelReminder(String id){Reminders.cancel(home,id);}
}
