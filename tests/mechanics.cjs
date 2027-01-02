'use strict'
const assert=require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
const {Duel,pool,validate,variant,variantPool}=Rail
const C=DB.cards
let seed=48271
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646
function game(path='毁灭'){
 const g=new Duel([{...DB.decks[0],path},DB.decks[1]],0)
 g.mulligan()
 g.me.cap=g.me.mana=10
 g.me.hand=[]
 return g
}
function cast(g,id,target){
 g.me.hand.unshift({id})
 assert(g.play(0,target),C[id].name)
}
function settle(g){
 for(let n=0;g.choice;n++){assert(n<10);g.ai()}
}
// Lethal damage consumes one charge. It does not replay enter or play abilities.
{
 const g=game(),p=g.me,u=g.summon(p,{id:275})
 u.spent=true
 cast(g,1001,u)
 cast(g,1001,u)
 g.hit(u,4);g.finish()
 assert.equal(g.opp.hero.hp,28)
 assert.equal(p.board[0],u)
 assert(u.spent&&!u.revive&&u.hp===1)
 assert(!p.grave.includes(u.card))
 g.finish()
 assert.equal(g.opp.hero.hp,28)
 g.hit(u,1);g.finish()
 assert.equal(g.opp.hero.hp,26)
 assert(!p.board.length)
 assert.equal(p.grave.filter(c=>c===u.card).length,1)
}
{
 const g=game(),p=g.me
 for(const id of [269,270]){
  const u=g.summon(p,{id})
  assert(Rail.kw(u,'长生'))
  g.hit(u,9);g.finish()
  assert.equal(u.hp,1)
  assert(!u.revive)
  g.hit(u,1);g.finish()
  assert(!p.board.includes(u))
 }
 const u=g.summon(p,{id:110})
 u.revive=5;u.hp=0;g.finish()
 assert.equal(p.hand.length,1)
 assert.equal(u.hp,u.max)
 u.hp=0;u.max=0;u.revive=1;g.finish()
 assert.equal(p.hand.length,2)
 assert(!p.board.includes(u))
}
{
 const g=game(),p=g.me,u=g.summon(p,{id:227})
 for(let i=0;i<6;i++)g.summon(p,{id:217})
 u.revive=1;u.hp=0;g.finish()
 assert.equal(g.slots(p),7)
 assert(p.board[0]===u&&!p.board.some(v=>v.id===264))
 u.hp=0;g.finish()
 assert.equal(g.slots(p),7)
 assert(p.board.some(v=>v.id===264))
}
// Two simultaneous deaths. One death effect kills a unit just revived by the other.
{
 const g=game(),p=g.me
 const a=g.summon(p,{id:275}),b=g.summon(p,{id:239})
 a.revive=1;a.hp=b.hp=0;g.finish()
 assert.equal(g.opp.hero.hp,26)
 assert.equal(p.board.length,0)
 assert.equal(p.grave.length,2)
}
const forms=pool.filter(c=>/（(错误|完整)）$/.test(c.name))
assert.equal(forms.length,55)
assert.equal(Object.keys(DB.variants).length,49)
const ids=new Set()
for(const [base,forms] of Object.entries(DB.variants)){
 assert.equal(C[base].type,'随从')
 for(const [key,id] of Object.entries(forms)){
  assert(!ids.has(id));ids.add(id)
  assert(C[id].name.endsWith('（'+key+'）'))
  assert.equal(C[id].type,'衍生物')
  assert.equal(variant(+base,key),C[id])
  assert.equal(variant(id,key),null)
  assert.equal(Forge.migrateCard({...C[id],type:'随从'}).type,'衍生物')
  assert.match(validate({...DB.decks[0],cards:[id,...DB.decks[0].cards.slice(1)]}),/衍生物/)
 }
}
assert.deepEqual(ids,new Set(forms.map(c=>c.id)))
for(const d of DB.decks)assert(!d.cards.some(id=>ids.has(id)))
for(const path of Object.keys(DB.powers)){
 const d={path,cards:[]}
 Rail.fillDeck(d)
 assert.equal(validate(d),'')
 assert(!d.cards.some(id=>ids.has(id)))
}
{
 const old=structuredClone(DB.decks.find(d=>d.path==='同谐'))
 const i=old.cards.findIndex(id=>C[id].path==='同谐')
 old.cards[i]=979 // 繁育 is now neutral
 assert.equal(validate(Rail.playableDeck(old)),'')
 assert.equal(old.cards[i],979)
}
{
 const g=game(),p=g.me
 cast(g,1299)
 assert.equal(p.hand.length,2)
 assert.notEqual(p.hand[0].id,p.hand[1].id)
 for(const c of p.hand)assert(c.gen&&C[c.id].group==='裂界造物'&&variantPool('错误').includes(C[c.id]))
 cast(g,1302)
 const c=p.hand.at(-1)
 assert(c.gen&&c.cut===1&&C[c.id].expansion==='踏上旅途'&&variantPool('完整').includes(C[c.id]))
 p.hand=Array.from({length:9},()=>({id:217}))
 cast(g,1299)
 assert.equal(p.hand.length,10)
 assert(p.grave.at(-1).gen)
}
{
 const g=game(),p=g.me
 p.hand=[{id:1001},{id:225},{id:217}]
 cast(g,1300)
 assert.deepEqual(p.hand.map(c=>c.id),[1001,239,217])
 cast(g,1301)
 assert.deepEqual(p.hand[1],{id:238,cut:2,gen:true})
 cast(g,1300)
 assert.deepEqual(p.hand[1],{id:239,cut:2,gen:true})
 p.hand.pop()
 const top=p.deck[0]
 cast(g,1300)
 assert.equal(p.hand.at(-1),top)
 assert.equal(p.hand[1].cut,2)
 C[239].deleted=true
 assert(!variant(225,'错误'))
 assert(!variantPool('错误').includes(C[239]))
 delete C[239].deleted
}
// A summoned version skips the play effect. A generated card played from hand retains it.
{
 const g=game()
 g.summon(g.me,{id:230,gen:true})
 assert.equal(g.me.hero.hp,30)
 g.me.hand=[{id:217}]
 cast(g,1300)
 assert(g.play(0))
 assert.equal(g.me.hero.hp,28)
}
for(const c of pool)assert.doesNotMatch(c.text,/对(?:敌方|友方)?随从造成|所有所有|一个一个/,c.name)
const blessings=pool.filter(Forge.isBlessing)
assert.equal(blessings.length,54)
for(const path of [...Object.keys(DB.powers),...Forge.extraPaths]){
 const group=blessings.filter(c=>c.traits===path)
 assert.equal(group.length,3,path)
 for(const c of group){
  assert.equal(c.path,DB.powers[path]?path:'中立')
  assert(c.effects.length&&c.expansion==='踏上旅途')
  const g=game(DB.powers[path]?path:'存护'),p=g.me
  g.summon(p,{id:217})
  g.summon(g.opp,{id:225})
  cast(g,c.id);settle(g)
  assert.equal(g.slots(p),2)
  const mode=g.skillMode()
  assert(g.skill(mode?g.targets(mode)[0]:null),c.name)
  settle(g)
  cast(g,107);settle(g)
  assert(g.end());settle(g)
  assert(g.end());settle(g)
  assert.equal(p.fields[0].id,c.id)
  assert(g.all(p).every(u=>Number.isFinite(u.hp)))
 }
}
{
 const g=game('巡猎'),t=g.summon(g.opp,{id:225})
 assert(g.skill(t));cast(g,701)
 assert(g.skill(t));assert(!g.skill(t))
}
{
 const g=game('存护'),p=g.me,u=g.summon(p,{id:217})
 cast(g,708)
 assert(g.skill(u))
 assert(u.barrier&&u.sh===3&&p.hero.sh===1&&!p.hero.barrier)
}
{
 const g=game('丰饶'),p=g.me
 cast(g,710)
 p.hero.hp=0;g.finish()
 assert.equal(p.hero.hp,3)
 p.hero.hp=0;g.finish()
 assert.equal(g.result,1)
}
{
 const g=game('毁灭'),p=g.me
 cast(g,699)
 assert(g.end())
 p.hero.hp=10
 for(let i=0;i<3;i++){
  const attacker=g.summon(g.me,{id:225})
  attacker.fresh=false;attacker.atk=1
  assert(g.attack(attacker,p.hero))
  assert.equal(attacker.hp,attacker.max-(i<2?2:0))
 }
}
{
 const g=game('智识')
 cast(g,704)
 cast(g,107)
 assert.equal(g.opp.hero.hp,30)
 cast(g,1203)
 assert.equal(g.opp.hero.hp,24)
}
{
 const g=game('智识'),p=g.me
 p.deck=[{id:1203},{id:115},{id:217}]
 cast(g,1269)
 assert.equal(g.choice.kind,'scry')
 g.resolve([1,0],2)
 assert.equal(p.hand[0].id,115)
 cast(g,1270)
 assert.equal(g.cost(p.hand[1]),C[1203].cost-2)
 assert(g.skill());settle(g)
 assert.equal(g.cost(p.hand[1]),0)
}
{
 const g=game('虚无'),p=g.me,t=g.summon(g.opp,{id:225})
 cast(g,715)
 t.burn=2;t.wind=1
 assert(g.skill(t))
 assert.deepEqual([t.burn,t.wind,t.shock||0],[3,2,0])
}
console.log('OK • 长生与谢幕、55 个形态、裂界法术、18 条命途的 54 张祝福')
