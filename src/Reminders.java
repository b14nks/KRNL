package app.krnl.home;

import android.app.*;
import android.content.*;
import org.json.*;

public final class Reminders extends BroadcastReceiver {
 private static final String CHANNEL="local_reminders";
 private static SharedPreferences data(Context c){return c.getSharedPreferences(CHANNEL,Context.MODE_PRIVATE);}
 static boolean enabled(Context c){
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Reminders",NotificationManager.IMPORTANCE_DEFAULT));
  return nm.areNotificationsEnabled()&&nm.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE;
 }
 private static PendingIntent token(Context c,String id){
  Intent i=new Intent(c,Reminders.class).setAction(id);
  return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_IMMUTABLE);
 }
 private static void schedule(Context c,String id,long when){
  c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,token(c,id));
 }
 private static JSONArray entry(Context c,String id)throws Exception{
  String saved=data(c).getString(id,"");
  LocalVault vault=new LocalVault(c);
  if(!saved.startsWith("["))return new JSONArray(vault.open("reminder:"+id,saved));
  JSONArray original=new JSONArray(saved);
  String encrypted=vault.seal("reminder:"+id,saved);
  if(!saved.equals(vault.open("reminder:"+id,encrypted)))throw new java.io.IOException();
  data(c).edit().putString(id,encrypted).apply();
  return original;
 }
 static synchronized void migrate(Context c){
  for(String id:data(c).getAll().keySet()){
   try{if(data(c).getString(id,"").startsWith("["))entry(c,id);}
   catch(Exception ignored){ /* Preserve the original until the next attempt. */ }
  }
 }
 static synchronized boolean clear(Context c){
  try{
   for(String id:data(c).getAll().keySet())c.getSystemService(AlarmManager.class).cancel(token(c,id));
   return data(c).edit().clear().commit();
  }catch(RuntimeException error){return false;}
 }
 static synchronized void add(Context c,long when,String text)throws Exception{
  if(when<=System.currentTimeMillis()||text==null||text.trim().isEmpty()||text.length()>180)throw new IllegalArgumentException();
  String id=java.util.UUID.randomUUID().toString();
  String value=new JSONArray().put(when).put(text).toString();
  value=new LocalVault(c).seal("reminder:"+id,value);
  schedule(c,id,when);
  data(c).edit().putString(id,value).apply();
 }
 static synchronized void cancel(Context c,String id){
  if(!data(c).contains(id))return;
  c.getSystemService(AlarmManager.class).cancel(token(c,id));
  data(c).edit().remove(id).apply();
 }
 static synchronized String list(Context c){
  JSONArray rows=new JSONArray();
  for(String id:data(c).getAll().keySet()){
   try{rows.put(entry(c,id).put(id));}catch(Exception ignored){}
  }
  return rows.toString();
 }
 @Override public void onReceive(Context c,Intent intent){
  synchronized(Reminders.class){
   String action=intent.getAction();
   boolean restore=Intent.ACTION_BOOT_COMPLETED.equals(action)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(action);
   for(String id:data(c).getAll().keySet()){
    if(!restore&&!id.equals(action))continue;
    try{
     JSONArray entry=entry(c,id);
     long when=entry.getLong(0);
     if(when>System.currentTimeMillis()){schedule(c,id,when);continue;}
     if(enabled(c)){
      String text=entry.getString(1);
      Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_popup_reminder)
       .setContentTitle("KRNL reminder").setContentText(text).setWhen(when)
       .setStyle(new Notification.BigTextStyle().bigText(text)).setCategory(Notification.CATEGORY_REMINDER)
       .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).build();
      c.getSystemService(NotificationManager.class).notify(id,1,n);
     }
    }catch(Exception ignored){continue;}
    data(c).edit().remove(id).apply();
   }
  }
 }
}
