package app.krnl.home;

import java.net.URI;
import java.net.URL;
import java.io.IOException;

final class ProtonLink {
 static URL parse(String input)throws IOException{
  if(input==null||input.length()>8192)throw new IOException();
  try{
   URI u=new URI(input.trim().replaceFirst("(?i)^webcal://","https://"));
   String host=u.getHost();
   if(!"https".equalsIgnoreCase(u.getScheme())||
     !("calendar.proton.me".equalsIgnoreCase(host)||"calendar.protonmail.com".equalsIgnoreCase(host))||
     u.getRawUserInfo()!=null||u.getRawFragment()!=null||(u.getPort()!=-1&&u.getPort()!=443)||
     !u.getRawPath().matches("/api/calendar/v[0-9]+/url/[^/]+/calendar[.]ics"))throw new IOException();
   return u.toURL();
  }catch(Exception invalid){throw new IOException();}
 }
}
