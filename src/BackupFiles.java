package app.krnl.home;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.json.JSONObject;

final class BackupFiles {
 static final int CREATE=731,OPEN=732;
 private final Home home;
 private int ticket,waiting;
 private byte[] sealed;
 BackupFiles(Home h){home=h;}
 private void report(int id,String status,String payload){
  home.runOnUiThread(()->{
   if(id!=ticket||home.isDestroyed())return;
   home.js("window.backupResult?.("+id+",'"+status+"',"+JSONObject.quote(payload)+")");
  });
 }
 private void choose(int id,int request){
  if(id!=ticket||home.isDestroyed())return;
  Intent picker=new Intent(request==CREATE?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT);
  picker.addCategory(Intent.CATEGORY_OPENABLE);
  picker.setType(request==CREATE?"application/octet-stream":"*/*");
  if(request==CREATE)picker.putExtra(Intent.EXTRA_TITLE,"KRNL.krnl");
  waiting=request;
  try{home.startActivityForResult(picker,request);}
  catch(RuntimeException e){waiting=0;sealed=null;report(id,"fileError","");}
 }
 @JavascriptInterface public void write(int id,String password,String json){
  home.runOnUiThread(()->{
   if(home.isDestroyed()||waiting!=0)return;
   ticket=id;sealed=null;
   home.pool.execute(()->{
    char[] pass=password.toCharArray();
    byte[] clear=json.getBytes(StandardCharsets.UTF_8);
    try{
     byte[] result=BackupCipher.seal(pass,clear);
     home.runOnUiThread(()->{
      if(ticket==id&&!home.isDestroyed()){sealed=result;choose(id,CREATE);}
     });
    }catch(Exception e){report(id,"sealError","");}
    finally{Arrays.fill(pass,(char)0);Arrays.fill(clear,(byte)0);}
   });
  });
 }
 @JavascriptInterface public void pick(int id){
  home.runOnUiThread(()->{
   if(waiting!=0)return;
   ticket=id;sealed=null;choose(id,OPEN);
  });
 }
 @JavascriptInterface public void cancel(int id){
  home.runOnUiThread(()->{if(ticket==id){ticket=0;sealed=null;}});
 }
 @JavascriptInterface public void unlock(int id,String password){
  home.runOnUiThread(()->{
   if(home.isDestroyed()||id!=ticket||waiting!=0||sealed==null){report(id,"fileError","");return;}
   byte[] file=sealed;
   home.pool.execute(()->{
    char[] pass=password.toCharArray();
    byte[] clear=null;
    try{
     clear=BackupCipher.open(pass,file);
     String json=new String(clear,StandardCharsets.UTF_8);
     home.runOnUiThread(()->{if(ticket==id){sealed=null;report(id,"ready",json);}});
    }catch(Exception e){report(id,"invalid","");}
    finally{Arrays.fill(pass,(char)0);if(clear!=null)Arrays.fill(clear,(byte)0);}
   });
  });
 }
 void result(int request,int result,Intent data){
  if(request!=waiting)return;
  waiting=0;
  int id=ticket;
  byte[] file=sealed;sealed=null;
  if(id==0)return;
  Uri uri=data==null?null:data.getData();
  if(result!=Activity.RESULT_OK){report(id,"cancel","");return;}
  if(uri==null||!"content".equals(uri.getScheme())){report(id,"fileError","");return;}
  home.pool.execute(()->{
   try{
    if(request==CREATE){
     if(file==null)throw new IOException();
     try(OutputStream out=home.getContentResolver().openOutputStream(uri,"wt")){out.write(file);}
     report(id,"saved","");
    }else{
     byte[] bytes;
     try(InputStream in=home.getContentResolver().openInputStream(uri)){bytes=read(in);}
     home.runOnUiThread(()->{if(ticket==id){sealed=bytes;report(id,"password","");}});
    }
   }catch(Exception e){report(id,"fileError","");}
  });
 }
 static byte[] read(InputStream in)throws IOException{
  ByteArrayOutputStream out=new ByteArrayOutputStream();
  byte[] buf=new byte[8192];
  for(int n;(n=in.read(buf))!=-1;){
   if(n==0||out.size()+n>BackupCipher.MAX_FILE)throw new IOException();
   out.write(buf,0,n);
  }
  if(out.size()==0)throw new IOException();
  return out.toByteArray();
 }
}
