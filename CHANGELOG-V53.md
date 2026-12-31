# Apple Book v53 — Cursor Snowfall & Desktop Physics

- Added a pointer-driven snow wake across the full background: fast cursor movement emits fine powder with inertia and a short fade, while nearby falling flakes bend and swirl toward the cursor path.
- Snow wake particles can settle on the same snow ridge and contribute to accumulation.
- Preserved the deliberate drag-to-scoop interaction and the non-pressed mouse brush on the ridge.
- Reworked horizontal snowball wall response using CSS-pixel platform bounds and reflected overshoot, so high-speed throws bounce instead of tunneling through the edges on narrow and wide layouts.
- Added responsive physics checks for 360, 390, 768, 1440 and 1920 CSS-pixel platform widths.
- Bumped the HTML asset query and Service Worker cache to v53.

- Added timed background accumulation so a thin, natural snow layer keeps forming on the active section even during idle viewing.

- Increased idle accumulation to become visible within seconds while keeping deposits spatially distributed and capped.

- Added downhill powder relaxation that conserves snow volume, softens sharp deposits and creates more natural drift contours.

- Added three layered snowfall bands with different sizes, speeds and edge-weighted settling for softer, more natural sections.

- Added final responsive guardrails for narrow phones, media, chat rows and composer width.

- Added selectable profile music visuals, persistent profile details and eight animated player shells.

- Added profile audio upload to private storage and real-time Web Audio reactions for every visualizer.

- Added a cross-origin-safe YouTube playback-synced visual envelope. Raw YouTube audio remains inaccessible to page JavaScript by browser security design.
