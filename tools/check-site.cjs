#!/usr/bin/env node
'use strict';
// Verify the built GitHub Pages artifact before it is uploaded.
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
  'portraits.js',
  'ui.js',
  'game.css',
];
require('../portraits.js')
const assets=[...new Set(['relics','board','cover','spells',...Portraits.sheets])].map(name=>name+'.jpg')

try {
  for (const file of files) {
    if (!fs.existsSync(path.join(out, file))) throw new Error('Pages 产物缺少文件：' + file);
  }
  for (const asset of assets) {
    if (!fs.existsSync(path.join(out, 'assets', asset))) throw new Error('Pages 产物缺少资源：assets/' + asset);
  }
  const css=fs.readFileSync(path.join(out,'game.css'),'utf8')
  for(const asset of assets)if(!css.includes('url(assets/'+asset+'?v='))throw Error('未引用版本化资源 '+asset)
  const allowed = new Set([...files, 'assets', '.nojekyll']);
  const extra = fs.readdirSync(out).filter((entry) => !allowed.has(entry));
  if (extra.length) throw new Error('Pages 产物含多余条目：' + extra.join('、'));
  const cards = JSON.parse(fs.readFileSync(path.join(out, 'cards.json'), 'utf8'));
  const source = JSON.parse(fs.readFileSync(path.join(root, 'cards.json'), 'utf8'));
  if (!Array.isArray(cards) || cards.length !== source.length) throw new Error('Pages 产物的 cards.json 与源牌库不一致');
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const build = html.match(/<meta name="astral-build" content="([a-f0-9]+)">/);
  if (!build) throw new Error('index.html 缺少资源版本标记');
  const version = build[1];
  for (const script of ['rules.js', 'model.js', 'balance.js', 'engine.js', 'portraits.js', 'ui.js', 'cards.js']) {
    if (!html.includes('<script src="' + script + '?v=' + version + '"></script>')) throw new Error('index.html 缺少脚本：' + script);
  }
  if (!html.includes('<link rel="stylesheet" href="game.css?v=' + version + '">')) throw new Error('index.html 缺少 game.css');
  console.log('Pages 产物检查通过：' + cards.length + ' 张牌，' + assets.length + ' 个资源，' + files.length + ' 个入口文件');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
