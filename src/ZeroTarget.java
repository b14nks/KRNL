package app.krnl.home;

final class ZeroTarget {
 static final String ODMT="local.odmt.trips";
 static final String PACKAGE="app.zerohour.android";
 static final String MAIN=PACKAGE+".Main";
 static String type(String pkg,String cls,boolean sameProfile){
  if(!sameProfile)return null;
  if(ODMT.equals(pkg)&&(ODMT+".TripWidget").equals(cls))return "odmt";
  if(!PACKAGE.equals(pkg))return null;
  if((PACKAGE+".ClockWidget").equals(cls))return "clock";
  if((PACKAGE+".AlarmWidget").equals(cls))return "alarm";
  return null;
 }
}
