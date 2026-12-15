package app.krnl.home;

import java.nio.file.*;
import java.util.regex.*;

public class WidgetColorsTest {
 public static void main(String[] args)throws Exception{
  int checked=0;
  Pattern theme=Pattern.compile("^\\[data-theme=\"([^\"]+)\"\\]\\{--bg:.*");
  for(String line:Files.readAllLines(Paths.get("assets/style.css"))){
   Matcher m=theme.matcher(line);
   if(!m.matches())continue;
   SurfaceColors c=SurfaceColors.forTheme(m.group(1));
   assert line.contains(String.format("--bg:#%06x;",c.bg&0xffffff)):m.group(1);
   assert line.contains(String.format("--fg:#%06x;",c.fg&0xffffff)):m.group(1);
   assert line.contains(String.format("--accent:#%06x;",c.accent&0xffffff)):m.group(1);
   assert line.contains(String.format("--secondary:#%06x;",c.secondary&0xffffff)):m.group(1);
   assert line.contains("--radius:"+c.radius+"px;"):m.group(1);
   checked++;
  }
  assert checked==19:checked;
  SurfaceColors edited=SurfaceColors.forTheme("Nothing|#ffffff|#000000|#663300|#333333");
  assert edited.light&&edited.bg==0xffffffff&&edited.accent==0xff663300&&edited.radius==24;
  assert SurfaceColors.forTheme("Nothing|#FFFFFF|#EEEEEE|#aaaaaa|#000000").bg==0xff101010;
  assert SurfaceColors.forTheme("Paper|malformed").bg==0xfff6f5ed;
  System.out.println("All 19 native widget palettes match launcher background, foreground, accents and corners");
 }
}
