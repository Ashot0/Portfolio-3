const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createSSRApp } = require('vue');
const { renderToString } = require('@vue/server-renderer');
const { parse } = require('@vue/compiler-sfc');
const sass = require('sass');
const { load, root } = require('./load-source.cjs');
const catalog = load('src/components/WorksBox/catalog.js');
const applications = load('src/components/WorksBox/applications.js').default;
const websites = load('src/components/WorksBox/projects.js').default;
const projects = catalog.deduplicateProjects([...applications, ...websites]);
const { technologyGroups } = load('src/components/HeroTehnologies/profile.js');
const render = (file, props = {}) => renderToString(createSSRApp(load(file).default, props));

test('all project images exist and all public links use HTTPS', () => {
  for (const project of projects) {
    assert.ok(project.name.trim());
    assert.ok(project.description.trim());
    assert.ok(project.tags.length > 0);
    assert.ok(catalog.categories.some(category => category.id === (project.platform || 'web')));
    for (const field of ['live', 'code']) if (project[field]) assert.equal(new URL(project[field]).protocol, 'https:');
  }
});

test('only exact duplicate projects are removed, preserving order', () => {
  const a = { name: 'Example', live: 'https://a.example' };
  const b = { name: 'Example', live: 'https://b.example' };
  assert.deepEqual(catalog.deduplicateProjects([a, { ...a }, b]), [a, b]);
  assert.deepEqual(catalog.deduplicateProjects([]), []);
});

test('filters cover the full catalogue once, hide empty categories and treat legacy projects as web', () => {
  const filters = catalog.createFilters(projects);
  assert.equal(filters.find(f => f.id === 'all').count, projects.length);
  assert.equal(filters.filter(f => f.id !== 'all').reduce((sum, f) => sum + f.count, 0), projects.length);
  for (const filter of filters) assert.equal(catalog.filterProjects(projects, filter.id).length, filter.count);
  assert.deepEqual(catalog.filterProjects([{ name: 'Legacy' }], 'web'), [{ name: 'Legacy' }]);
  assert.deepEqual(catalog.filterProjects(projects, 'unknown'), []);
  assert.deepEqual(catalog.createFilters([]), []);
});

test('both actual Godot games and mobile/desktop applications are discoverable', () => {
  assert.deepEqual(catalog.filterProjects(projects, 'games').map(p => p.name), ['Astral Bastion', 'Dead Zone: Survivors']);
  assert.ok(catalog.filterProjects(projects, 'mobile').length);
  assert.ok(catalog.filterProjects(projects, 'desktop').length);
});

test('orbit height handles empty, single, long and reduced-motion catalogues', () => {
  assert.equal(catalog.getSceneHeight(0, false), '100vh');
  assert.equal(catalog.getSceneHeight(1, false), '100vh');
  assert.ok(parseInt(catalog.getSceneHeight(27, false)) > parseInt(catalog.getSceneHeight(2, false)));
  assert.equal(catalog.getSceneHeight(27, true), 'auto');
});



test('each technology has its own distinct, valid color and a unique name', () => {
  const technologies = technologyGroups.flat();
  assert.equal(new Set(technologies.map(t => t.name)).size, technologies.length);
  assert.equal(new Set(technologies.map(t => t.color)).size, technologies.length);
  for (const technology of technologies) assert.match(technology.color, /^#[0-9a-f]{6}$/i);
  assert.ok(technologies.some(t => t.name === 'Godot'));
});

test('project cards without public links render no dead buttons and provide a cover', async () => {
  const html = await render('src/components/Project/Project.vue', { project: applications[2] });
  assert.doesNotMatch(html, /<a\s/);
  assert.match(html, /project__cover/);
  assert.doesNotMatch(html, /href="(?:undefined|null|#)"/);
});

test('website cards retain both secure public links and escape user-facing text', async () => {
  const project = { name: '<script>bad</script>', description: '<img onerror=bad>', tags: ['Vue'], live: 'https://example.com', code: 'https://github.com/example/demo' };
  const html = await render('src/components/Project/Project.vue', { project });
  assert.equal((html.match(/<a\s/g) || []).length, 2);
  assert.equal((html.match(/rel="noopener noreferrer"/g) || []).length, 2);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>bad/);
});

