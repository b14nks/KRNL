package app.krnl.home;

import java.io.IOException;
import java.net.*;
import java.util.*;
import java.util.regex.*;
import org.json.*;

final class Weather {
 interface Reader { String read(String url) throws Exception; }
 private static final String[] CODES="AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR".split(" ");
 private static final String[] STATES="Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|District of Columbia|Puerto Rico".split("\\|");
 private String last;
 private JSONObject place;

 static JSONObject resolve(String source, Reader reader)throws Exception{
  String name=source.replaceAll("[\"“”]","").trim().replaceAll("\\s+"," ");
  Matcher coords=Pattern.compile("([+-]?\\d+(?:\\.\\d+)?)\\s*,\\s*([+-]?\\d+(?:\\.\\d+)?)").matcher(name);
  if(coords.matches()){
   double lat=Double.parseDouble(coords.group(1)),lon=Double.parseDouble(coords.group(2));
   if(Math.abs(lat)>90||Math.abs(lon)>180)return null;
   return new JSONObject().put("name","Custom location").put("latitude",lat).put("longitude",lon);
  }
  Matcher m=Pattern.compile("^(.+?)(?: *, *| +)['‘]?([a-zA-Z]{2})['’]?$").matcher(name);
  int state=m.matches()?Arrays.asList(CODES).indexOf(m.group(2).toUpperCase(Locale.US)):-1;
  if(state>=0)name=m.group(1)+", "+CODES[state];
  String url="https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&name="+URLEncoder.encode(name,"UTF-8").replace("+","%20");
  if(state>=0)url+="&countryCode="+(CODES[state].equals("PR")?"PR":"US");
  JSONArray results=new JSONObject(reader.read(url)).optJSONArray("results");
  if(results==null)return null;
  for(int i=0;i<results.length();i++){
   JSONObject p=results.getJSONObject(i);
   if(state>=0){
    if(!STATES[state].equalsIgnoreCase(p.optString("admin1"))&&!CODES[state].equals("PR"))continue;
    if(!p.optString("feature_code").startsWith("PPL"))continue;
    p.put("name",p.getString("name")+", "+CODES[state]);
   }else if(p.has("admin1"))p.put("name",p.getString("name")+", "+p.getString("admin1"));
   return p;
  }
  return null;
 }

 synchronized JSONObject load(String source,Reader reader)throws JSONException{
  String stage="City lookup",error;
  try{
   if(!source.equals(last)){
    JSONObject p=resolve(source,reader);
    if(p==null)return new JSONObject().put("error","Location not found. Try City, ST or coordinates.");
    place=p;last=source;
   }
   stage="Forecast";
   JSONObject data=new JSONObject(reader.read("https://api.open-meteo.com/v1/forecast?latitude="+place.getDouble("latitude")+"&longitude="+place.getDouble("longitude")+"&current=temperature_2m,weather_code,is_day&hourly=precipitation_probability,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,weather_code&past_days=1&forecast_days=3&timezone=auto&timeformat=unixtime"));
   data.getJSONObject("current").getDouble("temperature_2m");
   data.getJSONObject("current").getInt("weather_code");
   for(String key:new String[]{"temperature_2m_max","temperature_2m_min"})data.getJSONObject("daily").getJSONArray(key).getDouble(1);
   return data.put("city",place.getString("name"));
  }catch(SocketTimeoutException e){error=" timed out. Retry later.";}
  catch(javax.net.ssl.SSLException e){error=" failed. Check secure connection.";}
  catch(UnknownHostException|SecurityException e){error=" blocked. Check Network permission and DNS.";}
  catch(JSONException e){error=" returned incomplete data.";}
  catch(Exception e){error=e instanceof IOException&&"429".equals(e.getMessage())?" rate limited. Retry later.":" failed. Check network or retry later.";}
  return new JSONObject().put("error",stage+error);
 }
}
