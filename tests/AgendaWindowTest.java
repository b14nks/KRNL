package app.krnl.home;

import java.time.Instant;
import java.time.ZoneId;

public class AgendaWindowTest {
 private static long at(String iso){return Instant.parse(iso).toEpochMilli();}
 public static void main(String[] args){
  long day=at("2026-03-08T00:00:00Z");
  long next=day+AgendaWindow.DAY;
  AgendaWindow west=new AgendaWindow(at("2026-03-09T02:00:00Z"),ZoneId.of("America/Los_Angeles"));
  assert west.queryStart()<next;
  assert west.includes(day,next,true); // Still Sunday evening after the DST change.
  assert !west.includes(day,next,false);
  assert west.localMidnight(next)-west.localMidnight(day)==23*3600000L;
  AgendaWindow east=new AgendaWindow(at("2026-03-08T18:00:00Z"),ZoneId.of("Asia/Tokyo"));
  assert !east.includes(day,next,true);
  assert east.includes(day,next,false);
  assert east.includes(next,next+AgendaWindow.DAY,true);
  assert !east.includes(at("2026-03-15T18:00:00Z"),at("2026-03-15T19:00:00Z"),false);
  System.out.println("Agenda local midnight, DST, ongoing events and seven-day boundaries passed");
 }
}
