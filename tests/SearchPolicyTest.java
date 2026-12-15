package app.krnl.home;

public class SearchPolicyTest {
 public static void main(String[] args){
  String owner="app.mail/Main";
  assert SearchPolicy.allowed(0,0,true,owner,false);
  for(Integer other:new Integer[]{10,12,null})assert !SearchPolicy.allowed(0,other,true,owner,false);
  assert !SearchPolicy.allowed(null,null,true,owner,false);
  assert !SearchPolicy.allowed(0,0,false,owner,false);
  assert !SearchPolicy.allowed(0,0,true,null,false);
  assert !SearchPolicy.allowed(0,0,true,owner,true);
  for(String q:new String[]{"mail","compose","mail compose","compose mail"})
   assert SearchPolicy.matches(q,"Mail","Compose");
  assert !SearchPolicy.matches("maps","Mail","Compose");
  System.out.println("Current profile, hidden package, disabled shortcut and action matching passed");
 }
}
