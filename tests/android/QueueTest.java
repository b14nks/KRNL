package app.krnl.home;

import android.media.MediaDescription;
import android.media.session.MediaSession.QueueItem;
import java.util.*;
import org.json.JSONArray;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class QueueTest {
 @Test public void activeUnknownAndMissing()throws Exception{
  List<QueueItem> items=new ArrayList<>();
  for(int i=0;i<16;i++)items.add(new QueueItem(new MediaDescription.Builder().setTitle("Song "+i).build(),i));
  JSONArray after=NowPlaying.queueRows(items,10);
  assertEquals("Up next",after.getString(0));
  assertEquals(5,after.getJSONArray(1).length());
  assertEquals("Song 11",after.getJSONArray(1).getString(0));
  for(long id:new long[]{QueueItem.UNKNOWN_ID,99}){
   JSONArray all=NowPlaying.queueRows(items,id);
   assertEquals("Player queue",all.getString(0));
   assertEquals(8,all.getJSONArray(1).length());
   assertEquals("Song 0",all.getJSONArray(1).getString(0));
  }
  assertEquals(0,NowPlaying.queueRows(items,15).length());
  assertEquals(0,NowPlaying.queueRows(null,4).length());
 }
}