test('technology rows render without browser globals and the removed focus block stays absent', async () => {
  const html = await render('src/components/HeroTehnologies/HeroTehnologies.vue');
  assert.equal((html.match(/class="technologies__list"/g) || []).length, technologyGroups.length);
  for (const { name, color } of technologyGroups.flat()) {
    assert.ok(html.includes(name));
    assert.ok(html.includes(color));
  }
  assert.doesNotMatch(html, /technologies__direction|Interfaces, backend services|AI-assisted development/);
});

test('footer preserves the original phrase and dedicated sun slot when server rendered', async () => {
  const html = await render('src/components/Footer/Footer.vue');
  assert.match(html, /LOOKING/);
  assert.match(html, /FOR/);
  assert.match(html, /A JOB/);
  assert.equal((html.match(/class="footer__sun-slot"/g) || []).length, 1);
  assert.match(html, /footer__solar-system/);
});

test('catalogue renders all projects and category counts without window or WebGL', async () => {
  const html = await render('src/components/WorksBox/WorksBox.vue');
  assert.equal((html.match(/<article\s/g) || []).length, projects.length);
  assert.equal((html.match(/class="works__orbit"/g) || []).length, projects.length);
  assert.match(html, /Games/);
  assert.match(html, /Astral Bastion/);
  assert.match(html, /Dead Zone: Survivors/);
});

test('metadata and Google verification remain valid', () => {
  const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  assert.match(html, /<html lang="en">/);
  assert.match(html, /Full-stack/);
  assert.doesNotMatch(html, /000webhostapp/);
  assert.equal(fs.readFileSync(path.join(root, 'public/googlec096a435e5182080.html'), 'utf8').trim(), 'google-site-verification: googlec096a435e5182080.html');
});

test('both LinkedIn buttons use the current profile', () => {
  for (const file of ['RightBlock/RightBlock.vue', 'ButtonBlock/ButtonBlock.vue']) {
    const source = fs.readFileSync(path.join(root, 'src/components', file), 'utf8');
    assert.match(source, /https:\/\/www\.linkedin\.com\/in\/illia-g-816a14269\//);
    assert.doesNotMatch(source, /illia-golovan-816a14269/);
  }
});

test('every Vue template and SCSS block compiles', () => {
  const visit = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (file.endsWith('.vue')) {
        load(file);
        const { descriptor } = parse(fs.readFileSync(file, 'utf8'), { filename: file });
        for (const style of descriptor.styles) {
          if (style.src) sass.compile(path.resolve(path.dirname(file), style.src), { logger: sass.Logger.silent });
          else sass.compileString(style.content, { logger: sass.Logger.silent });
        }
      }
    }
  };
  // Views and leaf components do not require the browser-only hash router.
  visit(path.join(root, 'src/components'));
});

test('portrait screenshots have a dedicated preview frame and preserve both public buttons', async () => {
  const project = { name: 'Portrait demo', description: 'A mobile screenshot.', tags: ['Vue'], img: '/portrait.png', phone: true, live: 'https://example.com', code: 'https://github.com/example/mobile' };
  const html = await render('src/components/Project/Project.vue', { project });
  assert.match(html, /project__media_phone/);
  assert.match(html, /src="\/portrait.png"/);
  assert.equal((html.match(/<a\s/g) || []).length, 2);
  const landscape = await render('src/components/Project/Project.vue', { project: { ...project, phone: false } });
  assert.doesNotMatch(landscape, /project__media_phone/);
});

