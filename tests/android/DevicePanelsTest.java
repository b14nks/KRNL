package app.krnl.home;

import android.app.*;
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
 @Test public void unsupportedCompanionIsQuiet(){
  TestHome activity=Robolectric.buildActivity(TestHome.class).get();
  Home.Bridge bridge=activity.new Bridge();
  assertFalse(bridge.acceptsTheme());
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
