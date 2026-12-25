import { site, appLink, isBeta } from './site';

// The press fact sheet, in beta or App Store wording. scripts/prepare-assets.mjs
// writes it to public/press/flckd-fact-sheet.txt and into the press kit ZIP.
const links = isBeta
  ? `Beta (TestFlight): ${site.testflight}`
  : `App Store: ${appLink}\nBeta (TestFlight, early builds): ${site.testflight}`;
const availability = isBeta
  ? 'Currently a public beta installed through TestFlight.'
  : 'Available on the App Store.';
const status = isBeta
  ? 'The app is in public beta via the TestFlight link above. No App Store listing, price or launch date is asserted in this fact sheet.'
  : 'The app is available on the App Store at the link above. Early builds are offered through the TestFlight beta. No price or launch date is asserted in this fact sheet.';

export const factSheet = `You're Flocked
==============

Website: https://flckd.app
Source: ${site.github}
${links}
Questions: ${site.discussions}
Bug reports: ${site.issues}

SHORT DESCRIPTION
You're Flocked is an app for iPhone and iPad that shows nearby surveillance cameras, warns you as you approach, and plans routes that pass fewer of them, with spoken turn-by-turn directions along the way. Camera locations come from community-contributed map data. Route planning and guidance run on the phone.

KEY FACTS
- Appears as FLCKD on the home screen, where the full name does not fit.
- iPhone and iPad, iOS 26 or later, with CarPlay support. ${availability} Android is planned, not currently available.
- Camera map, proximity alerts, configurable camera filters and alert distances.
- On-device camera-avoidance routing using downloadable region packs.
- On-device turn-by-turn guidance with voice directions, the next turn on the lock screen, spoken camera alerts, and reroutes that still avoid cameras.
- No accounts, analytics, telemetry or stored location history in the app.
- Inspired by DeFlock; uses DeFlock and OpenStreetMap camera data.
- Open source at the repository above; self-hostable routing-pack builder and tile endpoint.

IMPORTANT CONTEXT
Camera coverage depends on community contributions. You're Flocked cannot guarantee that all cameras are mapped or that a route avoids surveillance. Routing works offline after a region is downloaded; fresh camera queries, place searches and Apple map imagery still use network services. Consult the full privacy document for what leaves the device:
${site.privacy}

You're Flocked is independent and is not affiliated with or endorsed by Flock Safety.
${status}

ASSETS
flckd-app-icon.png: original 1024 x 1024 iOS app icon.
flckd-camera-map.png: original 1320 x 2868 app screenshot.
flckd-routing.png: original 1320 x 2868 app screenshot.
flckd-alerts.png: original 1320 x 2868 app screenshot.
flckd-navigation.png: original 1320 x 2868 app screenshot of turn-by-turn guidance.
Screenshots show an example app state, not live camera coverage or a promise of routing performance. Keep visible map attribution intact when reproducing screenshots. Third-party map data, marks and imagery retain their respective rights.
`;
