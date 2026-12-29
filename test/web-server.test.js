import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { publicFilePath } from '../src/public-files.js';

const root = resolve('grounded-or-not-test-root');

test('serves only the browser app files', () => {
  for (const [url, file] of [
    ['/', 'index.html'],
    ['/index.html', 'index.html'],
    ['/styles.css', 'styles.css'],
    ['/favicon.svg', 'favicon.svg'],
    ['/src/web.js', 'src/web.js'],
    ['/src/checker.js', 'src/checker.js'],
    ['/src/examples.js', 'src/examples.js']
  ]) {
    assert.equal(publicFilePath(url, root), resolve(root, file));
  }
});

test('does not expose environment, repository, or server files', () => {
  for (const url of [
    '/.env', '/.git/config', '/package.json', '/README.md', '/src/web-server.js',
    '/src/public-files.js', '/../.env', '/../../Windows/win.ini'
  ]) {
    assert.equal(publicFilePath(url, root), null, url + ' should not be served');
  }
});
