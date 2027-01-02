const assert=require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))
require('../engine.js')
require('../balance.js')
const {Duel,validate,pool,mode,fillDeck,pick}=Rail
const {cards,decks,powers,tokens}=DB
let seed=4729
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646

assert.equal(pool.length,DB.source.filter(c=>!c.deleted).length)
assert.equal(decks.length,7)
assert.equal(DB.schema.length,DB.source.filter(c=>c.id<10001).length)
decks.forEach(d=>assert.equal(validate(Rail.playableDeck(d)),''))
const paths=Object.keys(powers)
const all=[...decks.map(Rail.playableDeck),...paths.map(path=>{
 const d={path,cards:[],name:path,free:true}
 fillDeck(d)
 assert.equal(validate(d),'')
 return d
})]
const newCards=pool.filter(c=>c.key.startsWith('hsr-'))
assert(newCards.length>0,'需要星穹铁道新卡')
assert(newCards.every(c=>c.native===false&&c.version&&c.lore&&c.source==='星铁 '+c.version))
// Keyword table: new official entries, legacy compatibility, and toughness rules data.
{
 const official=['嘲讽','冲锋','突进','锁敌','屏障','隐匿','汲取','致命','反击','加冕','登场','谢幕','推演','宇宙','冻结','护盾','感电','灼烧','风化','爆能强化','追击','再动','扩散','净化','击破','超击破','逆击破']
 assert.deepEqual(Object.keys(DB.keywords),official,'规则关键词表应只保留指定 27 个词条')
 assert.equal(DB.keywords['锁敌'],'只能攻击敌方英雄，无视嘲讽。')
 for(const k of ['长生','过愈','侵蚀','禁锢','再生','惊喜','虫群','忆灵','燃魂','猎杀','冰冻','燃烧'])assert(!Object.hasOwn(DB.keywords,k)&&Object.hasOwn(DB.legacyKeywords,k),'旧词应只留在兼容表：'+k)
 assert.equal(DB.keywordTitles['追击'],'追击X')
 assert.equal(DB.keywordTitles['净化'],'净化X')
 assert.equal(DB.toughness.values.hero,3)
 assert.equal(DB.toughness.values.cap,5)
 assert.equal(DB.toughness.values.breakStacks,3)
 assert.equal(DB.toughness.sections.length,9)
 const base=cards[121]
 assert.doesNotThrow(()=>Forge.validateCard({...base,kw:'追击'}))
 assert.doesNotThrow(()=>Forge.validateCard({...base,kw:'燃魂'}))
 assert.equal(Forge.render({...base,kw:'追击'}).kw,'追击')
 assert.throws(()=>Forge.validateCard({...base,kw:'不存在的关键词'}),/未知关键词/)
}

