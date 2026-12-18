package app.krnl.home;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.database.Cursor;
import android.net.*;
import android.media.AudioManager;
import android.os.*;
import android.provider.*;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;
import org.xmlpull.v1.XmlPullParser;

public class Home extends Activity {
 final Weather weather=new Weather();
 WebView view;
 private android.widget.LinearLayout frame;
 ZeroHourHost zero;
 Torch torch;
 ProtonFeed proton;
 NowPlaying playing;
 NoticeCenter notices;
 final BackupFiles backups=new BackupFiles(this);
 final DevicePanels panels=new DevicePanels(this);
 PrivateSpace space;
 final ExecutorService pool=Executors.newFixedThreadPool(3);
 // Only the main thread publishes and consumes a complete launcher snapshot.
 private Map<String,ComponentName> apps=Collections.emptyMap();
 Map<String,ComponentName> searchApps(){return apps;}
 UniversalSearch search;
 Terminal terminal;
 MacroControls macros;
 private int appVersion;
 private boolean pageReady;
 void js(String code){runOnUiThread(()->{if(!isDestroyed())view.evaluateJavascript(code,null);});}
 protected void onCreate(Bundle state){
  super.onCreate(state);
  if(Build.VERSION.SDK_INT>=35)space=new PrivateSpace(this);
  view=new WebView(this);
  proton=new ProtonFeed(this);
  playing=new NowPlaying(this);
  notices=new NoticeCenter(this);
  view.addJavascriptInterface(panels,"PanelDevice");
  view.addJavascriptInterface(notices,"NoticeDevice");
  zero=new ZeroHourHost(this,state);
  frame=new android.widget.LinearLayout(this);
  frame.setOrientation(android.widget.LinearLayout.VERTICAL);
  android.widget.ScrollView widgets=new android.widget.ScrollView(this){
   @Override protected void onMeasure(int width,int height){
    super.onMeasure(width,MeasureSpec.makeMeasureSpec(MeasureSpec.getSize(height)/2,MeasureSpec.AT_MOST));
   }
  };
  widgets.addView(zero.strip);
  frame.addView(widgets,new android.widget.LinearLayout.LayoutParams(-1,-2));
  view.setBackgroundColor(android.graphics.Color.TRANSPARENT);
  frame.addView(view,new android.widget.LinearLayout.LayoutParams(-1,0,1));
  setContentView(frame);
  WindowEdges.attach(getWindow(),frame,0);
  WindowEdges.paint(getWindow(),frame,SurfaceColors.forTheme("Paper"));
  WebSettings s=view.getSettings();
  s.setJavaScriptEnabled(true);
  s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);
  s.setAllowContentAccess(false);
  s.setBlockNetworkLoads(true);
  view.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public void onPageFinished(WebView v,String url){pageReady=true;refresh();zero.report();playing.changed();}
  });
  macros=new MacroControls(this);
  view.addJavascriptInterface(macros,"MacroDevice");
  terminal=new Terminal(this);
  view.addJavascriptInterface(terminal,"TerminalDevice");
  search=new UniversalSearch(this);
  view.addJavascriptInterface(search,"SearchSources");
  view.addJavascriptInterface(backups,"BackupDevice");
  view.addJavascriptInterface(new LocalVault(this),"KrnlVault");
  pool.execute(()->Reminders.migrate(this));
  view.addJavascriptInterface(new Bridge(),"Phone");
  view.loadUrl("file:///android_asset/index.html");
 }
 protected void onStart(){super.onStart();zero.start();}
 protected void onStop(){if(space!=null)space.stop();zero.stop();super.onStop();}
 protected void onSaveInstanceState(Bundle out){zero.save(out);super.onSaveInstanceState(out);}
 protected void onActivityResult(int request,int result,Intent data){
  if(request==BackupFiles.CREATE||request==BackupFiles.OPEN)backups.result(request,result,data);
  else if(request==ZeroHourHost.REQUEST)zero.finish(result==RESULT_OK);
  else super.onActivityResult(request,result,data);
 }
 protected void onResume(){super.onResume();panels.foreground(true);macros.foreground(true);search.resume();if(space!=null)space.resume();zero.sync();if(checkSelfPermission(android.Manifest.permission.READ_CALENDAR)!=0)js("window.receiveAgenda?.(null)");view.onResume();notices.resume();playing.resume();refresh();js("window.resumeHome?.()");}
 protected void onPause(){panels.foreground(false);notices.pause();macros.foreground(false);search.pause();js("window.clearSearchView?.()");playing.pause();if(space!=null)space.pause();view.onPause();super.onPause();}
 protected void onDestroy(){proton.cancel();notices.destroy();playing.destroy();if(torch!=null)torch.close();if(space!=null)space.destroy();pool.shutdownNow();view.destroy();super.onDestroy();}
 public void onUserInteraction(){super.onUserInteraction();if(space!=null)space.input();}
 protected void onNewIntent(Intent i){super.onNewIntent(i);if(space!=null)space.homePressed();js("window.homePage?.()");}
 public void onBackPressed(){js("window.goBack?.()");}
 void refresh(){
  if(!pageReady)return;
  int version=++appVersion;
  pool.execute(()->{
   PackageManager pm=getPackageManager();
   Map<String,ComponentName> snapshot=new HashMap<>();
   JSONArray list=new JSONArray();
   for(ResolveInfo r:pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0)){
    if(getPackageName().equals(r.activityInfo.packageName))continue;
    ComponentName c=new ComponentName(r.activityInfo.packageName,r.activityInfo.name);
    String id=c.flattenToString();
    CharSequence label=r.loadLabel(pm);
    snapshot.put(id,c);
    list.put(new JSONArray().put(id).put(label==null?c.getPackageName():label.toString()));
   }
   runOnUiThread(()->{
    if(isDestroyed()||version!=appVersion)return;
    apps=snapshot;
    js("window.receiveApps?.("+list+")");
   });
  });
  pool.execute(this::agenda);
 }
 private final java.util.concurrent.atomic.AtomicInteger calendarVersion=new java.util.concurrent.atomic.AtomicInteger();
 private void sendAgenda(int version,JSONArray events,JSONArray sources,String chosen,String issue){
  runOnUiThread(()->{
   if(version!=calendarVersion.get()||isDestroyed()||proton.enabled())return;
   if(checkSelfPermission(android.Manifest.permission.READ_CALENDAR)!=0){js("window.receiveAgenda?.(null)");return;}
   js("window.receiveAgenda?.("+events+","+sources+","+JSONObject.quote(chosen)+","+JSONObject.quote(issue)+")");
  });
 }
 void agenda(){
  if(proton.enabled())return;
  int version=calendarVersion.incrementAndGet();
  if(checkSelfPermission(android.Manifest.permission.READ_CALENDAR)!=0){js("window.receiveAgenda?.(null)");return;}
  String chosen=getSharedPreferences("agenda",MODE_PRIVATE).getString("source","all");
  JSONArray sources=new JSONArray(),events=new JSONArray();
  Set<String> allowed=new HashSet<>();
  AgendaWindow window=new AgendaWindow(System.currentTimeMillis(),java.time.ZoneId.systemDefault());
  try{
   try(Cursor c=getContentResolver().query(CalendarContract.Calendars.CONTENT_URI,
    new String[]{CalendarContract.Calendars._ID,CalendarContract.Calendars.CALENDAR_DISPLAY_NAME},
    CalendarContract.Calendars.VISIBLE+"=1",null,CalendarContract.Calendars.CALENDAR_DISPLAY_NAME+" ASC")){
    if(c==null)throw new IllegalStateException();
    while(c.moveToNext()){
     String id=c.getString(0);
     sources.put(new JSONArray().put(id).put(c.getString(1)));
     if(chosen.equals("all")||chosen.equals(id))allowed.add(id);
    }
   }
   if(allowed.isEmpty()){
    sendAgenda(version,events,sources,chosen,chosen.equals("all")?"No visible calendars":"Selected calendar unavailable");
    return;
   }
   Uri.Builder uri=CalendarContract.Instances.CONTENT_URI.buildUpon();
   ContentUris.appendId(uri,window.queryStart());ContentUris.appendId(uri,window.queryEnd());
   boolean all=chosen.equals("all");
   try(Cursor c=getContentResolver().query(uri.build(),new String[]{"title","begin","allDay","end","calendar_id"},
    "visible=1"+(all?"":" AND calendar_id=?"),all?null:new String[]{chosen},"begin ASC")){
    if(c==null)throw new IllegalStateException();
    while(c.moveToNext()&&events.length()<20){
     if(allowed.contains(c.getString(4))&&window.includes(c.getLong(1),c.getLong(3),c.getInt(2)!=0))
      events.put(new JSONArray().put(c.getString(0)).put(c.getLong(1)).put(c.getInt(2)));
    }
   }
   sendAgenda(version,events,sources,chosen,"");
  }catch(RuntimeException e){sendAgenda(version,new JSONArray(),sources,chosen,"Calendar unavailable");}
 }

 @Override public void onRequestPermissionsResult(int code,String[] p,int[] result){
  if(code==43){terminal.permissionResult();return;}
  if(code==42){js("window.contactPermission?.("+search.contactsAllowed()+")");return;}
  if(code!=1){super.onRequestPermissionsResult(code,p,result);return;}
  if(result.length>0&&result[0]==0)pool.execute(this::agenda);
  else js("window.notice?.('Calendar access declined')");
 }
 String read(String url)throws Exception{
  URL u=new URL(url);
  if(!"https".equals(u.getProtocol()))throw new IOException();
  HttpURLConnection h=(HttpURLConnection)u.openConnection();
  h.setConnectTimeout(8000);h.setReadTimeout(10000);
  if(u.getHost().endsWith(".open-meteo.com")||u.getHost().equals("api.weather.gov")){
   h.setRequestProperty("User-Agent","KRNL (https://github.com/b14nks/KRNL)");
   if(u.getHost().equals("api.weather.gov")){
    h.setInstanceFollowRedirects(false);
    h.setRequestProperty("Accept","application/geo+json");
   }
   try{if(h.getResponseCode()==429)throw new IOException("429");}
   catch(IOException err){h.disconnect();throw err;}
  }
  try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[8192];int n;
   while((n=in.read(buf))!=-1){if(out.size()+n>2000000)throw new IOException();out.write(buf,0,n);}
   return out.toString("UTF-8");
  }finally{h.disconnect();}
 }
 JSONArray headlines(String xml)throws Exception{
  XmlPullParser p=android.util.Xml.newPullParser();
  p.setInput(new StringReader(xml));
  JSONArray a=new JSONArray();boolean item=false;
  while(p.next()!=XmlPullParser.END_DOCUMENT&&a.length()<12){
   if(p.getEventType()==XmlPullParser.START_TAG){
    if("item".equals(p.getName())||"entry".equals(p.getName()))item=true;
    else if(item&&"title".equals(p.getName())){a.put(p.nextText());item=false;}
   }
  }
  if(a.length()==0)throw new IOException();
  return a;
 }
 static boolean verifiedAlarm(String pkg,int uid,UserHandle user,int installedUid){
  return ZeroTarget.PACKAGE.equals(pkg)&&uid>=0&&uid==installedUid
   &&android.os.Process.myUserHandle().equals(user)
   &&android.os.Process.myUserHandle().equals(UserHandle.getUserHandleForUid(uid));
 }
 static final String THEME_PERMISSION="app.krnl.home.permission.SHARE_THEME";
 static final Set<String> THEME_NAMES=Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
  "Paper","Nothing","EVA-UI","Frost","Phosphor","Amber","Blueprint","Sakura","Midnight","Monochrome","Solaris","Industrial","Ocean","Bonsai","Vapor","Oxide","Gameboy","EVA-UI Modern","EVA-UI Mono","Frutiger Aero")));
 static final Set<String> SCENE_NAMES=Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
  "NONE","MOUNTAINS","CITY","FOREST","WAVES","DUNES","TORII","LUNAR","SYNTH","CASTLE")));
 static boolean themeReceiverAllowed(ActivityInfo r,int setting){
  return receiverAllowed(r,setting,"KrnlThemeReceiver");
 }
 static boolean receiverAllowed(ActivityInfo r,int setting,String cls){
  return companionAllowed(r,setting,ZeroTarget.PACKAGE,cls);
 }
 static boolean companionAllowed(ActivityInfo r,int setting,String pkg,String cls){
  boolean on=setting==PackageManager.COMPONENT_ENABLED_STATE_ENABLED||
    (setting==PackageManager.COMPONENT_ENABLED_STATE_DEFAULT&&r.enabled);
  return on&&r.exported&&r.applicationInfo!=null&&r.applicationInfo.enabled&&r.applicationInfo.uid>=0
   &&pkg.equals(r.packageName)&&(pkg+"."+cls).equals(r.name)
   &&THEME_PERMISSION.equals(r.permission)
   &&android.os.Process.myUserHandle().equals(UserHandle.getUserHandleForUid(r.applicationInfo.uid));
 }
 public class Bridge {
  @JavascriptInterface public boolean clearReminders(){return Reminders.clear(Home.this);}
  @JavascriptInterface public boolean protonEnabled(){return proton.enabled();}
  @JavascriptInterface public int protonFetch(String input){return proton.fetch(input);}
  @JavascriptInterface public String protonBody(int id){return proton.take(id);}
  @JavascriptInterface public boolean protonFinish(int id,boolean ok){return proton.finish(id,ok);}
  @JavascriptInterface public boolean protonRemove(){
   boolean cleared=proton.disconnect();
   calendarVersion.incrementAndGet();pool.execute(Home.this::agenda);
   return cleared;
  }
  @JavascriptInterface public void flashlight(String action){
   runOnUiThread(()->{
    if(isDestroyed()||isFinishing()||!hasWindowFocus())return;
    if(torch==null)torch=new Torch(Home.this);
    torch.run(action);
   });
  }
  @JavascriptInterface public boolean supportsSpace(){return space!=null;}
  @JavascriptInterface public void spaceAction(String action){
   runOnUiThread(()->{if(space!=null)space.command(action);});
  }
  @JavascriptInterface public void spaceConfig(boolean leave,int seconds,String theme){
   runOnUiThread(()->{if(space!=null)space.configure(leave,seconds,theme);});
  }
  @JavascriptInterface public void widgetHeader(int options,String preview){runOnUiThread(()->zero.configure(options,preview));}
  @JavascriptInterface public void widgetBar(boolean visible){runOnUiThread(()->zero.display(visible));}
  @JavascriptInterface public void zeroWidget(String kind){runOnUiThread(()->zero.toggle(kind));}
  @JavascriptInterface public String status(){
   JSONObject data=new JSONObject();
   try{
    AudioManager audio=getSystemService(AudioManager.class);

    data.put("volume",audio.getStreamVolume(AudioManager.STREAM_MUSIC));
    data.put("max",audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
    data.put("fixedVolume",audio.isVolumeFixed());
    if(Build.VERSION.SDK_INT>=28)data.put("minVolume",audio.getStreamMinVolume(AudioManager.STREAM_MUSIC));
    data.put("charge",getSystemService(BatteryManager.class).isCharging());
    data.put("saver",getSystemService(PowerManager.class).isPowerSaveMode());
    data.put("version",Build.VERSION.RELEASE);
    data.put("uptime",SystemClock.elapsedRealtime()/60000);
    ActivityManager.MemoryInfo mem=new ActivityManager.MemoryInfo();
    getSystemService(ActivityManager.class).getMemoryInfo(mem);
    data.put("free",mem.availMem).put("ram",mem.totalMem);
    StatFs disk=new StatFs(Environment.getDataDirectory().getPath());
    data.put("space",disk.getAvailableBytes()).put("disk",disk.getTotalBytes());
    ConnectivityManager cm=getSystemService(ConnectivityManager.class);
    NetworkCapabilities caps=cm.getNetworkCapabilities(cm.getActiveNetwork());
    String connection=caps==null?"Offline":caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)?"VPN":
      caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)?"Wi-Fi":
      caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)?"Mobile":
      caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)?"Ethernet":"Network";
    data.put("network",connection);
    data.put("online",caps!=null&&caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED));
    Intent b=registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
    if(b!=null){
     if(b.hasExtra(BatteryManager.EXTRA_TEMPERATURE))data.put("temp",b.getIntExtra(BatteryManager.EXTRA_TEMPERATURE,0)/10.0);
     if(b.hasExtra(BatteryManager.EXTRA_VOLTAGE))data.put("mv",b.getIntExtra(BatteryManager.EXTRA_VOLTAGE,0));
     data.put("plug",b.getIntExtra(BatteryManager.EXTRA_PLUGGED,0));
     data.put("chemistry",b.getStringExtra(BatteryManager.EXTRA_TECHNOLOGY));
     data.put("health",b.getIntExtra(BatteryManager.EXTRA_HEALTH,1));
    }
   }catch(Exception ignored){}
   return data.toString();
  }
  @JavascriptInterface public void mediaArt(int id,int revision){
   runOnUiThread(()->playing.requestArt(id,revision));
  }
  @JavascriptInterface public void mediaSeek(int id,long position){
   runOnUiThread(()->playing.seek(id,position));
  }
  @JavascriptInterface public void mediaVolume(int level){
   runOnUiThread(()->{
    try{
     AudioManager audio=getSystemService(AudioManager.class);
     int stream=AudioManager.STREAM_MUSIC;
     int min=Build.VERSION.SDK_INT>=28?audio.getStreamMinVolume(stream):0;
     if(!audio.isVolumeFixed()&&level>=min&&level<=audio.getStreamMaxVolume(stream))
      audio.setStreamVolume(stream,level,0);
    }catch(Exception e){js("notice('Media volume unavailable')");}
   });
  }
  @JavascriptInterface public void media(String action,int id){
   runOnUiThread(()->{
    try{
     AudioManager am=getSystemService(AudioManager.class);
     if(action.equals("up")||action.equals("down")){
      am.adjustStreamVolume(AudioManager.STREAM_MUSIC,action.equals("up")?AudioManager.ADJUST_RAISE:AudioManager.ADJUST_LOWER,AudioManager.FLAG_SHOW_UI);
      return;
     }
     playing.control(action,id);
    }catch(Exception e){js("notice('Media control unavailable')");}
   });
  }
  // Show only a time confirmed by Android for the installed, same-profile ZeroHour.
  @JavascriptInterface public long nextZeroAlarm(){
   try{
    AlarmManager.AlarmClockInfo next=getSystemService(AlarmManager.class).getNextAlarmClock();
    PendingIntent show=next==null?null:next.getShowIntent();
    if(show==null||!verifiedAlarm(show.getCreatorPackage(),show.getCreatorUid(),show.getCreatorUserHandle(),
      getPackageManager().getApplicationInfo(ZeroTarget.PACKAGE,0).uid))return 0;
    return next.getTriggerTime();
   }catch(Exception ignored){return 0;}
  }
  @JavascriptInterface public boolean darkMode(){
   return (getResources().getConfiguration().uiMode&android.content.res.Configuration.UI_MODE_NIGHT_MASK)
     ==android.content.res.Configuration.UI_MODE_NIGHT_YES;
  }
  @JavascriptInterface public boolean reducedMotion(){
   return !android.animation.ValueAnimator.areAnimatorsEnabled();
  }
  // Each companion explicitly enables its own receiver when following KRNL.
  private final ComponentName receiver=new ComponentName(ZeroTarget.PACKAGE,ZeroTarget.PACKAGE+".KrnlThemeReceiver");
  private final ComponentName landscapeReceiver=new ComponentName(ZeroTarget.PACKAGE,ZeroTarget.PACKAGE+".KrnlLandscapeReceiver");
  private final ComponentName odmtReceiver=new ComponentName(ZeroTarget.ODMT,ZeroTarget.ODMT+".KrnlThemeReceiver");
  private final ComponentName lstnReceiver=new ComponentName("local.lstn","local.lstn.KrnlThemeReceiver");
  @JavascriptInterface public boolean acceptsLstnTheme(){return accepts(lstnReceiver);}
  @JavascriptInterface public boolean shareLstnTheme(String name){return sendTheme(lstnReceiver,name);}
  private final ComponentName odmtLandscape=new ComponentName(ZeroTarget.ODMT,ZeroTarget.ODMT+".KrnlLandscapeReceiver");
  @JavascriptInterface public boolean acceptsOdmtLandscape(){return accepts(odmtLandscape);}
  @JavascriptInterface public boolean shareOdmtLandscape(String scene){return sendLandscape(odmtLandscape,scene);}
  @JavascriptInterface public boolean acceptsOdmtTheme(){return accepts(odmtReceiver);}
  @JavascriptInterface public boolean shareOdmtTheme(String name){return sendTheme(odmtReceiver,name);}
  @JavascriptInterface public boolean acceptsTheme(){return accepts(receiver);}
  @JavascriptInterface public boolean acceptsLandscape(){return accepts(landscapeReceiver);}
  private boolean accepts(ComponentName receiver){
   try{
    PackageManager pm=getPackageManager();
    ActivityInfo r=pm.getReceiverInfo(receiver,0);
    int setting=pm.getComponentEnabledSetting(receiver);
    String cls=(receiver.equals(landscapeReceiver)||receiver.equals(odmtLandscape))?"KrnlLandscapeReceiver":"KrnlThemeReceiver";
    return companionAllowed(r,setting,receiver.getPackageName(),cls)
      &&checkSelfPermission(THEME_PERMISSION)==PackageManager.PERMISSION_GRANTED;
   }catch(Exception ignored){return false;}
  }
  @JavascriptInterface public boolean shareTheme(String name){return sendTheme(receiver,name);}
  private boolean sendTheme(ComponentName receiver,String name){
   if(!THEME_NAMES.contains(name)||!accepts(receiver))return false;
   try{
    sendBroadcast(new Intent("app.krnl.home.THEME_V1").setComponent(receiver).putExtra("theme",name));
    return true;
   }catch(RuntimeException ignored){return false;}
  }
  @JavascriptInterface public boolean shareLandscape(String scene){
   return sendLandscape(landscapeReceiver,scene);
  }
  private boolean sendLandscape(ComponentName target,String scene){
   if(!SCENE_NAMES.contains(scene)||!accepts(target))return false;
   try{
    sendBroadcast(new Intent("app.krnl.home.LANDSCAPE_V1").setComponent(target).putExtra("scene",scene));
    return true;
   }catch(RuntimeException ignored){return false;}
  }
  @JavascriptInterface public void theme(String name){
   runOnUiThread(()->{
    SurfaceColors colors=SurfaceColors.forTheme(name);
    zero.theme(colors);
    if(space!=null)space.palette(name);
    WindowEdges.paint(getWindow(),frame,colors);
   });
  }
  @JavascriptInterface public void selectCalendar(String id){
   if(id==null||(!id.equals("all")&&!id.matches("[0-9]{1,19}")))return;
   calendarVersion.incrementAndGet();
   getSharedPreferences("agenda",MODE_PRIVATE).edit().putString("source",id).apply();
   pool.execute(Home.this::agenda);
  }
  @JavascriptInterface public void reloadCalendar(){pool.execute(Home.this::agenda);}
  @JavascriptInterface public int battery(){return getSystemService(BatteryManager.class).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);}
  @JavascriptInterface public void external(String kind,String value){
   runOnUiThread(()->{
    try{
     Intent i;
     if(kind.equals("search"))i=new Intent(Intent.ACTION_WEB_SEARCH).putExtra(SearchManager.QUERY,value);
     else if(value.matches("[+0-9 ()-]{3,30}")){
      boolean dial=kind.equals("call");
      i=new Intent(dial?Intent.ACTION_DIAL:Intent.ACTION_SENDTO,Uri.fromParts(dial?"tel":"smsto",value,null));
     }else return;
     startActivity(i);
    }catch(Exception e){js("notice('No compatible app found')");}
   });
  }
  @JavascriptInterface public String versionName(){
   try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}
   catch(PackageManager.NameNotFoundException e){return "Unknown";}
  }
  @JavascriptInterface public void appInfo(String id){
   runOnUiThread(()->{
    ComponentName target=apps.get(id);
    if(target==null)return;
    try{
     startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
       Uri.fromParts("package",target.getPackageName(),null)));
    }catch(RuntimeException e){js("notice('App info unavailable')");}
   });
  }
  @JavascriptInterface public void open(String id){
   runOnUiThread(()->{
    try{
     if(id.equals("permission")){requestPermissions(new String[]{android.Manifest.permission.READ_CALENDAR},1);return;}
     Intent i;
     switch(id){
      case "mediaAccess":i=new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);break;
      case "permissions":i=new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()));break;
      case "krnlProject":i=new Intent(Intent.ACTION_VIEW,Uri.parse("https://github.com/b14nks/KRNL"));break;
      case "zeroDownload":i=new Intent(Intent.ACTION_VIEW,Uri.parse("https://github.com/b14nks/Zero-Hour/releases/latest"));break;
      case "odmtApp":i=Intent.makeMainActivity(new ComponentName(ZeroTarget.ODMT,ZeroTarget.ODMT+".Home"));break;
      case "zeroApp":i=Intent.makeMainActivity(new ComponentName(ZeroTarget.PACKAGE,ZeroTarget.MAIN));break;
      case "music":i=Intent.makeMainSelectorActivity(Intent.ACTION_MAIN,Intent.CATEGORY_APP_MUSIC);break;
      case "wifi":i=new Intent(Build.VERSION.SDK_INT>=29?Settings.Panel.ACTION_WIFI:Settings.ACTION_WIFI_SETTINGS);break;
      case "internet":i=new Intent(Build.VERSION.SDK_INT>=29?Settings.Panel.ACTION_INTERNET_CONNECTIVITY:Settings.ACTION_WIRELESS_SETTINGS);break;
      case "volume":i=new Intent(Build.VERSION.SDK_INT>=29?Settings.Panel.ACTION_VOLUME:Settings.ACTION_SOUND_SETTINGS);break;
      case "bluetooth":i=new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);break;
      case "display":i=new Intent(Settings.ACTION_DISPLAY_SETTINGS);break;
      case "dnd":i=new Intent("android.settings.ZEN_MODE_SETTINGS");break;
      case "sound":i=new Intent(Settings.ACTION_SOUND_SETTINGS);break;
      case "location":i=new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);break;
      case "airplane":i=new Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS);break;
      case "nfc":i=new Intent(Settings.ACTION_NFC_SETTINGS);break;
      case "vpn":i=new Intent(Settings.ACTION_VPN_SETTINGS);break;
      case "power":i=new Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS);break;
      case "storage":i=new Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS);break;
      case "network":i=new Intent(Settings.ACTION_WIRELESS_SETTINGS);break;
      case "settings":i=new Intent(Settings.ACTION_HOME_SETTINGS);break;
      case "system":i=new Intent(Settings.ACTION_SETTINGS);break;
      case "alarm":i=new Intent(AlarmClock.ACTION_SHOW_ALARMS);break;
      case "calendar":i=new Intent(Intent.ACTION_VIEW,Uri.parse("content://com.android.calendar/time/"+System.currentTimeMillis()));break;
      default:
       ComponentName target=apps.get(id);
       if(target==null)return;
       i=Intent.makeMainActivity(target);
     }
     // Reusing the Settings task can surface its previous screen instead of the requested panel.
     if(i.getAction()==null||!i.getAction().startsWith("android.settings."))
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
     startActivity(i);
     if(apps.containsKey(id))js("window.appLaunched?.("+JSONObject.quote(id)+")");
    }catch(Exception e){js("notice('Unable to open on this device')");}
   });
  }
  @JavascriptInterface public void radar(int ticket,int lat,int lon){
   if(lat< -850||lat>850||lon< -1800||lon>1800)return;
   pool.execute(()->{
    try{
     JSONObject index=new JSONObject(read("https://api.rainviewer.com/public/weather-maps.json"));
     JSONArray past=index.getJSONObject("radar").getJSONArray("past");
     JSONObject frame=past.getJSONObject(past.length()-1);
     String path=frame.getString("path");
     long time=frame.getLong("time");
     if(!path.matches("/v2/radar/[a-zA-Z0-9_-]{1,64}")||Math.abs(System.currentTimeMillis()/1000.0-time)>3600)throw new IOException();
     URL tile=new URL("https://tilecache.rainviewer.com"+path+"/256/7/"+(lat/10.0)+"/"+(lon/10.0)+"/2/1_1.png");
     HttpURLConnection h=(HttpURLConnection)tile.openConnection();
     h.setConnectTimeout(8000);h.setReadTimeout(10000);h.setInstanceFollowRedirects(false);
     try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
      byte[] buf=new byte[8192];
      for(int n;(n=in.read(buf))!=-1;){
       if(out.size()+n>512000)throw new IOException();
       out.write(buf,0,n);
      }
      byte[] png=out.toByteArray();
      android.graphics.BitmapFactory.Options opt=new android.graphics.BitmapFactory.Options();
      opt.inJustDecodeBounds=true;
      android.graphics.BitmapFactory.decodeByteArray(png,0,png.length,opt);
      if(opt.outWidth!=256||opt.outHeight!=256||!"image/png".equals(opt.outMimeType))throw new IOException();
      js("receiveRadar("+ticket+","+time+",'"+android.util.Base64.encodeToString(png,android.util.Base64.NO_WRAP)+"')");
     }finally{h.disconnect();}
    }catch(Exception e){js("receiveRadar("+ticket+",0,null)");}
   });
  }
  @JavascriptInterface public void weatherAlerts(int ticket,double lat,double lon){
   pool.execute(()->{
    JSONArray alerts=null;
    try{alerts=Weather.alerts(lat,lon,Home.this::read);}catch(Exception unavailable){}
    js("receiveWeatherAlerts("+ticket+","+alerts+")");
   });
  }
  @JavascriptInterface public void fetch(String kind,String source){
   pool.execute(()->{
    Object data;
    try{
     switch(kind){
      case "weather":data=weather.load(source,Home.this::read);break;
      case "weatherPage":case "weatherAir":data=weather.load(source,Home.this::read,true,kind.equals("weatherAir"));break;
      case "rss":data=headlines(read(source));break;
      case "custom":data=new JSONObject(read(source));break;
      default:return;
     }
    }catch(Exception e){data=null;}
    String target=kind.equals("weatherPage")||kind.equals("weatherAir")?"weather":kind;
    js("receiveData("+JSONObject.quote(target)+","+JSONObject.quote(source)+","+data+")");
   });
  }
 }
}
