package app.folio.home;

public class SpacePolicyTest {
 public static void main(String[] args) {
  String user="private";
  assert SpacePolicy.accessible(true,user,user,false,false,true);
  // Loss of the Home role, a removed/replaced profile, a pending lock, quiet mode,
  // a pending credential check and going to background must each close the drawer.
  assert !SpacePolicy.accessible(true,user,null,false,false,true);
  assert !SpacePolicy.accessible(true,user,"work",false,false,true);
  assert !SpacePolicy.accessible(true,user,user,true,false,true);
  assert !SpacePolicy.accessible(true,user,user,false,true,true);
  assert !SpacePolicy.accessible(true,user,user,false,false,false);
  assert !SpacePolicy.accessible(false,user,user,false,false,true);
  SpacePolicy policy=new SpacePolicy();
  policy.configure(false,0,1);
  assert !policy.expired(Long.MAX_VALUE);
  assert !policy.stopped(false,false);
  policy.configure(true,30,100);
  assert !policy.expired(30099);
  assert policy.expired(30100);
  policy.lastInput=20000;
  assert !policy.expired(31000);
  assert !policy.stopped(true,false);
  assert !policy.stopped(false,true);
  assert policy.stopped(false,false);
  policy.privateLaunch=true;
  assert !policy.stopped(false,false);
  assert policy.resumed(70000);
  assert !policy.resumed(70001);
  policy.configure(false,60,80000);
  policy.privateLaunch=true;
  assert !policy.stopped(false,false);
  assert !policy.resumed(90000);
  assert policy.expired(150000);
  policy.configure(false,-1,0);
  assert !policy.expired(Long.MAX_VALUE);
  System.out.println("Private Space lock policy passed");
 }
}