// Classification and path editing for base cards; rules type remains identity-locked.
assert.equal(Forge.kind({key:'hsr-e-1'}),'敌人')
assert.equal(Forge.kind({key:'hsr-c-1'}),'角色')
assert.equal(Forge.kind({key:'hsr-s-1'}),'角色')
assert.equal(Forge.kind({key:'custom-1'}),'命途工坊')
assert.equal(Forge.kind({key:'hsr-e-1',type:'衍生物'}),'衍生物')
{
 const base=cards[121]
 assert.doesNotThrow(()=>Forge.validateCard({...base,path:'毁灭'},base))
 assert.throws(()=>Forge.validateCard({...base,path:'开拓'},base),/命途不合法/)
 assert.throws(()=>Forge.validateCard({...base,type:'法术'},base),/卡牌身份/)
 assert.doesNotThrow(()=>Forge.validateCard({...base,name:'改名测试'},base),'卡名应允许修改')
 assert.throws(()=>Forge.validateCard({...base,name:''},base),/卡牌名称/)
 assert.throws(()=>Forge.validateCard({...base,name:'名'.repeat(61)},base),/卡牌名称/)
 assert(DB.source.every(c=>!('kind' in c)),'卡牌不再保留 kind 分类')
 assert.deepEqual([...new Set(DB.source.map(c=>c.type))].sort(),['法术','祝福','衍生物','随从'].sort(),'卡牌类型只有四类')
 assert.equal(DB.source.filter(c=>c.type==='祝福').length,36,'祝福先只放 36 张金色终极祝福')
 assert(DB.source.filter(c=>c.type==='祝福').every(c=>c.rarity==='传说'&&c.tags==='echo'&&c.field==='普通'),'祝福必须是金色终极祝福并占用场地')
 assert.equal(DB.source.filter(c=>c.type==='衍生物').length,5,'衍生物类型应为 5 张')
 assert.equal(DB.source.length,1159,'含新增冰剑')
 assert.equal(DB.source.filter(c=>c.deleted).length,14,'保留手工删除的卡片')
 const fiveChars=DB.source.filter(c=>!c.deleted&&c.key?.startsWith('hsr-c-')&&c.rarity==='传说')
 const fourChars=DB.source.filter(c=>!c.deleted&&c.key?.startsWith('hsr-c-')&&c.rarity==='稀有')
 assert.equal(fiveChars.length,72,'72 名 5★角色应全部为传说')
 assert.equal(fourChars.length,23,'23 名 4★角色应保持稀有')
 const skillCards=DB.source.filter(c=>!c.deleted&&c.key?.startsWith('hsr-s-'))
 const mainKinds=new Set(['普攻','战技','终结技','天赋','秘技','欢愉技'])
 assert.equal(skillCards.length,73,'每个 5★角色只保留一张终结技卡')
 assert(skillCards.every(c=>c.type==='法术'&&c.rarity==='史诗'&&(c.expansion==='踏上旅途'?c.effects.length>0:c.effects.length===0)&&c.manualText))
 assert(skillCards.every(c=>Array.isArray(c.skills)&&c.skills.length===1&&c.sourceKey?.startsWith('hsr-c-')&&c.sourceSkill))
 assert(skillCards.every(c=>mainKinds.has(c.tags.split('、')[1])),'技能牌标签应保留技能类型')
 assert.equal(skillCards.filter(c=>c.tags.endsWith('终结技')).length,73,'73 张技能牌都应是终结技')
 assert.equal(new Set(skillCards.map(c=>c.name)).size,73,'技能牌名称不应重复')
 assert(skillCards.every(c=>Forge.kind(c)==='角色'),'技能牌来源应为角色')
 assert.equal(fiveChars.reduce((n,c)=>n+Forge.skills(c).length,0),584,'5★角色技能应为 584 条')
 assert.equal(fourChars.reduce((n,c)=>n+Forge.skills(c).length,0),184,'4★角色技能应为 184 条')
 assert([...fiveChars,...fourChars].every(c=>Forge.skills(c).every(s=>mainKinds.has(s.kind)||s.kind==='额外能力')),'技能解析异常应清零')
 const core=DB.source.filter(c=>!c.deleted&&c.expansion==='踏上旅途')
 const coreChars=core.filter(c=>c.key?.startsWith('hsr-c-'))
 assert.equal(core.length,305,'1.0核心应为1.0-1.6的305张')
 assert.equal(coreChars.length,41,'1.0核心应为41名角色')
 assert.equal(coreChars.filter(c=>c.rarity==='传说').length,22,'1.0核心应有22名5★')
 assert.equal(coreChars.filter(c=>c.rarity==='稀有').length,19,'1.0核心应有19名4★')
 assert.equal(core.filter(c=>c.key?.startsWith('hsr-s-')).length,23,'1.0核心应有23张终结技')
 assert.equal(core.filter(c=>c.type==='祝福').length,9,'1.0核心应有9张祝福')
 assert.equal(core.filter(c=>c.type==='衍生物').length,4,'1.0核心应有4张衍生物')
 assert.equal(DB.source.filter(c=>!c.deleted&&c.expansion==='匹诺康尼').length,216,'2.4-2.7仙舟与幻胧应归匹诺康尼')
 assert.equal(DB.source.filter(c=>c.expansion==='模拟宇宙').length,184,'3.0/4.0模拟宇宙牌应归回模拟宇宙')
 assert.equal(DB.source.filter(c=>c.expansion==='差分宇宙').length,138,'3.0/4.0差分宇宙牌应归回差分宇宙')
 assert.equal(DB.source.filter(c=>!c.deleted&&c.expansion==='翁法洛斯').length,152)
 assert.equal(DB.source.filter(c=>!c.deleted&&c.expansion==='二相乐园').length,150)
 assert.equal(DB.source.filter(c=>!c.deleted&&c.expansion==='匹诺康尼'&&c.key?.startsWith('hsr-c-')&&c.rarity==='传说').length,16,'匹诺康尼应有16名5★')
 assert.equal(DB.source.filter(c=>!c.deleted&&c.expansion==='翁法洛斯'&&c.key?.startsWith('hsr-c-')&&c.rarity==='传说').length,18)
 assert.equal(DB.source.filter(c=>!c.deleted&&c.expansion==='二相乐园'&&c.key?.startsWith('hsr-c-')&&c.rarity==='传说').length,16)
 const tb=DB.source.filter(c=>!c.deleted&&c.key?.startsWith('hsr-c-')&&c.name.startsWith('开拓者'))
 assert.deepEqual(tb.map(c=>c.name).sort(),['开拓者·存护','开拓者·同谐','开拓者·记忆','开拓者·欢愉'].sort(),'开拓者应每命途独立一张')
 assert(tb.every(c=>!/（星）|（穹）/.test(c.name)),'可见开拓者卡名不应再有星/穹')
 assert.equal(DB.source.filter(c=>c.name.startsWith('开拓者')&&/（星）|（穹）/.test(c.name)).length,11,'星/穹旧卡应保留在回收站')
 assert.equal(DB.source.filter(c=>c.name.startsWith('开拓者')&&/（星）|（穹）/.test(c.name)).every(c=>c.deleted),true)
}
// Expansion groups and manual descriptions are metadata; rarity/path can be rebalanced separately.
assert.deepEqual(Forge.expansions,['踏上旅途','模拟宇宙','匹诺康尼','差分宇宙','翁法洛斯','二相乐园'])
assert(DB.source.every(c=>Forge.expansions.includes(c.expansion)),'每张卡都需要归入六个扩展之一')
assert(DB.source.every(c=>['普通','稀有','史诗','传说'].includes(c.rarity)),'稀有度应使用炉石命名')
assert(!DB.source.some(c=>c.rarity==='精良'),'旧稀有度标签应已迁移')
{
 const base=cards[121]
 assert.doesNotThrow(()=>Forge.validateCard({...base,rarity:'传说',expansion:'踏上旅途'},base))
 assert.throws(()=>Forge.validateCard({...base,expansion:'未知'}),/扩展归属不合法/)
 assert.throws(()=>Forge.validateCard({...base,manualText:'yes'}),/描述锁定标记不合法/)
 const manual={...base,manualText:true,text:'只改描述，不改效果。'}
 assert.equal(Forge.render(manual).text,'只改描述，不改效果。')
 assert.equal(Forge.render({...base,manualText:false}).text.includes('【'),false)
}
// Manual related cards are validated and stored by key; self and duplicate links are rejected.
{
 const base=cards[121]
 assert.doesNotThrow(()=>Forge.validateCard({...base,related:['hsr-e-8013141']}))
 assert.throws(()=>Forge.validateCard({...base,related:[base.key]}),/关联卡牌/)
 assert.throws(()=>Forge.validateCard({...base,related:['hsr-e-8013141','hsr-e-8013141']}),/关联卡牌不能重复/)
 assert.throws(()=>Forge.validateCard({...base,related:'hsr-e-8013141'}),/关联卡牌格式/)
}
// A derivative card cannot enter a deck; playableDeck replaces it for existing saves.
{
 const d=decks[0],id=d.cards[0],prev=cards[id].type
 cards[id].type='衍生物'
 try{
  assert.match(validate(d),/衍生物不能加入卡组/)
  const playable=Rail.playableDeck(d)
  assert(!playable.cards.includes(id))
  assert.equal(playable.cards.length,30)
 }finally{cards[id].type=prev}
}
// Neutral enemies are all buildable under the renamed path, and legacy drafts can be migrated.
// 反物质引擎（2.4） is now a 毁灭 derivative summoned by 末日兽, so one enemy no longer carries 中立.
assert.equal(DB.source.filter(c=>c.path==='中立').length,360)
assert.equal(DB.source.filter(c=>c.path==='开拓').length,0)
assert.equal(Forge.migrateCard({path:'开拓',name:'旧牌'}).path,'中立')
assert.equal(Forge.migrateCard({path:'毁灭',name:'旧牌'}).path,'毁灭')
// Custom traits: split, validate and create with a neutral path.
assert.deepEqual(Forge.traits('巡海游侠； 星核猎手, 巡海游侠'),['巡海游侠','星核猎手','巡海游侠'])
{
 const sample=cards[121]
 assert.doesNotThrow(()=>Forge.validateCard({...sample,traits:'巡海游侠；星核猎手'}))
 assert.throws(()=>Forge.validateCard({...sample,traits:'<script>'}),/traits 内容无效/)
 assert.throws(()=>Forge.validateCard({...sample,traits:Array(17).fill('x').join('；')}),/特性不能超过 16 个/)
 assert.throws(()=>Forge.validateCard({...sample,traits:'长'.repeat(25)}),/单个特性不能超过 24 字/)
 const fresh=Forge.createCard(DB.source,sample)
 assert.equal(fresh.traits,'')
 fresh.traits='巡海游侠'
 fresh.path='中立'
 assert.doesNotThrow(()=>Forge.validateCard(fresh))
}

