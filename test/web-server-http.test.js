import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createWebServer } from '../src/web-server.js';

test('HTTP server serves app files and blocks private paths', async t => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const server = createWebServer(root);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  }));

  const address = server.address();
  const base = 'http://127.0.0.1:' + address.port;

  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);
  assert.match(await page.text(), /<title>Grounded or Not — evidence checker<\/title>/);

  const styleHead = await fetch(base + '/styles.css', { method: 'HEAD' });
  assert.equal(styleHead.status, 200);
  assert.match(styleHead.headers.get('content-type'), /text\/css/);
  assert.equal(await styleHead.text(), '');

  for (const path of ['/.env', '/.git/config', '/package.json', '/src/web-server.js', '/%2e%2e/.env']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 404, path + ' should not be served');
  }

  const post = await fetch(base + '/', { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
});
