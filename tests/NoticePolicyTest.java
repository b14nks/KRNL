package app.krnl.home;

public class NoticePolicyTest {
 public static void main(String[] args){
  assert NoticePolicy.allowed(true,true,true,true,true,true);
  for(int i=0;i<6;i++)assert !NoticePolicy.allowed(i!=0,i!=1,i!=2,i!=3,i!=4,i!=5);
  String a="example.app";
  String[] packages={a};
  assert NoticePolicy.origin(0,0,0,12000,12000,a,a,packages,true);
  for(Integer other:new Integer[]{null,10,12}){
   assert !NoticePolicy.origin(0,other,0,12000,12000,a,a,packages,true);
   assert !NoticePolicy.origin(0,0,other,12000,12000,a,a,packages,true);
   assert !NoticePolicy.creator(0,other,12000,12000,a,a);
  }
  assert !NoticePolicy.origin(0,0,0,12000,12001,a,a,packages,true);
  assert !NoticePolicy.origin(0,0,0,12000,12000,a,"delegate",packages,true);
  assert !NoticePolicy.origin(0,0,0,12000,12000,a,a,new String[]{a,"shared"},true);
  assert !NoticePolicy.origin(0,0,0,12000,12000,a,a,packages,false);
  assert !NoticePolicy.origin(0,0,0,12000,12000,a,a,null,true);
  assert !NoticePolicy.creator(0,0,12000,12000,a,"other");
  assert !NoticePolicy.creator(0,0,12000,11000,a,a);
  assert NoticePolicy.creator(0,0,12000,12000,a,a);
  assert NoticePolicy.preview(true,true,true);
  assert NoticePolicy.sameBatch(a,a,true,true,true);
  assert !NoticePolicy.sameBatch(a,"other",true,true,true);
  for(int i=0;i<3;i++)assert !NoticePolicy.sameBatch(a,a,i!=0,i!=1,i!=2);
  for(int i=0;i<3;i++)assert !NoticePolicy.preview(i!=0,i!=1,i!=2);
  System.out.println("Notice policy: opt-in, grant, lock, profile, UID, delegates, exclusions and preview checks passed");
 }
}
