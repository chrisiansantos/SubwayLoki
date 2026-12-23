import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');

function run(cmd, args, cwd) {
  return execFileSync(cmd, args, { cwd, stdio: 'inherit' });
}

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const e of entries) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

async function main() {
  const remoteUrl = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'subwayloki-ghpages-'));

  try {
    await copyDir(DIST_DIR, tmpDir);
    await fs.writeFile(path.join(tmpDir, '.nojekyll'), '', 'utf8');

    run('git', ['init', '-b', 'gh-pages'], tmpDir);
    run('git', ['add', '-A'], tmpDir);
    run('git', ['commit', '-m', 'deploy: SubwayLoki PWA build'], tmpDir);
    run('git', ['remote', 'add', 'origin', remoteUrl], tmpDir);
    run('git', ['push', '--force', 'origin', 'gh-pages'], tmpDir);
    console.log('\n[OK] Publicado en rama gh-pages -> https://chrisiansantos.github.io/SubwayLoki/');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
