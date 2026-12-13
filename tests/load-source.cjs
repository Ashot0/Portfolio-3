const fs = require('node:fs');
const path = require('node:path');
const { transformSync } = require('@babel/core');
const { parse, compileTemplate } = require('@vue/compiler-sfc');
const root = path.resolve(__dirname, '..');
const cache = new Map();

function evaluate(source, filename) {
  const output = transformSync(source, {
    filename, configFile: false, babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  }).code;
  const module = { exports: {} };
  const localRequire = (name) => {
    if (!name.startsWith('.') && !name.startsWith('@/')) return require(name);
    let target = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : path.resolve(path.dirname(filename), name);
    if (!path.extname(target)) target = ['.js', '.vue'].map(ext => target + ext).find(fs.existsSync) || target;
    if (/\.(png|jpg|jpeg|svg|webp|ico)$/.test(target)) {
      if (!fs.existsSync(target)) throw new Error('Missing image: ' + target);
      return '/assets/' + path.basename(target);
    }
    return load(target);
  };
  new Function('require', 'module', 'exports', output)(localRequire, module, module.exports);
  return module.exports;
}

function load(file) {
  const filename = path.isAbsolute(file) ? file : path.join(root, file);
  if (cache.has(filename)) return cache.get(filename);
  const source = fs.readFileSync(filename, 'utf8');
  let result;
  if (filename.endsWith('.vue')) {
    const { descriptor, errors } = parse(source, { filename });
    if (errors.length) throw errors[0];
    result = evaluate(descriptor.script.content, filename);
    const template = compileTemplate({ source: descriptor.template.content, filename, id: filename, ssr: true, ssrCssVars: {} });
    if (template.errors.length) throw template.errors[0];
    result.default.ssrRender = evaluate(template.code, filename).ssrRender;
  } else result = evaluate(source, filename);
  cache.set(filename, result);
  return result;
}
module.exports = { load, root };
