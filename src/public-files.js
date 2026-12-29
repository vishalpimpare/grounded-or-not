import { resolve } from 'node:path';

const publicFiles = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/favicon.svg', 'favicon.svg'],
  ['/src/web.js', 'src/web.js'],
  ['/src/checker.js', 'src/checker.js'],
  ['/src/examples.js', 'src/examples.js']
]);

// Only the browser app files are public; repository and environment files stay private.
export function publicFilePath(pathname, root) {
  const relativePath = publicFiles.get(pathname);
  return relativePath ? resolve(root, relativePath) : null;
}
