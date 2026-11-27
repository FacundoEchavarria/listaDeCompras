import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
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
const buildFolder = new URL('../build/', import.meta.url);
await mkdir(buildFolder, { recursive: true });
const staging = pathToFileURL(await mkdtemp(fileURLToPath(new URL('web-', buildFolder))) + '/');
try {
  await cp(new URL('../dist/', import.meta.url), staging, { recursive: true });
  const html = new URL('index.html', staging);
  await writeFile(html, (await readFile(html, 'utf8')).replace(
    "frame-src 'none'",
    "frame-src 'self' https://accounts.google.com; script-src 'self' https://apis.google.com; connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com",
  ));
  await writeFile(new URL('family-config.json', staging), JSON.stringify(web));
  await build({
    entryPoints: [fileURLToPath(new URL('./family-web.js', import.meta.url))],
    outfile: fileURLToPath(new URL('assets/family-web.js', staging)),
    bundle: true,
    format: 'esm',
    target: 'safari15',
    minify: true,
    legalComments: 'eof',
  });
  const version = createHash('sha256');
  const assets = await readdir(staging, { recursive: true, withFileTypes: true });
  const root = fileURLToPath(staging);
  for (const path of assets.filter((entry) => entry.isFile()).map((file) => file.parentPath + '/' + file.name).sort()) {
    version.update(path.slice(root.length)).update('\0');
    version.update(await readFile(path));
  }
  const worker = new URL('sw.js', staging);
  await writeFile(worker, (await readFile(worker, 'utf8'))
    .replace(/const cacheName = cachePrefix \+ '[^']+';/, `const cacheName = cachePrefix + '${version.digest('hex').slice(0, 16)}';`)
    .replace("  './family-config.json',", "  './family-config.json',\n  './assets/family-web.js',"));
  await rm(target, { recursive: true, force: true });
  await rename(staging, target);
} finally {
  await rm(staging, { recursive: true, force: true });
}
