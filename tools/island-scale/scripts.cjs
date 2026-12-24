const assert = require('node:assert/strict');

// The game uses classic, deferred scripts. Keep their document order.
function gameScripts(html) {
  const scripts = [];
  const tags = html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*>/gi);
  for (const [tag] of tags) {
    const src = tag.match(/\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (!src) continue;
    const url = (src[1] ?? src[2] ?? src[3]).trim();
    if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(url)) continue;
    const name = url.split(/[?#]/, 1)[0].replace(/^\.\//, '');
    assert(/^(?:[\w.-]+\/)*[\w.-]+\.js$/.test(name) && !name.split('/').includes('..'),
      'Expected a local game script under dist/ in dist/index.html: ' + url);
    assert(!scripts.includes(name), 'Duplicate script in dist/index.html: ' + name);
    scripts.push(name);
  }
  assert(scripts.includes('jungle.js'), 'Missing jungle.js in dist/index.html');
  return scripts;
}

module.exports = { gameScripts };
