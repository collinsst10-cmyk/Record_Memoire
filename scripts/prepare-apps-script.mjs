import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const [, , source, release] = process.argv;
if (!/^[a-f0-9]{40}$/.test(release)) throw new Error('Invalid release SHA');
const files = ['Code.gs', 'Code.js'].filter(file => fs.existsSync(file));
if (files.length !== 1) throw new Error('Expected exactly one production Code file');
const target = files[0];
const live = fs.readFileSync(target, 'utf8');
const candidate = fs.readFileSync(source, 'utf8');
const configBlock = /^const CONFIG = \{\r?\n[\s\S]*?^\};[ \t]*$/gm;
const matches = input => [...input.matchAll(configBlock)];
const [liveConfig] = matches(live);
if (matches(live).length !== 1 || matches(candidate).length !== 1 ||
    !liveConfig[0].includes('ALLOWED_EMAILS') || !liveConfig[0].includes('ROOT_FOLDER_NAME')) {
  throw new Error('Production CONFIG layout changed; deployment stopped');
}
const health = /(function doGet\(\)\s*\{\s*return json_\(\{\s*ok:\s*true,)/g;
if ([...candidate.matchAll(health)].length !== 1) throw new Error('Missing release health endpoint');
const serverHash = createHash('sha256').update(candidate).digest('hex');
const staged = candidate.replace(health, '$1 release: ' + JSON.stringify(release) + ', serverHash: ' + JSON.stringify(serverHash) + ',')
  .replace(configBlock, () => liveConfig[0]);
const checkDir = fs.mkdtempSync(path.join(os.tmpdir(), 'record-check-'));
try {
  const testFile = path.join(checkDir, 'syntax.js');
  fs.writeFileSync(testFile, staged);
  try {
    execFileSync(process.execPath, ['--check', testFile], { stdio: 'pipe' });
  } catch {
    throw new Error('Apps Script syntax validation failed');
  }
  fs.writeFileSync(target, staged);
} finally {
  fs.rmSync(checkDir, { recursive: true, force: true });
}
