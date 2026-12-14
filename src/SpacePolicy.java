package app.krnl.home;

/** Lock decisions use monotonic time. No private app names or identifiers are stored. */
final class SpacePolicy {
 // Every access must still refer to the same OS-identified private profile.
 static boolean accessible(boolean foreground,Object expected,Object current,boolean locking,
                           boolean quiet,boolean unlocked){
  return foreground&&expected!=null&&expected.equals(current)&&!locking&&!quiet&&unlocked;
 }
 enum UnlockStep { WAIT, SHOW, CANCEL, EXPIRED }
 // A system unlock request can pause Home. Keep waiting for the same profile
 // until Android confirms it is accessible or the request expires.
 static UnlockStep unlockStep(Object requested,Object current,boolean accessible,long now,long deadline){
  if(requested==null||!requested.equals(current))return UnlockStep.CANCEL;
  if(now>=deadline)return UnlockStep.EXPIRED;
  return accessible?UnlockStep.SHOW:UnlockStep.WAIT;
 }
 static boolean canLaunch(boolean accessible,Object drawer,Object target){
  return accessible&&drawer!=null&&drawer.equals(target);
 }
 boolean leave, privateLaunch, lockOnReturn;
 long timeout, lastInput;
 void configure(boolean leave,int seconds,long now){
  this.leave=leave;
  timeout=(seconds==30||seconds==60||seconds==300||seconds==900)?seconds*1000L:0;
  lastInput=now;
 }
 boolean stopped(boolean changing,boolean authenticating){
  boolean shouldLock=leave&&!changing&&!authenticating;
  lockOnReturn=shouldLock&&privateLaunch;
  privateLaunch=false;
  return shouldLock&&!lockOnReturn;
 }
 boolean resumed(long now){
  boolean lock=lockOnReturn;
  privateLaunch=lockOnReturn=false;
  lastInput=now;
  return lock;
 }
 boolean expired(long now){return timeout>0&&now-lastInput>=timeout;}
}
