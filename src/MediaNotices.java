package app.folio.home;

import android.app.Notification;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/** Android binds this only with user-granted notification access. No notification content is stored. */
public final class MediaNotices extends NotificationListenerService {
 static MediaNotices connected;
 static NowPlaying observer;
 @Override public void onListenerConnected(){
  connected=this;
  if(observer!=null)observer.changed();
 }
 private void disconnect(){
  if(connected==this){
   connected=null;
   if(observer!=null)observer.disconnect();
  }
 }
 @Override public boolean onUnbind(android.content.Intent intent){disconnect();return super.onUnbind(intent);}
 @Override public void onListenerDisconnected(){disconnect();}
 @Override public void onDestroy(){disconnect();super.onDestroy();}
 @Override public void onNotificationPosted(StatusBarNotification n){
  if(connected==this&&observer!=null&&n!=null&&android.os.Process.myUserHandle().equals(n.getUser())){
   // A replacement without a token can also remove the current media notification.
   if(observer.hasSessions()||isMedia(n))observer.changed();
  }
 }
 @Override public void onNotificationRemoved(StatusBarNotification n){
  if(connected==this&&observer!=null&&n!=null&&android.os.Process.myUserHandle().equals(n.getUser())&&observer.hasSessions())observer.changed();
 }
 static boolean isMedia(StatusBarNotification n){
  try{return n.getNotification().extras.containsKey(Notification.EXTRA_MEDIA_SESSION);}
  catch(RuntimeException ignored){return false;}
 }
}
