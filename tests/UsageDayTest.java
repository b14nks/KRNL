package app.krnl.home;
import java.util.*;
public class UsageDayTest {
 public static void main(String[] args){
  UsageDay day=new UsageDay(100,600,new HashSet<>(Arrays.asList("A","B")));
  day.resume("A",50);day.resume("hidden",150);day.pause("hidden",200);
  day.resume("A",220);day.resume("B",250);day.pause("A",265);
  day.screen(false,300);day.resume("A",315);day.screen(true,330);
  day.keyguard(true,350);day.resume("A",360);day.keyguard(false,400);
  day.resume("B",420);day.resume(null,450);day.resume("A",590);day.pause("A",700);
  assert day.results().size()==2;
  assert day.results().get("A")==90;
  assert day.results().get("B")==80;
 }
}