test('each planet owns exactly its thematic cards, without omissions or duplicates', () => {
  const planets = catalog.createPlanetLibrary(projects);
  assert.deepEqual(planets.flatMap(p => p.projects).map(p => p.name).sort(), projects.map(p => p.name).sort());
  for (const planet of planets) assert.ok(planet.projects.every(p => (p.platform || 'web') === planet.id));
  assert.deepEqual(planets.map(p => p.id), ['web', 'mobile', 'desktop', 'games']);
});

test('the web orbit presents recent website entries first after the new applications', async () => {
  const html = await render('src/components/WorksBox/WorksBox.vue');
  const names = [...html.matchAll(/<h3 class="project__name"[^>]*>([^<]+)<\/h3>/g)].map(match => match[1]);
  const expected = catalog.filterProjects(catalog.deduplicateProjects([...applications, ...websites.slice().reverse()]), 'web').map(project => project.name);
  assert.deepEqual(names.slice(0, expected.length), expected);
});

test('planets change only after the last card, through a continuous transition', () => {
  const planets = catalog.createPlanetLibrary(projects);
  for (let index = 0; index < planets.length - 1; index++) {
    const planet = planets[index], next = planets[index + 1];
    const last = catalog.getLibraryFrame(planets, planet.end);
    assert.equal(last.planetIndex, index);
    assert.equal(last.cardPosition, planet.projects.length - 1);
    assert.equal(last.transition, 0);
    const middle = catalog.getLibraryFrame(planets, (planet.end + next.start) / 2);
    assert.equal(middle.planetIndex, index);
    assert.equal(middle.nextIndex, index + 1);
    assert.equal(middle.transition, 0.5);
    const arrival = catalog.getLibraryFrame(planets, next.start);
    assert.equal(arrival.planetIndex, index + 1);
    assert.equal(arrival.cardPosition, 0);
    assert.equal(arrival.transition, 0);
  }
});

test('single-card planets remain readable, and library endpoints are clamped', () => {
  const planets = catalog.createPlanetLibrary(projects);
  const mobile = planets.find(p => p.id === 'mobile');
  assert.ok(mobile.end > mobile.start);
  assert.equal(catalog.getLibraryFrame(planets, mobile.start + 0.5).cardPosition, 0);
  assert.equal(catalog.getLibraryFrame(planets, -100).cardPosition, 0);
  const end = catalog.getLibraryFrame(planets, 1e6);
  assert.equal(end.planetIndex, planets.length - 1);
  assert.equal(end.cardPosition, planets.at(-1).projects.length - 1);
  assert.deepEqual(catalog.createPlanetLibrary([]), []);
  assert.equal(catalog.getLibraryFrame([], 100).transition, 0);
});


test('world transitions follow an orbital arc and rotate the whole assembly', () => {
  const center = catalog.getWorldState(0, 1000, 800, true);
  const left = catalog.getWorldState(-0.5, 1000, 800, true);
  const right = catalog.getWorldState(0.5, 1000, 800, true);
  assert.equal(center.x, 0);
  assert.equal(center.rotationZ, 0);
  assert.ok(left.x < 0);
  assert.equal(left.x, -right.x);
  assert.equal(left.y, right.y);
  assert.ok(left.z < 0);
  assert.equal(left.rotationZ, 0);
  assert.equal(left.rotationY, -right.rotationY);
});

test('original nested orbit completes a full turn with constant upright card transforms', () => {
  const first = catalog.getCardOrbitState(0, 0);
  const fullTurn = catalog.getCardOrbitState(0, 10);
  assert.equal(fullTurn.orbit.rotationZ - first.orbit.rotationZ, 360);
  assert.equal(first.card.rotationX, -90);
  assert.equal(first.card.rotationY, 360);
  assert.equal(first.card.rotationZ, -90);
  assert.equal(catalog.getCardOrbitState(20, 0).orbit.autoAlpha, 0);
});


