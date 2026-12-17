package app.krnl.home;

import android.content.Context;
import java.nio.file.Files;
import java.io.File;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class LocalVaultTest {
 @Test public void sealedAndBound()throws Exception{
  Context c=RuntimeEnvironment.getApplication();
  SecretKey key=KeyGenerator.getInstance("AES").generateKey();
  LocalVault vault=new LocalVault(c,key);
  String data="sample private note 🕑";
  assertTrue(vault.write("krnl",data));
  File file=new File(c.getNoBackupFilesDir(),"vault-krnl");
  String saved=new String(Files.readAllBytes(file.toPath()),"UTF-8");
  assertFalse(saved.contains("private"));
  assertNotEquals(saved,vault.seal("krnl",data));
  assertEquals(data,new LocalVault(c,key).read("krnl"));
  assertNull(new LocalVault(c,KeyGenerator.getInstance("AES").generateKey()).read("krnl"));
  assertFalse(vault.write("../outside",data));
  assertNull(vault.read("unknown"));
  Files.write(new File(c.getNoBackupFilesDir(),"vault-cache").toPath(),saved.getBytes("UTF-8"));
  assertNull(vault.read("cache"));
  byte[] corrupt=saved.getBytes("UTF-8");
  corrupt[corrupt.length-6]^=1;
  Files.write(file.toPath(),corrupt);
  assertNull(vault.read("krnl"));
  assertTrue(vault.write("krnl",null));
  assertEquals("",vault.read("krnl"));
  String record=vault.seal("reminder:1",data);
  assertEquals(data,vault.open("reminder:1",record));
  try{vault.open("reminder:2",record);fail();}catch(java.security.GeneralSecurityException expected){}
 }
}
