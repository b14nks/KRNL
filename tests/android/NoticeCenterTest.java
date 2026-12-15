package app.krnl.home;

import android.app.*;
import android.content.*;
import android.os.*;
import android.service.notification.StatusBarNotification;
import java.util.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import org.robolectric.util.ReflectionHelpers;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class NoticeCenterTest {
 public static class TestHome extends Home {
  String last="";
  @Override void js(String code){last=code;}
  @Override Map<String,ComponentName> searchApps(){
   return Collections.singletonMap("id",new ComponentName(this,Home.class));
  }
 }
 TestHome home;
 MediaNotices listener;
 NoticeCenter center;
 String pkg,apps;
 @Before public void setup(){
  home=Robolectric.buildActivity(TestHome.class).get();
  pkg=home.getPackageName();apps="[\""+pkg+"\"]";
  listener=Robolectric.buildService(MediaNotices.class).create().get();
  listener.onListenerConnected();
  Shadows.shadowOf(home.getSystemService(UserManager.class)).setIsSystemUser(true);
  Shadows.shadowOf(home.getSystemService(UserManager.class)).setUserUnlocked(true);
  Shadows.shadowOf(home.getSystemService(PowerManager.class)).setIsInteractive(true);
  access(true);
  center=new NoticeCenter(home);center.resume();
 }
 void access(boolean granted){
  Shadows.shadowOf(home.getSystemService(NotificationManager.class)).setNotificationListenerAccessGranted(
   new ComponentName(home,MediaNotices.class),granted);
 }
 @After public void cleanup(){center.destroy();listener.onListenerDisconnected();}
 StatusBarNotification item(int id,int visibility,int flags,UserHandle user){
  Notification n=new Notification.Builder(home,"example").setContentTitle("Title"+id)
   .setContentText("Sample"+id).setVisibility(visibility).build();
  n.flags=flags;
  return new StatusBarNotification(pkg,pkg,id,null,home.getApplicationInfo().uid,2,0,n,user,1000L+id);
 }
 StatusBarNotification add(int id,int visibility){
  StatusBarNotification n=item(id,visibility,0,android.os.Process.myUserHandle());
  Shadows.shadowOf(listener).addActiveNotification(n);listener.onNotificationPosted(n);return n;
 }
 void idle(){Shadows.shadowOf(Looper.getMainLooper()).idle();}
 int revision(){return ReflectionHelpers.getField(center,"revision");}
 @Test public void consentRedactionAndRevocation(){
  add(1,Notification.VISIBILITY_PUBLIC);add(2,Notification.VISIBILITY_PRIVATE);add(3,Notification.VISIBILITY_SECRET);
  idle();assertNull(MediaNotices.center);assertFalse(home.last.contains("Sample"));
  center.configure(1,true,false,true,apps);idle();
  assertTrue(home.last,home.last.contains("'ready'"));assertTrue(home.last,home.last.contains(pkg));
  assertFalse(home.last.contains("Title"));assertFalse(home.last.contains("Sample"));
  center.configure(2,true,true,false,apps);idle();assertFalse(home.last.contains("Sample"));
  center.configure(3,true,true,true,apps);idle();
  assertTrue(home.last,home.last.contains("Sample1"));
  assertFalse(home.last.contains("Sample2"));assertFalse(home.last.contains("Sample3"));
  assertEquals(2,((List<?>)ReflectionHelpers.getField(center,"targets")).size());
  int before=revision();
  Shadows.shadowOf(home.getSystemService(KeyguardManager.class)).setIsDeviceLocked(true);
  center.act(before,0,true);idle();assertTrue(home.last,home.last.contains("'locked'"));
  assertEquals(3,listener.getActiveNotifications().length);
  Shadows.shadowOf(home.getSystemService(KeyguardManager.class)).setIsDeviceLocked(false);
  center.changed();idle();assertTrue(home.last.contains("Sample1"));
  access(false);center.changed();idle();assertTrue(home.last,home.last.contains("'access'"));
  assertFalse(home.last.contains("Sample"));
  access(true);center.changed();idle();listener.onListenerDisconnected();idle();
  assertFalse(home.last.contains("Sample"));assertTrue(home.last.contains("'access'"));
 }
 @Test public void staleAndIndividualDismiss(){
  add(1,Notification.VISIBILITY_PUBLIC);
  center.configure(1,true,true,true,apps);idle();
  int old=revision();
  add(2,Notification.VISIBILITY_PUBLIC);idle();
  center.act(old,0,true);idle();assertEquals(2,listener.getActiveNotifications().length);
  center.act(revision(),0,true);idle();assertEquals(1,listener.getActiveNotifications().length);
  assertEquals(1,listener.getActiveNotifications()[0].getId());
  center.configure(2,true,true,true,"[]");idle();assertFalse(home.last.contains(pkg));
  center.configure(3,false,true,true,apps);idle();assertNull(MediaNotices.center);
 }
 @Test public void originAndOngoing(){
  Set<String> allowed=Collections.singleton(pkg);
  StatusBarNotification good=item(1,1,0,android.os.Process.myUserHandle());
  assertTrue(NoticeCenter.eligible(good,allowed,home.getPackageManager()));
  assertFalse(NoticeCenter.eligible(good,Collections.emptySet(),home.getPackageManager()));
  assertFalse(NoticeCenter.eligible(item(1,1,0,UserHandle.getUserHandleForUid(1210000)),allowed,home.getPackageManager()));
  assertFalse(NoticeCenter.eligible(item(1,1,Notification.FLAG_GROUP_SUMMARY,android.os.Process.myUserHandle()),allowed,home.getPackageManager()));
  for(int flags:new int[]{Notification.FLAG_ONGOING_EVENT,Notification.FLAG_FOREGROUND_SERVICE,Notification.FLAG_NO_CLEAR}){
   assertFalse(NoticeCenter.dismissible(item(1,1,flags,android.os.Process.myUserHandle())));
  }
  good.getNotification().contentIntent=PendingIntent.getBroadcast(home,8,new Intent("demo"),PendingIntent.FLAG_IMMUTABLE);
  assertFalse(NoticeCenter.openable(good.getNotification()));
  good.getNotification().contentIntent=PendingIntent.getActivity(home,9,new Intent(home,Home.class),PendingIntent.FLAG_IMMUTABLE);
  assertTrue(NoticeCenter.openable(good.getNotification()));
 }
}
