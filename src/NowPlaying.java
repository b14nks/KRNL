package app.krnl.home;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.media.MediaMetadata;
import android.graphics.Bitmap;
import java.io.ByteArrayOutputStream;
import android.media.session.*;
import android.os.*;
import android.service.notification.StatusBarNotification;
import org.json.*;
import java.util.*;

/** Only active while the launcher is visible. All callbacks run on the main looper. */
final class NowPlaying {
 private final Home home;
 private final ComponentName listener;
 private final MediaSessionManager sessions;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private boolean visible,subscribed;
 private int generation,artRevision=1;
 private volatile int pendingArt;
 private Bitmap artwork;
 private MediaController selected;
 private MediaSession.Token manual;
 private List<MediaSession.Token> choices=Collections.emptyList();
 private final Map<MediaSession.Token,MediaController> watching=new HashMap<>();
 private final Runnable update=()->refresh(null,-1);
 private final MediaSessionManager.OnActiveSessionsChangedListener changes=list->changed();
 private final MediaController.Callback callbacks=new MediaController.Callback(){
  @Override public void onPlaybackStateChanged(PlaybackState state){changed();}
  @Override public void onMetadataChanged(MediaMetadata data){generation++;dropArt();changed();}
  @Override public void onQueueChanged(List<MediaSession.QueueItem> items){changed();}
  @Override public void onSessionDestroyed(){clear("idle");changed();}
 };
 private final BroadcastReceiver screen=new BroadcastReceiver(){
  public void onReceive(Context context,Intent i){
   if(Intent.ACTION_SCREEN_OFF.equals(i.getAction()))disconnect();
   else changed();
  }
 };
 NowPlaying(Home activity){
  home=activity;
  listener=new ComponentName(home,MediaNotices.class);
  sessions=home.getSystemService(MediaSessionManager.class);
  IntentFilter filter=new IntentFilter(Intent.ACTION_SCREEN_OFF);
  filter.addAction(Intent.ACTION_USER_PRESENT);
  filter.addAction(Intent.ACTION_SCREEN_ON);
  if(Build.VERSION.SDK_INT>=33)home.registerReceiver(screen,filter,Context.RECEIVER_NOT_EXPORTED);
  else home.registerReceiver(screen,filter);
 }
 void resume(){visible=true;MediaNotices.observer=this;changed();}
 void pause(){
  visible=false;
  if(MediaNotices.observer==this)MediaNotices.observer=null;
  disconnect();
 }
 void destroy(){pause();home.unregisterReceiver(screen);}
 boolean hasSessions(){return !watching.isEmpty();}
 void changed(){
  if(!visible)return;
  handler.removeCallbacks(update);handler.post(update);
 }
 private void send(JSONObject value){
  // Only the current, allowlisted display fields enter the local UI.
  home.js("window.receiveMedia?.(JSON.parse("+JSONObject.quote(value.toString())+"))");
 }
 private void clear(String reason){
  selected=null;manual=null;choices=Collections.emptyList();generation++;dropArt();
  home.js("window.receiveMedia?.({mode:'"+reason+"'})");
 }
 void disconnect(){reset("off");}
 private void reset(String reason){
  handler.removeCallbacks(update);
  if(subscribed){
   try{sessions.removeOnActiveSessionsChangedListener(changes);}catch(RuntimeException ignored){}
   subscribed=false;
  }
  for(MediaController c:watching.values())try{c.unregisterCallback(callbacks);}catch(RuntimeException ignored){}
  watching.clear();clear(reason);
 }
 private boolean granted(){
  return home.getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(listener);
 }
 private boolean allowed(){
  if(Build.VERSION.SDK_INT<29||!visible)return false;
  UserManager u=home.getSystemService(UserManager.class);
  return MediaPolicy.allowed(u.isSystemUser()&&!u.isManagedProfile(),MediaNotices.connected!=null,granted(),
    u.isUserUnlocked()&&!home.getSystemService(KeyguardManager.class).isDeviceLocked()
    &&!home.getSystemService(KeyguardManager.class).isKeyguardLocked()
    &&home.getSystemService(PowerManager.class).isInteractive(),visible);
 }
 // Only embedded session bitmaps. Never dereference artwork URIs or notification icons.
 private static Bitmap cover(MediaMetadata m){
  if(m==null)return null;
  for(String key:new String[]{MediaMetadata.METADATA_KEY_ALBUM_ART,MediaMetadata.METADATA_KEY_ART,
       MediaMetadata.METADATA_KEY_DISPLAY_ICON}){
   try{
    Bitmap b=m.getBitmap(key);
    if(b!=null&&!b.isRecycled()&&b.getWidth()>0&&b.getHeight()>0)return b;
   }catch(RuntimeException ignored){}
  }
  return null;
 }
 private static String thumbnail(Bitmap source){
  Bitmap scaled=null;
  try{
   int w=source.getWidth(),h=source.getHeight();
   float factor=Math.min(1f,480f/Math.max(w,h));
   scaled=Bitmap.createScaledBitmap(source,Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor)),true);
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();
   if(!scaled.compress(Bitmap.CompressFormat.JPEG,86,bytes)||bytes.size()>262144)return null;
   return android.util.Base64.encodeToString(bytes.toByteArray(),android.util.Base64.NO_WRAP);
  }catch(RuntimeException ignored){return null;}
  finally{if(scaled!=null&&scaled!=source)scaled.recycle();}
 }
 private boolean currentCover(int id,int revision){
  return selected!=null&&artwork!=null&&MediaPolicy.artCurrent(id,generation,revision,artRevision,visible);
 }
 void requestArt(int id,int revision){
  if(!currentCover(id,revision)||pendingArt==revision)return;
  try{
   if(!allowed()){disconnect();return;}
   Bitmap source=artwork;
   pendingArt=revision;
   home.pool.execute(()->{
    String jpeg=pendingArt==revision?thumbnail(source):null;
    handler.post(()->{
     if(pendingArt!=revision)return;
     pendingArt=0;
     if(jpeg==null||!currentCover(id,revision))return;
     try{
      if(!allowed()){disconnect();return;}
      StatusBarNotification[] notices=MediaNotices.connected.getActiveNotifications();
      if(notices==null||match(selected,notices)==null){clear("idle");changed();return;}
      boolean active=false;
      for(MediaController c:sessions.getActiveSessions(listener)){
       if(c.getSessionToken().equals(selected.getSessionToken())){active=true;break;}
      }
      if(!active){clear("idle");changed();return;}
      home.js("window.receiveArt?.("+id+","+revision+",'"+jpeg+"')");
     }catch(RuntimeException denied){disconnect();}
    });
   });
  }catch(RuntimeException denied){disconnect();}
 }
 private void dropArt(){
  artwork=null;pendingArt=0;artRevision++;
 }
 private static String text(MediaMetadata m,String... keys){
  if(m!=null)for(String key:keys){
   String v=m.getString(key);
   if(v!=null&&!v.trim().isEmpty())return v.trim().substring(0,Math.min(180,v.trim().length()));
  }
  return "";
 }
 private static boolean supports(PlaybackState state,String key){
  long a=state.getActions();
  return MediaPolicy.supported(key,state.getState()==PlaybackState.STATE_PLAYING,
   (a&PlaybackState.ACTION_PLAY)!=0,(a&PlaybackState.ACTION_PAUSE)!=0,(a&PlaybackState.ACTION_PLAY_PAUSE)!=0,
   (a&PlaybackState.ACTION_SKIP_TO_PREVIOUS)!=0,(a&PlaybackState.ACTION_SKIP_TO_NEXT)!=0);
 }
 private ApplicationInfo match(MediaController c,StatusBarNotification[] notices){
  UserHandle me=android.os.Process.myUserHandle();
  for(StatusBarNotification n:notices){
   if(n==null||!me.equals(n.getUser())||n.getUid()<0||!me.equals(UserHandle.getUserHandleForUid(n.getUid())))continue;
   if(!MediaNotices.isMedia(n))continue;
   try{
    MediaSession.Token token=n.getNotification().extras.getParcelable(Notification.EXTRA_MEDIA_SESSION);
    if(token==null||!token.equals(c.getSessionToken()))continue;
    ApplicationInfo app=home.getPackageManager().getApplicationInfo(n.getPackageName(),0);
    PendingIntent launch=c.getSessionActivity();
    boolean creator=launch==null||(launch.getCreatorUid()==app.uid&&me.equals(launch.getCreatorUserHandle()));
    if(MediaPolicy.sameOrigin(me,n.getUser(),UserHandle.getUserHandleForUid(n.getUid()),n.getUid(),app.uid,
       token,c.getSessionToken(),n.getPackageName(),c.getPackageName(),creator))return app;
   }catch(PackageManager.NameNotFoundException|RuntimeException ignored){}
  }
  return null;
 }
 private static JSONArray queue(MediaController controller,PlaybackState state){
  try{return queueRows(controller.getQueue(),state.getActiveQueueItemId());}
  catch(RuntimeException ignored){return new JSONArray();}
 }
 static JSONArray queueRows(List<MediaSession.QueueItem> items,long active){
  JSONArray rows=new JSONArray();
  try{
   if(items==null)return rows;
   boolean found=false;
   for(MediaSession.QueueItem item:items){
    if(item==null)continue;
    if(active!=MediaSession.QueueItem.UNKNOWN_ID&&item.getQueueId()==active){
     found=true;rows=new JSONArray();continue;
    }
    if(rows.length()>=8){
     if(found||active==MediaSession.QueueItem.UNKNOWN_ID)break;
     continue;
    }
    CharSequence title=item.getDescription().getTitle();
    if(title==null||title.length()==0)continue;
    rows.put(title.subSequence(0,Math.min(160,title.length())).toString());
   }
   if(rows.length()>0)return new JSONArray().put(found?"Up next":"Player queue").put(rows);
  }catch(RuntimeException ignored){}
  return new JSONArray();
 }
 void control(String action,int id){
  if("automatic".equals(action)){
   if(manual!=null){manual=null;refresh(null,-1);}
   return;
  }
  refresh(action,id);
 }
 void seek(int id,long target){refresh("seek",id,target);}
 private void refresh(String action,int id){
  refresh(action,id,-1);
 }
 private void refresh(String action,int id,long target){
  if(!visible)return;
  try{
   if(Build.VERSION.SDK_INT<29||!home.getSystemService(UserManager.class).isSystemUser()){
    reset("unsupported");return;
   }
   if(!allowed()){reset(granted()?"waiting":"off");return;}
   if(!subscribed){sessions.addOnActiveSessionsChangedListener(changes,listener,handler);subscribed=true;}
   // getActiveSessions is scoped by Android to the calling user. Require the
   // same token in that user's posted media notification before reading metadata.
   List<MediaController> active=sessions.getActiveSessions(listener);
   StatusBarNotification[] notices=MediaNotices.connected.getActiveNotifications();
   if(notices==null){reset("waiting");return;}
   Set<MediaSession.Token> keep=new HashSet<>();
   List<MediaSession.Token> available=new ArrayList<>();
   boolean switching="sessionNext".equals(action)||"sessionPrevious".equals(action);
   MediaSession.Token requested=switching&&selected!=null?
     MediaPolicy.adjacent(choices,selected.getSessionToken(),"sessionNext".equals(action)?1:-1,id,generation):null;
   MediaSession.Token preferred=requested!=null?requested:manual;
   MediaController preferredController=null;
   ApplicationInfo preferredApp=null;
   PlaybackState preferredState=null;
   int preferredScore=0;
   MediaController best=null;PlaybackState state=null;ApplicationInfo player=null;
   int priority=0;long last=0;
   for(MediaController c:active){
    ApplicationInfo app=match(c,notices);
    if(app==null)continue;
    MediaSession.Token token=c.getSessionToken();
    keep.add(token);
    if(!watching.containsKey(token)){c.registerCallback(callbacks,handler);watching.put(token,c);}
    PlaybackState s=c.getPlaybackState();
    if(s==null)continue;
    int st=s.getState();
    int score=MediaPolicy.score(st==PlaybackState.STATE_PLAYING,st==PlaybackState.STATE_BUFFERING||st==PlaybackState.STATE_CONNECTING,st==PlaybackState.STATE_PAUSED);
    if(score>0&&!available.contains(token)){
     available.add(token);
     if(token.equals(preferred)){
      preferredController=c;preferredApp=app;preferredState=s;preferredScore=score;
     }
    }
    if(MediaPolicy.newer(score,s.getLastPositionUpdateTime(),priority,last)){
     best=c;state=s;player=app;priority=score;last=s.getLastPositionUpdateTime();
    }
   }
   for(MediaSession.Token token:new HashSet<>(watching.keySet()))if(!keep.contains(token))watching.remove(token).unregisterCallback(callbacks);
   if(best==null){clear("idle");return;}
   if(preferredController!=null&&available.size()>1){
    best=preferredController;state=preferredState;player=preferredApp;priority=preferredScore;
    manual=preferred;
   }else manual=null;
   if(!choices.equals(available))generation++;
   choices=available;
   if(selected==null||!selected.getSessionToken().equals(best.getSessionToken())){generation++;dropArt();}
   selected=best;
   if(!allowed()){disconnect();return;}
   if(action!=null&&!switching){
    if("seek".equals(action)){
     MediaMetadata metadata=best.getMetadata();
     long length=metadata==null?0:metadata.getLong(MediaMetadata.METADATA_KEY_DURATION);
     if(MediaPolicy.canSeek(id,generation,(state.getActions()&PlaybackState.ACTION_SEEK_TO)!=0,state.getPosition(),length,target)){
      best.getTransportControls().seekTo(target);return;
     }
    }else if(id==generation&&supports(state,action)){
     MediaController.TransportControls controls=best.getTransportControls();
     if("next".equals(action))controls.skipToNext();
     else if("previous".equals(action))controls.skipToPrevious();
     else if(priority==3)controls.pause();else controls.play();
     return;
    }
    home.js("notice('Media control unavailable')");
   }
   MediaMetadata m=best.getMetadata();
   JSONObject data=new JSONObject().put("mode","session").put("id",generation)
     .put("sessionCount",choices.size()).put("sessionIndex",choices.indexOf(best.getSessionToken()))
     .put("manual",manual!=null)
     .put("state",priority==3?"Playing":priority==2?"Buffering":"Paused")
     .put("title",text(m,MediaMetadata.METADATA_KEY_TITLE,MediaMetadata.METADATA_KEY_DISPLAY_TITLE))
     .put("artist",text(m,MediaMetadata.METADATA_KEY_ARTIST,MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE,
        MediaMetadata.METADATA_KEY_ALBUM_ARTIST,MediaMetadata.METADATA_KEY_ALBUM))
     .put("player",home.getPackageManager().getApplicationLabel(player).toString());
   Bitmap embedded=cover(m);
   if(embedded!=artwork){dropArt();artwork=embedded;}
   data.put("queue",queue(best,state));
   if(artwork!=null)data.put("art",artRevision);
   for(String key:new String[]{"previous","toggle","next"})data.put(key,supports(state,key));
   long duration=m==null?0:m.getLong(MediaMetadata.METADATA_KEY_DURATION);
   long position=state.getPosition();
   if(MediaPolicy.progress(position,duration)&&(state.getActions()&PlaybackState.ACTION_SEEK_TO)!=0)
    data.put("duration",duration).put("position",position).put("seek",true);
   if(allowed())send(data);else disconnect();
  }catch(Exception e){reset("waiting");}
 }
}
