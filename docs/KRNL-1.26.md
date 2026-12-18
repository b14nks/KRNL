# KRNL 1.26 interface plan

## Phases 1 and 2 · Local implementation

1. **Layout audit.** Check clock and period legibility, spacing, clipping, navigation targets, scroll position after refresh, and custom palette contrast. Keep device checks for text scaling, keyboard insets, nested dialogs and gestures in the final verification pass.
2. **Home and navigation.** Open Settings → Home screen → Layout & navigation. Choose named tabs or dots and arrows, adjust widget spacing, keep the command bar visible across launcher pages, hide empty Home widgets and minimize the landscape. Tap the landscape to switch heights without changing the scene shared with other apps. Choose a page icon in Manage pages.

Fresh installs use named tabs. Upgrading a saved layout keeps dots and arrows. Command pinning and hiding empty widgets start off. Empty widgets keep their positions in the editor. The native app widget strip keeps its own controls. Backups and layout codes include these visual preferences.

## Phase 3 · Weather dashboard

3. **Weather.** The Weather preset uses a shorter clock header and replaces the landscape on that page with an illustrated current conditions panel. The forecast city, local time and age appear beside Edit panels. Drag across the temperature graph or use the arrow keys to read the temperature, apparent temperature and precipitation probability for an hour. Tap the panel heading for the detailed forecast.

In Edit panels, drag the dotted handle or use the arrows. Tap Full or Small to change width. Group by topic organizes the visible panels into Outlook, Rain & wind, Sun & moon and Air & comfort. Turn grouping off to return to a single list. Save page applies the layout. Layout codes and backups retain these choices.

Radar and U.S. National Weather Service alerts remain on demand. The banner appears only for a still-active event following a successful check for the same forecast location within the last ten minutes. No background alert monitoring is provided. Offline mode shows cached forecast data when available.

## Phase 4 · Visual editing

Hold the Home logo or choose **Edit Home** in the launcher menu. Drag a widget to move it, or select it and use the arrow and size controls. **Lock** protects its position and size during rearrangement. **Reset tile** restores its default footprint and position when the space is available. Unlock the tile first. Switching to Automatic layout requires unlocking all tiles. Explicit whole-layout resets and imports can replace the layout.

Open **Manage pages → Arrange pages** to drag pages into a new order with Home fixed first. Edit an ordinary page to drag widgets, switch between full and half widths, or copy a widget into a free slot. Use **Reset widths** to restore automatic sizing. **Add page → Page templates** offers Schedule, Focus, Morning and Travel. Weather retains its dedicated preset and panel editor.

**Duplicate page** opens an editable copy of a saved page, initially excluded from automatic rotation. Copies share the same data sources while keeping independent layouts. **Undo** and **Redo** keep up to 50 states in the current editing session. **Preview** shows the layout in the available themes without applying a theme or including live data and Android-hosted widgets. Save to commit edits. Back or Cancel offers to discard unsaved changes.

## Phase 5 · Command bar and search

Type a prefix and tap **Complete** or swipe right on an app or command to fill the bar. Hold or swipe left for actions. Apps and commands can be pinned and assigned a shortcut name. Apps also offer Android app info and a confirmation before hiding. Hidden apps lose their KRNL pins, favorites, shortcuts and learned scores. Hide does not lock an app.

**Recent → Remember this session** is off by default. With learning enabled, it can hold up to 12 selections from public apps and built-in commands in memory. Tap a selection to fill the bar, use × to forget one, or clear the list. Incognito and restarting KRNL clear the list and switch it off. Typed queries, Private Space activity, contacts, calendar matches and web searches stay out of this list.

Use Ctrl+K on Home to start searching. With the search field focused, use ↑ and ↓ to choose a result, Tab or → to complete a prefix, Enter to open the selection, Shift+F10 for actions, Ctrl+H for recent selections and Ctrl+I to toggle incognito.

## Phase 6 · Settings and app connections

Tap a parent in the menu path to go back to it. Leaving an unsaved editor prompts you to keep editing or discard changes. **Recent settings** lists up to four public menu destinations for this session. It excludes typed searches and setting values. You can clear the list, and switching to Incognito clears and hides it.

