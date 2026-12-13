const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { transformSync } = require('@babel/core');
const { parse } = require('@vue/compiler-sfc');

// Exercise actual component lifecycle and frame callbacks without requiring a GPU.
function mountAnimation(file, props = {}) {
  const mounted = [], unmounted = [], watchers = [], intersections = [], resizes = [];
  const frames = new Map(), listeners = new Map(), motionListeners = new Map();
  let frameId = 0, now = 0, renderCount = 0;
  const motion = { matches: false, addEventListener: (key, fn) => motionListeners.set(key, fn), removeEventListener: key => motionListeners.delete(key) };
  class Resource {
    constructor() {
      this.rotation = { x: 0, y: 0 };
      this.position = { set() {}, z: 0 };
      this.scale = { setScalar() {} };
      this.texture = {};
      this.domElement = {};
    }
    add() {}
    lookAt() {}
    updateProjectionMatrix() {}
    dispose() { this.disposed = true; }
    load() { return new Resource(); }
    setPixelRatio() {}
    setRenderTarget() {}
    setSize() {}
    render() { renderCount++; }
  }
  const three = Object.fromEntries(['Scene', 'Camera', 'PerspectiveCamera', 'Mesh', 'Group', 'SphereGeometry', 'RingGeometry', 'PlaneGeometry', 'MeshBasicMaterial', 'MeshPhongMaterial', 'ShaderMaterial', 'WebGLRenderTarget', 'WebGLRenderer', 'TextureLoader', 'Color', 'AmbientLight', 'DirectionalLight'].map(name => [name, Resource]));
  const document = { hidden: false, addEventListener: (key, fn) => listeners.set(key, fn), removeEventListener: key => listeners.delete(key) };
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const { descriptor } = parse(source);
  const code = transformSync(descriptor.script.content, { configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'] }).code;
  const module = { exports: {} };
  const lifecycle = { ref: value => ({ value }), onMounted: fn => mounted.push(fn), onUnmounted: fn => unmounted.push(fn), onBeforeUnmount: fn => unmounted.push(fn), watch: (getter, fn) => watchers.push(fn) };
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: name => name === 'vue' ? lifecycle : name === 'three' ? three : '/texture.jpg',
    window: { devicePixelRatio: 1, matchMedia: () => motion, addEventListener() {}, removeEventListener() {} }, document,
    performance: { now: () => now },
    requestAnimationFrame: fn => { frames.set(++frameId, fn); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
    IntersectionObserver: class { constructor(fn) { intersections.push(fn); } observe() {} disconnect() {} },
    ResizeObserver: class { constructor(fn) { resizes.push(fn); } observe() {} disconnect() {} },
  });
  const refs = module.exports.default.setup(props);
  Object.values(refs).forEach(ref => { ref.value = { clientWidth: 800, clientHeight: 600, appendChild() {}, parentElement: { querySelector: () => ({ getBoundingClientRect: () => ({ width: 100 }) }) } }; });
  mounted.forEach(fn => fn());
  return {
    frames, listeners, motionListeners,
    renders: () => renderCount,
    visible: value => intersections.forEach(fn => fn([{ isIntersecting: value }])),
    hidden: value => { document.hidden = value; listeners.get('visibilitychange')?.(); },
    reduced: value => { motion.matches = value; motionListeners.get('change')?.(); },
    active: value => { props.active = value; watchers.forEach(fn => fn()); },
    resize: () => resizes.forEach(fn => fn()),
    step: time => { now = time; const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn(time)); },
    unmount: () => unmounted.forEach(fn => fn()),
  };
}

for (const [label, file, props] of [
  ['footer solar system', 'src/components/SolarSystem/SolarSystem.vue', {}],
  ['library planet', 'src/components/WorksBox/Planet.vue', { active: true, theme: 'web' }],
]) {
  test(`${label} renders at a limited rate and releases animation work offscreen`, () => {
    const app = mountAnimation(file, { ...props });
    assert.equal(app.frames.size, 0);
    app.visible(true);
    const initial = app.renders();
    app.step(10);
    assert.equal(app.renders(), initial);
    app.step(40);
    assert.ok(app.renders() > initial);
    app.visible(false);
    assert.equal(app.frames.size, 0);
    app.visible(true);
    assert.equal(app.frames.size, 1);
    app.hidden(true);
    assert.equal(app.frames.size, 0);
    app.hidden(false);
    app.reduced(true);
    assert.equal(app.frames.size, 0);
    app.resize();
    app.reduced(false);
    assert.equal(app.frames.size, 1);
    app.unmount();
    assert.equal(app.frames.size, 0);
    assert.equal(app.listeners.size, 0);
    assert.equal(app.motionListeners.size, 0);
  });
}

test('inactive library planets stay idle until selected and visible', () => {
  const app = mountAnimation('src/components/WorksBox/Planet.vue', { active: false, theme: 'desktop' });
  app.visible(true);
  assert.equal(app.renders(), 0);
  app.active(true);
  assert.ok(app.renders() > 0);
  assert.equal(app.frames.size, 1);
  app.active(false);
  assert.equal(app.frames.size, 0);
  app.unmount();
});
