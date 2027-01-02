'use strict'
// Paired mirror test. Swap only three cards and alternate which deck plays first.
const assert=require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
const pairs=Number(process.argv[2]||100)
let seed=Number(process.argv[3]||88513)
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646
const C=DB.cards
// The two paths without a starter deck share a neutral free-format list.
const neutral=[247,249,256,260,270,262,252,263,227,217,226,218,225,1160,1166].flatMap(id=>[id,id])
const base=path=>DB.decks.find(d=>d.path===path)||{name:'中立测试组',path,free:true,cards:neutral}
function substitute(d,group){
 const remaining=d.cards.slice()
 for(const c of group){
  const pool=remaining.filter(id=>d.free||(C[id].path==='中立')===(c.path==='中立'))
  // Preserve the minions and ultimate cards that can activate a blessing.
  const diff=id=>Math.abs(C[id].cost-c.cost)+(Forge.isMinion(C[id])?2:0)+(C[id].key.startsWith('hsr-s-')?3:0)
  const id=pool.sort((a,b)=>diff(a)-diff(b)||a-b)[0]
  assert(id)
  remaining.splice(remaining.indexOf(id),1)
 }
 return {...d,cards:remaining.concat(group.map(c=>c.id))}
}
const powers=Object.keys(DB.powers)
for(const path of [...powers,...Forge.extraPaths]){
 const group=Rail.pool.filter(c=>Forge.isBlessing(c)&&c.traits===path)
 assert.equal(group.length,3)
 let score=0,seen=0
 for(let i=0;i<pairs;i++){
  const control=base(powers.includes(path)?path:powers[i%powers.length])
  const test=substitute(control,group)
  for(const d of [test,control])assert.equal(Rail.validate(d),'')
  for(const first of [0,1]){
   const g=new Rail.Duel([test,control],first)
   g.mulligan(g.players[0].hand.map((c,j)=>C[c.id].cost>=4?j:-1))
   for(let k=0;g.result===null;k++){
    assert(k<800,g.logs.slice(-6).join(' '))
    g.ai()
    for(const p of g.players){
     assert(g.slots(p)<=7&&p.hand.length<=10&&p.mana>=0&&p.mana<=10)
     assert(g.all(p).every(v=>Number.isFinite(v.hp)&&v.hp<=v.max&&v.sh>=0&&(v.tough||0)>=0))
    }
   }
   score+=[1,0,.5][g.result]
   if(g.players[0].fields.length)seen++
  }
 }
 console.log(path,(score*50/pairs).toFixed(1)+'%','有祝福在场',seen+'/'+(pairs*2))
}