**Home screen → Layout & navigation** previews spacing, tabs, the command bar, landscape height and empty widget behavior using examples. **Reset one setting** changes a single draft field in Appearance, Layout & navigation or Page rotation & sleep. Apply or save to keep the change. Save and Cancel stay within reach on taller screens.

Open **Connections & data → Appearance sharing** to review the applied preset and each supported sharing option for Zero Hour, ODMT and LSTN. Confirm changes separately. An unavailable receiver shows setup instructions or a paused state. **Advanced → Turn off all appearance sharing** stops future sends after confirmation. This leaves widgets, calendar subscriptions and companion app settings alone.

## Phase 7 · Theme polish

Paper uses a serif clock, editorial headings and ruled panels. Nothing uses dotted dividers and battery meters. EVA-UI uses cut corners and diagonal markings, Modern uses thin rails, and Mono uses higher-contrast corner frames. Monochrome uses black panel interiors and outlined controls. Frutiger Aero adds translucent highlights and glossy selection controls. These details are static and keep custom palettes intact.

On portrait Dashboard layouts where the command bar would be partially clipped, KRNL reduces spacing and trims the expanded landscape if the whole page can fit. The landscape control retains a minimum 48-pixel touch area. Longer dashboards still scroll. This adjustment leaves saved scene, height and sharing preferences unchanged.

## Phase 8 · Media and notifications

Media uses embedded album art for a blurred backdrop. Compact Home cards keep play and pause within reach. With multiple eligible sessions, swipe the player card or use the arrows to switch players. Choose Follow active player or leave Media to resume automatic selection. The seek slider requires player support, a known position and a valid duration. Arrow keys move five seconds. Android rechecks the session and transport capability before acting.

Notifications can expand or collapse all app groups. For groups with multiple alerts, review the clearable count and confirm dismissal. KRNL checks the original notification identities and current eligibility again before dismissal. Ongoing alerts remain. Both screens explain the scope of Android notification access and the separate notification center preference.

Local Java policy and browser tests cover stale actions, session and artwork changes, keyboard seeking, touch switching, access loss, confirmation and lock.

## Phase 9 · Verification

The Media volume bar supports horizontal drags, taps and single-step − and + buttons. Android supplies the media stream limits. Touch input distinguishes horizontal adjustment from vertical scrolling on both sliders. Home can trim the expanded landscape and spacing in Terminal as well as Dashboard to keep the command bar visible. Longer pages still scroll.

### Completed locally

- Passed all 56 Java and browser suites, including keyboard focus, 320-pixel menus at 150% text across 20 themes, player switching, touch volume gestures, permission loss and profile policy checks.
- Passed 13 Robolectric tests for notifications, device panels, queue, backup and local storage plus four widget host checks with ZeroHour and ODMT resources. The unsigned build, sensitive-file scan and Git whitespace check passed.
- Launched a debug-signed build in an isolated Android 15 emulator. Checked three-button and gesture navigation, the keyboard with `priv`, two successive Back gestures, 150% text and command bar fit at 360 × 760. Confirmed Android media stream changes in both directions, single-step buttons and unchanged volume on vertical scrolling.
- Bound ZeroHour 2.14.1 clock and alarm plus ODMT 1.4.4 trips through individual Android widget prompts. Verified all three together in portrait and landscape and opened command search with the widgets active. No alarm or trip was started.

- Installed the public 1.25 APK on Android 15 and updated in place to the signed 1.26 build. Home launched with the original install timestamp. The APK upgrade test verified saved preferences, the legacy navigation defaults, backup compatibility and restart.

### Still needs a physical device

- On GrapheneOS, check lock, unlock, relock, revocation and personal, work and private profiles with distinct session and notification content.
- With real players, verify switching, seeking, playback updates during drags, artwork and volume on speaker and Bluetooth. Check group dismissal against ongoing and changing notifications.
- Check TalkBack announcements, actual camera cutouts and OEM keyboard insets.
