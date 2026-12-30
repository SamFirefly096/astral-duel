const assert=require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
const {Duel,validate,pool,mode,fillDeck,pick}=Rail
const {cards,decks,powers}=DB
let seed=4729
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646
assert.equal(pool.length,106)
assert.equal(decks.length,4)
decks.forEach(d=>assert.equal(validate(d),''))
const paths=Object.keys(powers)
const all=[...decks,...paths.map(path=>{
 const d={path,cards:[],name:path,free:true}
 fillDeck(d)
 assert.equal(validate(d),'')
 return d
})]
function fixture(path='毁灭'){
 const g=new Duel([all.find(d=>d.path===path),decks[0]],0)
 g.mulligan()
 g.me.cap=g.me.mana=10
 return g
}
function settle(g){
 for(let k=0;g.choice;k++){assert(k<30);g.ai()}
 assert(g.players.every(p=>p.board.length<=7&&p.hand.length<=10&&p.mana>=0&&p.mana<=10))
}
function unit(g,id,p=g.me){return g.summon(p,{id})}
function put(g,id,t=null,b=0,boost=false){
 g.me.hand.unshift({id})
 assert(g.play(0,t,b,boost),'无法打出 '+cards[id].name)
}
for(const c of pool){
 const g=fixture(c.path==='开拓'?'智识':c.path)
 const p=g.me
 const a=unit(g,93)
 const e=unit(g,75,g.opp);e.hp--
 unit(g,73,g.opp)
 g.me.spells=2
 const t=g.targets(mode(c.id,0))[0]
 put(g,c.id,t,0,!!c.extra)
 settle(g)
 if(c.type==='装')assert.equal(a.gear.id,c.id)
 if(c.type==='战'){
  assert.equal(p.field.id,c.id)
  if(c.uses){assert(g.skill(a,true));settle(g);assert(g.skillError(true))}
 }
 assert(g.end());settle(g)
 assert(g.end());settle(g)
}
for(const path of paths){
 const g=fixture(path)
 unit(g,93);unit(g,75,g.opp)
 assert(g.skill(g.targets(g.skillMode())[0]));settle(g)
 assert.equal(g.me.mana,8);assert(g.skillError())
}
{
 const g=fixture(),a=unit(g,94),b=unit(g,93,g.opp),other=unit(g,72,g.opp)
 assert.deepEqual(g.attackTargets(a),[b]);assert(!g.attack(a,other))
 const n=g.opp.hand.length
 assert(g.attack(a,b));assert.equal(g.opp.hand.length,n+1)
 assert(!g.attack(a,g.opp.hero))
}
{
 const g=fixture('智识'),n=g.me.hand.length
 g.me.deck=[1,2,3,4,5].map(id=>({id}))
 put(g,55,null,0,true)
 assert.equal(g.me.mana,6)
 assert.equal(g.choice.kind,'scry')
 assert.equal(g.end(),false)
 g.resolve([2,0,1],2)
 assert.equal(g.me.hand.length,n+3)
 assert.deepEqual(g.me.hand.slice(-3).map(c=>c.id),[3,1,4])
 assert.deepEqual(g.me.deck.map(c=>c.id),[5,2])
}
{
 const g=fixture(),u=unit(g,50),t=unit(g,75,g.opp)
 g.hit(t,4,u)
 assert.equal(u.crown,undefined)
 g.hit(g.opp.hero,4,u);g.finish()
 assert(u.crown);assert.equal(g.opp.hero.burn,1)
 assert.equal(g.opp.hero.hp,25)
 assert.equal(g.opp.board.length,0)
 g.end();g.end()
 assert.equal(g.me.board[0].atk,5)
 assert.equal(g.opp.hero.hp,24)
}
{
 const g=fixture('巡猎'),u=unit(g,52)
 put(g,53,u)
 u.fresh=false
 g.attack(u,g.opp.hero)
 assert.equal(u.gear.crown,1);assert.equal(u.atk,6)
 g.hit(g.opp.hero,9,u)
 assert.equal(u.gear.crown,3);assert.equal(u.gear.progress,1);assert.equal(u.atk,10)
}
{
 const g=fixture(),u=unit(g,50)
 g.hit(g.opp.hero,17,u);g.finish()
 assert.equal(u.crown,2);assert.equal(u.progress,1)
 assert.equal(g.opp.hero.burn,2)
 g.hit(g.opp.hero,7,u);g.finish()
 assert.equal(u.crown,3);assert.equal(u.progress,0)
}
{
 const g=fixture(),base=cards[76]
 cards[76]=Forge.render({...base,params:{自伤:3,抽牌:1},effects:[{when:'play',action:'shield',n:4}]})
 const before=g.me.hand.length
 put(g,76)
 assert.equal(g.me.hero.sh,4);assert.equal(g.me.hero.hp,27);assert.equal(g.me.hand.length,before+1)
 cards[76]=base
}
{
 const g=fixture(),u=unit(g,68)
 put(g,80);put(g,76)
 assert.equal(u.atk,3);assert.equal(g.me.hero.hp,28)
 g.me.deck=[];g.draw(g.me,2);assert.equal(g.me.hero.hp,25)
}
let wins=[0,0,0],max=0
const runs=Number(process.argv[2]||4)
for(let i=0;i<runs;i++){
 const g=new Duel([all[i%all.length],pick(all)])
 g.mulligan([0,2])
 for(let j=0;g.result===null;j++){
  assert(j<700,'无法结束对局 '+g.logs.slice(-10))
  g.ai()
  for(const p of g.players){
   assert(p.board.length<=7&&p.hand.length<=10)
   assert(p.mana>=0&&p.mana<=10)
   assert(p.board.every(u=>u.hp<=u.max&&u.hp>0&&u.atk>=0))
  }
 }
 wins[g.result]++;max=Math.max(max,g.round)
}
console.log('OK • 106 cards, 10 hero powers, '+runs+' AI matches',wins,'maximum rounds',max)
