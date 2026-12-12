package app.krnl.home;
public class ProtonLinkTest {
 public static void main(String[] args)throws Exception{
  String path="/api/calendar/v1/url/token/calendar.ics?Key=A%2B7%3D";
  String host="calendar.proton.me";
  assert ProtonLink.parse("webcal://"+host+path).toExternalForm().equals("https://"+host+path);
  assert ProtonLink.parse("https://calendar.protonmail.com"+path).getProtocol().equals("https");
  for(String invalid:new String[]{"http://"+host+path,"https://"+host+".invalid"+path,"https://"+host+"@example.com"+path,
    "https://x@"+host+path,"https://"+host+":8080"+path,"https://"+host+path+"#x","https://"+host+"/login",
    "file:///tmp/file.ics","https://127.0.0.1"+path}){
   try{ProtonLink.parse(invalid);throw new AssertionError();}catch(java.io.IOException ok){}
  }
  System.out.println("Proton HTTPS origin and URL checks passed");
 }
}
