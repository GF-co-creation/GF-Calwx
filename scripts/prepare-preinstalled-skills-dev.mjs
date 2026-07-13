#!/usr/bin/env zx

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const lockPath = join(ROOT, 'build', 'preinstalled-skills', '.preinstalled-lock.json');
const bundleScript = join(ROOT, 'scripts', 'bundle-preinstalled-skills.mjs');
const uvDownloadScript = join(ROOT, 'scripts', 'download-bundled-uv.mjs');
const zxCli = join(ROOT, 'node_modules', 'zx', 'build', 'cli.js');

function runZxScript(scriptPath) {
  return new Promise((resolve, reject) => {
    const childEnv = { ...process.env };
    if (process.platform === 'win32') {
      delete childEnv.SHELL;
    }
    const child = spawn(process.execPath, [zxCli, scriptPath], {
      cwd: ROOT,
      env: childEnv,
      stdio: 'inherit',
      windowsHide: true,
    });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(signal ? `process terminated by ${signal}` : `process exited with code ${code}`));
    });
  });
}

function getBundledUvPath() {
  const platform = process.platform === 'win32'
    ? 'win32'
    : process.platform === 'darwin'
      ? 'darwin'
      : 'linux';
  const fileName = process.platform === 'win32' ? 'uv.exe' : 'uv';
  return join(ROOT, 'resources', 'bin', `${platform}-${process.arch}`, fileName);
}

const bundledUvPath = getBundledUvPath();
if (!existsSync(bundledUvPath)) {
  console.log(`Bundled uv missing at ${bundledUvPath}; downloading for this platform...`);
  try {
    await runZxScript(uvDownloadScript);
  } catch (error) {
    console.warn(`Warning: failed to prepare bundled uv for dev startup: ${error?.message || error}`);
  }
}

if (process.env.CLAWX_SKIP_PREINSTALLED_SKILLS_PREPARE === '1') {
  console.log('Skipping preinstalled skills prepare (CLAWX_SKIP_PREINSTALLED_SKILLS_PREPARE=1).');
  process.exit(0);
}

if (existsSync(lockPath)) {
  console.log('Preinstalled skills bundle already exists, skipping prepare.');
  process.exit(0);
}

console.log('Preinstalled skills bundle missing, preparing for dev startup...');

try {
  await runZxScript(bundleScript);
} catch (error) {
  // Dev startup should remain available even if network-based skill fetching fails.
  console.warn(`Warning: failed to prepare preinstalled skills for dev startup: ${error?.message || error}`);
  process.exit(0);
}
