package app.krnl.home;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;
public class BackupCipherTest {
 static void reject(char[] password,byte[] file)throws Exception{
  try{BackupCipher.open(password,file);throw new AssertionError("Accepted invalid backup");}
  catch(GeneralSecurityException expected){}
 }
 public static void main(String[] args)throws Exception{
  char[] pass="Sample password 🔒".toCharArray();
  byte[] plain="Private example profile / 日".getBytes(StandardCharsets.UTF_8);
  byte[] sealed=BackupCipher.seal(pass,plain);
  assert !Arrays.equals(sealed,BackupCipher.seal(pass,plain));
  assert Arrays.equals(plain,BackupCipher.open(pass,sealed));
  reject("wrong password".toCharArray(),sealed);
  for(int i:new int[]{0,4,8,23,35,sealed.length-1}){
   byte[] changed=sealed.clone();changed[i]^=1;reject(pass,changed);
  }
  reject(pass,Arrays.copyOf(sealed,sealed.length-1));
  reject(pass,new byte[BackupCipher.MAX_FILE+1]);
  reject(pass,new byte[0]);
  System.out.println("Backup authentication, wrong password, randomization, versions, size and tampering passed");
 }
}
