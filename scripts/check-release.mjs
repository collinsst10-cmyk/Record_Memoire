import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import vm from 'node:vm';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const html = fs.readFileSync('index.html', 'utf8');
const urls = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/g)].map(match => match[1]);
const assets = urls.filter(url => url.startsWith('assets/'));
for (const url of assets) assert(fs.existsSync(url.split('?')[0]), 'Missing asset: ' + url);

for (const file of git('ls-files', '-z', 'assets/js', 'apps-script').split('\0').filter(file => /\.(js|gs)$/.test(file))) {
  new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file });
}

const server = fs.readFileSync('apps-script/Code.gs', 'utf8');
for (const action of ['list', 'photos', 'settings', 'saveSettings', 'eventSave', 'eventDelete', 'majiList', 'majiUpload']) {
  assert(server.includes("case '" + action + "':"), 'Missing server action: ' + action);
}
const cover = fs.readFileSync('assets/js/cover.js', 'utf8');
if (cover.includes('coverVersion')) assert(/coverVersion:\s*1\b/.test(server), 'Cover settings API is incompatible');

const oldRef = process.argv[2];
if (oldRef) {
  assert.match(oldRef, /^[a-f0-9]{40}$/);
  const prior = git('show', oldRef + ':index.html');
  const changed = new Set(git('diff', '--name-only', oldRef, 'HEAD').trim().split('\n'));
  for (const url of assets) {
    const file = url.split('?')[0];
    if (!/\.(js|css)$/.test(file) || !changed.has(file)) continue;
    const oldUrl = [...prior.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
      .map(match => match[1]).find(value => value.split('?')[0] === file);
    assert.notEqual(url, oldUrl, 'Update cache version: ' + file);
  }
}
console.log('PASS: syntax, entry assets and server API compatibility');
