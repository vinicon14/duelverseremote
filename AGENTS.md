# Project Architecture Rules

- Keep mobile Party call controls in a dedicated bottom dock; this prevents video and header actions from overlapping on narrow screens.
- Edge functions must validate users with `auth.getUser(jwt)` passing the token explicitly; newer auth client builds ignore the global Authorization header and reject every user (this silently cut players off the TURN relay).
- `get-ice-servers` merges every configured TURN provider (static, Cloudflare, Metered); keep more than one relay so a single quota/outage cannot break duel video.

- Keep the four primary navigation destinations in `src/utils/navigation.ts`; expose secondary tools through contextual menus so existing URLs remain reachable.
- Keep manual arena state transitions in `src/utils/arenaSmartClick.ts` and redact face-down card identities before broadcasting; this prevents card loss and hidden-information leaks.
- Render pile-card action menus inside the zone dialog; modal focus and pointer isolation otherwise blocks them. Resolve pile moves by live instance ID, never display index, to prevent stale actions from losing or duplicating cards.
- Tournament registration and organizer permissions are checked in database functions; client-only checks cannot protect charges or event creation.
- Track duel presence per tab/session without changing the match timer; explicit departure and stale-session recovery must not close rooms occupied on another device.
- Keep private room passwords in `duel_room_secrets` with a deferred foreign key; the compatibility trigger writes the secret before its parent insert completes.
- Keep the legacy duel password column NULL-enforced; active rooms stay discoverable, while finished private rooms are readable only by participants and moderation roles.
- Tournament match reads must follow visible parent tournaments or participant/moderation access; internal judge records are limited to their owner and moderation roles.
- Keep i18n `nonExplicitSupportedLngs` false because supported locale codes include regional variants without base-language resources.
- Keep public indexable paths and genuine language alternates in `src/utils/seoRoutes.ts`; both sitemap generators share it to avoid nonexistent URLs and generation-date lastmod values. Canonicals identify the actual pathname, excluding tracking parameters; untranslated localized copies remain reachable but noindex.
- Route-entry animations must use opacity only, never transform keyframes; animated transforms make fixed headers and full-screen panels relative to the page instead of the viewport.
- Keep dashboards document-scrollable and shared dialogs height-bounded with overflow scrolling; fixed mobile editors, chat and video feeds must reserve the bottom navigation footprint.
- Keep Pro upsells and the mobile PC shortcut in document flow, and reserve desktop edge-navigation gutters; secondary actions must not cover primary content.
- Keep simulator animations card-scoped and keyed by instance identity; field-entry effects must not override defense rotation, and reduced-motion preferences disable them.
