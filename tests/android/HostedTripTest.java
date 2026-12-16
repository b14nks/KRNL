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
    assertEquals(palette.bg,((GradientDrawable)root.getBackground()).getColor().getDefaultColor());
    assertEquals(palette.fg,miles.getCurrentTextColor());
    assertEquals(palette.secondary,title.getCurrentTextColor());
    assertEquals(palette.accent,((GradientDrawable)action.getBackground()).getColor().getDefaultColor());
    assertEquals(palette.bg,action.getCurrentTextColor());
    assertEquals(state[0],title.getText().toString());assertEquals(state[1],miles.getText().toString());
    clicks.clear();action.performClick();review.performClick();
    assertEquals(Arrays.asList(state[2],"open"),clicks);
   }
   themes++;
  }
  assertEquals(20,themes);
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
