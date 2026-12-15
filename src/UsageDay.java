package app.krnl.home;

import java.util.*;

// Count only one foreground app at a time. A transition to any excluded app
// closes the previous interval without recording the new app.
final class UsageDay {
 private final long start,end;
 private final Set<String> allowed;
 private final Map<String,Long> totals=new HashMap<>();
 private String current;
 private long since;
 private boolean interactive=true,unlocked=true;
 UsageDay(long midnight,long now,Set<String> allowed){
  start=midnight;end=now;this.allowed=allowed;
 }
 void resume(String pkg,long at){
  close(at);
  if(interactive&&unlocked&&pkg!=null&&allowed.contains(pkg)){current=pkg;since=at;}
 }
 void pause(String pkg,long at){if(current!=null&&current.equals(pkg))close(at);}
 void screen(boolean on,long at){close(at);interactive=on;}
 void keyguard(boolean showing,long at){close(at);unlocked=!showing;}
 void close(long at){
  if(current==null)return;
  long interval=Math.min(at,end)-Math.max(since,start);
  if(interval>0)totals.merge(current,interval,Long::sum);
  current=null;
 }
 Map<String,Long> results(){return Collections.unmodifiableMap(totals);}
}
