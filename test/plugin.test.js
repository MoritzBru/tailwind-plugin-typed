import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import typed from '../dist/index.js';

const require3 = createRequire(new URL('../demos/tailwind3/package.json', import.meta.url));
const require4 = createRequire(new URL('../demos/tailwind4/package.json', import.meta.url));

async function compile3(candidate) {
  const postcss = require3('postcss');
  const tailwind = require3('tailwindcss');
  const config = {
    content: [{ raw: '', extension: 'html' }],
    safelist: [candidate],
    plugins: [typed()],
  };
  return (await postcss([tailwind(config)]).process('@tailwind components;', { from: undefined })).css;
}

async function compile4(candidate) {
  const tailwind = require4('tailwindcss');
  const compiler = await tailwind.compile('@plugin "typed"; @tailwind utilities;', {
    loadModule: async () => ({ module: typed, base: '' }),
  });
  return compiler.build([candidate]);
}

for (const [version, compile] of [['v3', compile3], ['v4', compile4]]) {
  test(`${version} types double quotes`, async () => {
    const css = await compile('typed-["a"]');
    assert.ok(css.includes('content: "\\"a\\"";'));
    assert.ok(css.includes('content: "\\"" / "\\"a\\"";'));
    assert.ok(css.includes('content: "\u200B" / "\\"a\\"";'));
  });

  test(`${version} types a backslash`, async () => {
    const css = await compile('typed-[a\\b]');
    assert.ok(css.includes('content: "a\\\\b";'));
    assert.ok(css.includes('content: "a\\\\" / "a\\\\b";'));
  });

  test(`${version} types emoji one code point at a time`, async () => {
    const css = await compile('typed-[🙂x]');
    assert.ok(css.includes('--tw-typed-typing-duration: 3.3s;'));
    assert.ok(css.includes('content: "🙂" / "🙂x";'));
    assert.ok(css.includes('content: "🙂x" / "🙂x";'));
    assert.ok(css.includes('content: "\u200B" / "🙂x";'));
  });

  test(`${version} still treats an escaped delimiter as text`, async () => {
    const css = await compile('typed-[a\\;b;c]');
    assert.ok(css.includes('content: "a;b" / "a;b; c";'));
    assert.ok(css.includes('content: "c" / "a;b; c";'));
  });
}