// New cards share the same rule validation and can be appended without changing the base schema.
{
 const hero=cards[111],skill=Forge.skills(hero)[1]
 const spell=Forge.createCard(DB.source,hero,skill)
 assert.deepEqual([spell.name,spell.path,spell.version,spell.type],[skill.name,hero.path,hero.version,'法术'])
 const five=DB.source.find(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='传说')
 const four=DB.source.find(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='稀有')
 const fiveSkill=Forge.skills(five).find(s=>s.kind==='战技')
 const fourSkill=Forge.skills(four).find(s=>s.kind==='战技')
 assert.equal(Forge.createCard(DB.source,five,fiveSkill).rarity,'史诗','5★角色技能新卡应为史诗')
 assert.equal(Forge.createCard(DB.source,four,fourSkill).rarity,'稀有','4★角色技能新卡应保持稀有')
 assert.equal(Forge.createCard(DB.source,five).rarity,'传说','5★角色随从新卡应为传说')
 const parsed=Forge.parseEffects(spell,'施放：对一个敌方随从造成1点伤害。')
 assert.deepEqual(parsed.effects,[{when:'play',action:'strike',n:1,target:'chosen'}])
 assert.equal(parsed.target,'enemy')
 Forge.validate([...DB.source,parsed],DB.source)
 assert.throws(()=>Forge.parseEffects(parsed,'施放：没有注册的动作。'))
}

