package app.krnl.home;

import android.app.*;
import android.app.role.RoleManager;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.os.*;
import android.text.*;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.widget.*;
import java.util.*;

/** Android 15+. No profile handle, app list, query or launch target crosses the WebView bridge. */
final class PrivateSpace {
 private final Home home;
 private final LauncherApps launcher;
 private final UserManager users;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final SpacePolicy policy=new SpacePolicy();
 private Dialog dialog;
 private ListView list;
 private EditText query;
 private final ArrayList<LauncherActivityInfo> entries=new ArrayList<>();
 private final ArrayList<String> names=new ArrayList<>();
 private UserHandle opening,shown,locking;
 private long deadline,lockDeadline;
 private boolean foreground;
 private boolean lockFailed;
 private String theme="Paper";
 private int bg,fg,accent;

 PrivateSpace(Home h){
  home=h;
  users=h.getSystemService(UserManager.class);
  launcher=h.getSystemService(LauncherApps.class);
  IntentFilter f=new IntentFilter();
  f.addAction(Intent.ACTION_PROFILE_AVAILABLE);
  f.addAction(Intent.ACTION_PROFILE_UNAVAILABLE);
  f.addAction(Intent.ACTION_PROFILE_REMOVED);
  f.addAction(Intent.ACTION_PROFILE_ADDED);
  f.addAction(Intent.ACTION_SCREEN_OFF);
  h.registerReceiver(events,f,Context.RECEIVER_NOT_EXPORTED);
 }
 private final BroadcastReceiver events=new BroadcastReceiver(){
  public void onReceive(Context c,Intent intent){
   String action=intent.getAction();
   if(Intent.ACTION_SCREEN_OFF.equals(action)){
    opening=null;clear();
    if(policy.leave||policy.timeout>0)lock(false);
    return;
   }
   UserHandle changed=intent.getParcelableExtra(Intent.EXTRA_USER,UserHandle.class);
   if(Intent.ACTION_PROFILE_UNAVAILABLE.equals(action)||Intent.ACTION_PROFILE_REMOVED.equals(action)){
    if(changed==null||changed.equals(shown))clear();
    if(changed==null||changed.equals(opening))opening=null;
   }
   check();
  }
 };
 private boolean isHome(){return home.getSystemService(RoleManager.class).isRoleHeld(RoleManager.ROLE_HOME);}
 private UserHandle profile(){
  if(!isHome())return null;
  for(UserHandle user:launcher.getProfiles()){
   LauncherUserInfo info=launcher.getLauncherUserInfo(user);
   if(info!=null&&UserManager.USER_TYPE_PROFILE_PRIVATE.equals(info.getUserType()))return user;
  }
  return null;
 }
 private boolean ready(UserHandle user){
  if(user==null)return false;
  boolean quiet=users.isQuietModeEnabled(user);
  return SpacePolicy.accessible(foreground,user,profile(),locking!=null,quiet,!quiet&&users.isUserUnlocked(user));
 }
 private void say(String s){if(foreground)Toast.makeText(home,s,Toast.LENGTH_SHORT).show();}
 private long now(){return SystemClock.elapsedRealtime();}
 void palette(String name){theme=name;}
 void configure(boolean leave,int seconds,String palette){
  theme=palette;policy.configure(leave,seconds,now());schedule();
 }
 void input(){policy.lastInput=now();}
 void resume(){
  foreground=true;
  if(lockFailed){lockFailed=false;say("Lock not confirmed. Check Android settings.");}
  if(policy.resumed(now()))lock(false);
  if(opening!=null)deadline=Math.min(deadline,now()+10000);
  check();
 }
 void pause(){foreground=false;clear();handler.removeCallbacks(tick);}
 void stop(){
  if(policy.stopped(home.isChangingConfigurations(),opening!=null))lock(false);
 }
 void destroy(){clear();handler.removeCallbacksAndMessages(null);home.unregisterReceiver(events);}
 void homePressed(){opening=null;clear();}
 void command(String action){
  if(!foreground)return;
  input();
  try{
   if(!isHome()){say("Set KRNL as the default Home app first");return;}
   UserHandle user=profile();
   if(user==null){say("Set up Private Space in Android security settings");return;}
   if("lock".equals(action)){lock(true);return;}
   if("status".equals(action)){
    say(locking!=null?"Lock requested":users.isQuietModeEnabled(user)?"Private Space locked":
     ready(user)?"Private Space unlocked":"Private Space unavailable");return;
   }
   if(!"open".equals(action)||dialog!=null)return;
   if(opening!=null){
    check();
    if(opening!=null)say("Waiting for Android to unlock Private Space");
    return;
   }
   if(locking!=null){say("Wait for Private Space to lock");return;}
   if(ready(user)){show(user);return;}
   opening=user;deadline=now()+60000;
   // A false result may mean the OS is displaying its credential challenge.
   if(users.isQuietModeEnabled(user))users.requestQuietModeEnabled(false,user);
   check();
  }catch(RuntimeException e){opening=null;clear();say("Android could not open Private Space");}
 }
 private void lock(boolean manual){
  opening=null;clear();input();
  try{
   UserHandle user=profile();
   if(user==null)return;
   if(users.isQuietModeEnabled(user)){
    if(manual)say("Private Space already locked");
    return;
   }
   if(locking!=null)return;
   if(!users.requestQuietModeEnabled(true,user)){
    lockFailed=!foreground;
    say("Lock failed. Check Android settings.");return;
   }
   locking=user;lockDeadline=now()+8000;
   schedule();
  }catch(RuntimeException e){lockFailed=!foreground;say("Could not lock Private Space");}
 }
 private final Runnable tick=this::check;
 private void schedule(){
  handler.removeCallbacks(tick);
  if(!foreground)return;
  if(opening!=null||locking!=null)handler.postDelayed(tick,250);
  else if(dialog!=null)handler.postDelayed(tick,1000);
  else if(policy.timeout>0)handler.postDelayed(tick,Math.max(100,policy.lastInput+policy.timeout-now()));
 }
 private void check(){
  if(!foreground)return;
  try{
   if(locking!=null){
    if(!locking.equals(profile())||users.isQuietModeEnabled(locking))locking=null;
    else if(now()>lockDeadline){locking=null;say("Lock not confirmed. Check Android settings.");}
   }
   if(shown!=null&&!ready(shown))clear();
   if(opening!=null){
    UserHandle target=opening;
    UserHandle current=profile();
    boolean accessible=target.equals(current)&&ready(target);
    switch(SpacePolicy.unlockStep(target,current,accessible,now(),deadline)){
     case CANCEL: opening=null;break;
     case EXPIRED:
      opening=null;
      say("Private Space did not unlock. Type unlock to try again.");
      break;
     case SHOW: opening=null;show(target);break;
     case WAIT: break;
    }
   }
   if(policy.expired(now())&&opening==null)lock(false);
  }catch(RuntimeException e){
   boolean requested=opening!=null||shown!=null;
   clear();opening=locking=null;input();
   if(requested)say("Cannot access Private Space. Check the default Home app and profile.");
  }
  schedule();
 }
 private void clear(){
  Dialog old=dialog;dialog=null;shown=null;
  if(list!=null){list.setOnItemClickListener(null);list.setAdapter(null);list=null;}
  if(query!=null){query.setText("");query=null;}
  entries.clear();names.clear();
  if(old!=null){old.setOnDismissListener(null);old.dismiss();}
 }
 private int dp(int n){return Math.round(n*home.getResources().getDisplayMetrics().density);}
 private TextView text(String label,int color){
  TextView t=new TextView(home);
  t.setText(label);t.setTextColor(color);t.setTextSize(16);t.setTypeface(Typeface.MONOSPACE);
  t.setGravity(Gravity.CENTER_VERTICAL);t.setMinHeight(dp(52));t.setPadding(dp(8),0,dp(8),0);
  t.setSaveEnabled(false);return t;
 }
 private void filter(){
  if(list==null||query==null)return;
  try{
   if(!ready(shown)){clear();return;}
  }catch(RuntimeException e){clear();return;}
  String q=query.getText().toString().toLowerCase(Locale.ROOT).trim();
  ArrayList<Integer> results=new ArrayList<>();
  for(int i=0;i<names.size();i++)if(names.get(i).toLowerCase(Locale.ROOT).contains(q))results.add(i);
  list.setAdapter(new BaseAdapter(){
   public int getCount(){return results.size();}
   public Integer getItem(int position){return results.get(position);}
   public long getItemId(int position){return position;}
   public View getView(int position,View v,ViewGroup parent){
    return text(names.get(getItem(position)),fg);
   }
  });
 }
 private void launch(int i){
  try{
   if(i<0||i>=entries.size()){clear();return;}
   LauncherActivityInfo target=entries.get(i);
   if(!SpacePolicy.canLaunch(ready(shown),shown,target.getUser())){clear();return;}
   clear();
   policy.privateLaunch=true;
   launcher.startMainActivity(target.getComponentName(),target.getUser(),null,null);
  }catch(RuntimeException e){policy.privateLaunch=false;clear();say("Unable to launch app");}
 }
 private void show(UserHandle user){
  if(!ready(user))return;
  clear();shown=user;input();
  for(LauncherActivityInfo app:launcher.getActivityList(null,user)){
   if(user.equals(app.getUser())&&!home.getPackageName().equals(app.getApplicationInfo().packageName))
    entries.add(app);
  }
  entries.sort(Comparator.comparing(a->a.getLabel().toString(),String.CASE_INSENSITIVE_ORDER));
  for(LauncherActivityInfo app:entries)names.add(app.getLabel().toString());
  if(!ready(user)){clear();return;}
  SurfaceColors colors=SurfaceColors.forTheme(theme);
  boolean light=colors.light;
  bg=colors.bg;fg=colors.fg;accent=colors.accent;
  dialog=new Dialog(home,light?android.R.style.Theme_Material_Light_NoActionBar:android.R.style.Theme_Material_NoActionBar){
   @Override public boolean dispatchTouchEvent(MotionEvent event){input();return super.dispatchTouchEvent(event);}
   @Override public boolean dispatchKeyEvent(KeyEvent event){input();return super.dispatchKeyEvent(event);}
  };
  Window window=dialog.getWindow();
  window.addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
  LinearLayout panel=new LinearLayout(home);
  panel.setOrientation(LinearLayout.VERTICAL);panel.setBackgroundColor(bg);
  panel.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
  panel.setImportantForContentCapture(View.IMPORTANT_FOR_CONTENT_CAPTURE_NO_EXCLUDE_DESCENDANTS);
  panel.setOnApplyWindowInsetsListener((v,insets)->{
   Insets b=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
   v.setPadding(dp(14)+b.left,b.top,dp(14)+b.right,b.bottom);
   return insets;
  });
  window.setDecorFitsSystemWindows(false);
  LinearLayout bar=new LinearLayout(home);
  TextView back=text("‹ Private Space",fg),lock=text("Lock",accent);
  back.setOnClickListener(v->clear());lock.setOnClickListener(v->lock(true));
  bar.addView(back,new LinearLayout.LayoutParams(0,-2,1));bar.addView(lock);
  panel.addView(bar);
  query=new EditText(home);query.setHint("Search private apps");query.setTextColor(fg);query.setHintTextColor(accent);
  query.setSingleLine(true);query.setSaveEnabled(false);query.setLongClickable(false);
  query.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
  query.setImeOptions(EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING|EditorInfo.IME_FLAG_NO_EXTRACT_UI|EditorInfo.IME_ACTION_SEARCH);
  query.addTextChangedListener(new TextWatcher(){
   public void beforeTextChanged(CharSequence s,int start,int count,int after){}
   public void onTextChanged(CharSequence s,int start,int before,int count){}
   public void afterTextChanged(Editable s){input();filter();}
  });
  panel.addView(query);
  list=new ListView(home);list.setSaveEnabled(false);
  panel.addView(list,new LinearLayout.LayoutParams(-1,0,1));
  TextView empty=text(entries.isEmpty()?"No launchable apps in Private Space":"No matching apps",fg);panel.addView(empty);list.setEmptyView(empty);
  list.setOnItemClickListener((p,v,pos,id)->launch((Integer)p.getItemAtPosition(pos)));
  filter();
  if(dialog==null)return;
  dialog.setContentView(panel);
  dialog.setOnDismissListener(d->{if(d==dialog)clear();});
  dialog.show();schedule();
 }
}
