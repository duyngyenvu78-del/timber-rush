# Đại Bác Hạt Dẻ · Timber Rush: Cannon Wars

Portrait, one-finger hybrid-casual web game (Vite + React + TypeScript + Canvas 2D).

```bash
npm run dev       # develop
npm run build     # typecheck + build to dist/
npm run preview   # http://localhost:4176
npm run assets    # redraw icons and OG cover into public/icons/
npm test          # core battle rules and balance (Node, no browser)
npm run shots:p2  # battle screenshots + console/404 and frame-time check (into /dev/shm/timber-p2)
npm run qa:release # typecheck, tests, build, locale parity, store checks, smoke test in 5 sizes
npm run shots:p3  # five areas, bosses, giants, cannons (into /dev/shm/timber-p3)
npm run shots     # screenshots + console/404 check against the preview server (into /dev/shm/timber-p1)
```

Battle: drag anywhere (or `A`/`D`, `←`/`→`, `W` to fire in place); double tap or `Space` calls the giant.

25 levels in five areas; levels 5, 10, 15, 20, 25 are bosses and each awards one Spring Piece for the Music Box.
Layers: `src/game` (pure simulation) · `src/render` (canvas art) · `src/audio` (procedural sound).

Test links (never write the save): `?play=1..25` (add `&auto=1` for the autopilot) · `?loot=1`.

Try the arsenal (until cards unlock it): `?cannon=chestnut|twin|ember` · `?champ=scarab|turtle|dragonfly`.

URL flags: `?intro=1` (replay cutscene, save untouched) · `?skipSplash=1` · `?lang=vi|en|ja|ko|zh-CN|zh-TW|th|id|fr|de|es|pt`.

Painted poster (optional): add `public/art/keyart-cover.png`, then `npm run assets && npm run build`.
Public host: `SITE_URL=https://example.com npm run build` makes `og:image` absolute.

Money goes through `src/monetization/hooks.ts` (web: simulated ads and purchases). Store builds: `BUILD_STORE.md`.
