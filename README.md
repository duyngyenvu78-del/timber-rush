# Đại Bác Hạt Dẻ · Timber Rush: Cannon Wars

Portrait, one-finger hybrid-casual web game (Vite + React + TypeScript + Canvas 2D).

```bash
npm run dev       # develop
npm run build     # typecheck + build to dist/
npm run preview   # http://localhost:4176
npm run assets    # redraw icons and OG cover into public/icons/
npm test          # core battle rules and balance (Node, no browser)
npm run shots:p2  # battle screenshots + console/404 and frame-time check (into /dev/shm/timber-p2)
npm run shots     # screenshots + console/404 check against the preview server (into /dev/shm/timber-p1)
```

Battle: drag anywhere (or `A`/`D`, `←`/`→`, `W` to fire in place); double tap or `Space` calls the scarab.
Layers: `src/game` (pure simulation) · `src/render` (canvas art) · `src/audio` (procedural sound).

Test links (never write the save): `?play=1..5` (add `&auto=1` for the autopilot) · `?loot=1`.

URL flags: `?intro=1` (replay cutscene, save untouched) · `?skipSplash=1` · `?lang=en|vi`.

Painted poster (optional): add `public/art/keyart-cover.png`, then `npm run assets && npm run build`.
Public host: `SITE_URL=https://example.com npm run build` makes `og:image` absolute.
