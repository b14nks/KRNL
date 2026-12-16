package app.krnl.home;

import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

// Version 1 fixes the KDF and cost. Never accept attacker-supplied iteration counts.
final class BackupCipher {
 static final int LIMIT=512*1024;
 private static final byte[] MAGIC={'K','R','N','L',1};
 private static final int HEADER=MAGIC.length+16+12;
 static final int MAX_FILE=LIMIT+HEADER+16;
 static byte[] seal(char[] password,byte[] clear)throws GeneralSecurityException{
  if(clear.length==0||clear.length>LIMIT)throw new GeneralSecurityException();
  byte[] header=new byte[HEADER];
  new SecureRandom().nextBytes(header);
  System.arraycopy(MAGIC,0,header,0,MAGIC.length);
  byte[] encrypted=transform(Cipher.ENCRYPT_MODE,password,header,clear,0);
  return ByteBuffer.allocate(HEADER+encrypted.length).put(header).put(encrypted).array();
 }
 static byte[] open(char[] password,byte[] file)throws GeneralSecurityException{
  if(file.length<=HEADER+16||file.length>MAX_FILE||!Arrays.equals(MAGIC,Arrays.copyOf(file,MAGIC.length)))
   throw new GeneralSecurityException();
  return transform(Cipher.DECRYPT_MODE,password,Arrays.copyOf(file,HEADER),file,HEADER);
 }
 private static byte[] transform(int mode,char[] password,byte[] header,byte[] data,int start)throws GeneralSecurityException{
  if(password.length<12||password.length>256)throw new GeneralSecurityException();
  byte[] salt=Arrays.copyOfRange(header,MAGIC.length,MAGIC.length+16);
  PBEKeySpec spec=new PBEKeySpec(password,salt,600000,256);
  byte[] key=null;
  try{
   key=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
   Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
   cipher.init(mode,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,header,HEADER-12,12));
   cipher.updateAAD(header);
   return cipher.doFinal(data,start,data.length-start);
  }finally{
   spec.clearPassword();
   if(key!=null)Arrays.fill(key,(byte)0);
  }
 }
}
