package app.krnl.home;

import android.app.NotificationManager;
import android.content.*;
import android.media.AudioManager;
import android.net.Uri;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

// Fixed action set. Checks may run during preview, writes only after Run.
public final class MacroControls {
 private final Home home;
 private volatile boolean active;
 MacroControls(Home home){this.home=home;}
 void foreground(boolean value){active=value;}
 @JavascriptInterface public String control(String kind,int value,boolean apply){
  if(!active)return "Return to KRNL";
  try{
   if("dnd".equals(kind)&&(value==0||value==1)){
    NotificationManager nm=home.getSystemService(NotificationManager.class);
    if(!nm.isNotificationPolicyAccessGranted())return "Allow Do Not Disturb access";
    if(apply)nm.setInterruptionFilter(value==1?NotificationManager.INTERRUPTION_FILTER_PRIORITY:NotificationManager.INTERRUPTION_FILTER_ALL);
    return "";
   }
   if("brightness".equals(kind)&&value>=1&&value<=100){
    if(!Settings.System.canWrite(home))return "Allow system settings changes";
    ContentResolver cr=home.getContentResolver();
    if(Settings.System.getInt(cr,Settings.System.SCREEN_BRIGHTNESS_MODE,0)==Settings.System.SCREEN_BRIGHTNESS_MODE_AUTOMATIC)
     return "Turn off adaptive brightness";
    if(apply&&!Settings.System.putInt(cr,Settings.System.SCREEN_BRIGHTNESS,Math.round(255f*value/100)))return "Brightness change declined";
    return "";
   }
   if("volume".equals(kind)&&value>=0&&value<=100){
    AudioManager audio=home.getSystemService(AudioManager.class);
    if(audio.isVolumeFixed())return "Media volume is fixed";
    int stream=AudioManager.STREAM_MUSIC;
    if(apply)audio.setStreamVolume(stream,Math.round(audio.getStreamMaxVolume(stream)*value/100f),0);
    return "";
   }
   return "Invalid control";
  }catch(RuntimeException e){return "Android declined this control";}
 }
 @JavascriptInterface public void access(String kind){
  home.runOnUiThread(()->{
   if(!active)return;
   try{
    if("dnd".equals(kind))home.startActivity(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS));
    else if("brightness".equals(kind))home.startActivity(Settings.System.canWrite(home)?
      new Intent(Settings.ACTION_DISPLAY_SETTINGS):
      new Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS,Uri.parse("package:"+home.getPackageName())));
   }catch(RuntimeException e){home.js("notice('Settings unavailable')");}
  });
 }
 @JavascriptInterface public void launch(String id,int serial){
  home.runOnUiThread(()->{
   ComponentName target=home.searchApps().get(id);
   boolean ok=false;
   if(active&&target!=null){
    try{home.startActivity(Intent.makeMainActivity(target));ok=true;}
    catch(RuntimeException ignored){}
   }
   home.js("window.macroLaunched?.("+serial+","+ok+")");
  });
 }
}
