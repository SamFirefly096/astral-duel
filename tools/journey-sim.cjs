'use strict'
// Same deck order random source on repeat runs, alternating first player within each pairing.
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
const assert=require('node:assert/strict')
const decks=DB.decks,runs=Number(process.argv[2]||25)
let seed=Number(process.argv[3]||88513)
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646
const score=decks.map(()=>decks.map(()=>0))
let matches=0,first=0,rounds=0,ties=0
function play(a,b,seat,script){
 const g=new Rail.Duel([a,b],seat,script)
 g.mulligan(g.players[0].hand.map((c,i)=>DB.cards[c.id].cost>=4?i:-1))
 for(let j=0;g.result===null;j++){
  if(j>=800)throw Error('超时 '+g.logs.slice(-10))
  g.ai()
  for(const p of g.players){
   assert(g.slots(p)<=7&&p.hand.length<=10&&p.mana>=0&&p.mana<=10)
   assert(g.all(p).every(v=>Number.isFinite(v.hp)&&v.hp<=v.max&&v.sh>=0&&(v.tough||0)>=0))
  }
 }
 return g
}
for(const d of decks)assert.equal(Rail.validate(d),'')
for(let i=0;i<decks.length;i++)for(let j=0;j<i;j++){
 for(let k=0;k<runs*2;k++){
  const g=play(decks[i],decks[j],k%2)
  matches++;rounds+=g.round
  if(g.result===k%2)first++
  if(g.result===2)ties++
  score[i][j]+=[1,0,.5][g.result];score[j][i]+=[0,1,.5][g.result]
 }
}
console.log('局数',matches,'先手胜率',(100*first/matches).toFixed(1),'平局',ties,'平均回合',(rounds/matches).toFixed(1))
for(const [i,s] of score.entries())console.log(decks[i].path,(s.reduce((a,b)=>a+b)*50/runs/(decks.length-1)).toFixed(1),s.map((x,j)=>j===i?'—':(x*50/runs).toFixed()).join(' '))
for(const encounter of DB.encounters){
 let wins=0
 for(const d of decks)for(let k=0;k<10;k++)wins+=Number(play(d,{...decks[encounter.deck],name:encounter.name},k%2,encounter).result===0)
 console.log(encounter.name,'玩家侧胜场',wins,'/70')
}
