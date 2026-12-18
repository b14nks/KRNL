package app.krnl.home;

final class NoticePolicy {
 static boolean sameBatch(String group,String pkg,boolean wasClearable,boolean stillClearable,boolean unchanged){
  return group!=null&&group.equals(pkg)&&wasClearable&&stillClearable&&unchanged;
 }
 static boolean allowed(boolean enabled,boolean owner,boolean foreground,boolean unlocked,
                        boolean granted,boolean connected){
  return enabled&&owner&&foreground&&unlocked&&granted&&connected;
 }
 static boolean origin(Object owner,Object posted,Object uidUser,int uid,int installed,
                       String pkg,String op,String[] owners,boolean included){
  return included&&owner!=null&&owner.equals(posted)&&owner.equals(uidUser)&&uid>=0&&uid==installed
    &&pkg!=null&&!pkg.isEmpty()&&pkg.equals(op)&&owners!=null&&owners.length==1&&pkg.equals(owners[0]);
 }
 static boolean creator(Object owner,Object user,int uid,int creator,String pkg,String source){
  return owner!=null&&owner.equals(user)&&uid>=0&&uid==creator&&pkg!=null&&pkg.equals(source);
 }
 static boolean preview(boolean center,boolean optedIn,boolean isPublic){
  return center&&optedIn&&isPublic;
 }
}
