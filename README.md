# KRNL for Android

KRNL is an Android launcher with a command bar, customizable text widgets, and a dashboard layout. It runs on Android 8 or newer with an up-to-date Android System WebView.

**Credit to Maetryx, creator of [TRMNL Minimal Launcher](https://play.google.com/store/apps/details?id=com.maetryx.trmnl), for inspiring KRNL’s terminal home screen, command bar, and text-based widgets.** KRNL is an independent project with no affiliation to Maetryx.

| Paper | Nothing | EVA-UI |
| --- | --- | --- |
| ![Paper](previews/Terminal-Paper.png) | ![Nothing](previews/Terminal-Nothing.png) | ![EVA-UI](previews/Terminal-EVA.png) |

[Download KRNL 1.4](https://github.com/b14nks/KRNL/releases/download/v1.4/KRNL.apk) · Debug build for testing. The previews use sample data. Physical device testing is still pending.

## New in 1.4

- Install [Zero Hour 2.0 or newer](https://github.com/b14nks/Zero-Hour/releases/latest). In KRNL open **Settings → Home widgets → Zero Hour** or enter **zero** in the command bar. Enable Clock, Next alarm, or both and approve Android’s widget prompt if shown. Select View Home. Turn a widget off in the same menu to remove it.
- The native Zero Hour clock replaces KRNL’s clock on Home. Next alarm shows the next scheduled alarm, snooze status, or OFF. Tap a widget to open Zero Hour. Zero Hour handles the widget display and alarms. KRNL does not need access to alarm records.
- **Settings → Data sources** now has themed dialogs for city, temperature, RSS/Atom, JSON and calendar access. Tap °C or °F to apply it immediately. Cancel keeps your current value.

![Temperature picker in the Nothing theme](previews/Temperature.png)

## Install with Obtainium

In Obtainium, choose Add App and paste https://github.com/b14nks/KRNL as the source. Select the GitHub release APK. No GitHub sign-in is required.

## Set up
1. Transfer KRNL.apk to your phone, open it and install. Open KRNL from your current launcher.
2. Tap Settings → Default home app and select KRNL. To switch back, select your previous launcher from the same Android menu.
3. Swipe up or tap All apps to search. Tap stars to pin up to four favorites. Tap the clock to open alarms if supported.
4. Swipe sideways to change pages. Tap the current page name to edit the playlist. Each page has one to four panels. Tap panels to interact. Panel data is shared across pages.
5. In Settings → Rotation & sleep, select a duration to enable automatic cycling. Time windows and weekdays control automatic selection. Manual navigation can reach every page. If no page qualifies the current page remains. Sleep displays a dark clock while KRNL is visible. Tap to wake temporarily. It does not override the Android lock screen or power settings.
6. Under Appearance select Paper, Nothing or EVA-UI, choose a clock format and toggle the landscape.

## Data
Calendar is optional and reads visible events for the next seven days. Notes, tasks, preferences and cached feeds use local WebView storage. No accounts or GPS. Weather sends the city to Open-Meteo's geocoder and coordinates to its forecast service. RSS/Atom and custom JSON requests go directly to the HTTPS addresses you enter. Use trusted public URLs without credentials. Feed size limit is 2 MB. Custom JSON accepts an object such as {"title":"Commute","message":"24 min"}. Refresh runs while the launcher is active, normally every 30 minutes. Clearing app storage removes saved data. Focus is a visual countdown without an alarm.

## Build and checks
On Windows with Node installed, unpack Amazon Corretto 17 under .tools/jdk*, Android platform 35 under .tools/android-35, and Android build tools 35 under .tools/android-15. Run ./build.ps1 from PowerShell 7. The local debug signing key stays in .tools and is excluded from the source archive. Keep it for upgrades. Another key requires uninstalling the existing build and losing its data.

For UI checks install playwright-core using npm install --prefix .tools playwright-core and run node test.cjs with Chrome installed and a build folder present. These checks use simulated Android data. Native Android integration needs device testing.

## Additional references
- [TRMNL e-paper playlists and multi-panel layouts](https://help.trmnl.com/en/articles/17434699-playlists)
- [TRMNL e-paper sleep schedules](https://help.trmnl.com/en/articles/12387950-create-a-custom-sleep-screen)
- [TRMNL e-paper weather](https://trmnl.com/integrations/weather)
- [Weather by Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [EVA-UI public theme reference](https://www.ff.bio/r/eva-ui.json)

Native Android widget hosting is limited to Zero Hour. TRMNL marketplace plugins and display mirroring are unsupported.

## Home widgets in 1.1
Install KRNL.apk over the previous build. Press Home to return to the widget page. The diamond in the page selector also opens Home. Automatic rotation cycles through your editable playlist pages. Under Settings → Home widgets, toggle a widget off and back on to move it to the end. The clock and date stay at the top.

- Tap the media label for volume and music app shortcuts. The player sends previous, play/pause and next commands to Android. Playback state reflects active audio. Responses depend on the receiving player. Song titles and artwork are not read. No notification access is needed.
- Tap Weather to set a city. Calendar opens your calendar app. Tap Agenda to allow read access for upcoming events.
- Tap System for network connectivity, storage, memory, Android version, battery saver and uptime. The new network state permission is for connectivity status. Tap Battery to open power saver settings.
- The previews use example data. Device readings refresh while the homepage is visible.

## Terminal in 1.2
Home defaults to a text layout inspired by [Maetryx TRMNL Minimal Launcher](https://play.google.com/store/apps/details?id=com.maetryx.trmnl). Switch under Settings → Appearance → Home layout. The command bar is available in both layouts. Enter help for examples. Commands include app search, arithmetic, conversions, web search, task creation, and phone numbers for the dialer or SMS composer. They do not execute shell commands. Use alias w weather to save a shortcut and unalias w to remove it.
