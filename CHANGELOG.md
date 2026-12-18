# Changelog

## KRNL 1.26

- Hold the Home logo to move, resize or lock widgets. Preview layout changes, undo edits, reorder pages and start from Schedule, Focus, Morning or Travel templates.
- Customize page tabs and command bar placement. Home fits the command bar on more small screens while keeping longer layouts scrollable.
- Explore hourly weather by dragging across the chart. The Weather page now shows local time and forecast freshness.
- Find settings faster with search and improved Back navigation. Updated theme details, keyboard controls and large-text layouts.
- Switch media sessions by swiping or using the arrows. Seek in supported tracks and adjust media volume by dragging, tapping or pressing − and +.
- Expand or collapse notification groups and confirm dismissal of clearable alerts by app. Ongoing alerts remain.

No new Android permissions. Install KRNL.apk over 1.25 to keep your settings.

## KRNL 1.25

- Added a scrollable Weather dashboard with 24 selectable panels. Tap the KRNL logo → Add page → Use Weather preset, choose and order the panels, then tap Save page.
- Added themed hourly charts, a seven-day outlook, a wind compass, sun and moon graphics, air quality and seasonal European pollen data.
- Check U.S. alerts and load radar snapshots on demand. Offline mode keeps cached forecasts available. Backups and shared layouts preserve panel choices and order without including the weather location.

## KRNL 1.24.6

- The Nothing theme now shows solid, slightly larger AM and PM labels centered beside the dot-matrix clock. The 24-hour clock stays unchanged.

## KRNL 1.24.5

- The app icon, Home header and launcher menu now use Signal Red (`#ED171F`) for the prompt. Android's monochrome icon is unchanged.

## KRNL 1.24.4

- Fixed system commands reopening a previous Android Settings screen, such as App info, instead of the requested control.
- Moved LSTN directly below ODMT in Settings → Connections & data. Widget guidance now follows the app list.

## KRNL 1.24.3

- Fixed the theme fallback when appearance settings are incomplete. KRNL follows Android with Paper in light mode and Monochrome in dark mode when no preset or switching mode is saved.
- A missing dark preset now defaults to Monochrome. Existing preset choices and switching preferences stay intact.

## KRNL 1.24.2

- Android now encrypts locally stored preferences, notes, feed URLs, caches, learned scores and reminders. Existing data migrates automatically. Use Settings > Privacy & security > Clear personal data to remove selected categories.
- Feed editors hide saved URLs. The build checks for sensitive files before release.

- LSTN can follow the applied KRNL theme. Enable **Follow KRNL** in LSTN, then **Sync theme** in KRNL’s **Settings → Connections & data → LSTN**.

## KRNL 1.24.1

