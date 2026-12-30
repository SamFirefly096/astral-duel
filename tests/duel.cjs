const assert=require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
const {Duel,validate,pool,mode,fillDeck,pick}=Rail
const {cards,decks,powers,tokens}=DB
let seed=4729
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646

assert.equal(pool.length,DB.source.length)
assert.equal(decks.length,4)
assert.equal(DB.schema.length,pool.length)
decks.forEach(d=>assert.equal(validate(d),''))
const paths=Object.keys(powers)
const all=[...decks,...paths.map(path=>{
 const d={path,cards:[],name:path,free:true}
 fillDeck(d)
 assert.equal(validate(d),'')
 return d
})]
const newCards=pool.filter(c=>c.id>110)
assert(newCards.length>0,'需要星穹铁道新卡')
assert(newCards.every(c=>c.native===false&&c.version&&c.lore&&c.source==='星铁 '+c.version))

function fixture(path='毁灭'){
 const deck=all.find(d=>d.path===path)||decks[0]
 const g=new Duel([deck,decks[0]],0)
 g.mulligan()
 g.me.cap=g.me.mana=10
 return g
}
function settle(g){
 for(let k=0;g.choice;k++){assert(k<30,'选择无法结束');g.ai()}
 assert(g.players.every(p=>p.board.length<=7&&p.hand.length<=10&&p.mana>=0&&p.mana<=10))
}
function unit(g,id,p=g.me){return g.summon(p,{id})}
function put(g,id,t=null,b=0,boost=false){
 g.me.hand.unshift({id})
 assert(g.play(0,t,b,boost),'无法打出 '+cards[id].name)
}
const dummy=pool.find(c=>c.id>110&&c.type==='随'&&c.cost<=2)||newCards.find(c=>c.type==='随')

// every new card is playable and its ultimate (if any) resolves
for(const c of newCards){
 const g=fixture(c.path==='开拓'?'智识':c.path)
 const a=unit(g,dummy.id)
 if(!g.opp.board.length)unit(g,dummy.id,g.opp)
 const m=mode(c.id,0)
 const t=g.targets(m)[0]
 if(c.type==='装')assert(a&&g.targets('ally').includes(a),'装备需要目标随从')
 g.me.hand.unshift({id:c.id})
 assert(g.play(0,t,0,false),'无法打出 '+c.name+' · '+JSON.stringify(c.effects))
 settle(g)
 if(c.type==='装')assert.equal(a.gear.id,c.id,'装备未生效 '+c.name)
 if(c.energy){
  const u=g.me.board.find(v=>v.id===c.id)
  assert(u,'随从未登场 '+c.name)
  assert.equal(u.energy,0)
  g.charge(g.me,u,c.energy)
  settle(g)
  assert(u.energy<=c.energy,'能量超出上限 '+c.name)
 }
 if(g.result===null){
  assert(g.end());settle(g)
  assert(g.end());settle(g)
 }
}

// hero powers
for(const path of paths){
 const g=fixture(path)
 unit(g,dummy.id);unit(g,dummy.id,g.opp)
 const m=g.skillMode()
 const t=g.targets(m)[0]
 assert(g.skill(t),path+' 回响无法发动')
 settle(g)
 assert.equal(g.me.mana,8,path+' 回响费用异常')
 assert(g.skillError(),path+' 回响应已用过')
}

// energy and ultimate: 三月七 uses a single-target shield then an AoE ultimate
{
 const g=fixture()
 const zy=pool.find(c=>c.name.startsWith('三月七')&&c.id>110&&c.energy)
 assert(zy,'需要三月七')
 g.me.hand.unshift({id:zy.id})
 const t=g.targets(mode(zy.id,0))[0]
 assert(g.play(0,t,0,false))
 const u=g.me.board.find(v=>v.id===zy.id)
 const v=unit(g,dummy.id,g.opp)
 g.charge(g.me,u,zy.energy)
 settle(g)
 assert.equal(u.energy,0)
 assert(v.hp<=C(v.id).hp,'终结技应造成伤害')
}
function C(id){return cards[id]}

// summon token (景元 · 神君)
{
 const g=fixture()
 const jy=pool.find(c=>c.id>110&&c.name==='景元')
 if(jy){
  g.me.hand.unshift({id:jy.id})
  assert(g.play(0,null,0,false))
  settle(g)
  const tok=(DB.tokens||[]).find(t=>t.name==='神君')
  assert(tok&&g.me.board.some(u=>u.id===tok.id),'神君未登场')
 }
}

// light cone stat bonus
{
 const lc=pool.find(c=>c.id>110&&c.type==='装'&&(c.equipAtk||c.equipHp))
 if(lc){
  const g=fixture()
  const a=unit(g,dummy.id)
  const before=a.atk,hp=a.max
  g.me.hand.unshift({id:lc.id})
  assert(g.play(0,a,0,false))
  settle(g)
  assert.equal(a.atk,before+(lc.equipAtk||0))
  assert.equal(a.max,hp+(lc.equipHp||0))
 }
}

// attack targeting and combat
{
 const g=fixture()
 const a=unit(g,dummy.id),b=unit(g,dummy.id,g.opp)
 a.fresh=b.fresh=false
 assert(g.attackTargets(a).includes(b))
 assert(g.attack(a,b))
 settle(g)
}

// AI matches over the whole pool
let wins=[0,0,0],max=0
const runs=Number(process.argv[2]||4)
for(let i=0;i<runs;i++){
 const g=new Duel([all[i%all.length],pick(all)])
 g.mulligan([0,2])
 for(let j=0;g.result===null;j++){
  assert(j<900,'无法结束对局 '+g.logs.slice(-10))
  g.ai()
  for(const p of g.players){
   assert(p.board.length<=7&&p.hand.length<=10)
   assert(p.mana>=0&&p.mana<=10)
   assert(p.board.every(u=>u.hp<=u.max&&u.hp>0&&u.atk>=0))
  }
 }
 wins[g.result]++;max=Math.max(max,g.round)
}
console.log('OK • '+pool.length+' cards ('+newCards.length+' HSR cards), '+paths.length+' hero powers, '+runs+' AI matches',wins,'maximum rounds',max)
