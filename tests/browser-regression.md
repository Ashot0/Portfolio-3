# Browser regression checks

Run the dev server with `npm run serve`. Test at 1280×500, 640×900 and 390×844, including resizing an already open page. Wait for the initial reveal and web fonts before measuring.

- Scroll from the hero into technologies. The main image and contacts must not create an empty viewport. Rows reveal in order, with separate colors for every technology.
- The former Web / Mobile / Desktop / Games / AI focus-area block is absent; the colored technology rows remain.
- Use Web, Mobile, Desktop and Games to jump to thematic planets. Counts match the cards owned by each planet. Games contains both Godot projects. Navigation must continue through the library after a jump.
- Scroll through the cards around each planet. Cards turn and change depth along the orbital arc. Only after the final card does the whole system rotate away on an arc and reveal the next planet. Planet, orbit and cards must remain attached throughout. Hidden cards do not capture clicks or keyboard focus.
- Stop scrolling in each half of a planet transition. Within a short pause the scene finishes at the nearer planet. A new wheel or touch gesture can interrupt this movement. Stopping halfway between cards on one planet must not trigger snapping.
- Front cards remain close to their natural reading size at 390, 1024 and 1920 px widths; large monitors must not push the whole scene further into the background. Planets are visibly larger and do not crowd the heading or bottom navigation.
- At a fixed viewport, compare the planet's bounding width before and after the section becomes sticky, then before and after the final orbit scrolls out toward the footer. Its size must stay constant; only its position in the viewport changes. The perspective camera lives inside the sticky clipping container, on a separate layer.
- With reduced motion enabled, projects form a readable static list with working category filters.
- At the footer, LOOKING / F☀R / A JOB stays visible. The sun slot's center matches the footer center within 1 px. Recheck after resizing.
- Footer buttons remain inside the footer with at least 16 px of bottom space. The A JOB line must not overlap buttons in a short window.
- Live/GitHub buttons have visible keyboard focus and open the expected HTTPS URLs. Cards without public links have no dead buttons.
- Verify LinkedIn in both social blocks points to the current profile.
- No horizontal page overflow or new console errors after a clean reload or category changes.

The automated Node tests cover source data, orbit behavior, SSR rendering, secure links, local image references, metadata and Vue/SCSS compilation. They do not render pixels, exercise WebGL or measure real animation timing. Browser checks above are separate; Playwright could not be installed in the current environment because npm registry DNS was unavailable.

- At an oblique card angle, image, text, tags and controls occupy distinct 3D layers above the card surface. Front content must not be visible from behind. The rear orbit stays filled: replacing a project must retain the same occupied slot and plain card back without a flash or gap.
- Click both links on a front-facing card after scrolling and after a category jump. Transparent orbit planes must not intercept clicks. Repeat after arriving at a rounded scroll destination.
- Scroll past the library and back. Only the visible active planet animates; hidden planet systems and the offscreen footer stop rendering. Inspect animation smoothness separately from the automated geometry tests.
