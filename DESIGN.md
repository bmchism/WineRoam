# Design system: Roam

Matches roamthrough.com. Replaces the earlier "Print Shop" look.

- Tokens: `web/src/design/tokens.css` is the only place for colours, type, shape and shadow. `npm run check:design` fails on hard-coded colours elsewhere.
- Type: Fraunces for headings, Sora for everything else (self-hosted in `web/public/fonts`).
- Neutrals are shared: cream paper, white cards, midnight ink, soft shadows.
- Brand colour per spirit (`[data-spirit]`): Tequila agave green, Wine burgundy, Bourbon amber, Gin juniper blue, Scotch deep red and gold.
- Photos: `web/public/photos/{hero,tile1..4}.webp`, per app. Free-licence (Unsplash) plants and places only. No people.
- Shared files are copied from the Tequila repo with `scripts/sync-design.sh`.
- Accessibility target: WCAG 2.2 AA at 375, 768 and 1440 px.
