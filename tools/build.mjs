// Joins src/ into the single index.html at the root: node tools/build.mjs [--check]
// --check writes nothing, and fails if index.html is out of date
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const at = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(at(path), 'utf8').replaceAll('\r\n', '\n');
const js = await build({
  absWorkingDir: fileURLToPath(at('')),
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  charset: 'utf8',
  write: false,
});
let page = read('src/index.html');
for (const [tag, text] of [
  ['<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Generated from src/ by "npm run build". Make changes there, not here -->'],
  ['<link rel="stylesheet" href="style.css">', `<style>\n${read('src/style.css')}</style>`],
  ['<script type="module" src="main.js"></script>', `<script>\n${js.outputFiles[0].text}</script>`],
]) {
  if (page.split(tag).length !== 2) throw Error(`src/index.html must contain this once: ${tag}`);
  page = page.replace(tag, () => text);
}
if (!process.argv.includes('--check')) writeFileSync(at('index.html'), page);
else if (read('index.html') !== page) {
  console.error('index.html is out of date. Run: npm run build');
  process.exitCode = 1;
}
