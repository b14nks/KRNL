package app.krnl.home;
import java.util.*;
public class ZeroTargetTest {
 public static void main(String[] args){
  String old="app.pulseclock.android",current="app.zerohour.android";
  assert ZeroTarget.MAIN.equals(current+".Main");
  for(String[] packages:new String[][]{{old,current},{current},{old},{}}){
   Map<String,String> accepted=new HashMap<>();
   for(String p:packages)for(String cls:new String[]{".ClockWidget",".AlarmWidget"}){
    String type=ZeroTarget.type(p,p+cls,true);
    if(type!=null)accepted.put(type,p);
   }
   if(Arrays.asList(packages).contains(current)){
    assert current.equals(accepted.get("clock"));
    assert current.equals(accepted.get("alarm"));
   }else assert accepted.isEmpty();
  }
  assert ZeroTarget.type(old,old+".AlarmWidget",true)==null;
  assert ZeroTarget.type(current,old+".ClockWidget",true)==null;
  assert ZeroTarget.type(current,current+".ClockWidget",false)==null;
  assert ZeroTarget.type(current,current+".OtherWidget",true)==null;
  String odmt="local.odmt.trips";
  assert "odmt".equals(ZeroTarget.type(odmt,odmt+".TripWidget",true));
  assert ZeroTarget.type(odmt,odmt+".TripWidget",false)==null;
  assert ZeroTarget.type(current,odmt+".TripWidget",true)==null;
  assert ZeroTarget.type(odmt,odmt+".Home",true)==null;
  System.out.println("ZeroHour provider, stale origin, profile and launch component checks passed");
 }
}
