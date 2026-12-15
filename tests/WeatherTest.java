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
  assert w.load("42,-71",u->{assert u.contains("forecast?latitude=42.0");assert u.contains("hourly=precipitation_probability,precipitation,weather_code");throw new IOException("429");}).getString("error").contains("rate limited");
  assert w.load("42,-71",u->"{}").getString("error").contains("incomplete");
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