- The Home header and launcher menu now use the new KRNL icon. All three EVA themes number pages in swipe order, starting with **01 / HOME**, **02 / TODAY** and **03 / DESK** on the default layout.
- AM and PM have their own letter spacing so the large clock’s digits no longer squeeze the letters together.
- [ODMT](https://github.com/b14nks/ODMT) can follow KRNL’s theme and landscape independently. Enable following in ODMT first, then open KRNL’s **Settings → Connections & data → ODMT** and choose **Sync theme**, **Share landscape** or both. Only applied preset names and landscape choices are shared. Custom colors, weather and location stay in KRNL. Widget styling and ZeroHour settings stay independent.

Update over 1.24 through Obtainium. The package, signing certificate and permissions are unchanged.

## KRNL 1.24

Backgrounds extend behind Android’s system bars across all 20 themes and custom palettes. Controls stay clear of the camera cutout, navigation area and keyboard. On shorter screens, scroll the connected widgets separately from Home.

Frutiger Aero carries its sky gradient through Home, Settings and the ZeroHour and ODMT widgets. Glass panels have white rims, and ODMT uses green for Start, red for Stop and blue for Review.

Date pickers now offer a monthly calendar alongside precise numeric entry. Tap **Set** to confirm or **Cancel** to keep the original date. Long menu choices wrap on narrow screens.

Update over 1.23.4 through Obtainium. The package, signing certificate and permissions are unchanged.

## KRNL 1.23.4

New installations follow Android automatically with **Paper** in light mode and **Monochrome** in dark mode.

On an existing installation, go to **Settings → Appearance → Switch themes → Device defaults** and tap **Apply**. Existing presets and schedules stay in place until you change them.

## KRNL 1.23.3

KRNL’s new app icon pairs a warm white K with an orange command prompt on charcoal. It adapts to your launcher’s icon shape and includes a monochrome version for Android themed icons.

Update over KRNL 1.23.2 with Obtainium. The package, signing certificate and permissions are unchanged.

## KRNL 1.23.2

Fixed the duplicate, blocky clouds in Frutiger Aero’s Mountain sunset landscape. Clouds now drift behind the hills and glass bubbles during the day and at night. Other landscapes keep their pixel-art weather effects.

Update over KRNL 1.23.1 with Obtainium. The package, signing certificate and permissions are unchanged.

## KRNL 1.23.1

Dashboard Headlines now scrolls inside the widget. Swipe up through long titles to reach the last item without opening All apps. The widget keeps its scroll position when Home refreshes. Tap to open the full list.

Install over KRNL 1.23 with Obtainium. The package, signing certificate and permissions are unchanged.

## KRNL 1.23

- Search eight Settings categories. Back restores your place, and editable menus warn before discarding unsaved changes.
- Tap the page name to switch pages or open Quick Tools. Hold it to arrange Home.
- Browse the Widget library, preview individual widgets, and hold a widget on Home to edit it. The new Reminders widget shows the next due time without revealing reminder text. Resize and reorder ZeroHour and [ODMT](https://github.com/b14nks/ODMT) widgets in their Android header.
- Browse 20 themes with light, dark and custom filters. Home layout, clock format and other Appearance edits now save together when you tap Apply.
- Keyboard focus, page labels, widget positions and text wrapping have been improved for small screens.

This update retains the Android package, signing certificate and permissions from 1.22.1. Install over your existing KRNL app to keep its data. Thanks to Maetryx, creator of [TRMNL](https://play.google.com/store/apps/details?id=com.maetryx.trmnl), for inspiring the launcher.

## KRNL 1.22.1

Choose Settings → Appearance → Theme → Frutiger Aero. Select Mountain sunset for rolling hills, a lake, and a sky that follows the time of day. [View the screenshots](https://github.com/b14nks/KRNL/blob/v1.22.1/previews/Frutiger-Aero.png).

Settings now includes Command bar for aliases, pins and incognito search, Tools & reminders for alarms, timers and notes, and Quick controls for volume, brightness and flashlight. Multiword command aliases work from both the menu and the command bar.

Hosted widgets use the Aero palette. ZeroHour 2.12 ignores the new preset on its own screens until a compatible update is installed. No new permissions.

## KRNL 1.22

Open Settings → Backup & restore or type backup to create an encrypted .krnl file. Use a password of at least 12 characters and keep it safe. KRNL cannot recover it. Review changes before restoring. Learned scores are optional. Feed links, note text, credentials, Private Space and permission grants stay out of backups.

In [ZeroHour](https://github.com/b14nks/Zero-Hour/releases/latest), enable Follow KRNL landscape under Display and tap Apply. In KRNL, enable Settings → App connections → Zero Hour → Share landscape. Only the applied scene ID is shared. Theme syncing remains independent.

Page panels, rotation, macro choices, dates and times now use KRNL’s themed dialogs. Android manages file selection and permissions.

## KRNL 1.21

Open Settings → Context-aware Home to add Morning, Workday, Evening and Night panels with editable start times. Pick up to three apps per period. Your manual widgets, favorites and pins stay in place.

Optional Learn by time keeps separate weekday and weekend scores locally. Both features start off. Incognito hides suggested apps and pauses learning. No new permissions.

Automated launcher tests and Android simulations passed. Physical GrapheneOS testing is pending.

## KRNL 1.20.1

Pair with a compatible [ZeroHour](https://github.com/b14nks/Zero-Hour/releases/latest) release. In ZeroHour Display, enable Follow KRNL. In KRNL, open Settings → App connections → Zero Hour and enable Share preset. KRNL sends the applied theme name on opt-in, changes and resume. Custom colors, previews and personal data stay in KRNL.

Adds the signature-level app.krnl.home.permission.SHARE_THEME permission for the explicit same-profile broadcast. No runtime permission prompt. Hosted widgets continue to match the local palette without sharing.

Automated tests and Android simulations passed. Physical two-app GrapheneOS testing is pending.

## KRNL 1.20

Open Settings → Appearance to preview Home, edit colors with contrast feedback, adjust text and cursor styles, and switch themes by daylight, schedule or Android dark mode. Landscapes show current weather and approximate lunar phases with reduced motion support.

Hosted ZeroHour widgets follow KRNL colors. Standalone theme sync needs a compatible ZeroHour receiver and remains unavailable in the current ZeroHour release.

No new permissions. Automated launcher tests and Android simulations passed. Physical GrapheneOS testing is pending.

## KRNL 1.19

Add Astronomy, Precipitation, Countdown and Media queue in Settings → Home widgets. Use your weather city for solar times and a 12-hour precipitation outlook. Load RainViewer radar on demand to share the rounded forecast location. Radar stays off in offline mode.

Countdown can copy a date and time from Agenda without saving the event title. Media shows up to eight titles when the verified player shares a queue.

No new permissions. Automated tests and Android simulations passed. Physical GrapheneOS and external player testing are pending.

## KRNL 1.18

Open Settings → Home widgets → Arrange Home to drag, resize or move built-in widgets with arrows. Existing layouts stay automatic until you save. ZeroHour and ODMT remain in their native strip.

Add Privacy dashboard, System monitor, Device health, Quick controls and Screen time. Screen time is off by default and requires optional Android usage access (PACKAGE_USAGE_STATS). KRNL estimates daily usage locally for verified visible apps in the owner profile. It saves no usage history.

Automated launcher and Android simulation tests passed. Physical GrapheneOS testing is pending.

## KRNL 1.17

Open Settings → Notifications or type notifications. Enable the center to add a bell and an optional Home widget with app names and counts. Filter apps, group active alerts and open or dismiss individual items where supported.

This feature starts off, even when Media has access. Android grants broad notification access through KRNL Media and Notifications. Public text previews are optional. Private text stays hidden. Secret alerts, hidden apps and unverified or other profiles are excluded. No notification archive or new permissions.

Requires the Android 10+ owner profile. Opening supported alerts requires Android 12+. Tested with simulated notifications. Physical GrapheneOS verification pending.

Credit to Maetryx for [TRMNL Minimal Launcher](https://play.google.com/store/apps/details?id=com.maetryx.trmnl).

## KRNL 1.16

**Settings → App connections** brings together Zero Hour, [ODMT](https://github.com/b14nks/ODMT) and Proton Calendar.

- Install [ODMT 1.3 or later](https://github.com/b14nks/ODMT/releases/latest) in the same Android profile. Enable its trip widget under App connections and approve Android’s widget prompt. Start or stop a business trip from Home, see monthly mileage while idle, and follow live mileage and GPS status while tracking. Review the finished trip in ODMT.
- The trip widget matches all 19 themes. It can run alongside the Zero Hour clock and next alarm. Each widget has its own switch. ODMT handles location access and GPS processing. KRNL requests no location permission.
- Under **Settings → Macros**, build, test, duplicate, edit and pin routines. Try the Bedtime template. Search by name and review the steps before running. Brightness and Do Not Disturb controls require separate Android access. Do Not Disturb access is optional and new in this build.

Version code 24 supports in-place updates from stable 1.15 and the 1.15.1-odmt.1 preview. Offline mode, Private Space protections and existing settings are retained. Physical GrapheneOS and live road testing remain unverified.

Credit to Maetryx for [TRMNL Minimal Launcher](https://play.google.com/store/apps/details?id=com.maetryx.trmnl).

## KRNL 1.15

Added terminal commands, local reminders, searchable help, diagnostics and direct clock requests to [ZeroHour 2.10](https://github.com/b14nks/Zero-Hour/releases/tag/v2.10).

## KRNL 1.14

Added universal search, selected Agenda events, optional contacts and app shortcuts.
