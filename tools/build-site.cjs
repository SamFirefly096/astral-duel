#!/usr/bin/env node
'use strict';
// Build the static GitHub Pages artifact. Only files the game needs are copied.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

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
  'portraits.js',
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
  // Content-hash the asset URLs so a redeployed page cannot keep running stale JS/CSS.
  const scripts = ['rules.js', 'model.js', 'balance.js', 'engine.js', 'portraits.js', 'ui.js', 'cards.js'];
  const hash = crypto.createHash('sha1');
  for (const file of ['game.css', ...scripts, 'cards.json']) hash.update(fs.readFileSync(path.join(root, file)));
  const css=fs.readFileSync(path.join(out,'game.css'),'utf8').replace(/url\((assets\/[a-z]+\.jpg)\)/g,(_,file)=>{
    const digest=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex').slice(0,10)
    hash.update(digest)
    return 'url('+file+'?v='+digest+')'
  })
  fs.writeFileSync(path.join(out,'game.css'),css)
  const version = hash.digest('hex').slice(0, 10);
  let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  html = html.replace('<link rel="stylesheet" href="game.css">', '<link rel="stylesheet" href="game.css?v=' + version + '">');
  for (const script of scripts) html = html.replace('<script src="' + script + '"></script>', '<script src="' + script + '?v=' + version + '"></script>');
  html = html.replace('</head>', '<meta name="astral-build" content="' + version + '">\n</head>');
  fs.writeFileSync(path.join(out, 'index.html'), html);
  console.log('GitHub Pages 站点已构建：' + path.relative(root, out) + '（资源版本 ' + version + '）');
  console.log('包含：' + files.join(' ') + ' assets/');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
