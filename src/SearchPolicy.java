package app.krnl.home;

import java.util.Locale;

final class SearchPolicy {
 static boolean allowed(Object self,Object profile,boolean enabled,String owner,boolean hidden){
  return self!=null&&self.equals(profile)&&enabled&&owner!=null&&!owner.isEmpty()&&!hidden;
 }
 static boolean matches(String query,String app,String action){
  String a=app.toLowerCase(Locale.ROOT),b=action.toLowerCase(Locale.ROOT);
  return (a+" "+b).contains(query)||(b+" "+a).contains(query);
 }
}