function fixture(path='毁灭'){
 const deck=all.find(d=>d.path===path)||decks[0]
 const g=new Duel([deck,all[0]],0)
 g.mulligan()
 g.me.cap=g.me.mana=10
 return g
}
function settle(g){
 for(let k=0;g.choice;k++){assert(k<30,'选择无法结束');g.ai()}
 assert(g.players.every(p=>g.slots(p)<=7&&p.hand.length<=10&&p.mana>=0&&p.mana<=10))
}
function unit(g,id,p=g.me){return g.summon(p,{id})}
function put(g,id,t=null,b=0,boost=false){
 g.me.hand.unshift({id})
 assert(g.play(0,t,b,boost),'无法打出 '+cards[id].name)
}
const dummy=pool.find(c=>c.id>110&&c.type==='随从'&&c.cost<=2)||newCards.find(c=>c.type==='随从')

assert(pool.every(c=>!('energy' in c)&&c.type!=='装'&&c.effects.every(r=>r.action!=='energy'&&r.when!=='ult')))
assert(pool.filter(c=>c.key.startsWith('hsr-lc-')).every(c=>c.type==='法术'))
// Every card can be cast once in an ordinary game.
for(const c of pool.filter(c=>c.id<10001)){
 const g=fixture(c.path==='中立'?'智识':c.path)
 const a=unit(g,dummy.id)
 if(!g.opp.board.length)unit(g,dummy.id,g.opp)
 const m=mode(c.id,0)
 const t=g.targets(m)[0]
 g.me.hand.unshift({id:c.id})
 assert(g.play(0,t,0,false),'无法打出 '+c.name+' · '+JSON.stringify(c.effects))
 settle(g)
 if(c.type==='法术')assert(g.me.grave.some(v=>v.id===c.id)&&g.me.spells===1)
 if(g.result===null){
  assert(g.end());settle(g)
  assert(g.end());settle(g)
 }
}

