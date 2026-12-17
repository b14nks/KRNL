package app.krnl.home;

import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import javax.net.ssl.HttpsURLConnection;

final class ProtonFeed {
 private static final String KEY="krnl.proton.ics.v1";
 private final Home home;
 private final SharedPreferences prefs;
 private int generation;
 private String pending,body;
 private volatile boolean enabled;

 ProtonFeed(Home h){
  home=h;prefs=h.getSharedPreferences("protonFeed",Context.MODE_PRIVATE);
  enabled=prefs.contains("sealed");
 }
 boolean enabled(){return enabled;}
 private SecretKey key(boolean create)throws Exception{
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
  if(store.containsAlias(KEY))return (SecretKey)store.getKey(KEY,null);
  if(!create)throw new GeneralSecurityException();
  KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
  gen.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
   .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
  return gen.generateKey();
 }
 private String seal(String link)throws Exception{
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.ENCRYPT_MODE,key(true));
  return Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+"."+
   Base64.encodeToString(c.doFinal(link.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
 }
 private String readLink()throws Exception{
  String[] fields=prefs.getString("sealed","").split("[.]");
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Base64.decode(fields[0],Base64.NO_WRAP)));
  return new String(c.doFinal(Base64.decode(fields[1],Base64.NO_WRAP)),StandardCharsets.UTF_8);
 }
 private String download(URL url)throws IOException{
  HttpsURLConnection conn=(HttpsURLConnection)url.openConnection();
  conn.setInstanceFollowRedirects(false);conn.setUseCaches(false);
  conn.setRequestProperty("Accept","text/calendar, */*;q=0.5");
  conn.setConnectTimeout(10000);conn.setReadTimeout(15000);
  try{
   int status=conn.getResponseCode();
   if(status==403||status==404||status==410)throw new FileNotFoundException();
   if(status!=200)throw new IOException();
   try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buffer=new byte[8192];int n;
    while((n=in.read(buffer))!=-1){
     if(out.size()+n>5242880)throw new EOFException();
     out.write(buffer,0,n);
    }
    return out.toString("UTF-8");
   }
  }finally{conn.disconnect();}
 }
 synchronized int fetch(String input){
  int id=++generation;
  pending=body=null;
  home.pool.execute(()->{
   String error="network";
   try{
    boolean change=!input.isEmpty();
    if(!change)error="key";
    String raw=change?input:readLink();
    error="invalid";
    URL url=ProtonLink.parse(raw);
    error="network";
    String text=download(url);
    error="key";
    String candidate=change?seal(url.toExternalForm()):null;
    synchronized(this){
     if(generation!=id)return;
     body=text;pending=candidate;
    }
    home.js("window.protonResult?.("+id+",'ready')");
    return;
   }catch(FileNotFoundException e){error="expired";}
    catch(EOFException e){error="size";}
    catch(Exception ignored){}
   home.js("window.protonResult?.("+id+",'"+error+"')");
  });
  return id;
 }
 synchronized String take(int id){
  if(id!=generation)return null;
  String result=body;body=null;return result;
 }
 synchronized boolean finish(int id,boolean success){
  if(id!=generation)return false;
  if(success&&pending!=null){
   prefs.edit().putString("sealed",pending).apply();
   enabled=true;
  }
  cancel();
  return success&&enabled;
 }
 synchronized void cancel(){generation++;pending=body=null;}
 synchronized boolean disconnect(){
  cancel();enabled=false;
  return prefs.edit().clear().commit();
 }
}
