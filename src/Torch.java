package app.folio.home;

import android.content.Context;
import android.hardware.camera2.*;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

/** Query Android's actual state per command, including changes made in Quick Settings. */
final class Torch {
 private final Home home;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final CameraManager manager;
 private CameraManager.TorchCallback listener;
 private final Runnable timeout=()->finish("Flashlight state could not be confirmed");

 Torch(Home home){
  this.home=home;
  manager=(CameraManager)home.getSystemService(Context.CAMERA_SERVICE);
 }
 void close(){
  handler.removeCallbacks(timeout);
  CameraManager.TorchCallback old=listener;
  listener=null;
  if(old!=null)try{manager.unregisterTorchCallback(old);}catch(RuntimeException ignored){}
 }
 private void finish(String message){
  close();
  Toast.makeText(home,message,Toast.LENGTH_SHORT).show();
 }
 private String camera() throws CameraAccessException{
  String fallback=null;
  for(String id:manager.getCameraIdList()){
   CameraCharacteristics c=manager.getCameraCharacteristics(id);
   if(!Boolean.TRUE.equals(c.get(CameraCharacteristics.FLASH_INFO_AVAILABLE)))continue;
   if(Integer.valueOf(CameraCharacteristics.LENS_FACING_BACK).equals(c.get(CameraCharacteristics.LENS_FACING)))return id;
   if(fallback==null)fallback=id;
  }
  return fallback;
 }
 void run(String action){
  if(!("status".equals(action)||"toggle".equals(action)||"on".equals(action)||"off".equals(action)))return;
  if(listener!=null)return;
  try{
   final String id=manager==null?null:camera();
   if(id==null){finish("No flashlight found");return;}
   listener=new CameraManager.TorchCallback(){
    Boolean target;
    public void onTorchModeUnavailable(String device){
     if(listener==this&&id.equals(device))finish("Flashlight busy or unavailable");
    }
    public void onTorchModeChanged(String device,boolean enabled){
     if(listener!=this||!id.equals(device))return;
     if(target==null){
      if(action.equals("status"))target=enabled;
      else target=action.equals("toggle")?!enabled:action.equals("on");
      if(enabled!=target){
       try{manager.setTorchMode(id,target);}
       catch(CameraAccessException|RuntimeException e){finish("Cannot change flashlight. Check camera availability.");}
       return;
      }
     }
     if(enabled==target)finish(enabled?"Flashlight on":"Flashlight off");
    }
   };
   manager.registerTorchCallback(listener,handler);
   handler.postDelayed(timeout,3000);
  }catch(CameraAccessException|RuntimeException e){finish("Flashlight unavailable on this device");}
 }
}
