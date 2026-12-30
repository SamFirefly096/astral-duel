#!/usr/bin/env node
/**
 * Rebuild the four classic decks from the current card pool.
 * Run after the HSR card set has replaced the legacy cards.
 */
const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..', '..')
require(path.join(root, 'rules.js'))
require(path.join(root, 'model.js'))
Forge.install(JSON.parse(fs.readFileSync(path.join(root, 'cards.json'), 'utf8')))
require(path.join(root, 'engine.js'))
const { validate, pool, fillDeck } = Rail

let seed = 20261230
Math.random = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646

const specs = [
  { name: '裂界压制', path: '毁灭', desc: '低费随从铺场，用战技与终结技压制；毁灭回响每回合补一次伤害。' },
  { name: '推演阵列', path: '智识', desc: '以回响推演和抽牌调整牌序，逐步建立高阶随从优势。' },
  { name: '星轨合奏', path: '同谐', desc: '增益与资源循环，把终结技更快推上台面。' },
  { name: '壁垒回响', path: '存护', desc: '护盾与嘲讽稳住场面，靠后期首领反打。' },
]

function build(spec) {
  const deck = { name: spec.name, path: spec.path, desc: spec.desc, cards: [], free: false }
  fillDeck(deck)
  const problem = validate(deck)
  if (problem) throw Error(spec.name + ': ' + problem)
  return deck
}

const decks = specs.map(build)
const rulesPath = path.join(root, 'rules.js')
const raw = fs.readFileSync(rulesPath, 'utf8')
const db = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1))
db.decks = decks
for (const p of Object.keys(db.powers)) if (!pool.some(c => c.path === p)) delete db.powers[p]
fs.writeFileSync(rulesPath, 'globalThis.DB = ' + JSON.stringify(db, null, 2) + '\n')
for (const d of decks) {
  const avg = d.cards.reduce((n, id) => n + DB.cards[id].cost, 0) / d.cards.length
  console.log(d.name, d.path, d.cards.length + ' 张', '平均费用', avg.toFixed(2))
}
console.log('decks', decks.map(d => d.name + '(' + d.path + ')').join(' / '), 'powers', Object.keys(db.powers).join(' '))
