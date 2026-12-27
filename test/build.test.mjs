// The published page is generated. This catches a forgotten build, or a change made to index.html instead of src/.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const here = path => fileURLToPath(new URL(path, import.meta.url));

test(
  'index.html is what src/ builds to',
  {skip: !existsSync(here('../node_modules/esbuild')) && 'esbuild is not installed. Run: npm install'},
  () => {
    const {status, stderr} = spawnSync(process.execPath, [here('../tools/build.mjs'), '--check'], {encoding: 'utf8'});
    assert.equal(status, 0, stderr);
  },
);
