package app.krnl.home;

import java.net.*;
import java.io.*;
import java.util.*;
import org.json.*;

public class WeatherTest {
 static String request(String url)throws Exception{
  URLConnection h=new URL(url).openConnection();
  h.setConnectTimeout(8000);h.setReadTimeout(10000);
  try(Scanner s=new Scanner(h.getInputStream(),"UTF-8")){return s.useDelimiter("\\A").next();}
 }
 public static void main(String[] args)throws Exception{
  Weather w=new Weather();
  for(String q:new String[]{"Boston MA","Boston \"MA\"","Boston, MA","Boston,ma","Boston “ma”"}){
   JSONObject p=Weather.resolve(q,url->{
    assert url.contains("Boston%2C%20MA&countryCode=US"):url;
    return "{\"results\":[{\"admin1\":\"Texas\"},{\"admin1\":\"Massachusetts\",\"feature_code\":\"PPL\",\"name\":\"Boston\"}]}";
   });
   assert "Boston, MA".equals(p.getString("name"));
  }
  assert Weather.resolve("Portland ME",u->"{\"results\":[{\"admin1\":\"Oregon\",\"feature_code\":\"PPL\"}]}")==null;
  assert Weather.resolve("91,-70",u->{throw new AssertionError();})==null;
  assert w.load("Unknown",u->"{}").getString("error").contains("not found");
  assert w.load("Boston MA",u->{throw new UnknownHostException();}).getString("error").contains("DNS");
  assert w.load("42,-71",u->{
   assert u.contains("forecast?latitude=42.0");
   assert u.contains("hourly=precipitation_probability,precipitation,weather_code");
   assert u.contains("apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m");
   assert u.contains("&wind_speed_unit=kmh&");
   throw new IOException("429");
  }).getString("error").contains("rate limited");
  assert w.load("42,-71",u->"{}").getString("error").contains("incomplete");
  JSONObject extended=w.load("42,-71",u->{
   if(u.startsWith("https://air-quality-api.open-meteo.com/")){
    assert u.contains("us_aqi,pm2_5,pm10,ozone")&&u.contains("grass_pollen");
    throw new IOException("unavailable");
   }
   assert u.contains("forecast_days=7")&&u.contains("pressure_msl")&&u.contains("daylight_duration");
   return "{\"current\":{\"temperature_2m\":10,\"weather_code\":1},\"daily\":{\"temperature_2m_min\":[0,1],\"temperature_2m_max\":[12,13]}}";
  },true,true);
  assert extended.getBoolean("extended")&&extended.getBoolean("airRequested")&&!extended.has("air");
  JSONArray alerts=Weather.alerts(42.36001,-71.06111,u->{
   assert u.equals("https://api.weather.gov/alerts/active?point=42.360,-71.061");
   return "{\"type\":\"FeatureCollection\",\"features\":[{\"properties\":{\"event\":\"Test\",\"expires\":\"2027-01-01T00:00:00Z\",\"ignored\":1}}]}";
  });
  assert alerts.length()==1&&!alerts.getJSONObject(0).has("ignored");
  try{Weather.alerts(91,1,u->{throw new AssertionError();});throw new AssertionError();}catch(IOException expected){}
  System.out.println("Weather parsing and error paths passed");
  if(args.length>0)for(String q:new String[]{"Boston \"MA\"","Springfield IL","Portland, ME","42.3584,-71.0598"}){
   JSONObject data=w.load(q,WeatherTest::request);
   assert !data.has("error"):data;
   JSONObject days=data.getJSONObject("daily");
   assert days.getJSONArray("time").length()==4;
   assert days.getJSONArray("sunrise").getLong(1)<days.getJSONArray("sunset").getLong(1);
   assert data.getJSONObject("current").has("is_day");
   System.out.println(data.getString("city")+" "+data.getJSONObject("current"));
  }
 }
}
