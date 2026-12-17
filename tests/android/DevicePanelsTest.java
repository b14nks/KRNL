package app.krnl.home;

import android.app.*;
import android.content.Intent;
import android.provider.Settings;
import android.os.*;
import org.json.JSONObject;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class DevicePanelsTest {
 @Test public void settingsRoutesDoNotResumeAnUnrelatedTask(){
  try(org.robolectric.android.controller.ActivityController<Home> controller=Robolectric.buildActivity(Home.class).create()){
   Home launcher=controller.get();
   Home.Bridge bridge=launcher.new Bridge();
   String[][] routes={{"permissions",Settings.ACTION_APPLICATION_DETAILS_SETTINGS},
    {"display",Settings.ACTION_DISPLAY_SETTINGS},{"bluetooth",Settings.ACTION_BLUETOOTH_SETTINGS},
    {"dnd","android.settings.ZEN_MODE_SETTINGS"},{"wifi",Settings.Panel.ACTION_WIFI},
    {"volume",Settings.Panel.ACTION_VOLUME},{"system",Settings.ACTION_SETTINGS}};
   int taskFlags=Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED;
   for(String[] route:routes){
    bridge.open(route[0]);
    Intent intent=Shadows.shadowOf(launcher).getNextStartedActivity();
    assertEquals(route[1],intent.getAction());
    assertEquals(route[0],0,intent.getFlags()&taskFlags);
   }
   bridge.open("zeroApp");
   assertEquals(taskFlags,Shadows.shadowOf(launcher).getNextStartedActivity().getFlags()&taskFlags);
  }
 }
 @Test public void launcherEdges(){
  try(org.robolectric.android.controller.ActivityController<Home> controller=Robolectric.buildActivity(Home.class).create()){
   Home launcher=controller.get();
   android.view.View frame=(android.view.View)launcher.view.getParent();
   android.view.WindowInsets insets=new android.view.WindowInsets.Builder()
    .setInsets(android.view.WindowInsets.Type.systemBars(),android.graphics.Insets.of(0,26,0,45))
    .setInsets(android.view.WindowInsets.Type.displayCutout(),android.graphics.Insets.of(60,0,0,0))
    .setInsets(android.view.WindowInsets.Type.ime(),android.graphics.Insets.of(0,0,0,175)).build();
   frame.dispatchApplyWindowInsets(insets);
   assertEquals(60,frame.getPaddingLeft());assertEquals(26,frame.getPaddingTop());
   assertEquals(175,frame.getPaddingBottom());
   frame.dispatchApplyWindowInsets(new android.view.WindowInsets.Builder(insets)
     .setInsets(android.view.WindowInsets.Type.ime(),android.graphics.Insets.NONE).build());
   assertEquals(45,frame.getPaddingBottom());
   launcher.new Bridge().theme("Frutiger Aero");
   assertTrue(frame.getBackground() instanceof android.graphics.drawable.GradientDrawable);
   launcher.new Bridge().theme("Frutiger Aero|#000000|#ffffff|#ffffff|#ffffff");
   assertEquals(0xff000000,((android.graphics.drawable.ColorDrawable)frame.getBackground()).getColor());
  }
 }
 public static class TestHome extends Home {
  String last="";
  @Override void js(String code){last=code;}
 }
 TestHome home;
 boolean usage()throws Exception{return new JSONObject(home.panels.grants()).getBoolean("usage");}
 void access(int mode){
  Shadows.shadowOf(home.getSystemService(AppOpsManager.class)).setMode(
   AppOpsManager.OPSTR_GET_USAGE_STATS,android.os.Process.myUid(),home.getPackageName(),mode);
 }
 @Test public void alarmRequiresCurrentZeroHourIdentity(){
  int uid=android.os.Process.myUid();
  UserHandle me=android.os.Process.myUserHandle();
  assertTrue(Home.verifiedAlarm(ZeroTarget.PACKAGE,uid,me,uid));
  assertFalse(Home.verifiedAlarm("app.pulseclock.android",uid,me,uid));
  assertFalse(Home.verifiedAlarm(ZeroTarget.PACKAGE,uid,me,uid+1));
  assertFalse(Home.verifiedAlarm(ZeroTarget.PACKAGE,uid,null,uid));
  assertFalse(Home.verifiedAlarm(ZeroTarget.PACKAGE,uid+100000,me,uid+100000));
 }
 @Test public void onlyProtectedSameUserReceiver(){
  android.content.pm.ActivityInfo r=new android.content.pm.ActivityInfo();
  r.packageName=ZeroTarget.PACKAGE;r.name=r.packageName+".KrnlThemeReceiver";
  r.applicationInfo=new android.content.pm.ApplicationInfo();
  r.applicationInfo.uid=android.os.Process.myUid();r.applicationInfo.enabled=true;
  r.enabled=false;r.exported=true;r.permission=Home.THEME_PERMISSION;
  assertFalse(Home.themeReceiverAllowed(r,0));
  assertTrue(Home.themeReceiverAllowed(r,1));
  assertFalse(Home.themeReceiverAllowed(r,2));
  r.permission=null;assertFalse(Home.themeReceiverAllowed(r,1));
  r.permission=Home.THEME_PERMISSION;r.applicationInfo.uid+=100000;
  assertFalse(Home.themeReceiverAllowed(r,1));
  assertEquals(20,Home.THEME_NAMES.size());
  assertTrue(Home.THEME_NAMES.contains("Frutiger Aero"));
  assertFalse(Home.THEME_NAMES.contains("EVA"));
  r.name=r.packageName+".KrnlLandscapeReceiver";
  assertFalse(Home.receiverAllowed(r,1,"KrnlLandscapeReceiver"));
  r.applicationInfo.uid=android.os.Process.myUid();
  assertFalse(Home.themeReceiverAllowed(r,1));
  assertTrue(Home.receiverAllowed(r,1,"KrnlLandscapeReceiver"));
  assertFalse(Home.receiverAllowed(r,0,"KrnlLandscapeReceiver"));
  r.packageName=ZeroTarget.ODMT;r.name=r.packageName+".KrnlThemeReceiver";
  assertTrue(Home.companionAllowed(r,1,ZeroTarget.ODMT,"KrnlThemeReceiver"));
  assertFalse(Home.themeReceiverAllowed(r,1));
  assertFalse(Home.companionAllowed(r,2,ZeroTarget.ODMT,"KrnlThemeReceiver"));
  r.applicationInfo.uid+=100000;
  assertFalse(Home.companionAllowed(r,1,ZeroTarget.ODMT,"KrnlThemeReceiver"));
  r.applicationInfo.uid=android.os.Process.myUid();
  r.permission=null;
  assertFalse(Home.companionAllowed(r,1,ZeroTarget.ODMT,"KrnlThemeReceiver"));
  assertFalse(Home.receiverAllowed(r,1,"KrnlLandscapeReceiver"));
  r.name=r.packageName+".KrnlLandscapeReceiver";
  assertFalse(Home.companionAllowed(r,1,ZeroTarget.ODMT,"KrnlLandscapeReceiver"));
  r.permission=Home.THEME_PERMISSION;
  assertTrue(Home.companionAllowed(r,1,ZeroTarget.ODMT,"KrnlLandscapeReceiver"));
  assertFalse(Home.companionAllowed(r,1,ZeroTarget.ODMT,"KrnlThemeReceiver"));
  assertFalse(Home.companionAllowed(r,2,ZeroTarget.ODMT,"KrnlLandscapeReceiver"));
  assertFalse(Home.receiverAllowed(r,1,"KrnlLandscapeReceiver"));
  r.applicationInfo.uid+=100000;
  assertFalse(Home.companionAllowed(r,1,ZeroTarget.ODMT,"KrnlLandscapeReceiver"));
  assertEquals(10,Home.SCENE_NAMES.size());
  assertFalse(Home.SCENE_NAMES.contains("CITY|#FFFFFF"));
 }
 @Test public void unsupportedCompanionIsQuiet(){
  TestHome activity=Robolectric.buildActivity(TestHome.class).get();
  Home.Bridge bridge=activity.new Bridge();
  assertFalse(bridge.acceptsTheme());
  assertFalse(bridge.acceptsLandscape());
  assertFalse(bridge.shareLandscape("CITY"));
  assertFalse(bridge.shareTheme("Paper"));
  assertFalse(bridge.shareTheme("Paper|#ffffff"));
 }
 @Test public void accessIsForegroundOwnerOnly()throws Exception{
  home=Robolectric.buildActivity(TestHome.class).get();
  UserManager user=home.getSystemService(UserManager.class);
  Shadows.shadowOf(user).setIsSystemUser(true);
  Shadows.shadowOf(user).setUserUnlocked(true);
  Shadows.shadowOf(home.getSystemService(PowerManager.class)).setIsInteractive(true);
  access(AppOpsManager.MODE_ALLOWED);
  assertFalse(usage());
  home.panels.foreground(true);
  assertTrue(usage());
  access(AppOpsManager.MODE_IGNORED);assertFalse(usage());
  access(AppOpsManager.MODE_ALLOWED);
  Shadows.shadowOf(user).setIsSystemUser(false);assertFalse(usage());
  Shadows.shadowOf(user).setIsSystemUser(true);
  Shadows.shadowOf(user).setUserUnlocked(false);assertFalse(usage());
  Shadows.shadowOf(user).setUserUnlocked(true);
  assertTrue(usage());
  Shadows.shadowOf(home.getSystemService(KeyguardManager.class)).setIsDeviceLocked(true);
  assertFalse(usage());
  home.panels.foreground(false);
  assertTrue(home.last.contains("clearDaily"));
 }
}