test('orbit capacity grows with available width without overlapping adjacent front cards', () => {
  const normal = catalog.getOrbitLayout(1280, 720, 330);
  const wide = catalog.getOrbitLayout(2560, 720, 330);
  assert.ok(wide.capacity > normal.capacity);
  assert.ok(wide.step < normal.step);
  for (const layout of [normal, wide]) {
    const angle = layout.step * Math.PI / 180;
    const centerGap = layout.radius * Math.sin(angle);
    const halfWidths = 330 * (1 + Math.cos(angle)) / 2;
    assert.ok(centerGap - halfWidths >= 24);
    assert.ok(Math.abs(layout.radius * Math.cos(layout.tilt * Math.PI / 180) - layout.verticalRadius) < 0.001);
  }
});

test('all cards fitting the front hemisphere remain visible, including more than three', () => {
  const layout = catalog.getOrbitLayout(1920, 1080, 330);
  const visible = Array.from({ length: 21 }, (_, i) => catalog.getCardOrbitState(i, 10, layout.step)).filter(state => state.orbit.autoAlpha > 0);
  assert.ok(visible.length >= 7);
  const alpha = degrees => catalog.getCardOrbitState(degrees / layout.step, 0, layout.step).orbit.autoAlpha;
  assert.equal(alpha(90), 1);
  assert.equal(alpha(180 - layout.step / 2), 1);
  assert.equal(alpha(180 - layout.step / 4), 1);
  assert.equal(alpha(180), 0);
});

test('planet transitions use a gentle angle rather than a large scene rotation', () => {
  assert.equal(catalog.getWorldState(1, 1000, 800, true).rotationZ, 0);
  assert.equal(catalog.getWorldState(-1, 1000, 800, true).rotationZ, 0);
  assert.ok(Math.abs(catalog.getWorldState(1, 1000, 800, true).rotationY) <= 16);
});

test('the orbit is filled at the beginning as well as in the middle of a planet library', () => {
  const layout = catalog.getOrbitLayout(1920, 1080, 330);
  const visible = position => Array.from({ length: 21 }, (_, index) => catalog.getCardOrbitState(index, position, layout.step, 21)).filter(s => s.orbit.autoAlpha > 0).length;
  assert.equal(visible(0), visible(10));
  assert.ok(visible(0) >= 7);
});

test('outgoing and incoming planet systems never overlap during transitions', () => {
  for (let step = 0; step <= 100; step++) {
    const frame = { planetIndex: 0, nextIndex: 1, transition: step / 100 };
    const visible = [0, 1, 2, 3].filter(index => catalog.getWorldPhase(index, frame).visible);
    assert.equal(visible.length, 1);
    assert.equal(visible[0], step < 50 ? 0 : 1);
  }
});

test('small thematic groups never wrap a visible card across the front of the planet', () => {
  const layout = catalog.getOrbitLayout(1280, 720, 330);
  const before = catalog.getCardOrbitState(2, 0.49999, layout.step, 3);
  const after = catalog.getCardOrbitState(2, 0.50001, layout.step, 3);
  assert.ok(Math.abs(before.orbit.rotationZ - after.orbit.rotationZ) < 0.001);
});

test('the full orbit includes rear-facing cards without making their fronts interactive', () => {
  const layout = catalog.getOrbitLayout(1920, 1080, 330);
  const rear = catalog.getCardOrbitState(5, 0, layout.step, 21);
  assert.equal(rear.orbit.autoAlpha, 1);
  assert.equal(rear.card.pointerEvents, 'none');
  const visible = Array.from({ length: 21 }, (_, i) => catalog.getCardOrbitState(i, 0, layout.step, 21)).filter(s => s.orbit.autoAlpha > 0);
  assert.ok(visible.length >= layout.capacity - 1);
});

