package app.krnl.home;

import android.content.Context;
import android.security.keystore.*;
import android.util.AtomicFile;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.Arrays;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

// One record per launcher setting group. Bind ciphertext to its name and format.
final class LocalVault {
 private static final String ALIAS="krnl.local.v1";
 private static final String PREFIX="v1:";
 private final Context context;
 private final SecretKey testKey;
 LocalVault(Context context){this(context,null);}
 LocalVault(Context context,SecretKey key){this.context=context;testKey=key;}

 private static synchronized SecretKey key(boolean create)throws Exception{
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");
  store.load(null);
  if(store.containsAlias(ALIAS))return (SecretKey)store.getKey(ALIAS,null);
  if(!create)throw new GeneralSecurityException();
  KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
  generator.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
   .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
   .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
  return generator.generateKey();
 }
 private Cipher cipher(String name,byte[] iv)throws Exception{
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  SecretKey secret=testKey!=null?testKey:key(iv==null);
  if(iv==null)c.init(Cipher.ENCRYPT_MODE,secret);
  else c.init(Cipher.DECRYPT_MODE,secret,new GCMParameterSpec(128,iv));
  c.updateAAD((PREFIX+name).getBytes(StandardCharsets.UTF_8));
  return c;
 }
 String seal(String name,String text)throws Exception{
  Cipher c=cipher(name,null);
  byte[] body=c.doFinal(text.getBytes(StandardCharsets.UTF_8));
  return PREFIX+Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+"."+Base64.encodeToString(body,Base64.NO_WRAP);
 }
 String open(String name,String record)throws Exception{
  if(!record.startsWith(PREFIX))throw new GeneralSecurityException();
  int split=record.indexOf('.');
  byte[] iv=Base64.decode(record.substring(PREFIX.length(),split),Base64.NO_WRAP);
  if(iv.length!=12)throw new GeneralSecurityException();
  return new String(cipher(name,iv).doFinal(Base64.decode(record.substring(split+1),Base64.NO_WRAP)),StandardCharsets.UTF_8);
 }
 private AtomicFile file(String name){
  if(!"krnl".equals(name)&&!"krnlUsage".equals(name)&&!"krnlPeriods".equals(name)&&!"cache".equals(name))
   throw new IllegalArgumentException();
  return new AtomicFile(new File(context.getNoBackupFilesDir(),"vault-"+name));
 }
 // Empty means absent. A failed authenticated read must never look like a new install.
 @JavascriptInterface public synchronized String read(String name){
  try{
   AtomicFile f=file(name);
   if(!f.getBaseFile().exists()&&!new File(f.getBaseFile()+".bak").exists())return "";
   return open(name,new String(f.readFully(),StandardCharsets.US_ASCII));
  }catch(Exception e){return null;}
 }
 @JavascriptInterface public boolean remove(String name){return write(name,null);}
 @JavascriptInterface public synchronized boolean write(String name,String value){
  try{
   AtomicFile f=file(name);
   if(value==null){
    f.delete();
    return !f.getBaseFile().exists()&&!new File(f.getBaseFile()+".bak").exists();
   }
   if(value.isEmpty())return false;
   byte[] encoded=seal(name,value).getBytes(StandardCharsets.US_ASCII);
   FileOutputStream out=f.startWrite();
   try{out.write(encoded);f.finishWrite(out);}
   catch(Exception e){f.failWrite(out);return false;}
   return Arrays.equals(encoded,f.readFully());
  }catch(Exception e){return false;}
 }
}
