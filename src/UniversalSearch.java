package app.krnl.home;

import android.content.*;
import android.content.pm.*;
import android.database.Cursor;
import android.net.Uri;
import android.os.Process;
import android.provider.ContactsContract.Contacts;
import android.webkit.JavascriptInterface;
import java.util.*;
import org.json.*;

// All launch targets stay native. A result index is valid for one foreground query.
public final class UniversalSearch {
 private final Home home;
 private final LauncherApps launcher;
 private volatile int generation;
 private boolean active;
 private int request;
 private List<Match> current=Collections.emptyList();
 private static final String READ=android.Manifest.permission.READ_CONTACTS;
 UniversalSearch(Home h){home=h;launcher=h.getSystemService(LauncherApps.class);}
 void resume(){active=true;}
 void pause(){active=false;clear();}
 private void clear(){generation++;current=Collections.emptyList();}
 @JavascriptInterface public boolean contactsAllowed(){return home.checkSelfPermission(READ)==0;}
 @JavascriptInterface public boolean shortcutsAllowed(){
  try{return launcher!=null&&launcher.hasShortcutHostPermission();}
  catch(RuntimeException e){return false;}
 }
 @JavascriptInterface public void allowContacts(){
  home.runOnUiThread(()->{if(active)home.requestPermissions(new String[]{READ},42);});
 }
 @JavascriptInterface public void cancel(){home.runOnUiThread(this::clear);}
 private static final class Match {
  final String title,owner;
  final Uri contact;
  final ShortcutInfo shortcut;
  Match(String t,Uri u){title=t;owner="";contact=u;shortcut=null;}
  Match(String t,String app,ShortcutInfo s){title=t;owner=app;contact=null;shortcut=s;}
 }
 @JavascriptInterface public void find(int serial,String query,boolean contacts,boolean shortcuts,String excluded){
  home.runOnUiThread(()->{
   clear();
   if(!active||query==null||query.length()<2||query.length()>180)return;
   request=serial;
   final int version=generation;
   Map<String,ComponentName> apps=home.searchApps();
   home.pool.execute(()->{
    List<Match> found=new ArrayList<>();
    if(version!=generation)return;
    if(contacts&&contactsAllowed())contacts(query,found,version);
    if(version!=generation)return;
    if(shortcuts&&shortcutsAllowed())shortcuts(apps,excluded,query,found,version);
    home.runOnUiThread(()->{
     if(!active||version!=generation||home.isDestroyed())return;
     boolean people=contactsAllowed(),actions=shortcutsAllowed();
     found.removeIf(m->m.contact!=null?!people:!actions);
     current=found;
     JSONArray rows=new JSONArray();
     for(Match m:found)rows.put(new JSONArray().put(m.title).put(m.owner));
     home.js("window.receiveMatches?.("+serial+","+rows+")");
    });
   });
  });
 }
 private void contacts(String q,List<Match> out,int version){
  // Query only this user's local contacts, never enterprise directories.
  String[] projection={Contacts._ID,Contacts.LOOKUP_KEY,Contacts.DISPLAY_NAME_PRIMARY};
  try(Cursor c=home.getContentResolver().query(Contacts.CONTENT_URI,projection,null,null,Contacts.DISPLAY_NAME_PRIMARY+" ASC")){
   while(c!=null&&version==generation&&out.size()<6&&c.moveToNext()){
    String name=c.getString(2);
    if(name==null||!name.toLowerCase(Locale.ROOT).contains(q)||Contacts.isEnterpriseContactId(c.getLong(0)))continue;
    Uri uri=Contacts.getLookupUri(c.getLong(0),c.getString(1));
    if(uri!=null)out.add(new Match(name,uri));
   }
  }catch(RuntimeException ignored){out.clear();}
 }
 private void shortcuts(Map<String,ComponentName> apps,String excluded,String q,List<Match> out,int version){
  int start=out.size();
  try{
   Set<String> hidden=new HashSet<>();
   JSONArray ids=new JSONArray(excluded);
   for(int i=0;i<ids.length();i++){
    ComponentName component=ComponentName.unflattenFromString(ids.getString(i));
    if(component!=null)hidden.add(component.getPackageName());
   }
   Map<String,String> visible=new HashMap<>();
   for(ComponentName component:apps.values()){
    String pkg=component.getPackageName();
    visible.put(pkg,component.flattenToString());
   }
   LauncherApps.ShortcutQuery search=new LauncherApps.ShortcutQuery().setQueryFlags(
    LauncherApps.ShortcutQuery.FLAG_MATCH_MANIFEST|LauncherApps.ShortcutQuery.FLAG_MATCH_DYNAMIC);
   List<ShortcutInfo> list=launcher.getShortcuts(search,Process.myUserHandle());
   if(list==null)return;
   Map<String,String> labels=new HashMap<>();
   for(ShortcutInfo s:list){
    if(version!=generation)return;
    String pkg=s.getPackage();
    if(!SearchPolicy.allowed(Process.myUserHandle(),s.getUserHandle(),s.isEnabled(),visible.get(pkg),hidden.contains(pkg))
       ||s.getShortLabel()==null)continue;
    String label=labels.get(pkg);
    if(label==null){
     try{label=home.getPackageManager().getActivityInfo(apps.get(visible.get(pkg)),0).loadLabel(home.getPackageManager()).toString();}
     catch(PackageManager.NameNotFoundException e){continue;}
     labels.put(pkg,label);
    }
    String title=s.getShortLabel().toString();
    if(SearchPolicy.matches(q,label,title))
     out.add(new Match(title,visible.get(pkg),s));
    if(out.size()-start>=8)break;
   }
  }catch(RuntimeException|JSONException ignored){out.subList(start,out.size()).clear();}
 }
 @JavascriptInterface public void select(int serial,int index){
  home.runOnUiThread(()->{
   if(!active||serial!=request||index<0||index>=current.size())return;
   Match m=current.get(index);
   clear();
   try{
    if(m.contact!=null&&contactsAllowed())home.startActivity(new Intent(Intent.ACTION_VIEW,m.contact));
    else if(m.shortcut!=null&&shortcutsAllowed()&&home.searchApps().containsKey(m.owner)
       &&Process.myUserHandle().equals(m.shortcut.getUserHandle()))launcher.startShortcut(m.shortcut,null,null);
    else throw new SecurityException();
   }catch(RuntimeException e){home.js("window.notice?.('Result no longer available')");}
  });
 }
}