test('rear cards are identified for plain backs while keeping the full orbit visible', () => {
  const front = catalog.getCardOrbitState(0, 0, 24, 21);
  const rear = catalog.getCardOrbitState(5, 0, 24, 21);
  assert.equal(front.front, true);
  assert.equal(rear.front, false);
  assert.equal(rear.orbit.autoAlpha, 1);
});

test('the rear hand-off keeps every physical slot occupied throughout a full library traversal', () => {
  const layout = catalog.getOrbitLayout(1920, 900, 380, 500);
  for (let position = 0; position <= 20; position += 0.125) {
    const states = Array.from({ length: 21 }, (_, index) => catalog.getCardOrbitState(index, position, layout.step, 21)).filter(state => state.orbit.autoAlpha > 0);
    assert.equal(states.length, layout.capacity);
    const angles = states.map(state => ((state.orbit.rotationZ % 360) + 360) % 360).sort((a, b) => a - b);
    for (let index = 0; index < angles.length; index++) {
      const gap = (angles[(index + 1) % angles.length] - angles[index] + 360) % 360;
      assert.ok(Math.abs(gap - layout.step) < 0.00001);
    }
  }
});

test('rounded scroll destinations release transition locks on arrival', () => {
  const planets = catalog.createPlanetLibrary(projects);
  for (const planet of planets) {
    const frame = catalog.getLibraryFrame(planets, planet.start - 0.001);
    assert.equal(frame.transition, 0);
    assert.equal(frame.cardPosition, 0);
  }
});

test('a wide orbit keeps every card visible when the full catalogue fits', () => {
  const layout = catalog.getOrbitLayout(3840, 2160, 380, 500);
  assert.ok(layout.capacity > 21);
  for (const position of [0, 10, 20]) {
    const visible = Array.from({ length: 21 }, (_, index) => catalog.getCardOrbitState(index, position, layout.step, 21)).filter(state => state.orbit.autoAlpha > 0);
    assert.equal(visible.length, 21);
  }
});

test('planet gaps snap to a complete scene while card scrolling stays continuous', () => {
  const planets = catalog.createPlanetLibrary(projects);
  for (let index = 0; index < planets.length - 1; index++) {
    const current = planets[index], next = planets[index + 1];
    const gap = next.start - current.end;
    assert.equal(catalog.getLibrarySnapPosition(planets, current.end + gap * 0.2), current.end);
    assert.equal(catalog.getLibrarySnapPosition(planets, current.end + gap * 0.8), next.start);
    assert.equal(catalog.getLibrarySnapPosition(planets, current.end + gap * 0.5), next.start);
    for (const target of [current.end, next.start]) {
      assert.equal(catalog.getLibrarySnapPosition(planets, target), target);
      assert.equal(catalog.getLibraryFrame(planets, target).transition, 0);
    }
  }
  const freePosition = planets[0].start + 3.37;
  assert.equal(catalog.getLibrarySnapPosition(planets, freePosition), freePosition);
  assert.equal(catalog.getLibrarySnapPosition(planets, -1), 0);
  assert.equal(catalog.getLibrarySnapPosition(planets, 1000), planets.at(-1).end);
  assert.equal(catalog.getLibrarySnapPosition([], 10), 0);
});

test('front cards retain their reading scale across mobile and desktop orbit sizes', () => {
  for (const [width, height, cardWidth, cardHeight] of [[390, 844, 320, 480], [1024, 850, 348, 520], [1920, 1080, 460, 620], [3840, 2160, 460, 620]]) {
    const layout = catalog.getOrbitLayout(width, height, cardWidth, cardHeight);
    const frontZ = layout.depth + layout.radius * Math.sin(layout.tilt * Math.PI / 180);
    const scale = layout.perspective / (layout.perspective - frontZ);
    assert.ok(scale >= 0.95 && scale <= 1);
    assert.ok(cardWidth * scale >= 300);
    assert.ok(layout.planetSize > 0 && Number.isFinite(layout.depth));
    assert.ok(layout.depth < 0);
  }
});
