#!/usr/bin/env node
'use strict';
// Build the static GitHub Pages artifact. Only files the game needs are copied.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const out = path.join(root, '_site');
const files = [
  'index.html',
  'cards.js',
  'cards.json',
  'rules.js',
  'model.js',
  'balance.js',
  'engine.js',
  'ui.js',
  'game.css',
];

try {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
  for (const file of files) {
    const source = path.join(root, file);
    if (!fs.existsSync(source)) throw new Error('缺少静态文件：' + file);
    fs.copyFileSync(source, path.join(out, file));
  }
  fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  console.log('GitHub Pages 站点已构建：' + path.relative(root, out));
  console.log('包含：' + files.join(' ') + ' assets/');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
