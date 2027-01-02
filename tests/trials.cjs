'use strict'
const assert=require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
const {Duel}=Rail
// Only use ordinary player actions. These scripts should also work in the UI.
const solutions=[
 ({play,face,attack})=>{play(315,face,3);attack(115,face)},
 ({power,foes,attack,face})=>{power(foes[0]);attack(130,foes[0]);attack(130,face)},
 ({play,power,allies,attack,foes})=>{play(1001,allies[0]);power(allies[0]);attack(275,foes[0])},
 ({play,allies,attack,foes,face})=>{play(1198,allies[0]);attack(217,foes[1]);attack(217,face)},
 ({play,face})=>{play(184,face);play(180,face);play(294)},
 ({play,allies,foes,face,attack})=>{play(111,allies[0]);play(189,foes[0]);attack(217,face)},
 ({play,power,allies,attack,face})=>{play(1046);power(allies[0]);play(1041,allies[0]);attack(249,face)},
 ({play,attack,face})=>{play(1300);play(230);attack(230,face)},
 ({g,play,face})=>{play(178);g.resolve([2,0,1],3);play(352,face)},
 ({play,attack,face,allies})=>{attack(262,face);play(118,allies[0]);attack(262,face)},
 ({g,play,attack,face})=>{play(1301);play(214);play(196,g.me.board[0]);attack(214,face)},
 ({play,attack,face,foes})=>{play(130);attack(130,foes[0]);play(119,foes[1]);attack(119,face)},
 ({g,play,attack,face,foes})=>{attack(117,foes[0]);play(119,g.opp.board[0]);attack(119,face)},
 ({play,allies,attack,foes,face})=>{play(195,allies[0]);attack(247,foes[0]);attack(115,face)},
 ({play,face})=>{play(1194,face);play(1206,face)}
]
assert.equal(DB.trials.length,solutions.length)
for(const [i,solve] of solutions.entries()){
 const {name}=DB.trials[i]
 const loss=Duel.practice(i)
 assert(loss.end());assert.equal(loss.result,1)
 const g=Duel.practice(i)
 solve({g,face:g.opp.hero,foes:g.opp.board.slice(),allies:g.me.board.slice(),
  play:(id,target,x=0)=>assert(g.play(g.me.hand.findIndex(c=>c.id===id),target,0,x),name+' 打出 '+id),
  attack:(id,target)=>assert(g.attack(g.me.board.find(u=>u.id===id),target),name+' 攻击 '+id),
  power:target=>assert(g.skill(target),name+' 回响')})
 assert.equal(g.result,0,name+' 未通关 '+g.logs.join(' / '))
 assert.equal(g.opp.hero.hp,0,name+' 应恰好斩杀')
}
console.log('OK • '+solutions.length+' 个残局均可一回合通关')
