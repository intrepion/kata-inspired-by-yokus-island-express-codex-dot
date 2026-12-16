# Lantern Tide authored coverage

With Node 24, run `npm ci --prefix .github/coverage`, then `npm --prefix .github/coverage run report`.
The report includes all authored TypeScript in engine.ts and game.ts, including the shipped full-route suite and deterministic entry fixtures for keyboard and touch, save/continue/reset, delivery HUD, and unavailable storage. The Canvas fixture checks drawing calls, not raster fidelity. The report adds no coverage gate and modifies no runtime code.

Set `LANTERN_TIDE_COUNTERS` to a file path to save raw source-location counters.
