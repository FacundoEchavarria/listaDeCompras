import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const target = new URL('../build/web/', import.meta.url);
const rawConfig = await readFile(new URL('../firebase.local.json', import.meta.url), 'utf8')
  .catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return '{}';
  });
const config = JSON.parse(rawConfig);
if (process.argv.includes('--release') && !config.projectId) {
  throw new Error('Prepará firebase.local.json antes de publicar Mi Compra Familiar.');
}
let web = {};
if (config.projectId) {
  const { projectId } = config;
  const { apiKey, appId } = config.web ?? {};
  if (!/^[a-z][a-z0-9-]+$/.test(projectId) || !apiKey || !appId) {
    throw new Error('La configuración pública de Firebase para web está incompleta.');
  }
  web = { projectId, apiKey, appId, authDomain: projectId + '.firebaseapp.com' };
}
await mkdir(target, { recursive: true });
await cp(new URL('../dist/', import.meta.url), target, { recursive: true });
const html = new URL('index.html', target);
await writeFile(html, (await readFile(html, 'utf8')).replace(
  "frame-src 'none'",
  "frame-src 'self' https://accounts.google.com; script-src 'self' https://apis.google.com; connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com",
));
const worker = new URL('sw.js', target);
await writeFile(worker, (await readFile(worker, 'utf8')).replace(
  "  './family-config.json',",
  "  './family-config.json',\n  './assets/family-web.js',",
));
await writeFile(new URL('family-config.json', target), JSON.stringify(web));
await build({
  entryPoints: [new URL('./family-web.js', import.meta.url).pathname],
  outfile: new URL('assets/family-web.js', target).pathname,
  bundle: true,
  format: 'esm',
  target: 'safari15',
  minify: true,
  legalComments: 'eof',
});
