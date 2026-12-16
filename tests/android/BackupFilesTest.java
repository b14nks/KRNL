package app.krnl.home;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Looper;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class BackupFilesTest {
 public static class TestHome extends Home {
  Intent picker;
  int code;
  String last="";
  @Override public void startActivityForResult(Intent i,int request){picker=i;code=request;}
  @Override void js(String code){last=code;}
 }
 private TestHome home;
 @Before public void setup(){home=Robolectric.buildActivity(TestHome.class).get();}
 @After public void stop(){home.pool.shutdownNow();}
 void waitFor(java.util.function.BooleanSupplier done)throws Exception{
  long deadline=System.nanoTime()+20000000000L;
  while(!done.getAsBoolean()&&System.nanoTime()<deadline){
   Shadows.shadowOf(Looper.getMainLooper()).idle();
   Thread.sleep(25);
  }
  assertTrue(done.getAsBoolean());
 }
 @Test public void encryptedFileRoundTrip()throws Exception{
  String secret="sample passphrase",json="{\"version\":1,\"config\":{\"theme\":\"SampleProfile\"}}";
  Uri uri=Uri.parse("content://sample.documents/krnl");
  ByteArrayOutputStream bytes=new ByteArrayOutputStream();
  Shadows.shadowOf(home.getContentResolver()).registerOutputStream(uri,bytes);
  home.backups.write(10,secret,json);
  waitFor(()->home.picker!=null);
  assertEquals(Intent.ACTION_CREATE_DOCUMENT,home.picker.getAction());
  assertEquals(BackupFiles.CREATE,home.code);
  home.onActivityResult(home.code,Activity.RESULT_OK,new Intent().setData(uri));
  waitFor(()->home.last.contains("'saved'"));
  assertFalse(bytes.toString("UTF-8").contains("SampleProfile"));
  assertEquals(json,new String(BackupCipher.open(secret.toCharArray(),bytes.toByteArray()),StandardCharsets.UTF_8));
  Shadows.shadowOf(home.getContentResolver()).registerInputStream(uri,new ByteArrayInputStream(bytes.toByteArray()));
  home.backups.pick(11);
  assertEquals(Intent.ACTION_OPEN_DOCUMENT,home.picker.getAction());
  home.onActivityResult(home.code,Activity.RESULT_OK,new Intent().setData(uri));
  waitFor(()->home.last.contains("'password'"));
  home.backups.unlock(11,"bad passphrase");
  waitFor(()->home.last.contains("'invalid'"));
  assertFalse(home.last.contains("SampleProfile"));
  home.backups.unlock(11,secret);
  waitFor(()->home.last.contains("'ready'"));
  assertTrue(home.last.contains("SampleProfile"));
  assertFalse(home.last.contains(secret));
 }
 @Test public void cancellationAndBounds()throws Exception{
  home.backups.pick(20);
  home.onActivityResult(home.code,Activity.RESULT_CANCELED,null);
  assertTrue(home.last.contains("'cancel'"));
  home.backups.pick(21);
  home.onActivityResult(home.code,Activity.RESULT_OK,new Intent().setData(Uri.parse("file:///other")));
  assertTrue(home.last.contains("'fileError'"));
  for(int n:new int[]{0,BackupCipher.MAX_FILE+1}){
   try{BackupFiles.read(new ByteArrayInputStream(new byte[n]));fail();}
   catch(IOException expected){}
  }
 }
}
