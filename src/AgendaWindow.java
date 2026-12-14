package app.krnl.home;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

/** Android stores all-day boundaries at UTC midnight, but the date belongs to the local calendar. */
final class AgendaWindow {
 static final long DAY=86400000L;
 private final ZoneId zone;
 private final long now,limit;
 AgendaWindow(long now,ZoneId zone){
  this.now=now;
  this.zone=zone;
  limit=now+7*DAY;
 }
 // Pad the provider query so a local date cannot be excluded by its UTC boundary.
 long queryStart(){return now-DAY;}
 long queryEnd(){return limit+DAY;}
 long localMidnight(long utc){
  return Instant.ofEpochMilli(utc).atZone(ZoneOffset.UTC).toLocalDate()
    .atStartOfDay(zone).toInstant().toEpochMilli();
 }
 boolean includes(long start,long end,boolean allDay){
  if(allDay){start=localMidnight(start);end=localMidnight(end);}
  return start<limit&&end>now;
 }
}
