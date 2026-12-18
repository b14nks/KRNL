package app.krnl.home;

/** Shared decision points for the Android adapter and local tests. */
final class MediaPolicy {
 static boolean allowed(boolean owner,boolean connected,boolean granted,boolean unlocked,boolean visible){
  return owner&&connected&&granted&&unlocked&&visible;
 }
 static boolean sameOrigin(Object owner,Object postedUser,Object uidUser,int postedUid,int installedUid,
                           Object token,Object activeUserToken,String postedPackage,String sessionPackage,
                           boolean sessionCreatorMatches){
  return owner!=null&&owner.equals(postedUser)&&owner.equals(uidUser)&&postedUid>=0&&postedUid==installedUid
    &&token!=null&&token.equals(activeUserToken)&&postedPackage!=null&&postedPackage.equals(sessionPackage)&&sessionCreatorMatches;
 }
 static int score(boolean playing,boolean buffering,boolean paused){
  return playing?3:buffering?2:paused?1:0;
 }
 static boolean newer(int score,long when,int best,long last){
  return score>0&&(score>best||(score==best&&when>last));
 }
 static boolean supported(String command,boolean playing,boolean canPlay,boolean canPause,boolean toggle,
                          boolean previous,boolean next){
  if("previous".equals(command))return previous;
  if("next".equals(command))return next;
  return "toggle".equals(command)&&(toggle||(playing?canPause:canPlay));
 }
 static boolean artCurrent(int id,int selected,int revision,int current,boolean visible){
  return visible&&id==selected&&revision>0&&revision==current;
 }
 static boolean progress(long position,long duration){return duration>0&&position>=0&&position<=duration;}
 static boolean canSeek(int request,int current,boolean supported,long position,long duration,long target){
  return request==current&&supported&&progress(position,duration)&&progress(target,duration);
 }
 static <T> T adjacent(java.util.List<T> snapshot,T current,int direction,int request,int generation){
  int i=snapshot.indexOf(current);
  if(request!=generation||i<0||snapshot.size()<2||(direction!=1&&direction!=-1))return null;
  return snapshot.get((i+direction+snapshot.size())%snapshot.size());
 }
}
