package app.krnl.home;

import android.appwidget.*;
import android.content.*;
import android.content.res.Resources;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;
import java.lang.reflect.*;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import org.robolectric.util.ReflectionHelpers;
import static org.junit.Assert.*;

// The simulator loads ODMT's compiled resource APK. No GPS data or real trips.
@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class HostedTripTest {
 @Test public void palettesAndActions() throws Exception {
  Home home=Robolectric.buildActivity(Home.class).get();
  if(ZeroTarget.PACKAGE.equals(home.getPackageName())){
   checkClocks(home);
   return;
  }
  ZeroHourHost host=new ZeroHourHost(home,null);
  String pkg=ZeroTarget.ODMT;
  Resources res=home.getResources();
  int layout=res.getIdentifier("trip_widget","layout",pkg);
  assertTrue("Compile against the ODMT widget resource APK",layout!=0);
  Class<?> type=Class.forName("app.krnl.home.ZeroHourHost$ThemedWidget");
  Constructor<?> constructor=type.getDeclaredConstructor(ZeroHourHost.class,Context.class,String.class);
  constructor.setAccessible(true);
  AppWidgetHostView widget=(AppWidgetHostView)constructor.newInstance(host,home,pkg);
  AppWidgetProviderInfo info=new AppWidgetProviderInfo();
  android.content.pm.ActivityInfo provider=new android.content.pm.ActivityInfo();
  provider.applicationInfo=home.getApplicationInfo();
  ReflectionHelpers.setField(info,"providerInfo",provider);
  info.provider=new ComponentName(pkg,pkg+".TripWidget");
  widget.setAppWidget(1,info);
  assertEquals(info,widget.getAppWidgetInfo());
  assertEquals(android.os.Process.myUserHandle(),info.getProfile());
  assertNotNull(ReflectionHelpers.getField(widget,"resources"));
  List<AppWidgetHostView> bound=ReflectionHelpers.getField(host,"bound");
  bound.add(widget);
  View root=LayoutInflater.from(home).inflate(layout,widget,false);
  widget.addView(root);
  assertSame(root,widget.findViewById(res.getIdentifier("trip_root","id",pkg)));
  TextView title=root.findViewById(res.getIdentifier("trip_title","id",pkg));
  TextView miles=root.findViewById(res.getIdentifier("trip_miles","id",pkg));
  TextView action=root.findViewById(res.getIdentifier("trip_action","id",pkg));
  View review=root.findViewById(res.getIdentifier("trip_open","id",pkg));
  List<String> clicks=new ArrayList<>();
  review.setOnClickListener(v->clicks.add("open"));
  action.setOnClickListener(v->clicks.add(action.getText().toString()));
  int themes=0;
  for(String line:Files.readAllLines(Paths.get("assets/style.css"))){
   Matcher name=Pattern.compile("^\\[data-theme=\"([^\"]+)\"\\]\\{--bg:.*").matcher(line);
   if(!name.matches())continue;
   SurfaceColors palette=SurfaceColors.forTheme(name.group(1));
   for(String[] state:new String[][]{{"This month","24.3 mi","Start trip"},{"Tracking · GPS","2.1 mi","Stop trip"},{"Trip ended","3.0 mi","Review trip"}}){
    title.setText(state[0]);miles.setText(state[1]);action.setText(state[2]);
    host.theme(palette);
    GradientDrawable card=(GradientDrawable)root.getBackground(),button=(GradientDrawable)action.getBackground();
    if(palette.aero){
     assertTrue(android.graphics.Color.alpha(card.getColors()[1])<255);
     int tint=button.getColors()[0];
     assertEquals(state[2].startsWith("Stop")?0xffc54128:state[2].startsWith("Start")?0xff397b16:0xff1674ac,tint);
     assertEquals(0xffffffff,action.getCurrentTextColor());
    }else{
     assertEquals(palette.bg,card.getColor().getDefaultColor());
     assertEquals(palette.accent,button.getColor().getDefaultColor());
     assertEquals(palette.bg,action.getCurrentTextColor());
    }
    assertEquals(palette.fg,miles.getCurrentTextColor());
    assertEquals(palette.secondary,title.getCurrentTextColor());
    assertEquals(state[0],title.getText().toString());assertEquals(state[1],miles.getText().toString());
    clicks.clear();action.performClick();review.performClick();
    assertEquals(Arrays.asList(state[2],"open"),clicks);
   }
   themes++;
  }
  assertEquals(20,themes);
  Map<String,Integer> active=ReflectionHelpers.getField(host,"active");
  active.put("odmt",1);
  LinearLayout strip=ReflectionHelpers.getField(host,"strip");
  host.configure(4,"odmt");
  assertSame(widget,strip.getChildAt(0));
  int tall=widget.getLayoutParams().height;
  assertEquals(View.VISIBLE,strip.getVisibility());
  assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,widget.getImportantForAccessibility());
  widget.setOnClickListener(v->clicks.add("clicked"));
  clicks.clear();
  for(int kind:new int[]{MotionEvent.ACTION_DOWN,MotionEvent.ACTION_UP}){
   MotionEvent event=MotionEvent.obtain(0,1,kind,5,5,0);
   assertTrue(widget.dispatchTouchEvent(event));
   event.recycle();
  }
  assertTrue(clicks.isEmpty());
  host.configure(0,"");
  assertEquals(View.GONE,strip.getVisibility());
  assertTrue(widget.getLayoutParams().height<tall);
  for(String key:new String[]{"Clock","Alarm"}){
   AppWidgetHostView item=(AppWidgetHostView)constructor.newInstance(host,home,ZeroTarget.PACKAGE);
   AppWidgetProviderInfo p=new AppWidgetProviderInfo();
   ReflectionHelpers.setField(p,"providerInfo",provider);
   p.provider=new ComponentName(ZeroTarget.PACKAGE,ZeroTarget.PACKAGE+"."+key+"Widget");
   int id=bound.size()+1;
   item.setAppWidget(id,p);bound.add(item);active.put(key.toLowerCase(Locale.ROOT),id);
  }
  host.display(true);
  host.configure(24,"");
  assertSame(widget,strip.getChildAt(0));
  assertSame(bound.get(2),((LinearLayout)strip.getChildAt(1)).getChildAt(0));
  host.configure(0,"clock");
  assertEquals(1,strip.getChildCount());
  assertEquals(1,((LinearLayout)strip.getChildAt(0)).getChildCount());
  host.configure(0,"unknown");
  assertSame(bound.get(1),((LinearLayout)strip.getChildAt(0)).getChildAt(0));
  assertSame(widget,strip.getChildAt(1));
  assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO,widget.getImportantForAccessibility());
  assertEquals(1,widget.getAppWidgetId());
 }
 private void checkClocks(Home home)throws Exception{
  ZeroHourHost host=new ZeroHourHost(home,null);
  String pkg=ZeroTarget.PACKAGE;
  Resources res=home.getResources();
  Constructor<?> ctor=Class.forName("app.krnl.home.ZeroHourHost$ThemedWidget")
   .getDeclaredConstructor(ZeroHourHost.class,Context.class,String.class);
  ctor.setAccessible(true);
  List<AppWidgetHostView> bound=ReflectionHelpers.getField(host,"bound");
  Map<String,Integer> active=ReflectionHelpers.getField(host,"active");
  for(String kind:new String[]{"clock","alarm"}){
   boolean clock=kind.equals("clock");
   AppWidgetHostView widget=(AppWidgetHostView)ctor.newInstance(host,home,pkg);
   AppWidgetProviderInfo info=new AppWidgetProviderInfo();
   android.content.pm.ActivityInfo provider=new android.content.pm.ActivityInfo();
   provider.applicationInfo=home.getApplicationInfo();
   ReflectionHelpers.setField(info,"providerInfo",provider);
   info.provider=new ComponentName(pkg,pkg+(clock?".ClockWidget":".AlarmWidget"));
   int id=clock?1:2;
   widget.setAppWidget(id,info);
   View card=LayoutInflater.from(home).inflate(res.getIdentifier(kind+"_widget","layout",pkg),widget,false);
   widget.addView(card);bound.add(widget);active.put(kind,id);
   TextView time=card.findViewById(res.getIdentifier(clock?"widget_time":"next_time","id",pkg));
   if(!clock)time.setText("07:15");
   List<String> clicks=new ArrayList<>();
   card.setOnClickListener(v->clicks.add(kind));
   for(String theme:new String[]{"Paper","Frutiger Aero","Frutiger Aero|#000000|#ffffff|#ffffff|#ffffff"}){
    SurfaceColors palette=SurfaceColors.forTheme(theme);
    host.theme(palette);
    GradientDrawable bg=(GradientDrawable)card.getBackground();
    if(palette.aero)assertTrue(android.graphics.Color.alpha(bg.getColors()[1])<255);
    else assertEquals(palette.bg,bg.getColor().getDefaultColor());
    assertEquals(palette.fg,time.getCurrentTextColor());
    if(!clock)assertEquals("07:15",time.getText().toString());
    card.performClick();
   }
   assertEquals(Arrays.asList(kind,kind,kind),clicks);
   host.configure(id,kind);
   host.configure(id,"");
   assertEquals(bound.size(),((LinearLayout)host.strip.getChildAt(0)).getChildCount());
  }
 }
 @Test public void macroGuards(){
  Home home=Robolectric.buildActivity(Home.class).get();
  MacroControls c=new MacroControls(home);
  assertFalse(c.control("volume",50,true).isEmpty());
  c.foreground(true);
  assertFalse(c.control("volume",101,true).isEmpty());
  assertFalse(c.control("brightness",0,true).isEmpty());
  assertFalse(c.control("private",1,true).isEmpty());
  assertFalse(c.control("shell",1,true).isEmpty());
  assertEquals("",c.control("volume",40,false));
  assertEquals("",c.control("volume",40,true));
  c.foreground(false);
  assertFalse(c.control("dnd",1,true).isEmpty());
 }
}
