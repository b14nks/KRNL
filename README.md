# KRNL for Android

KRNL is an Android launcher with a command bar, customizable text widgets, and a dashboard layout. It runs on Android 8 or newer with an up-to-date Android System WebView.

**Credit to Maetryx, creator of [TRMNL Minimal Launcher](https://play.google.com/store/apps/details?id=com.maetryx.trmnl), for inspiring KRNL’s terminal home screen, command bar, and text-based widgets.** KRNL is an independent project with no affiliation to Maetryx.

## What's new in 1.26

Hold the Home logo to arrange, resize and lock widgets. Use **Manage pages** to reorder pages, try templates or duplicate a layout. On Media, swipe between players and drag the volume slider or use the − and + buttons. See the [interface guide and verification notes](docs/KRNL-1.26.md) for more.

## Launcher and companion sharing

KRNL defaults to Paper in light mode and Monochrome in dark mode, even when appearance settings are incomplete. To return to this pairing, choose **Settings → Appearance → Switch themes → Device defaults** and tap **Apply**. Updating preserves your saved choices.

For LSTN 0.2 or newer, choose **Themes → Follow KRNL** in LSTN. In KRNL, open **Settings → Connections & data → LSTN** and enable **Sync theme**. Only the applied preset name is sent. This switch is independent of ODMT and ZeroHour.

Tap the KRNL logo at the top left to open the launcher menu or hold it to arrange widgets. EVA themes show the page number and name in swipe order, including renamed and custom pages.

To share a theme with [ODMT](https://github.com/b14nks/ODMT), choose **Follow KRNL** in ODMT’s theme menu, then turn on **Sync theme** in KRNL’s **Settings → Connections & data → ODMT**. For landscapes, select **Follow KRNL landscape** in ODMT and enable **Share landscape** in KRNL. Each switch is optional. Sharing works without the trip widget and leaves ZeroHour settings alone. Only the applied preset name or landscape selection (including None) is sent. Previews, custom colors, weather and location stay in KRNL.

## Edge-to-edge layout and date picker (1.24)

All 20 themes and custom palettes extend behind Android’s system bars. Frutiger Aero adds a continuous sky gradient and glass panels for ZeroHour and ODMT. On short screens, swipe within the connected widgets to scroll them independently of Home.

In a date picker, use the arrows to browse months, then tap a day or enter the year, month and day directly. Tap **Set** to apply the date, **Clear** to remove it or **Cancel** to leave the original value unchanged.

## Widget library (1.23)

Open **Settings → Home screen → Widget library** or type `widgets`. Search by name or browse seven groups. Tap a name for a preview and related settings. Use the switch to add or remove a widget. The optional Reminders widget shows the number pending and the next due time without displaying reminder text.

Hold a Home widget for 0.6 seconds to open its editor. Choose **Size & position** to move or resize the selected grid widget, then save. **Reset widget layout** restores the default size in an available space without moving neighboring widgets or clearing your data.

ZeroHour and [ODMT](https://github.com/b14nks/ODMT) stay in the Android widget area above the grid. Enable them through Android's widget approval flow to preview the actual widget. Preview taps are disabled. Change their height and order here. The clock and alarm share an order setting. ZeroHour’s clock replaces the built-in clock while enabled. Layout backups include sizing and order only. Each device keeps its own app connections.

## KRNL menu and Quick Tools (1.23)

Tap **KRNL** or the current page name in the upper left. Choose a page to visit it, even outside its automatic rotation schedule. Choose **Manage pages** to edit its name, widget slots or schedule. Hold the upper-left button for 0.6 seconds to arrange Home widgets. If Home has no widgets, KRNL opens the widget list first.

Open **Quick Tools** in the KRNL menu or type `quick tools`. To add a permanent shortcut, turn on **Settings → Home screen → Widget library → Quick Tools**. The widget starts off. The existing `quick controls` command still opens Device controls.

Quick Tools includes flashlight, brightness, media volume, calculator, alarm, timer, reminder and Quick note. Android still handles permissions and clock fallback. Quick note appends text to Notes without displaying previous notes. The calculator works offline, supports parentheses and can also be opened with `calculator`.

## Settings without commands

KRNL 1.23 groups Settings into eight categories. On 1.22.1 the menu names differ. Existing commands such as `playlist`, `quick controls`, `feeds` and `context home` still work.

Use **Search settings** to find a control by name or keyword, such as `fahrenheit`, `torch` or `font`. Results open the relevant menu. Search covers built-in settings and widget names. It does not index app lists, personal shortcuts or feed values. The query clears when you leave Settings.

Back returns to the menu you came from. The path below the header shows your location. Switches take effect immediately. Use Save or Apply for larger edits. If you leave an edited page, schedule, layout or macro, choose Keep editing or Discard.

- **Settings → Home screen → Manage pages** opens Home pages. Select a page name to edit its widget slots or schedule.
- **Settings → Privacy & security** groups incognito search, offline mode, hidden apps, permissions and Private Space on supported devices.
- **Settings → Backup & restore** includes Share layout and Reset Home widgets. Resetting widgets removes their custom positions and sizes after confirmation. Your pages, favorites and app connections stay in place.

- **Settings → Search & commands** lets you create, rename or remove command aliases, pin and unpin apps, commands or macros, and choose search sources. In Pinned items, use Show to choose a group. Hidden apps stay out of the list.
- **Settings → System & about → Tools & reminders** opens alarms, timers, reminders, focus sessions, the world clock, countdowns and Notes. The alarm and timer controls use ZeroHour when supported and ask before falling back to Android.
- **Settings → System & about → Device controls** includes exact media volume and brightness levels, flashlight controls and links to Android settings. Android manages permission requests and system screens.

## Encrypted backup and restore

Open **Settings → Backup & restore** or type `backup`. Create a password of at least 12 characters and confirm it. KRNL encrypts the file before Android opens the save picker. Choose local storage to keep the file on the device. A cloud folder sends the encrypted file to that provider. KRNL has no password recovery.

The backup includes display settings, widget positions, page names and schedules, context settings and app selections, favorites, ordinary hidden apps, aliases, pins and structured macros. Search and time-based scores are optional on both export and import. No launch history is collected. Live Android shortcuts and widget bindings are supplied by the destination device.

It excludes notes, note action text, event contents, contacts, Private Space, feed URLs and weather locations, credentials, notifications, permissions and sharing consent. Names you enter for pages and macros are included. Avoid putting secrets in names.

Choose **Restore from file**, enter the password, review the changes and confirm. KRNL checks the encrypted file and settings format first. Apps already hidden stay hidden. Missing app references and macros requiring unavailable apps are skipped. Note actions require re-entering text. No imported macro runs during restore. **Undo last restore** is available during the current launcher session until another restore, clearing learned scores or a process restart. Make a separate encrypted backup first if you need a lasting rollback.

Version 1 uses a random 16-byte salt, PBKDF2-HMAC-SHA256 with 600,000 iterations, and AES-256-GCM with a random 12-byte nonce and a 16-byte authentication tag. The header is authenticated. Unencrypted profile size is limited to 512 KiB.

## Landscape sharing

With a compatible ZeroHour version, enable landscape following there and then **Settings → Connections & data → Zero Hour → Share landscape** in KRNL. This works independently of Sync theme. Only the applied scene identifier or None is sent to the same Android profile. Weather, coordinates and custom colors stay in KRNL.

## Home layout and device panels

Open **Settings → Home screen → Widget library → Arrange Home** or type `arrange home`. Select a widget and choose Full (2×2), Half (1×2) or Compact (1×1). Drag it onto the preview grid, tap a free space or use the arrows. If you drop onto another widget, KRNL moves it to an available space. Save applies the layout. Back cancels edits. Automatic layout keeps the widgets and removes manual positions. Layout codes carry the grid across devices. ZeroHour and ODMT keep their native controls in the strip above the grid.

Choose **Privacy dashboard**, **System monitor**, **Device health**, **Device controls** or **Screen time** in the Widget library. Temperature readings are from the battery. Type `data privacy` to review grants, connections and feed status without displaying private URLs.

Screen time is off by default. Open **Screen time settings**, turn on daily usage and review Android’s Usage access setting. This special access exposes app activity for the Android user. KRNL limits estimates to completed foreground intervals for verified, visible apps in the unlocked owner profile. Time in hidden apps, shared identities and other profiles is omitted. Split screen, midnight transitions and missing Android events can reduce accuracy. Usage totals stay in memory and are cleared on pause. Layout codes transfer neither grants nor the screen-time opt-in.

## Smart Home layout

Open **Settings → Home screen → Smart Home layout** or type `context home`. The feature starts off. Enabling it adds one panel above the current Home widgets. Tap the panel heading to change settings. Turning it off leaves the manual grid, widgets, favorites and pins in place.

| Default start, device time | Panel | Highlights |
| --- | --- | --- |
| 05:00 | Morning | Current weather, ZeroHour alarm and Agenda time |
| 09:00 | Workday | Calendar, notes and system status |
| 17:00 | Evening | Media, sunset and tomorrow’s forecast high |
| 22:00 | Night | Dimmed landscape, moon phase, alarm and sleep schedule |

Edit the four start times in order. Night continues past midnight. The alarm shortcut shows a time only if Android confirms the next alarm belongs to the installed ZeroHour app in the same profile. The panel follows existing weather and calendar settings and makes no new network requests.

Choose up to three apps per period. Remaining spots use pinned apps, optional learned suggestions and favorites. **Learn by time** is separate and off by default. It uses on-device scores for successful ordinary app launches from KRNL, grouped by period and weekday or weekend. It uses no Android usage access and keeps no timestamps or launch log. Incognito hides the panel’s apps and pauses scoring. Hiding or uninstalling an app removes it from these suggestions. Disable **Learn by time** or use **Clear time scores** to erase the scores.

## Appearance

New installations follow Android with **Paper** in light mode and **Monochrome** in dark mode. To use this pair on an existing installation, choose **Settings → Appearance → Switch themes → Device defaults**, then **Apply**. Choose **Manual** to keep one theme.

Open **Settings → Appearance** and select the light or dark theme to edit. Filter the 20 presets by Light, Dark or Custom. Custom shows presets with edited palettes. Under **Switch themes**, select a schedule, sunrise and sunset, or Android system mode to pick separate daytime and nighttime presets. The scene, weather effects, layout, clock format and text settings apply to both.

**Preview** shows the selected preset and your Home widgets in a read-only view. Back returns to editing. **Apply** saves all Appearance changes together, including the clock and Home layout. **Cancel** lets you discard the draft. Previewing a theme or landscape does not send it to ZeroHour.

- **Switch themes** pairs two presets using sunrise and sunset, a local schedule that can cross midnight, or Android light and dark mode. Manual is the default. Automatic changes are evaluated while KRNL is active and when it resumes.
- **Custom colors** edits background, text, accent and secondary colors per preset with RGB sliders or hex. The editor checks contrast against the background before Apply. It requires at least 4.5∶1 for text and 3∶1 for accent and secondary. Restore theme colors resets the selected preset.
- **Text & cursor** adjusts Home text size, weight, row spacing and the command prompt marker. Layout transfer includes visual settings and excludes app-sharing consent.
- **Weather effects** uses recent Open-Meteo conditions for clouds, fog, snow, rain and a static lightning bolt during storms. Motion runs briefly and respects reduced motion. Choose Still or No weather to override it. No additional weather requests are needed.
- **Connections & data → Zero Hour** keeps hosted widgets styled locally. Standalone sync requires a compatible ZeroHour receiver and explicit opt-in. KRNL sends only a preset name to the same profile. In [ZeroHour 2.11](https://github.com/b14nks/Zero-Hour/releases/tag/v2.11) or later, open Display, enable Follow KRNL theme and tap Apply. Then enable Sync theme here. Android checks the signature-level sender permission. Custom colors stay local.

## Theme previews

| Paper | Nothing | EVA-UI |
| --- | --- | --- |
| ![Paper](previews/Terminal-Paper.png) | ![Nothing](previews/Terminal-Nothing.png) | ![EVA-UI](previews/Terminal-EVA.png) |

[Download the latest stable KRNL APK](https://github.com/b14nks/KRNL/releases/latest/download/KRNL.apk) · [Changelog](CHANGELOG.md). The previews use sample data. Physical device testing is still pending.

**Upgrading from 1.8 or earlier?** KRNL 1.9 and later use `app.krnl.home` with a KRNL certificate. Install separately, set KRNL as your default home, and remove the previous tracking entry from Obtainium before adding https://github.com/b14nks/KRNL again. Keep the previous installation until you have copied what you need. Permissions and saved data stay separate. Settings → Backup & restore → Share layout copies visual preferences, panel choices and widget order between builds with this feature.

## Time, weather and media widgets

Under **Settings → Home screen → Home widgets**, enable Astronomy, Precipitation, Countdown or Media queue. You can also type `sunrise`, `moon`, `rain`, `radar`, `countdown` or `queue`.

- Astronomy uses the weather city’s sunrise, sunset and local time. Before sunrise it shows the day’s total daylight. The moon phase and illumination are approximate and work offline.
- Precipitation shows up to 12 hourly estimates from [Open-Meteo](https://open-meteo.com/en/docs). Bars show precipitation probability. Hours are labeled by their end time. The panel highlights the first hour with at least a 50% chance, a positive amount, fog or a thunderstorm. Forecasts can differ from radar observations.
- **Load RainViewer radar** sends the forecast coordinates rounded to 0.1° to [RainViewer](https://www.rainviewer.com/api/weather-maps-api.html) only when tapped. The snapshot is north up, with a marker near the forecast location. Coverage varies. Radar is disabled offline.
- Countdown accepts dates, optional times and a custom label. Selecting an upcoming Android or Proton Agenda event copies the scheduled time once. KRNL leaves the event title out of saved preferences. Reselect the event if its schedule changes.
- Media shows up to eight shared queue titles from the verified session. **Up next** starts after the player’s current item. **Player queue** means the current position is unknown. Titles remain in memory only.

## Weather

Tap the upper-left KRNL logo → **Add page → Use Weather preset**. Use **+** and **−** to show or hide panels, the arrows to reorder them, then **Save page**. Tap **Edit panels** on the page to adjust it later. Vertical scrolling reveals the rest of the page. Swipe horizontally within the hourly forecast to see later hours. Tap its heading for the detailed list. Ordinary pages still use four slots.

Choose from 24 panels covering current conditions, a seven-day outlook, hourly temperatures and apparent temperatures, precipitation, wind, sun, moon, air and more. The weather page requests extended data for the existing city. Wind uses km/h with Celsius and mph with Fahrenheit. Rain timing is an hourly estimate. Solar and lunar graphics are approximate. Yesterday’s figures are modeled values.

Air quality and pollen use the [Open-Meteo air service](https://open-meteo.com/en/docs/air-quality-api) with CAMS data when those panels are included. Pollen coverage is seasonal in Europe. U.S. alerts require **Check NWS alerts** to send the forecast point rounded to three decimals to the [National Weather Service](https://www.weather.gov/documentation/services-web-alerts). Check again for updates and keep official emergency alerts enabled. Radar requires separate consent for a RainViewer snapshot rounded to 0.1°. Offline mode uses cached forecasts and blocks new requests. Weather layouts transfer without the city, cached readings or alert data.

Use Settings → Connections & data → Weather & feeds → City. Try Boston MA, Boston, MA, a ZIP code, or a latitude and longitude pair such as 42.36, -71.06. Verify the resolved city. Coordinates skip geocoding. Open-Meteo provides model estimates for the requested location. Check KRNL’s Network permission on GrapheneOS if requests fail.

## Themes and landscapes

**Frutiger Aero** pairs blue glass panels with lime controls. Select **Mountain sunset** for a rolling lakeside landscape with bubbles, sunlight and moon phases. [Dashboard](previews/Aero-Home.png) · [Terminal](previews/Aero-Terminal.png) · [Settings](previews/Aero-Settings.png). Hosted widgets use the Aero palette. ZeroHour 2.12 supports the original 19 shared presets.

**EVA-UI Modern** uses zinc surfaces with amber values and blue details. **EVA-UI Mono** uses neutral grays and no glow. Both adapt the [EVA-UI theme reference](https://github.com/kernelzeroday/evangelion-ui/blob/8d019f794d772e7cb9b0f4c54e66a608b25b7b6e/components/evangelion/styles/evangelion-themes.css) using system fonts. Original EVA-UI remains available.

| EVA-UI Modern | EVA-UI Mono |
| --- | --- |
| ![Modern](previews/EVA-Modern.png) | ![Mono](previews/EVA-Mono.png) |

Choose **Settings → Appearance → Theme** or **Landscape**. Mix any of the 20 themes with any of the nine landscapes. Select **None** to hide the art. **Apply** saves the pairing and **Cancel** discards your preview. KRNL preserves the previous theme and landscape visibility when upgrading. The hosted ZeroHour Clock and Next Alarm widgets follow the selected KRNL colors and corners. This styles the widget views inside KRNL only. ZeroHour supplies their live text, typography, alarm state and taps. The integration targets ZeroHour 2.3. Unknown widget layouts keep their own appearance.

| Vapor · Synthwave grid | Gameboy · Pixel-art castle | Bonsai · Pine forest |
| --- | --- | --- |
| ![Vapor](previews/Terminal-Vapor.png) | ![Gameboy](previews/Terminal-Gameboy.png) | ![Bonsai](previews/Terminal-Bonsai.png) |

Adapted from [ZeroHour 2.3](https://github.com/b14nks/Zero-Hour/tree/2ef903ee24d785c2cecef56883248099fe3459c5).

The sun travels across the landscape between sunrise and sunset at your Open-Meteo location. The moon uses an approximate phase and illumination. Its path represents the span of night and does not predict moonrise. The position updates with the visible clock every minute. Sunrise and sunset are included in the existing 30-minute weather refresh. Without usable forecast times, the landscape uses 6 AM to 6 PM daylight on the device clock. Toggle it in Settings → Appearance → Landscape.

## Today

The Today tab puts the monthly calendar above Agenda. On Home, Agenda follows Calendar when both widgets are enabled. The previous Today and Overview defaults merge automatically. Existing task text stays in local storage.

## Agenda calendars

Open **Settings → Connections & data → Agenda calendar**, allow calendar access, then select one visible Android calendar or all visible calendars. The same choice applies to Home and playlist Agenda panels in every theme. KRNL reads the next seven days in this profile. Refresh from Android reloads the local store. If your selection is missing, re-enable it in Android or select another calendar.

## App connections

Use **Settings → Connections & data** for Zero Hour, [ODMT](https://github.com/b14nks/ODMT) and Proton Calendar. These integrations are separate from the built-in Home widgets. Clock, Next alarm and Trip widget can be switched independently. The trip widget sits below the Zero Hour widgets, displays monthly mileage when idle and shows live mileage and GPS status during a trip. All 20 themes apply to the hosted views. Only ODMT uses GPS. KRNL does not request location permission.

### ODMT mileage widget

Install [ODMT 1.3 or newer](https://github.com/b14nks/ODMT/releases/latest) in the same Android profile as KRNL. In KRNL, open **Settings → Connections & data → ODMT**, enable the trip widget and accept the Android widget binding prompt if shown. The widget uses KRNL’s active palette without changing ODMT’s theme.

Tap **Start trip** before driving. ODMT handles precise location and notification permissions. Wait for Tracking before departure. Tap **Stop trip** when parked, then **Review trip** to enter the route and purpose and save or discard the draft. The idle total covers the current month’s saved trips. Tap the mileage area to open ODMT. Removing the widget does not stop an active trip. Use ODMT or the trip notification to end it.

<img src="previews/ODMT-EVA.png" width="700" alt="ODMT idle and tracking below Zero Hour in the EVA-UI theme">

*Preview with simulated widgets and sample mileage.*

### Proton Calendar

Under **Settings → Connections & data → Proton Calendar**, paste a [Proton calendar sharing link](https://proton.me/support/share-calendar-via-link) from a paid plan. Choose Full view for titles. This replaces Android Agenda while connected and preserves the selected theme. KRNL stores the link encrypted using Android Keystore, reads the ICS feed directly from Proton and processes events in memory. No Android calendar permission is needed for this mode. Refresh runs about every 30 minutes while active. Disconnect to return to Android calendars. Revoke the link in Proton to invalidate it for everyone. Anyone with a Full view link can see event details.

The local parser bundles [ical.js 2.2.1](https://github.com/kewisch/ical.js/tree/v2.2.1) under the [Mozilla Public License 2.0](assets/ical-LICENSE.txt).

Alternatively, to share events through the Android calendar store, [create a Proton sharing link](https://proton.me/support/share-calendar-via-link) on a paid plan and subscribe to it in [ICSx⁵](https://icsx5.bitfire.at/) in the same Android profile as KRNL. Name the calendar, sync it, then select it in KRNL. Full view exposes event titles and details to anyone with the URL. Use a dedicated calendar and keep the URL private. Other apps with calendar access may read the imported events.

For a snapshot without a sharing URL, [export an ICS file](https://proton.me/support/protoncalendar-calendars) and open the local file with ICSx⁵. Replace the file to update it. Protect the exported file and the locally imported event data.

Run node tests/calendar.cjs for simulated selection, theme, removal and permission checks. Live sync requires an Android device with the subscription configured.

## Notification center and Home widget

Open **Settings → Notifications** or type `notifications`. Enabling the center adds a bell and the optional Alerts widget. In Android’s notification access settings, select **KRNL Media and Notifications**. Android gives the listener broad access that can include personal messages. The center requires its own opt-in even when you have granted this access for Media. Turning off the center leaves Media’s Android grant alone. Revoking the system grant stops both.

The widget shows app names and counts only. Tap it or the bell to browse active alerts by app. Use **Preferences** to hide the widget or opt into public previews. Only alerts marked public by the sender can display a title or expandable message. Private text stays hidden and secret alerts are omitted. **Filter apps** excludes apps from both displays. New visible launcher apps are included by default.

Requires Android 10 or later in the owner profile. Private Space, work profiles, hidden apps and unverified origins are excluded. App group summaries are skipped to avoid double counting. Open appears for verified activity actions on Android 12 or later. Dismiss removes a supported alert from Android as well. KRNL clears active data on pause, lock and listener disconnect. No history or notification content is saved or sent.

On a phone, verify with a non-sensitive test alert that access is optional, widget counts follow the Android shade, and opening or dismissing one item affects only that item. Check a second profile, a hidden app, a private alert, lock and unlock, permission revocation and Media controls.

## Now Playing

The Media tab displays artwork embedded in a verified session when the player supplies it. KRNL scales the image in memory and clears it when access or the session ends. It ignores artwork URLs, so players that supply only a link show the text and controls alone.

Tap **Media** beside the page selector or type `media`. Android 10 and newer can show the owner profile’s current track, artist or show, player and supported controls. To opt in, review the disclosure and choose KRNL Media and Notifications in Android’s notification access settings. Android grants broad access to notifications, including personal messages. You can revoke it there at any time.

KRNL matches media notification tokens and user identity against the current user’s active sessions. It takes titles and playback state from the session. Missing access, unsupported profiles or unverified sessions leave metadata and session controls unavailable. No private or work profile playback is intentionally displayed. Notification contents and media history are neither logged nor sent to a server. Existing network access is for your configured feeds.

The EVA theme adds section numbers and status plates. The full Media tab shows a segmented position snapshot only for seekable sessions with a known duration and position. System reduced motion disables the brief highlights.

Automated checks use simulated data. Run node tests/media.cjs with Chrome and the existing UI test dependencies. On device, check disabled and revoked access, a paused player alongside an active one, a live stream, player switching, screen locking, and separate work and private profile sessions. Verify that only the owner’s confirmed session appears.

## System commands in 1.6

Submit `flashlight` or `torch` to toggle the light. Both accept `on`, `off`, `toggle` and `status`. KRNL checks Android’s torch state and does not request camera access. A busy or unavailable flash can prevent a change.

Use `volume up` and `volume down` for media volume. Open Android controls with `wifi`, `internet`, `bluetooth`, `display`, `volume`, `sound`, `dnd`, `location`, `airplane`, `nfc` or `vpn`. Control availability depends on your device.

## Private Space in 1.5

Requires Android 15 or newer with Private Space configured and KRNL selected as the default Home app. On GrapheneOS, set up Private Space in the device security settings first. On Android 8–14 the rest of the launcher remains usable.

Type **priv** in the Home command bar and choose **Private Space**, or type **unlock** and press Enter. Complete Android’s authentication prompt if asked. KRNL opens the dedicated drawer, where you can search and tap an app. If you prefer a visible shortcut, turn off **Settings → Privacy & security → Private Space → Stealth Mode**, then choose **Private Space** at the top of All apps.

**Settings → Privacy & security → Private Space** controls visibility, gestures and automatic locking. Stealth Mode starts on. It hides the All apps entry and private suggestions until you type at least **priv**. This shortcut opens the authentication flow. It never lists apps in command results. The settings page remains available whether or not you have created a private profile. Hiding the entry does not lock the profile.

| Action | Command or gesture |
| --- | --- |
| Open the separate private drawer | Type `unlock`, `unlock private space`, `private` or `private apps`, swipe up with two fingers on Home, or hold the command bar |
| Search and launch | Use the private drawer’s search box after Android unlocks the profile |
| Check state | Type `private status` |
| Lock | Type `lock` or tap Lock in the drawer. Optional double-tap on the clock, or the date with Zero Hour |

The OS decides when credentials are required. KRNL checks the profile type and unlock state through [Android’s launcher APIs](https://developer.android.com/about/versions/15/behavior-changes-all#private-space). Private app listings and searches stay in a separate native window that requests screenshot protection. KRNL clears the list and query when the drawer closes, the profile locks or KRNL pauses. It does not save them to the ordinary app list, history, favorites or WebView. Use a keyboard you trust. The request to disable keyboard learning is advisory.

**Automatic locking is optional and off by default.** A lock request stops apps in the profile. Choose 30 seconds, 1, 5 or 15 minutes of inactivity in KRNL, or lock when leaving the launcher. After KRNL starts a private app, the latter option waits until the launcher resumes. Either option requests a lock on screen off while KRNL can receive the event. Android can stop or suspend KRNL, so keep your system’s own Private Space locking policy enabled. KRNL cannot measure activity inside other apps.

### Verification

The UI tests simulate gestures and launcher actions. The Java policy tests cover profile access and lock timing. Neither substitutes for testing Android authentication on a phone. Before relying on this build, use a non-sensitive test app to check the following on your device.

1. Open Private Space, cancel the OS prompt, and confirm the drawer remains closed.
2. Unlock and search for the test app. Confirm it opens in the private profile and only the regular copy, if present, appears in ordinary search.
3. Lock with a private search open. Confirm the results disappear, including after returning to Home. Check the actual state in Android settings.
4. Test screen off, app switching and each enabled timer. Check the behavior again after restarting the launcher.

## New in 1.4

- Install [ZeroHour 2.1 or newer](https://github.com/b14nks/Zero-Hour/releases/latest). KRNL uses only `app.zerohour.android`. After switching, enable each widget again. In KRNL open **Settings → Connections & data → Zero Hour** or enter **zero** in the command bar. Enable Clock, Next alarm, or both and approve Android’s widget prompt if shown. Select View Home. Turn a widget off in the same menu to remove it.
- The native Zero Hour clock replaces KRNL’s clock on Home. Next alarm shows the next scheduled alarm, snooze status, or OFF. Tap a widget to open Zero Hour. Zero Hour handles the widget display and alarms. KRNL does not need access to alarm records.
- **Settings → Connections & data → Weather & feeds** now has themed dialogs for city, temperature, RSS/Atom, JSON and calendar access. Tap °C or °F to apply it immediately. Cancel keeps your current value.

![Temperature picker in the Nothing theme](previews/Temperature.png)

## Install with Obtainium

In Obtainium, choose Add App and paste https://github.com/b14nks/KRNL as the source. Select the GitHub release APK. No GitHub sign-in is required.

## Set up
1. Transfer KRNL.apk to your phone, open it and install. Open KRNL from your current launcher.
2. Tap Settings → System & about → Default home app and select KRNL. To switch back, select your previous launcher from the same Android menu.
3. Swipe up or tap All apps to search. Tap stars to pin up to four favorites. Tap the clock to open alarms if supported.
4. Swipe sideways to change pages. Tap the current page name, then Manage pages to edit Home pages. Each page has one to four widget slots. Tap widgets to interact. Widget data is shared across pages.
5. In Settings → Home screen → Page rotation & sleep, select a duration to enable automatic cycling. Time windows and weekdays control automatic selection. Manual navigation can reach every page. If no page qualifies the current page remains. Sleep displays a dark clock while KRNL is visible. Tap to wake temporarily. It does not override the Android lock screen or power settings.
6. Under Appearance select a theme, landscape and clock format, then tap Apply.

## Data
Calendar is optional and reads visible events for the next seven days. On Android, KRNL encrypts the launcher settings, notes, feed URLs and caches, learned scores and reminder payloads with AES-GCM using Android Keystore. Migration verifies each saved record before removing its legacy copy. If storage is unavailable, unlock Android and retry before making changes. The desktop web preview uses browser storage and should only contain sample data. No accounts or GPS. Weather sends the city or postal code to Open-Meteo's geocoder and coordinates to its forecast service. RSS/Atom and custom JSON requests go directly to the HTTPS addresses you enter. Use trusted public URLs without credentials. Feed size limit is 2 MB. Custom JSON accepts an object such as {"title":"Commute","message":"24 min"}. Refresh runs while the launcher is active, normally every 30 minutes. Failed public feeds wait five minutes before automatic retries. Refresh feeds bypasses this delay. Clearing app storage removes saved data. Focus is a visual countdown without an alarm.

Use **Settings → Privacy & security → Clear personal data** to clear notes and countdowns, weather and feeds, the Proton subscription, scheduled reminders, or learned scores. You can clear all five together. This keeps your Home layout, hidden apps, macros (including their contents), pins and preferences. Existing backups, Android notification history and data held by other services are separate. Disconnecting a Proton link does not revoke it at Proton.

## Build and checks
On Windows with Node, Git and Python 3 installed, unpack Amazon Corretto 17 under .tools/jdk*, Android platform 35 under .tools/android-35, and Android build tools 35 under .tools/android-15. Run `./build.ps1 -VerifyOnly` from PowerShell 7 to build without signing. Independent builds require their own signing identity. The release build checks the existing KRNL certificate and obtains its password from Windows user protection. Keep a recoverable offline backup of the original signing key and its password in a secure location. Windows account protection alone does not provide recovery on a different computer.

Run `python -I scripts/scan_release.py --self-test` before pushing. The Windows build checks the source tree before signing and scans the signed APK before copying it to the project root. GitHub Actions also checks pushes and pull requests. These pattern checks supplement manual review.

### Verification

- Run `./build.ps1 -VerifyOnly` to syntax-check the launcher scripts, compile Java, assemble the Android package and check alignment. This leaves the signed APK untouched.
- To check a signed 1.23 build against the published 1.22.1 APK, run `./tests/android/check-upgrade.ps1 -Previous build/public1.22.1.apk -Candidate KRNL.apk`. This verifies the package, version increase, certificate, permissions and alignment. It runs the two APKs’ launcher files in one browser profile with sample data and a simulated Android interface. The check does not install either app.
- On a test phone, install over 1.22.1 without clearing data. Confirm that the launcher role, layout, hidden apps, Private Space lock and existing hosted widgets are unchanged. With TalkBack and enlarged system text, open Settings, search for a widget, change its position using the arrow controls, and return with Back. Check that the focused control is announced and that long presses on a hosted widget open its editor without activating the widget.
- For the offline suite, install Chrome, use `npm install --prefix .tools playwright-core` and place [org.json 20240303](https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar) at `.tools/json.jar` for the JVM weather tests. Run `./test.ps1` with the JDK above. It discovers Java tests in `tests/*Test.java` and browser tests in `tests/*.cjs` and `test.cjs`.
- Browser tests open the launcher entry point with simulated Android data. Native Android integration still needs device testing.

## Additional references
- [TRMNL e-paper playlists and multi-panel layouts](https://help.trmnl.com/en/articles/17434699-playlists)
- [TRMNL e-paper sleep schedules](https://help.trmnl.com/en/articles/12387950-create-a-custom-sleep-screen)
- [TRMNL e-paper weather](https://trmnl.com/integrations/weather)
- [Weather by Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [EVA-UI public theme reference](https://www.ff.bio/r/eva-ui.json)

Native Android widget hosting supports Zero Hour and ODMT in the launcher profile. TRMNL marketplace plugins and display mirroring are unsupported.

## Macros

Choose **Settings → Search & commands → Macros** or enter **macros** in the command bar. Start with Bedtime or create a routine, name it and add steps. Tap a step to change or duplicate it. Use the arrows to reorder steps. Test steps opens a preview. Run test performs those actions, even if the macro is unsaved. Save to enable search and pinning.

Actions include media volume, manual brightness, Do Not Disturb, notes, feed refresh, launcher views and ordinary apps. Android may ask you to grant special access in Settings. On Android 15 and later, KRNL controls its own [Do Not Disturb rule](https://developer.android.com/reference/android/app/NotificationManager#setInterruptionFilter(int)). Other rules can remain active. Offline mode blocks refresh requests. A failed step stops the run. Earlier changes stay in place.

After an app or view opens mid-routine, use Continue in the command bar within five minutes to review the remaining steps. Macros stay local and are excluded from layout codes. Incognito hides macro suggestions. A hidden or missing app cannot be launched by a macro.

## Home widgets
Install KRNL.apk over the previous build. Press Home to return to the widget page. The diamond in the page selector also opens Home. Automatic rotation cycles through your editable playlist pages. Under Settings → Home screen → Home widgets, toggle a widget off and back on to move it to the end. The clock and date stay at the top.

- Tap the media label for the Media tab. Volume and music app shortcuts work without notification access.
- Tap Weather to set a city. Calendar opens your calendar app. Tap Agenda to allow read access for upcoming events.
- Tap System for network connectivity, storage, memory, Android version, battery saver and uptime. The new network state permission is for connectivity status. Tap Battery to open power saver settings.
- The previews use example data. Device readings refresh while the homepage is visible.

## Terminal in 1.2
### Terminal commands

Open the command bar and enter **help** or **help timer**. Tap an example to edit it. Command arguments never become learned ranking keys.

| Example | Behavior |
| --- | --- |
| next event | Show the next Agenda item. The shorter next command still skips a track. |
| alarm 7:30 | Request an alarm using local 24-hour time or an am/pm suffix. |
| timer 15m | Request a duration in seconds, minutes or hours, up to 24 hours. |
| note Buy coffee | Append a line to Notes on this device. |
| remind 6pm Laundry | Confirm a local reminder at the next occurrence of that time. |
| reminders | List pending reminders and cancel individual entries. |
| brightness 40 | Set manual brightness from 1 to 100 percent. Leave adaptive mode manually if needed. |
| volume 70 | Adjust media volume from 0 to 100 percent. |
| define entropy | Confirm before sending a definition query to the Android web search app. Disabled offline. |
| weather tomorrow | Show the configured location’s next daily forecast in your chosen units. |
| battery | View charge, power source, temperature, voltage, chemistry and health where reported. |
| sys | Show network, memory, storage, Android version and uptime. |

KRNL checks ZeroHour separately for alarm and timer support. With ZeroHour 2.10 or newer, alarm 7:30 sets a one-time alarm for the next 07:30 and timer 15m starts a 15-minute countdown. ZeroHour opens the matching tab and keeps existing running or paused timers, repeat alarms and snoozes intact. Older builds including ZeroHour 2.9 trigger a prompt to use a compatible Android clock instead. Confirm the result in the clock app. The clock request requires SET_ALARM. Brightness uses Android’s optional Modify system settings access.

Reminders request notification access to **post** alerts, independent of the media notification listener. Pending reminder text and times stay in KRNL’s private app storage until delivery or cancellation. KRNL restores schedules after boot or app replacement. Android may delay delivery, especially during battery saving. Use an alarm for time-critical alerts. Disabling notifications can prevent delivery.

**Search sources**

Under Settings → Search & commands → Search sources, Android settings matches are enabled by default. Calendar events, contacts and app shortcuts are separate opt-ins. Type at least two characters. Calendar matches use the current Agenda window (up to 20 events from the selected Android calendars or Proton). Select an event for its title and time. Contact name search requires Android contacts access. Tap a name to view it in Android. App shortcuts depend on launcher access and actions published by visible apps in your current profile. Try an app name or an action such as “compose”.

Incognito suppresses all three optional sources. Contacts, shortcuts and event matches are excluded from learned rankings. Web searches require an explicit selection or a search command. Disable contacts here to stop lookups, or revoke Android permission under App permissions.

Star an app or command to pin it above Frequently used. Incognito hides pins and learned suggestions and pauses scoring until switched off or KRNL restarts. Settings → Privacy & security → Hide apps removes ordinary apps from launcher results, favorites, pins and scores. This is a display preference, not an app lock. Settings → Privacy & security → Offline mode blocks new feed requests and launcher web searches. Cached information remains visible and existing requests may finish.

Home defaults to a text layout inspired by [Maetryx TRMNL Minimal Launcher](https://play.google.com/store/apps/details?id=com.maetryx.trmnl). Switch under Settings → Appearance → Home layout. The command bar is available in both layouts. Exact names rank first, followed by prefixes, word starts, substrings and loose app matches. **Settings → Search & commands → Personalized suggestions** is on by default. Tap the empty command bar to see up to three frequently used apps and three commands together in score order. Clear the input to see them again. Among equally strong partial matches, frequently used apps and commands rise as you select them. Exact matches keep their priority and commands win equal scores. Learning counts successful ordinary app launch requests from KRNL and selected built-in commands. Older choices fade as you make new ones. Scores stay in local storage and are excluded from layout transfers. Private Space actions, query text, phone numbers and web searches are excluded. Turn learning off to pause it and restore the original order, or clear scores to start fresh. Enter help for examples. Commands include app search, arithmetic, conversions, web search, and phone numbers for the dialer or SMS composer. They do not execute shell commands. Use alias w weather to save a shortcut and unalias w to remove it.
