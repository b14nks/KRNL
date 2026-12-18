package app.krnl.home;
public class MediaPolicyTest {
 public static void main(String[] args){
  assert MediaPolicy.allowed(true,true,true,true,true);
  for(int i=0;i<5;i++)assert !MediaPolicy.allowed(i!=0,i!=1,i!=2,i!=3,i!=4);
  assert MediaPolicy.sameOrigin(0,0,0,111,111,"t","t","player","player",true);
  assert !MediaPolicy.sameOrigin(0,12,12,1200111,111,"t","t","player","player",true);
  assert !MediaPolicy.sameOrigin(0,0,12,1200111,111,"t","t","player","player",true);
  assert !MediaPolicy.sameOrigin(0,0,0,111,111,"t","foreign","player","player",true);
  assert !MediaPolicy.sameOrigin(0,0,0,111,111,"t","t","player","other",true);
  assert !MediaPolicy.sameOrigin(0,0,0,111,111,null,null,"player","player",true);
  assert !MediaPolicy.sameOrigin(0,null,0,111,111,"t","t","player","player",true);
  assert !MediaPolicy.sameOrigin(0,0,0,111,111,"t","t","player","player",false);
  int playing=MediaPolicy.score(true,false,false),paused=MediaPolicy.score(false,false,true);
  assert MediaPolicy.newer(playing,1,paused,9999);
  assert !MediaPolicy.newer(paused,9999,playing,1);
  assert MediaPolicy.newer(playing,20,playing,10);
  assert !MediaPolicy.newer(0,20,0,0);
  assert MediaPolicy.supported("toggle",true,false,true,false,false,false);
  assert !MediaPolicy.supported("toggle",false,false,true,false,false,false);
  assert !MediaPolicy.supported("next",true,true,true,true,true,false);
  assert MediaPolicy.supported("previous",true,false,false,false,true,false);
  assert MediaPolicy.artCurrent(3,3,5,5,true);
  java.util.List<String> sessions=java.util.Arrays.asList("a","b","c");
  assert "b".equals(MediaPolicy.adjacent(sessions,"a",1,2,2));
  assert "c".equals(MediaPolicy.adjacent(sessions,"a",-1,2,2));
  assert MediaPolicy.adjacent(sessions,"other",1,2,2)==null;
  assert MediaPolicy.adjacent(sessions,"a",1,1,2)==null;
  assert MediaPolicy.adjacent(sessions,"a",0,2,2)==null;
  assert MediaPolicy.canSeek(5,5,true,0,100,80);
  assert !MediaPolicy.canSeek(4,5,true,0,100,80);
  assert !MediaPolicy.canSeek(5,5,false,0,100,80);
  assert !MediaPolicy.canSeek(5,5,true,-1,100,80);
  assert !MediaPolicy.canSeek(5,5,true,0,0,0);
  assert !MediaPolicy.canSeek(5,5,true,0,100,101);
  assert !MediaPolicy.artCurrent(2,3,5,5,true);
  assert !MediaPolicy.artCurrent(3,3,4,5,true);
  assert !MediaPolicy.artCurrent(3,3,0,0,true);
  assert !MediaPolicy.artCurrent(3,3,5,5,false);
  assert MediaPolicy.progress(45000,120000);
  assert !MediaPolicy.progress(-1,120000);
  assert !MediaPolicy.progress(0,0);
  assert !MediaPolicy.progress(2000,1000);
  System.out.println("Media permission, origin, priority, capability and timing checks passed");
 }
}
