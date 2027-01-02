'use strict'
const assert = require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
const {Duel, pool, mode, validate} = Rail
let seed=11213
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646
const core=pool.filter(c=>c.expansion==='踏上旅途')
const ids=new Set(core.map(c=>c.id))
assert.equal(core.length,354)
assert.equal(DB.decks.length,7)
for(const c of core){
 assert(c.effects?.length,c.name+' 缺少效果')
 assert.equal(mode(c.id),c.target||'',c.name+' 有意外的选择目标要求')
 for(const row of c.effects)if(row.action==='reinforce')assert(core.some(v=>v.key===row.token),c.name)
}
for(const d of DB.decks){
 assert.equal(validate(d),'')
 assert(d.cards.every(id=>ids.has(id)),d.name)
 const built={path:d.path,cards:[],free:false}
 Rail.fillDeck(built)
 assert.equal(validate(built),'')
 assert(built.cards.every(id=>ids.has(id)),d.path+'自动补齐混入非核心牌')
 if(d.cards.includes(1005))assert(d.cards.some(id=>DB.cards[id].key.startsWith('hsr-s-')))
}
const fresh=(encounter=null)=>{
 const g=new Duel(DB.decks.slice(0,2),0,encounter)
 g.mulligan()
 g.me.cap=g.me.mana=10
 g.me.hand=[]
 return g
}
function play(g,id,t=null,x=0){
 g.me.hand.unshift({id})
 assert(g.play(0,t,0,x),'无法打出 '+DB.cards[id].name)
}
function unit(g,id=245,p=g.me){
 const v=g.summon(p,{id})
 assert(v)
 v.fresh=false
 return v
}
// Damage thresholds, carryover, and the three hits *after* the breaking hit.
{
 const g=fresh(),h=g.opp.hero
 g.hit(h,2);g.hit(h,3);g.hit(h,5)
 assert.deepEqual([h.hp,h.tough],[20,1])
 g.end()
 assert.equal(h.tough,1)
 g.hit(h,11)
 assert.deepEqual([h.hp,h.tough,h.vulnerable],[15,0,3])
 for(let i=0;i<4;i++)g.hit(h,1)
 assert.deepEqual([h.hp,h.vulnerable],[8,0])
 g.end()
 assert.deepEqual([h.tough,h.broken],[3,false])
 h.sh=5;h.barrier=true
 g.hit(h,6)
 assert.deepEqual([h.sh,h.tough],[5,3])
 g.hit(h,6)
 assert.deepEqual([h.sh,h.hp,h.vulnerable],[0,8,3])
 const tank=unit(g,244)
 g.buff(tank,0,9)
 g.destroy(tank)
 assert.deepEqual([tank.hp,tank.tough],[9,1])
 g.hit(tank,20)
 assert.deepEqual([tank.hp,tank.tough,tank.vulnerable],[4,0,3])
 g.destroy(tank)
 assert.equal(tank.hp,0)
}
// Both burn aliases share the same end-of-owner-turn tick, including blocked ticks.
// Detonation uses the current stacks without spending one or skipping the next tick.
{
 assert.equal(DB.keywords['灼烧'],DB.legacyKeywords['燃烧'])
 const g=fresh(),h=g.me.hero,u=unit(g,111),other=g.opp.hero
 h.burn=3;u.burn=2;u.sh=2;other.burn=1
 g.end()
 assert.deepEqual([h.hp,h.burn,u.sh,u.burn,other.hp,other.burn],[27,2,0,1,30,1])
 g.end()
 assert.deepEqual([other.hp,other.burn,h.hp,h.burn],[29,0,27,2])
 g.end()
 assert.deepEqual([h.hp,h.burn,u.hp,u.burn],[25,1,DB.cards[111].hp-1,0])
 g.end();g.end()
 assert.deepEqual([h.hp,h.burn],[24,0])
 g.end();g.end()
 assert.deepEqual([h.hp,h.burn],[24,0])
}
{
 const g=fresh(),h=g.opp.hero
 play(g,126,h)
 play(g,294)
 assert.deepEqual([h.hp,h.burn,h.shock],[28,1,1])
 g.end();g.end()
 assert.deepEqual([h.hp,h.burn,h.shock],[26,0,0])
}
// Four payments. Only one enemy is available, so extra random hits cannot repeat.
for(const [x,hp] of [27,25,23,21].entries()){
 const g=fresh()
 play(g,315,g.opp.hero,x)
 assert.deepEqual([g.me.mana,g.opp.hero.hp],[4-x,hp])
}
{
 const g=Duel.practice()
 for(const x of [-1,4,1.5,NaN])assert(!g.play(0,g.opp.hero,0,x))
 g.me.mana=8
 assert(!g.play(0,g.opp.hero,0,3))
 assert.deepEqual([g.me.mana,g.me.hand.length,g.me.board.length],[8,1,1])
 g.me.mana=9
 assert(g.play(0,g.opp.hero,0,3))
 assert.deepEqual([g.opp.hero.hp,g.opp.hero.vulnerable],[4,2])
 assert(g.attack(g.me.board[0],g.opp.hero))
 assert.equal(g.result,0)
 const loss=Duel.practice()
 loss.end()
 assert.equal(loss.result,1)
}
// Welt, Seele, Bronya, and the hero interpretation of double strike.
{
 const g=fresh()
 play(g,114)
 assert.deepEqual([g.opp.hero.hp,g.opp.hero.tough,g.opp.hero.vulnerable],[21,0,3])
}
{
 const g=fresh()
 play(g,119,unit(g,245,g.opp))
 const seele=g.me.board[0]
 assert(g.attack(seele,g.opp.hero))
 g.me.mana=10
 play(g,118,seele)
 assert(g.attack(seele,g.opp.hero))
 play(g,1198,seele)
 assert(g.attack(seele,g.opp.hero))
 assert(!g.attack(seele,g.opp.hero))
}
{
 const g=fresh(),target=unit(g,111,g.opp)
 play(g,1198,g.me.hero)
 assert(g.skill(target));assert(g.skill(target));assert(!g.skill(target))
 g.me.mana=10
 play(g,118,g.me.hero)
 assert(g.skill(target))
}
// Shields, cleansing, and absorption by Fu Xuan.
{
 const g=fresh(),ally=unit(g,111)
 ally.freeze=true;ally.wind=1
 play(g,111,ally)
 assert(!ally.freeze&&ally.wind)
 play(g,121)
 assert.deepEqual([ally.sh,g.me.hero.sh,g.me.board.at(-1).sh],[6,3,3])
}
{
 const g=fresh(),ally=unit(g)
 play(g,314)
 const tank=g.me.board[1],hp=tank.hp
 g.hit(ally,2);g.hit(g.me.hero,1)
 assert.deepEqual([tank.hp,ally.hp,g.me.hero.hp],[hp-2,1,29])
}
// Check the manually specified summons, on-damage reactions, and turn boundaries.
{
 const g=fresh()
 play(g,124)
 assert.deepEqual(g.me.board.map(v=>v.id),[124,208])
 g.hit(g.me.board[0],1);g.finish()
 assert.equal(g.opp.hero.hp,28)
}
{
 const g=fresh(),victim=unit(g,245,g.opp)
 play(g,129)
 assert(victim.hp<=0)
 assert.equal(g.me.board[1].id,9002)
 g.end()
 assert.deepEqual([g.me.hero.hp,g.me.hero.tough],[23,3])
}
{
 const g=fresh(),victim=unit(g,227,g.opp)
 play(g,131)
 const [yanqing,...swords]=g.me.board
 assert.equal(swords.length,4)
 assert(swords.every(v=>v.id===10001))
 yanqing.fresh=false
 assert(g.attack(yanqing,victim))
 assert.equal(yanqing.hp,DB.cards[131].hp,'冰剑先消灭目标，彦卿不应受到反伤')
}
{
 const g=fresh(),v=unit(g,111,g.opp),hp=v.hp
 play(g,322)
 assert.equal(g.me.board[1].id,9001)
 g.end()
 assert.equal(v.hp,hp-2)
}
{
 const g=fresh()
 play(g,333)
 assert.deepEqual(g.me.board.slice(1).map(v=>DB.cards[v.id].name),['「枪尖」','「枪尖」'])
}
{
 const g=fresh(),h=g.me.hero
 h.hp=16
 play(g,132,h)
 assert(h.hp>=19&&g.all(g.me).reduce((s,v)=>s+v.hp,0)<=22+DB.cards[132].hp)
}
{
 const g=fresh(),h=g.me.hero
 h.hp=13
 play(g,289)
 assert.deepEqual([h.hp,g.me.specialField.charges],[18,1])
 g.hit(h,4)
 assert.deepEqual([h.hp,g.me.specialField],[19,null])
 g.hit(h,5)
 assert.equal(h.hp,14)
}
{
 const g=fresh(),h=g.me.hero
 h.hp=20
 play(g,332);play(g,245)
 assert.equal(h.hp,21)
 g.end();g.end();play(g,245)
 assert.equal(h.hp,22)
 g.end();g.end();play(g,245)
 assert.equal(h.hp,22)
}
// Break aura, Silver Wolf, Kafka, Ratio, Jingliu, and spell-granted triggers.
{
 const g=fresh(),attacker=unit(g),h=g.opp.hero
 play(g,349)
 assert(g.attack(attacker,h))
 assert.equal(h.tough,2)
 g.me.mana=10
 play(g,288)
 assert.deepEqual([h.tough,h.shock,h.vulnerable],[0,2,3])
}
{
 const g=fresh(),h=g.opp.hero
 h.burn=1;h.wind=1
 play(g,294)
 assert.deepEqual([h.hp,h.max,h.wind,h.burn,h.shock],[27,29,1,1,1])
 play(g,350,h)
 assert.equal(h.hp,23)
}
{
 const g=fresh(),foes=Array.from({length:3},()=>unit(g,245,g.opp))
 play(g,324)
 assert(foes.every(v=>v.freeze))
 assert(g.attack(g.me.board[0],foes[1]))
 assert.equal(g.opp.board.length,0)
}
{
 const g=fresh(),lock=unit(g,262),h=g.opp.hero
 unit(g,227,g.opp)
 assert.deepEqual(g.attackTargets(lock),[h])
 const follow=unit(g,263)
 play(g,1198,lock)
 assert(g.attack(lock,h));assert(g.attack(lock,h))
 assert.equal(h.hp,30-2*lock.atk-2)
 assert(!follow.spent&&follow.followed)
}
{
 const g=fresh(),attacker=unit(g,130)
 play(g,1198,attacker)
 assert(g.attack(attacker,unit(g,245,g.opp)))
 assert(g.attack(attacker,g.opp.hero))
 assert(g.attack(attacker,g.opp.hero))
 assert(!g.attack(attacker,g.opp.hero))
}
{
 const g=fresh(),attacker=unit(g,130),foe=unit(g,111,g.opp)
 foe.hp=foe.max=4
 unit(g,263)
 assert(g.attack(attacker,foe))
 assert(foe.hp<=0&&attacker.spent,'追击补刀不能触发主攻随从再动')
}
{
 const g=fresh(),attacker=unit(g)
 play(g,164,attacker)
 assert(g.attack(attacker,g.opp.hero))
 assert.equal(g.opp.hero.hp,26)
 play(g,1046)
 assert(g.skill(attacker))
 assert.deepEqual([g.me.hero.sh,g.opp.hero.hp],[1,25])
}
// The engine and arms only intercept attacks against the Doomsday Beast itself.
{
 const g=fresh(),enemy=unit(g,205,g.opp),part=unit(g,276,g.opp),striker=unit(g,130)
 assert(!g.attackTargets(striker).includes(enemy))
 assert(g.targets('enemy').includes(enemy))
 g.destroy(part);g.finish()
 assert(g.attackTargets(striker).includes(enemy))
}
{
 const g=fresh(),u=unit(g,115)
 assert(g.attack(u,g.opp.hero))
 play(g,176,u)
 assert.equal(u.atk,4)
 assert(g.attack(u,g.opp.hero))
 g.end()
 assert.equal(u.atk,3)
}
{
 const g=fresh()
 g.me.deck=[{id:117},{id:1203}]
 play(g,1005)
 assert.equal(g.me.hand[0].id,1203)
 assert.equal(g.cost(g.me.hand[0]),2)
}
// Each encounter must telegraph its next step, advance only on enemy turns,
// and wrap after the third move. No cards are played in this timing test.
for(const encounter of DB.encounters){
 const g=fresh(encounter)
 for(let round=1;round<=7;round++){
  assert.equal(g.forecast(),encounter.script[g.stage%3])
  assert(g.end())
  assert.equal(g.stage,Math.floor((round-1)/2))
  if(round===3)assert.equal(g.me.board[0].id,encounter.script[0][2])
  assert(g.end())
 }
 assert.equal(g.forecast(),encounter.script[0])
}
console.log('OK • 踏上旅途 354 张，七套经典预组，饮月试炼，韧性、手写牌与三组首领脚本')
