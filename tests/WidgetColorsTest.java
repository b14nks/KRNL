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
  assert checked==17:checked;
  System.out.println("All 17 native widget palettes match launcher background, foreground, accents and corners");
 }
}
