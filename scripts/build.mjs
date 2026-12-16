import { build } from 'esbuild';
import { readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');

/**
 * Bundles src/main.js + Three.js and inlines both the JS and CSS into a single
 * self-contained index.html at the project root (works from file://, offline).
 */
export async function buildAll({ quiet = false } = {}) {
  const src = path.join(ROOT, 'src');
  const result = await build({
    entryPoints: [path.join(src, 'main.js')],
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    target: ['es2020'],
    legalComments: 'inline',
    logLevel: 'warning',
  });

  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = await readFile(path.join(src, 'style.css'), 'utf8');
  const template = await readFile(path.join(src, 'index.html'), 'utf8');

  if (!template.includes('/*__CSS__*/') || !template.includes('/*__JS__*/')) {
    throw new Error('index.html template is missing CSS/JS placeholders');
  }

  const html = template
    .replace('/*__CSS__*/', () => css)
    .replace('/*__JS__*/', () => js);

  const outFile = path.join(ROOT, 'index.html');
  await writeFile(outFile, html, 'utf8');

  if (!quiet) {
    const info = await stat(outFile);
    const kb = (info.size / 1024).toFixed(0);
    console.log(`[build] index.html  ${kb} KB  (${new Date().toLocaleTimeString()})`);
  }
  return outFile;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  buildAll().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