// Status timing, fixed neighbours and manual targeting.
{
 const g=fixture(),p=g.me
 const [a,b,c,d]=Array.from({length:4},()=>Object.assign(unit(g,111),{atk:8,hp:8,max:8}))
 a.fresh=false
 const status=(action,n,target)=>{const prev=cards[111]
  try{
   cards[111]={...prev,effects:[{when:'play',action,n,target:'chosen'}]}
   g.trigger(p,{id:111},'play',{target})
  }finally{cards[111]=prev}
 }
 status('iceT',1,a);status('iceT',1,d)
 assert.equal(g.attackTargets(a).length,0)
 status('shockT',2,b);status('shockT',1,b)
 p.hero.hp=20
 status('windT',2,c);status('windT',3,p.hero)
 g.end()
 assert.deepEqual([a.hp,b.hp,c.hp,d.hp],[5,5,3,8])
 assert.deepEqual([a.ice,d.ice,b.shock,c.wind,c.max,p.hero.max,p.hero.hp],[false,true,2,1,6,27,17])
 g.end()
 assert(g.attackTargets(a).length&&!g.attackTargets(d).length)
 g.end()
 assert.equal(d.ice,false)
 assert(!p.board.includes(c))
}
{
 const g=fixture(),prev=cards[115],t=unit(g,689,g.opp)
 try{
  cards[115]=Forge.parseEffects({...prev,target:''},'登场：对目标施加2层感电。')
  assert.equal(mode(115),'character')
  g.me.hand.unshift({id:115})
  const before=JSON.stringify(g.me)
  assert(!g.play(0))
  assert.equal(JSON.stringify(g.me),before)
  assert(g.play(0,t));assert.equal(t.shock,2)
  cards[115]=Forge.parseEffects(prev,'登场：冰冻一个随机敌方随从。')
  put(g,115);assert(t.ice)
  assert.equal(Forge.render({...prev,kw:'突进；嘲讽'}).kw,'突进；嘲讽')
 }finally{cards[115]=prev}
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

// Identically named originals survive. Generated copies and fields do not.
{
 const g=fixture()
 for(const p of g.players){
  unit(g,111,p);g.summon(p,{id:111,gen:true})
  for(const k of ['deck','hand','grave'])p[k]=[{id:111},{id:111,gen:true}]
  p.fields.push({id:111,gen:p===g.opp})
 }
 put(g,690)
 for(const p of g.players){
  assert.equal(p.board.filter(u=>u.id===111).length,1)
  for(const k of ['deck','hand','grave'])assert.deepEqual(p[k],[{id:111}])
 }
 assert(g.me.field&&!g.opp.field)
}
{
 const g=fixture()
 for(const p of g.players){unit(g,111,p).barrier=true;p.fields.push({id:111})}
 const prev=cards[689]
 cards[689]={...prev,effects:[],aeonSkills:['annihilate','halve','sweep','portal'].map(action=>({name:action,action,n:5}))}
 put(g,689)
 const god=g.me.board[1]
 assert(g.opp.board.length&&g.players.every(p=>p.field))
 assert(g.useAeon(god,3))
 assert(g.useAeon(god,0))
 assert.deepEqual(g.me.board.map(v=>v.id),[689])
 assert(!g.opp.board.length&&g.players.every(p=>!p.field))
 g.end()
 assert.equal(cards[g.opp.board[1].id].group,'反物质军团')
 g.end()
 const hp=g.opp.hero.hp
 g.me.deck.length=5;g.opp.deck.length=6
 assert(g.useAeon(god,1))
 assert.deepEqual([g.me.deck.length,g.opp.deck.length],[3,3])
 assert(g.useAeon(god,2))
 assert.equal(g.opp.hero.hp,hp-5)
 g.end()
 assert.equal(g.opp.board.length,3)
 cards[689]=prev
}
// Independent field slots and replaceable hero passives.
{
 const g=fixture(),p=g.me,e=g.opp
 const temp=(id,type,field,action,when='play')=>{
  const d={...Forge.createCard(DB.source),id,key:'custom-'+id,type,field,rarity:type==='祝福'?'传说':'普通',cost:0,hp:0,atk:0,effects:[{when,action,n:1}]}
  Forge.validateCard(d)
  cards[id]=Forge.render(d)
 }
 const size=cards.length,prev=cards[689]
 cards[689]={...prev,aeonSkills:['annihilate','halve','sweep','portal'].map(action=>({name:action,action,n:5}))}
 temp(99001,'祝福','普通','shield','end')
 temp(99002,'祝福','特殊','shield','end')
 temp(99003,'法术','无','passive_end_damage')
 temp(99004,'法术','无','passive_end_shield')
 const god=unit(g,689),other=unit(g,689,e)
 assert(g.useAeon(god,3))
 put(g,99001);put(g,99001)
 for(let k=0;k<3;k++)unit(g,111)
 assert.equal(g.slots(p),6)
 assert(unit(g,111))
 assert.equal(g.slots(p),7)
 assert(!unit(g,111))
 p.hand.push({id:99001})
 assert(g.allowed(p.hand.length-1))
 put(g,99003);put(g,99004)
 const hp=e.hero.hp
 g.end()
 assert.equal(e.hero.hp,hp)
 assert.equal(p.hero.sh,3)
 assert(g.useAeon(other,3))
 assert(p.specialField&&e.specialField)
 g.end()
 put(g,99002)
 assert.equal(g.slots(p),7)
 assert.equal(p.specialField.id,99002)
 assert.equal(e.specialField.kind,'portal')
 assert(g.useAeon(god,0))
 assert.equal(g.slots(p),1)
 assert.equal(g.slots(e),0)
 assert(p.passive)
 cards[689]=prev
 cards.length=size
}
// Independent of the editable skill loadout.
{
 const g=fixture(),prev=cards[689]
 cards[689]={...prev,aeonSkills:['draw','strike','area','damage'].map(action=>({name:action,action,n:1}))}
 const god=unit(g,689),enemy=unit(g,111,g.opp)
 assert(!g.useAeon(god,1,god))
 assert(g.useAeon(god,1,enemy))
 assert(!g.useAeon(god,1))
 assert(g.useAeon(god,3))
 assert(!g.useAeon(god,2))
 g.end()
 assert(!g.useAeon(god,2))
 g.end()
 assert(!g.useAeon(god,3))
 assert(g.useAeon(god,2))
 assert(!g.attack(god,g.opp.hero))
 assert(g.useAeon(god,0))
 assert(!g.attack(god,g.opp.hero))
 g.end();g.end()
 assert(g.attack(god,g.opp.hero))
 cards[689]=prev
}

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

// A derivative card can be summoned by a card effect, and the relation is real:
// 末日兽 summons 反物质引擎（2.4）, which is a 毁灭 derivative.
{
 assert.equal(Forge.kind(cards[440]),'衍生物')
 assert.equal(cards[440].path,'毁灭')
 assert(DB.cards[205].text.includes('反物质引擎（2.4）'))
 const g=fixture('毁灭'),target=unit(g,dummy.id,g.opp)
 put(g,205,target)
 settle(g)
 assert(g.me.board.some(u=>u.id===440),'末日兽未召唤反物质引擎')
}

// Two spells on one minion give two independent bonuses and triggers.
{
 const g=fixture(),a=unit(g,111)
 const atk=a.atk,max=a.max
 put(g,164,a);put(g,164,a)
 assert.deepEqual([a.atk,a.max,g.me.spells],[atk+4,max+2,2])
 g.trigger(g.me,a,'attack',{unit:a})
 assert.equal(g.opp.hero.hp,28)
}

// Health loss can trigger Blade once a turn. Crown damage never charges itself.
{
 const g=fixture(),blade=unit(g,296),victim=unit(g,296,g.opp)
 victim.freeze=true
 blade.sh=1
 g.hit(blade,1);g.finish()
 assert.equal(victim.hp,5)
 g.hit(blade,1);g.finish()
 g.hit(blade,1);g.finish()
 assert.deepEqual([blade.hp,victim.hp],[4,4])
 const ff=unit(g,411)
 g.hit(g.opp.hero,17,ff);g.finish()
 assert.deepEqual([ff.crown||0,ff.progress,g.opp.hero.burn,g.opp.hero.hp],[0,5,undefined,25])
 g.hit(g.opp.hero,11,ff);g.finish()
 assert.deepEqual([ff.crown,ff.progress,g.opp.hero.burn,g.opp.hero.hp],[2,1,2,9])
}

// Burn-blood starter. The same Blade only retaliates once during the turn.
{
 const g=fixture(),a=unit(g,296),b=unit(g,111,g.opp)
 b.max=b.hp=6
 put(g,139,a)
 assert.deepEqual([a.atk,a.hp,b.hp],[5,5,5])
 put(g,298,a)
 assert.deepEqual([a.hp,b.hp],[3,3])
 const before=g.me.hand.length
 put(g,170)
 assert.deepEqual([g.me.hero.hp,g.me.hand.length,g.me.spells],[28,before+2,3])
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

// Structured effects returned by the AI parser use the same validation and rendering.
{
 const card=DB.source.find(c=>c.name==='杰帕德')
 const next=Forge.applyEffects(card,{target:'enemy',effects:[{when:'play',action:'strike',n:2,target:'chosen'}]})
 assert.equal(next.target,'enemy')
 assert.deepEqual(next.effects,[{when:'play',action:'strike',n:2,target:'chosen'}])
 assert.equal(next.text,'登场：对一个敌方随从造成2点伤害。')
 const trigger=Forge.applyEffects(card,{target:'',effects:[{when:'attack',action:'strike',n:1,target:'randomEnemy'}]})
 assert.equal(trigger.text,'攻击后：对一个随机敌方角色造成1点伤害。')
 const randomMinion=Forge.applyEffects(card,{target:'',effects:[{when:'play',action:'strike',n:1,target:'randomMinion'}]})
 assert.equal(randomMinion.text,'登场：对一个随机随从造成1点伤害。')
 assert.throws(()=>Forge.applyEffects(card,{target:'enemy',effects:[{when:'play',action:'notAnAction',n:1,target:'chosen'}]}))
 assert(card.effects.length===1&&card.target==='','applyEffects 不应改写原卡')
}

// Custom paths execute a whitelisted JSON program, including conditions, loops, counts and delays.
{
 const quiet={path:'毁灭',name:'安静测试',cards:Array(30).fill(108)}
 const make=()=>{const g=new Duel([quiet,quiet],0);g.mulligan();g.me.cap=g.me.mana=10;return g}
 const prev=cards[111],prevSpell=cards[137]
 const use=row=>{cards[111]={...prev,target:row.target||'',effects:[row]}}
 try{
  // if + exists + stat condition + destroy
  {
   const g=make()
   use({when:'play',action:'custom',n:1,target:'chosen',label:'消灭高攻随从',custom:[{do:'if',cond:{and:[{exists:'target'},{gte:[{stat:'atk',of:'target'},3]}]},then:[{do:'destroy',to:'target'}]}]})
   const src=g.summon(g.me,{id:111}),high=g.summon(g.opp,{id:108}),low=g.summon(g.opp,{id:108})
   high.atk=4;low.atk=2
   g.trigger(g.me,src,'play',{target:high,unit:src})
   g.finish()
   assert.equal(high.hp,0)
   assert(!g.opp.board.includes(high)&&g.opp.board.includes(low))
   g.trigger(g.me,src,'play',{target:low,unit:src})
   g.finish()
   assert.equal(low.hp,low.max)
  }
  // forEach + per-item draw, then count-based damage
  {
   const g=make()
   use({when:'play',action:'custom',n:1,label:'循环',custom:[{do:'forEach',from:'enemyMinions',as:'u',body:[{do:'draw',n:1},{do:'strike',to:'u',n:1}]}]})
   const src=g.summon(g.me,{id:111}),a=g.summon(g.opp,{id:108}),b=g.summon(g.opp,{id:108})
   a.hp=a.max=4;b.hp=b.max=4;g.me.hand=[]
   g.trigger(g.me,src,'play',{target:null,unit:src})
   g.finish()
   assert.deepEqual([a.hp,b.hp,g.me.hand.length],[3,3,2])
   use({when:'play',action:'custom',n:1,label:'计数伤害',custom:[{do:'damage',n:{count:'ownHand'}}]})
   g.me.hand=[{id:108},{id:108},{id:108}]
   const hp=g.opp.hero.hp
   g.trigger(g.me,src,'play',{target:null,unit:src})
   g.finish()
   assert.equal(hp-g.opp.hero.hp,3)
  }
  // delay at end / next own start
  {
   const g=make(),enemy=g.players[1]
   use({when:'play',action:'custom',n:1,label:'回合结束伤害',custom:[{do:'delay',at:'end',body:[{do:'damage',n:2}]}]})
   const src=g.summon(g.me,{id:111}),hp=enemy.hero.hp
   g.trigger(g.me,src,'play',{target:null,unit:src})
   assert.equal(enemy.hero.hp,hp)
   g.end()
   assert.equal(hp-enemy.hero.hp,2)
  }
  {
   const g=make(),enemy=g.players[1]
   use({when:'play',action:'custom',n:1,label:'下回合伤害',custom:[{do:'delay',at:'nextStart',body:[{do:'damage',n:3}]}]})
   const src=g.summon(g.me,{id:111}),hp=enemy.hero.hp
   g.trigger(g.me,src,'play',{target:null,unit:src})
   g.end()
   assert.equal(hp-enemy.hero.hp,0)
   g.end()
   assert.equal(hp-enemy.hero.hp,3)
  }
  // let/add/repeat and count with a per-unit where filter.
  {
   const g=make()
   use({when:'play',action:'custom',n:1,label:'计算后抽牌',custom:[
    {do:'let',name:'cnt',value:0},
    {do:'forEach',from:'allyMinions',as:'u',body:[{do:'add',name:'cnt',value:1}]},
    {do:'repeat',n:{var:'cnt'},body:[{do:'draw',n:1}]}
   ]})
   const src=g.summon(g.me,{id:111});g.summon(g.me,{id:108});g.me.hand=[]
   g.trigger(g.me,src,'play',{target:null,unit:src})
   g.finish()
   assert.equal(g.me.hand.length,2)
  }
  {
   const g=make()
   use({when:'play',action:'custom',n:1,label:'按受伤数量伤害',custom:[{do:'damage',n:{count:{from:'enemyMinions',where:{lt:[{stat:'hp',of:'it'},{stat:'max',of:'it'}]}}}}]})
   const src=g.summon(g.me,{id:111}),a=g.summon(g.opp,{id:108}),b=g.summon(g.opp,{id:108})
   a.max=5;a.hp=4;b.max=5;b.hp=5
   const enemy=g.players[1],hp=enemy.hero.hp
   g.trigger(g.me,src,'play',{target:null,unit:src})
   g.finish()
   assert.equal(hp-enemy.hero.hp,1)
  }
  // A spell can grant a custom triggered ability; self resolves to the recipient.
  {
   const g=make()
   cards[137]={...prevSpell,target:'ally',effects:[{when:'start',action:'custom',n:1,label:'若自身受伤则抽1张牌',custom:[{do:'if',cond:{lt:[{stat:'hp',of:'self'},{stat:'max',of:'self'}]},then:[{do:'draw',n:1}]}]}]}
   const u=g.summon(g.me,{id:108});u.grants.push(137);u.max=5;u.hp=4;g.me.hand=[]
   g.trigger(g.me,u,'start',{unit:u})
   assert.equal(g.me.hand.length,1)
   u.hp=u.max;g.me.hand=[]
   g.trigger(g.me,u,'start',{unit:u})
   assert.equal(g.me.hand.length,0)
  }
  // A custom minion can be played with its chosen target through the normal card flow.
  {
   const g=make()
   cards[111]={...prev,target:'enemy',effects:[{when:'play',action:'custom',n:1,target:'chosen',label:'消灭目标',custom:[{do:'destroy',to:'target'}]}]}
   const enemy=g.summon(g.opp,{id:108});enemy.max=enemy.hp=5;g.me.hand.unshift({id:111})
   assert.equal(Forge.playMode(cards[111]),'enemy')
   assert(g.play(0,enemy))
   assert(!g.opp.board.includes(enemy))
  }
  // Spells use 施放 in the engine log, never 登场; the local parser suggests 施放 too.
  {
   const g=make()
   cards[137]={...prevSpell,target:'',effects:[{when:'play',action:'draw',n:1}]}
   g.me.hand.unshift({id:137})
   assert(g.play(0))
   assert(g.logs.some(line=>line.includes('锋镝 · 施放 · 抽取 1 张牌')))
   assert(!g.logs.some(line=>line.includes('锋镝 · 登场')))
   assert.throws(()=>Forge.parseEffects(cards[137],'缺少冒号'),/例如「施放：/)
   const tips=balanceSuggestions([cards[137]])[0].tips.join('；')
   assert(tips.includes('施放·'))
   assert(!tips.includes('登场·'))
  }
  // Rendering uses the label, and validation rejects unsafe/invalid programs.
  {
   const card=DB.source.find(c=>c.id===121)
   const next=Forge.applyEffects(card,{target:'enemy',effects:[{when:'play',action:'custom',n:1,target:'chosen',label:'登场：对一个敌方随从造成2点伤害',custom:[{do:'strike',to:'target',n:2}]}]})
   assert.equal(next.text,'登场：对一个敌方随从造成2点伤害。')
   assert.throws(()=>Forge.validateCustomRow({label:'x',custom:[{do:'annihilate'}]}))
   assert.throws(()=>Forge.validateCustomRow({label:'x',custom:[{do:'forEach',from:'enemyMinions',as:'u',body:[{do:'strike',to:'nobody',n:1}]}]}))
  }
 }finally{cards[111]=prev;cards[137]=prevSpell}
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
   assert(g.slots(p)<=7&&p.hand.length<=10)
   assert(p.mana>=0&&p.mana<=10)
   assert(p.board.every(u=>u.hp<=u.max&&u.hp>0&&u.atk>=0))
  }
 }
 wins[g.result]++;max=Math.max(max,g.round)
}
console.log('OK • '+pool.length+' cards ('+newCards.length+' HSR cards), '+paths.length+' hero powers, '+runs+' AI matches',wins,'maximum rounds',max)
