# You're Flocked

You're Flocked is an iOS 26+ camera-awareness app for iPhone and iPad, with CarPlay; FLCKD is only the short name shown under the icon on the phone, so the site leads with the full name and introduces the shorthand once. This site introduces it to everyday visitors, explains independent tile hosting, and gives journalists factual copy and downloadable assets.

## Source of truth
- App: `../flckd-app/README.md`, `PRIVACY.md`, and implemented Swift services. Repository: https://github.com/flckdapp/flckd.
- Hosting: `../flckd-app/server/README.md`. Static routing packs, not a route-calculation API. Default endpoint https://tiles.flckd.app.
- Visual authority: supplied `flckd.butterkit` and six App Store exports. Fraunces, Source Code Pro, pale gray cartographic fields, charcoal, real app screenshots.

## Claims and voice
Plain, direct sentences. First person for project decisions; no invented personal story, testimonials, usage numbers, press coverage, or launch dates. Explain ALPR on first use. Routing and proximity calculations are local; Apple map imagery, DeFlock and Overpass requests are not. Camera coverage is incomplete and routes cannot guarantee avoiding surveillance.

Android is planned. Direct OpenStreetMap submission is not implemented despite an older README bullet. Do not advertise it. The app is a public TestFlight beta until `PUBLIC_APP_STORE_URL` is set; from then on the site, fact sheet and press ZIP use App Store wording, with one secondary line for the TestFlight beta. Don't write beta or store wording that ignores that flag. No public press email was supplied; link to GitHub Discussions and Issues instead.

## Visitor outcomes
- App visitor: understand cameras, local alerts and routing, then find the iOS source/download destination.
- Self-hoster: understand what is hosted, download working Compose configuration, keep the unauthenticated builder private, connect the app.
- Journalist: copy a concise description, download original icon/screenshots and read privacy caveats without needing an account.

## Technical direction
Bun + Astro with Vite dev reload, ordinary dependencies and standard Cloudflare Pages static hosting. No privacy-specific technology constraints for the marketing website; prefer existing tools to custom infrastructure. This implementation needs no analytics, cookies, or CMS. Deploy independently of the existing tile server. Do not replace the live tile service or put its builder behind the public landing page.
