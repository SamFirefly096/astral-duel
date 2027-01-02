'use strict';
(() => {
 const address='https://github.com/SamFirefly096/astral-duel'
 const rawURL='https://raw.githubusercontent.com/SamFirefly096/astral-duel/main/cards.json'
 const triggers={enter:'在场',break:'击破时',echo:'回响后',clara:'克拉拉受伤',sword:'冰剑齐射',play:'登场',death:'谢幕',start:'己方回合开始',end:'己方回合结束',spell:'己方施法后',attack:'攻击后',damaged:'受到攻击后',wounded:'每回合首次受伤并存活后',crown:'每次加冕'}
 const arrival={
  annihilate:'摧毁所有其他随从和双方祝福',
  purgeCreated:'摧毁双方场上、手牌、牌库和弃牌堆中所有非初始牌，包括衍生物和祝福，特殊场地效果除外',
  melt:'移除双方所有护盾与屏障。每有一个角色失去保护，此随从获得 +1 攻击，最多 +{n}',
  dissonance:'移除所有随从的额外攻防和法术赋予的能力，保留已受伤害',
  ignite:'清除全场燃烧和侵蚀。每清除一层，对敌方英雄造成 1 点伤害，最多 {n} 点',
  betray:'令一个敌方随从对其英雄造成等同于自身攻击力的伤害（最多 {n} 点）。若其攻击力高于 1，再降至 1',
  scramble:'双方随机将超出 {n} 张的手牌洗回牌库，然后各自洗牌',
  swallow:'吞噬一个敌方随从，不触发谢幕。此随从获得等同于其生命上限的生命，最多 +{n}',
  quake:'对所有其他随从造成 {n} 点伤害'
 }
 const blessingActions={
  horizon:'事件视界 · 反击攻击者',echoTwice:'回响次数上限变为2',huntMark:'追猎残血目标',leadCharge:'最高攻击随从立即行动',
  meltdown:'终结技引发核心熔毁',nirvana:'免去一次致命伤害',awaken:'唤醒丰饶回响',awakenHeal:'回响唤醒后全体治疗',
  dotMana:'敌人带持续伤害时回复战技点',iceRiver:'对所有冻结或冰冻的敌方随从造成{n}点伤害',
  chorus:'至少三个友方随从时全体+1/+1',frostDraw:'存在冻结或冰冻的敌方随从时抽牌',lowHand:'手牌不超过3张时抽牌',
  mirror:'随机一个满血友方随从获得护盾',oath:'唯一友方随从获得+{n}/+{n}',rose:'治疗随机一个友方随从并赋予嘲讽',
  axis:'人数劣势时对所有敌方随从造成{n}点伤害',scalesHeal:'生命劣势时治疗英雄',parity:'手牌劣势时抽牌，否则获得护盾',
  tide:'治疗所有友方随从，溢出转为护盾',prophecy:'牌库至多10张时伤害敌方英雄，否则推演1',
  lastPage:'任一英雄生命不超过10时对所有敌方随从造成{n}点伤害',hunger:'敌方随从受伤时治疗英雄',
  devour:'伤害随机一个敌方随从，消灭后抽牌',orderedShield:'所有友方随从获得护盾',rest:'最高攻击的一个敌方随从攻击−1',
  seventh:'第7回合起治疗所有友方角色'
 }
 const journey={
  ...blessingActions,
  rift:'获得{n}张不同的裂界造物（错误）',corrupt:'将手牌中的随从转为错误形态',restoreForm:'将手牌中的随从转为完整形态',snapshot:'获得随机完整形态',
  cleanse:'净化{n}',expose:'对异常或击破目标追加{n}点伤害',follow:'获得追击{n}',teamAtk:'其他友方随从攻击+{n}',
  advance:'立即行动',resurge:'击杀后获得冲锋',strip:'解除护盾和屏障',reinforce:'召唤援兵',kindle:'灼烧追加伤害',
  superHit:'超击破{n}',pierce:'获得击破{n}',shred:'削韧{n}',rush:'获得突进',execute:'处决残血随从',taunt:'获得嘲讽',
  discount:'下一张法术费用−{n}',rerun:'获得再动',duelShot:'寡敌时伤害翻倍',teamPierce:'全队获得击破{n}',rally:'当回合攻击+{n}',
  discardSelf:'己方随机弃牌',detonateOne:'引爆持续伤害',barrier:'获得屏障',counter:'获得反击',killHeal:'消灭后治疗{n}',
  crowd:'按敌人数造成群伤',lifesteal:'获得汲取',tough:'获得{n}点韧性',stealth:'获得隐匿',overheal:'溢出转护盾',blast:'获得扩散{n}',
  freezeAll:'冻结所有敌方随从',shockMinions:'所有敌方随从感电{n}',windAll:'敌方全体风化{n}',burnMinions:'所有敌方随从灼烧{n}',revive:'获得长生{n}',
  hack:'弱点植入',flowers:'白花之刻',shockAll:'全体感电{n}',shredAll:'全体削韧{n}',detonate:'引爆敌方持续伤害',redirect:'穷观阵',
  dragon:'龙力自在',healthTeam:'所有友方随从生命+{n}',eclipse:'转魄',fortune:'禳命',cleanseAll:'全体净化{n}',breakAura:'击破效率提高',
  ratio:'负面效果追击',extend:'延长持续伤害',harvest:'按持续伤害目标数治疗',ultimate:'检索终结技',fortify:'低生命强化护盾',
  killMana:'击杀恢复战技点',double:'双击',quakeShield:'护盾反震',hunt:'检索巡猎',fracture:'断骨剑',lottery:'星际乐透',
  glitch:'蹊跷代码',curio:'获得随机奇物',solar:'击杀抽牌',profit:'涨幅惊人',stripAll:'解除敌方全体护盾与屏障',thunder:'落雷{n}次',
  ancient:'古兽余威',halfLife:'压低生命',adjacent:'相邻伤害{n}',scales:'逆鳞',baseball:'星尘王牌'
 }
 const journeyAimed=new Set(['advance','dragon','ratio','resurge','cleanse','strip','shred','expose','kindle','superHit','duelShot','adjacent','baseball','halfLife','execute','quakeShield','detonateOne','overheal','fortify','killHeal','killMana','glitch'])
 const journeyUnit=new Set(['ancient','follow','blast','pierce','taunt','counter','rush','rerun','lifesteal','barrier','stealth','redirect','breakAura','double','tough','revive'])
 const actions={
  ...journey,
  ...arrival,
  rallySurvivor:'若该随从是友方且存活，使其获得 +{n} 攻击',
  iceT:'冰冻目标',shockT:'对目标施加 {n} 层感电',windT:'对目标施加 {n} 层风化',
  burnAll:'给所有敌方角色附加 {n} 层燃烧',
  draw:'抽取 {n} 张牌',damage:'对敌方英雄造成 {n} 点伤害',area:'对所有敌方随从造成 {n} 点伤害',shield:'己方英雄获得 {n} 点护盾',heal:'为己方英雄恢复 {n} 点生命',self:'己方英雄受到 {n} 点伤害',buff:'所有己方随从获得 +{n}/+{n}',burn:'给敌方英雄附加燃烧 {n}',scry:'推演 {n}',
  mana:'获得 {n} 点战技点',attackUp:'使目标获得 +{n} 攻击',healthUp:'使目标获得 +{n} 生命',strike:'对目标造成 {n} 点伤害',splash:'对目标以外的所有敌方随从造成 {n} 点伤害',sweep:'对所有敌方角色造成 {n} 点伤害',shieldT:'使目标获得 {n} 点护盾',healT:'恢复目标 {n} 点生命',buffT:'使目标获得 +{n}/+{n}',weakenT:'使目标失去 {n} 点攻击',burnT:'对目标施加 {n} 层燃烧',erodeT:'对目标施加 {n} 层侵蚀',freezeT:'禁锢目标',summon:'召唤 {n} 个召唤物',discard:'使对手随机弃掉 {n} 张牌',shieldAll:'使己方全体角色获得 {n} 点护盾',healAll:'使己方全体角色恢复 {n} 点生命',buffAll:'使己方所有随从获得 +{n}/+{n}',weakenAll:'使所有敌方随从失去 {n} 点攻击',custom:'自定义路径'
 }
 const passives={}
 for(const when of ['start','end','spell'])for(const action of ['draw','damage','shield','heal','area','buffAll']){
  const key='passive_'+when+'_'+action
  passives[key]={when,action}
  actions[key]='赋予己方英雄被动「'+triggers[when]+'：'+actions[action]+'」'
 }
 const clone=x=>JSON.parse(JSON.stringify(x))
 const keywordList=[...new Set([...Object.keys(DB.keywords),...Object.keys(DB.legacyKeywords||{})])]
 const randomModes={random:'character',randomMinion:'any',randomAlly:'allies',randomAllyMinion:'ally',randomEnemy:'foe',randomEnemyMinion:'enemy'}
 const targetList=['','foe','enemy','ally','allies','any','hurt','broken','attack','character','ownHero','enemyHero',...Object.keys(randomModes)]
 const minionOnly=['iceT','freezeT','attackUp','healthUp','buffT','weakenT','rallySurvivor']
 // Journey rows declare selection explicitly. A label such as “按持续伤害目标数治疗” does not require a click.
 const needsAim=r=>r.when==='play'&&(r.action==='custom'||Object.hasOwn(journey,r.action)?r.target==='chosen':(!r.target||r.target==='chosen')&&actions[r.action]?.includes('目标'))
 function playMode(c){
  const rows=c.effects.filter(needsAim)
  const mode=c.target||''
  if(!rows.length)return mode
  if(rows.some(r=>minionOnly.includes(r.action))){
   const limited={character:'any',allies:'ally',foe:'enemy',random:'randomMinion',randomAlly:'randomAllyMinion',randomEnemy:'randomEnemyMinion'}
   if(!mode)return 'any'
   if(rows.some(r=>r.action==='iceT'))return limited[mode]||mode
  }
  return mode||'character'
 }
 const keywords=s=>s.split(/[；;、]/).map(k=>k.trim()).filter(Boolean)
 const traitList=s=>String(s??'').split(/[；;、,，\r\n]/).map(k=>k.trim()).filter(Boolean)
 const TYPES=['随从','法术','祝福','衍生物']
 const isMinion=c=>c?.type==='随从'||c?.type==='衍生物'
 const isSpell=c=>c?.type==='法术'
 const isBlessing=c=>c?.type==='祝福'
 // Cards created before the variant and resonance split can still exist in local drafts.
 const migrateCard=card=>{
  if(!card)return card
  const c={...card}
  if(c.path==='开拓')c.path='中立'
  if(c.type==='随')c.type='随从';else if(c.type==='法')c.type='法术';else if(c.type==='战')c.type='祝福'
  if(c.kind==='衍生物'){c.type='衍生物';c.field='无'}
  if(c.type==='法术'&&c.rarity==='传说'&&c.tags==='echo'){c.type='祝福';c.field='普通'}
  const schema=DB.schema[c.id-111]
  if(schema&&schema[0]===c.key){
   if(c.type==='随从'&&schema[1]==='衍生物')c.type='衍生物'
   if(c.type==='祝福'&&schema[1]==='法术'&&c.tags==='echo'){c.type='法术';c.tags='resonance'}
  }
  delete c.kind
  if(c.type==='祝福'&&!['普通','特殊'].includes(c.field))c.field='普通'
  if(c.type!=='祝福')c.field='无'
  return c
 }
 const EXPANSIONS=['踏上旅途','模拟宇宙','匹诺康尼','差分宇宙','翁法洛斯','二相乐园']
 const EXTRA_PATHS=['繁育','神秘','纯美','均衡','不朽','终末','开拓','贪饕','秩序']
 const pathList=c=>c?.paths?.length?c.paths:(c?.path?[c.path]:[])
 const inPath=(c,path)=>!!c&&(c.path===path||(c.paths||[]).includes(path))
 const kindOf=c=>c?.type==='衍生物'?'衍生物':(c?.key?.startsWith('hsr-c-')?'角色':c?.key?.startsWith('hsr-s-')?'角色':c?.key?.startsWith('hsr-lc-')?'光锥':c?.key?.startsWith('hsr-e-')?'敌人':'命途工坊')
 const summonable=key=>(DB.tokens||[]).find(t=>t.key===key)||(DB.derivatives||[]).find(t=>t.key===key)||(DB.source||[]).find(c=>c.key===key&&kindOf(c)==='衍生物')
 const rowTargetList=[...targetList,'chosen','self','enemyHero','ownHero','randomEnemy','randomEnemyMinion','randomAlly','randomAllyMinion']
 function allowed(c){
  if(isSpell(c))return c.target==='ally'?['play','start','end','attack','damaged','death']:['play']
  const list=['play','start','end','spell']
  if(isBlessing(c))list.push('echo','damaged')
  if(isMinion(c))list.push('enter','break','clara','sword','death','attack','damaged','wounded')
  if(isMinion(c)&&c.params?.里程)list.push('crown')
  return list
 }
 const CUSTOM_UNIT_REFS=new Set(['source','self','target','myHero','enemyHero','random','randomMinion','randomEnemy','randomEnemyMinion','randomAlly','randomAllyMinion'])
 const CUSTOM_UNIT_SELECTORS=new Set(['enemyMinions','enemyCharacters','allyMinions','allyCharacters','minions','characters'])
 const CUSTOM_COUNT_SELECTORS=new Set([...CUSTOM_UNIT_SELECTORS,'ownHand','enemyHand','ownDeck','enemyDeck','ownGrave','enemyGrave'])
 const CUSTOM_STATS=new Set(['hp','max','atk','sh','burn','dot','shock','wind','crown','mana','cap'])
 const CUSTOM_NAME=/^[a-zA-Z_][a-zA-Z0-9_]{0,15}$/
 const CUSTOM_RESERVED=new Set([...CUSTOM_UNIT_REFS,'it','n'])
 function customActionNeedsTarget(action){
  return action==='rallySurvivor'||actions[action].includes('目标')
 }
 function isCustomRef(value,scope){
  return typeof value==='string'&&(CUSTOM_UNIT_REFS.has(value)||scope.units.has(value))
 }
 function customValue(v,scope,fail,depth=0){
  const bad=msg=>fail('自定义路径表达式无效：'+msg)
  if(depth>8)bad('嵌套过深')
  if(typeof v==='number'){if(!Number.isFinite(v))bad('数值不合法');return}
  if(typeof v==='boolean')return
  if(!v||typeof v!=='object'||Array.isArray(v))bad('无法识别的表达式')
  const keys=Object.keys(v)
  const one=key=>keys.length===1&&keys[0]===key
  if(Object.hasOwn(v,'stat')){
   if(keys.length!==2||!Object.hasOwn(v,'of'))bad('stat 需要 of')
   if(!CUSTOM_STATS.has(v.stat))bad('未知 stat')
   if(!isCustomRef(v.of,scope))bad('stat 的目标无效')
   return
  }
  if(one('count')){customCount(v.count,scope,fail,depth);return}
  if(one('var')){
   if(typeof v.var!=='string'||!scope.locals.has(v.var))bad('未定义的变量 '+String(v.var))
   return
  }
  if(Object.hasOwn(v,'if')){
   if(keys.length!==3||!Object.hasOwn(v,'then')||!Object.hasOwn(v,'else'))bad('if 需要 if/then/else')
   customValue(v.if,scope,fail,depth+1);customValue(v.then,scope,fail,depth+1);customValue(v.else,scope,fail,depth+1)
   return
  }
  if(one('not')){customValue(v.not,scope,fail,depth+1);return}
  for(const k of ['exists','alive']){
   if(one(k)){if(!isCustomRef(v[k],scope))bad(k+' 的目标无效');return}
  }
  for(const k of ['and','or']){
   if(one(k)){
    if(!Array.isArray(v[k])||!v[k].length||v[k].length>8)bad(k+' 需要 1–8 个表达式')
    v[k].forEach(x=>customValue(x,scope,fail,depth+1))
    return
   }
  }
  for(const k of ['add','sub','mul','div','min','max','lt','lte','gt','gte','eq','ne']){
   if(one(k)){
    if(!Array.isArray(v[k])||v[k].length!==2)bad(k+' 需要两个操作数')
    customValue(v[k][0],scope,fail,depth+1);customValue(v[k][1],scope,fail,depth+1)
    return
   }
  }
  bad('未知表达式')
 }
 function customCount(sel,scope,fail,depth){
  if(depth>8)fail('自定义路径表达式嵌套过深')
  if(typeof sel==='string'){
   if(!CUSTOM_COUNT_SELECTORS.has(sel))fail('自定义路径未知计数范围 '+sel)
   return
  }
  if(!sel||typeof sel!=='object'||Array.isArray(sel))fail('自定义路径 count 参数无效')
  const keys=Object.keys(sel)
  if(keys.length<1||keys.length>2||!Object.hasOwn(sel,'from')||keys.some(k=>!['from','where'].includes(k)))fail('自定义路径 count 对象需要 from/where')
  if(!CUSTOM_UNIT_SELECTORS.has(sel.from))fail('自定义路径 count where 只能用于单位范围')
  if(sel.where!==undefined){
   const next={locals:scope.locals,units:new Set(scope.units)}
   next.units.add('it')
   customValue(sel.where,next,fail,depth+1)
  }
 }
 function customOp(op,scope,fail,state,depth){
  if(state.ops++>60)fail('自定义路径指令超过 60 条')
  if(depth>4)fail('自定义路径嵌套过深')
  if(!op||typeof op!=='object'||Array.isArray(op)||typeof op.do!=='string')fail('自定义路径指令格式无效')
  const keys=Object.keys(op),allow=(...ks)=>{for(const k of keys)if(!ks.includes(k))fail('自定义路径指令含未知字段 '+k)}
  if(op.do==='nop'){allow('do');return}
  if(op.do==='if'){
   allow('do','cond','then','else')
   if(!Object.hasOwn(op,'cond')||!Object.hasOwn(op,'then'))fail('自定义路径 if 缺少 cond 或 then')
   customValue(op.cond,scope,fail)
   if(!Array.isArray(op.then))fail('自定义路径 if.then 必须是数组')
   op.then.forEach(x=>customOp(x,scope,fail,state,depth+1))
   if(op.else!==undefined){
    if(!Array.isArray(op.else))fail('自定义路径 if.else 必须是数组')
    op.else.forEach(x=>customOp(x,scope,fail,state,depth+1))
   }
   return
  }
  if(op.do==='forEach'){
   allow('do','from','as','where','body')
   if(!CUSTOM_UNIT_SELECTORS.has(op.from))fail('自定义路径 forEach.from 必须是单位范围')
   if(op.as!==undefined&&scope.locals.has(op.as))fail('自定义路径 forEach.as 不能与数字变量重名')
   const units=new Set(scope.units);units.add('it')
   if(op.as!==undefined){
    if(typeof op.as!=='string'||!CUSTOM_NAME.test(op.as)||CUSTOM_RESERVED.has(op.as))fail('自定义路径 forEach.as 变量名无效')
    units.add(op.as)
   }
   const next={locals:scope.locals,units}
   if(op.where!==undefined)customValue(op.where,next,fail)
   if(!Array.isArray(op.body))fail('自定义路径 forEach.body 必须是数组')
   op.body.forEach(x=>customOp(x,next,fail,state,depth+1))
   return
  }
  if(op.do==='repeat'){
   allow('do','n','body')
   if(!Object.hasOwn(op,'n'))fail('自定义路径 repeat 缺少 n')
   customValue(op.n,scope,fail)
   if(!Array.isArray(op.body))fail('自定义路径 repeat.body 必须是数组')
   op.body.forEach(x=>customOp(x,scope,fail,state,depth+1))
   return
  }
  if(op.do==='let'||op.do==='add'){
   allow('do','name','value')
   if(!Object.hasOwn(op,'name')||!Object.hasOwn(op,'value'))fail('自定义路径 '+op.do+' 缺少 name 或 value')
   if(typeof op.name!=='string'||!CUSTOM_NAME.test(op.name)||CUSTOM_RESERVED.has(op.name))fail('自定义路径变量名无效')
   if(scope.units.has(op.name))fail('自定义路径变量名不能与循环变量重名')
   customValue(op.value,scope,fail)
   scope.locals.add(op.name)
   return
  }
  if(op.do==='delay'){
   allow('do','at','body')
   if(!['end','nextStart'].includes(op.at))fail('自定义路径 delay.at 只能是 end 或 nextStart')
   if(!Array.isArray(op.body))fail('自定义路径 delay.body 必须是数组')
   op.body.forEach(x=>customOp(x,scope,fail,state,depth+1))
   return
  }
  if(op.do==='destroy'){
   allow('do','to')
   if(!isCustomRef(op.to,scope))fail('自定义路径 destroy 需要有效的 to 目标')
   return
  }
  if(op.do==='custom'||Object.hasOwn(journey,op.do)||Object.hasOwn(arrival,op.do)||!Object.hasOwn(actions,op.do))fail('自定义路径包含不可用的动作 '+op.do)
  allow('do','n','to','token')
  if(customActionNeedsTarget(op.do)&&!isCustomRef(op.to,scope))fail('自定义路径动作 '+op.do+' 需要有效的 to 目标')
  if(String(actions[op.do]).includes('{n}')&&op.n!==undefined)customValue(op.n,scope,fail)
  if(op.do==='summon'&&(typeof op.token!=='string'||!op.token||!summonable(op.token)))fail('自定义路径 summon 需要有效的召唤物 token')
 }
 function checkCustomRow(row,fail){
  if(typeof row.label!=='string'||!row.label.trim()||row.label.length>120||/[<>&"'\n\r{}]/.test(row.label))fail('自定义路径需要 1–120 字的有效效果描述')
  if(!Array.isArray(row.custom)||!row.custom.length)fail('自定义路径需要至少一条指令')
  const scope={locals:new Set(['n']),units:new Set()},state={ops:0}
  row.custom.forEach(op=>customOp(op,scope,fail,state,0))
  return row
 }
 function validateCustomRow(row){
  return checkCustomRow(row,msg=>{throw Error('自定义路径 · '+msg)})
 }
 function customProgramUsesTarget(program){
  if(typeof program==='string')return program==='target'
  if(!program||typeof program!=='object')return false
  return Array.isArray(program)?program.some(customProgramUsesTarget):Object.values(program).some(customProgramUsesTarget)
 }
 const limit=key=>['里程','生命','攻击','加冕攻击'].includes(key)?30:key==='推演'?5:10
 const min=key=>['里程','冷却','次数','推演','连携'].includes(key)?1:0
 function skills(c){
  if(Array.isArray(c?.skills))return c.skills
  return [...(c.lore||'').matchAll(/【([^】\n]{1,16})】([^：\n【]{1,60})：([\s\S]*?)(?=；?【[^】\n]{1,16}】[^：\n【]{1,60}：|$)/g)].map(([,kind,name,body])=>({kind,name,body}))
 }
 function createCard(list,hero,skill){
  const id=1+Math.max(10000,...list.map(c=>c.id))
  const source=skill?.body||''
  const baseType=skill?'法术':(hero?.type||'随从')
  const card={id,key:'custom-'+id,name:skill?.name||hero?.name||'新卡牌',version:hero?.version||'1.0',
   type:baseType,path:hero?.path||'毁灭',rarity:skill?((hero?.key?.startsWith('hsr-c-')&&hero?.rarity==='传说')?'史诗':(hero?.rarity||'普通')):(hero?.rarity||'普通'),cost:skill?2:3,
   atk:baseType==='法术'||baseType==='祝福'?0:3,hp:baseType==='法术'||baseType==='祝福'?0:3,group:hero?.group||'自制',set:'自制卡牌',source:'命途工坊',expansion:hero?.expansion||'踏上旅途',
   tags:hero?[hero.name,skill?.kind].filter(Boolean).join('、'):'',lore:skill?'【'+skill.kind+'】'+skill.name+'：'+source:hero?.lore||'',
   kw:'',traits:'',text:'',extra:0,boost:'',field:baseType==='祝福'?'普通':'无',uses:0,params:{},native:false,target:'',effects:[{when:'play',action:'draw',n:1}]}
  if(hero){
   card.sourceKey=hero.key
   if(skill){card.sourceSkill=skill.name;card.skills=[clone(skill)]}else if(Array.isArray(hero.skills))card.skills=clone(hero.skills)
  }
  if(hero&&!skill&&hero.effects?.length){
   for(const k of ['type','cost','atk','hp','kw','target','effects','params','field'])card[k]=clone(hero[k]??'')
  }else if(hero&&!skill){
   if(hero.type==='随从'||hero.type==='衍生物'){card.atk=hero.atk||1;card.hp=hero.hp||1;card.cost=Math.max(1,Math.ceil((card.atk+card.hp-1)/2))}
   else{if(hero.manualText){card.text=hero.text;card.manualText=true;card.effects=[]};if(hero.cost!=null)card.cost=hero.cost}
   card.kw=hero.kw||''
  }else if(skill){
   const act=/护盾/.test(source)?'shieldT':/治疗|恢复.{0,12}生命|回复.{0,12}生命/.test(source)?'healT':/造成.{0,80}伤害/.test(source)?(/敌方全体|所有敌方/.test(source)?'area':'strike'):'draw'
   card.target=act==='strike'?'foe':['shieldT','healT'].includes(act)?'allies':''
   card.effects=[{when:'play',action:act,n:act==='draw'?1:act==='area'?2:3,...(card.target?{target:'chosen'}:{})}]
  }
  card.text=render(card).text
  return card
 }
 const aeonActions={
  annihilate:'摧毁所有其他随从和双方祝福',
  halve:'摧毁双方各自牌库顶一半的牌（向下取整）',
  sweep:'对所有敌人造成 {n} 点伤害',
  portal:'开启不可摧毁的特殊场地效果，每个己方回合结束时随机召唤一个非星神反物质军团随从',
  blood:'己方英雄受到 {n} 点伤害，抽 {n} 张牌',
  strike:'对一个敌方随从造成 {n} 点伤害',
  quake:'对所有其他随从造成 {n} 点伤害',
  damage:'对敌方英雄造成 {n} 点伤害',
  draw:'抽 {n} 张牌',heal:'为己方英雄恢复 {n} 点生命',area:'对所有敌方随从造成 {n} 点伤害'
 }
 const aeonText=s=>aeonActions[s.action].replaceAll('{n}',s.n)
 function validateCard(c,base){
  const fail=s=>{throw Error('第 '+(c?.id||'?')+' 张牌 · '+s)}
  const int=(n,a,b,label)=>{if(!Number.isInteger(n)||n<a||n>b)fail(label+' 应为 '+a+' 至 '+b+' 的整数')}
  if(!c||!Number.isInteger(c.id)||!TYPES.includes(c.type)||typeof c.native!=='boolean')fail('卡牌格式不正确')
  for(const k of ['name','key','path','type','kw','traits','text','boost','set','rarity','field','source','group','tags','expansion']){
   const v=c[k]
   if(v==null&&['source','group','tags','traits','expansion'].includes(k))continue
   if(typeof v!=='string'||v.length>600||/[<>&"']/.test(v))fail(k+' 内容无效')
  }
  for(const k of ['lore','version','element','weak','rank','designText']){
   const v=c[k]
   if(v==null)continue
   if(typeof v!=='string'||v.length>2000||/[<>&"']/.test(v))fail(k+' 内容无效')
  }
  if(c.traits){
   const list=traitList(c.traits)
   if(list.length>16)fail('特性不能超过 16 个')
   if(list.some(t=>t.length>24))fail('单个特性不能超过 24 字')
  }
  if(c.expansion!=null&&!EXPANSIONS.includes(c.expansion))fail('扩展归属不合法')
  if(![...Object.keys(DB.powers),'中立'].includes(c.path))fail('命途不合法')
  if(c.paths!=null){
   if(!Array.isArray(c.paths)||c.paths.length<1||c.paths.length>2)fail('副命途格式无效')
   if(c.paths[0]!==c.path)fail('副命途必须包含主命途')
   if(c.path==='中立')fail('中立牌不能设置副命途')
   const allowedPaths=[...Object.keys(DB.powers),...EXTRA_PATHS]
   if(c.paths.some(p=>typeof p!=='string'||!allowedPaths.includes(p)))fail('副命途不合法')
   if(new Set(c.paths).size!==c.paths.length)fail('副命途不能重复')
  }
  if(c.aeonSkills!==undefined){
   const list=c.aeonSkills
   if(c.type!=='随从'||!Array.isArray(list)||list.length!==4)fail('星神随从需要四个技能')
   for(const skill of list){
    if(typeof skill?.name!=='string'||!skill.name.trim()||skill.name.length>16||/[<>&"']/.test(skill.name))fail('请填写有效的星神技能名')
    if(!Object.hasOwn(aeonActions,skill.action))fail('星神技能效果无效')
    int(skill.n,1,10,'技能数值')
   }
   if(new Set(list.map(s=>s.name.trim())).size!==4)fail('星神技能名不能重复')
  }
  if(c.deleted!=null&&typeof c.deleted!=='boolean')fail('删除标记不合法')
  if(c.manualText!=null&&typeof c.manualText!=='boolean')fail('描述锁定标记不合法')
  if(c.sourceKey!=null&&(typeof c.sourceKey!=='string'||!/^[a-zA-Z0-9_.-]{1,100}$/.test(c.sourceKey)))fail('来源标识不合法')
  if(c.sourceSkill!=null&&(typeof c.sourceSkill!=='string'||c.sourceSkill.length>100))fail('来源技能无效')
  if(c.related!=null){
   if(!Array.isArray(c.related)||c.related.length>24)fail('关联卡牌格式无效')
   const related=new Set()
   for(const key of c.related){
    if(typeof key!=='string'||!/^[a-zA-Z0-9_.-]{1,100}$/.test(key)||key===c.key)fail('关联卡牌无效')
    if(related.has(key))fail('关联卡牌不能重复')
    related.add(key)
   }
  }
  if(!c.name.trim()||c.name.length>60)fail('请填写卡牌名称（不超过60字）')
  if(c.id>=10001){
   if(c.id>99999||c.key!=='custom-'+c.id||c.native||!TYPES.includes(c.type))fail('自制牌编号或类型不合法')
   if(!c.version?.trim()||c.version.length>24)fail('请填写版本')
   if(!['普通','稀有','史诗','传说'].includes(c.rarity))fail('稀有度不合法')
  }
  if(base&&['id','key','type'].some(k=>c[k]!==base[k]))fail('卡牌身份与版本不匹配')
  if(!c.params||Array.isArray(c.params)||typeof c.params!=='object')fail('缺少参数')
  if(base&&Object.keys(base.params).sort().join()!==Object.keys(c.params).sort().join())fail('参数名不匹配')
  int(c.cost,0,10,'费用')
  int(c.extra,0,10-c.cost,'爆能消耗')
  if(c.extra&&![55,59].includes(c.id)&&!c.effects?.some(r=>r.action==='dragon'))fail('这张牌没有原生爆能')
  int(c.atk,0,isMinion(c)?30:0,'攻击')
  int(c.hp,isMinion(c)?1:0,isMinion(c)?30:0,'生命')
  if(isBlessing(c)&&!['普通','特殊'].includes(c.field))fail('请选择祝福或特殊场地效果')
  if(isBlessing(c)&&c.rarity!=='传说')fail('祝福暂只使用传说稀有度')
  if(c.target!=null&&!targetList.includes(c.target))fail('目标类型无效')
  if(['energy','equipAtk','equipHp'].some(k=>Object.hasOwn(c,k)))fail('请先转换旧版牌库格式')
  for(const [k,v] of Object.entries(c.params)){
   if(!/^[\u4e00-\u9fff]+$/.test(k))fail('参数名无效')
   int(v,min(k),limit(k),k)
  }
  for(const [,key] of (c.text+c.boost).matchAll(/\{([^{}]+)\}/g))if(!Object.hasOwn(c.params,key))fail('没有参数 '+key)
  if(!Array.isArray(c.effects)||c.effects.length>6)fail('最多添加 6 条效果')
  for(const row of c.effects){
   if(!row||!allowed(c).includes(row.when)||!Object.hasOwn(actions,row.action))fail('无法使用该触发时机或动作')
   if(row.action==='custom')checkCustomRow(row,fail)
   if(Object.hasOwn(blessingActions,row.action)&&!isBlessing(c))fail('此效果需要祝福')
   if(['rose','devour'].includes(row.action)&&!row.target)fail('祝福缺少目标')
   const hasUnit=isMinion(c)||isSpell(c)&&c.target==='ally'&&row.when!=='play'
   if(journeyAimed.has(row.action)&&!row.target)fail('旅途效果缺少作用目标')
   if(journeyUnit.has(row.action)&&!row.target&&!hasUnit)fail('该能力需要随从或明确的作用目标')
   if(['eclipse','resurge','quakeShield'].includes(row.action)&&!hasUnit)fail('此效果需要来源随从')
   if(row.action==='dragon'&&c.extra>3)fail('龙力自在最多强化3点')
   if(Object.hasOwn(arrival,row.action)){
    if((row.when!=='play'&&!(row.action==='quake'&&row.when==='death'))||!isMinion(c))fail('此效果只能用于随从登场')
    if(['betray','swallow'].includes(row.action)&&(c.target!=='enemy'||row.target!=='chosen'))fail('这个登场效果需要指定一个敌方随从')
   }
   if(row.action==='rallySurvivor'&&(row.when!=='play'||!['ally','any'].includes(c.target)))fail('此动作须在登场选择任一随从或友方随从')
   int(row.n,1,row.action==='scry'?5:10,'效果数值')
   if(row.target!=null&&!rowTargetList.includes(row.target))fail('效果目标无效')
   if(row.token!=null&&(typeof row.token!=='string'||!row.token||/[<>&"'\s]/.test(row.token)))fail('召唤物标识无效')
   if(row.action==='reinforce'&&!DB.schema.some(([key,type])=>key===row.token&&type==='随从'))fail('援兵无效')
   if(row.action==='summon'&&!summonable(row.token))fail('找不到召唤物')
  }
  if(c.effects.some(r=>r.action==='iceT'&&(['ownHero','enemyHero'].includes(r.target)||needsAim(r)&&['ownHero','enemyHero'].includes(c.target))))fail('冰冻只能选择随从')
  if(!c.native&&!c.effects.length&&!c.aeonSkills&&!c.manualText)fail('替换原效果时请先添加一条效果')
  if(c.kw&&keywords(c.kw).some(k=>!Object.hasOwn(DB.keywords,k)&&!Object.hasOwn(DB.legacyKeywords||{},k)))fail('未知关键词，请用分号分隔')
  return c
 }
 function validate(list,base){
  if(!Array.isArray(list)||!list.length)throw Error('需要至少一张卡牌')
  if(list.length<DB.schema.length||base?.some((c,i)=>list[i]?.id!==c.id))throw Error('已有卡牌编号与顺序必须保留')
  const seen=new Set(),prior=DB.derivatives
  DB.derivatives=list.filter(c=>c&&kindOf(c)==='衍生物')
  try{
   list.forEach((c,i)=>{
    if(!c||!Number.isInteger(c.id)||c.id<1||seen.has(c.id))throw Error('卡牌编号重复或不合法')
    seen.add(c.id)
    validateCard(c,base?base.find(b=>b?.id===c.id):undefined)
    const schema=DB.schema?.[i]
    if(!schema&&c.id<10001||schema&&c.id!==111+i)throw Error('卡牌编号与牌库不匹配')
    if(schema&&(schema[0]!==c.key||schema[1]!==c.type||schema[2]!==Object.keys(c.params).sort().join()))throw Error('卡牌结构与引擎不匹配 · '+c.id)
   })
   return list
  }finally{DB.derivatives=prior}
 }
 const targets={character:'任一角色',random:'一个随机角色',randomMinion:'一个随机随从',randomAlly:'一个随机友方角色',randomAllyMinion:'一个随机友方随从',randomEnemy:'一个随机敌方角色',randomEnemyMinion:'一个随机敌方随从',ownHero:'己方英雄',enemyHero:'敌方英雄',ally:'一个友方随从',enemy:'一个敌方随从',any:'一个随从',foe:'一个敌方角色',allies:'一个友方角色'}
 const compact=s=>s.replace(/(\d) (?=[点张个层])/g,'$1').replace(/([\u4e00-\u9fff]) (?=\d)/g,'$1')
 // Only compile known card templates. Do not execute user-supplied code.
 function parseEffects(card,input){
  const playWord=isSpell(card)?'施放':'登场'
  const lines=input.trim().split(/\n|。/).map(x=>x.replace(/\s+/g,'')).filter(Boolean)
  if(!lines.length||lines.length>6)throw Error('请输入 1 至 6 条效果，每行一条。')
  let target=''
  const effects=lines.map((line,i)=>{
   const fail=msg=>{throw Error('第 '+(i+1)+' 条 · '+msg)}
   const parts=line.match(/^([^:：]+)[:：](.+)$/)
   if(!parts)fail('请写明触发时机，例如「'+playWord+'：抽取1张牌。」')
   const [,label,desc]=parts
   const when=label==='登场'&&isMinion(card)||label==='施放'&&isSpell(card)?'play':Object.keys(triggers).find(k=>triggers[k]===label)
   if(!allowed({...card,target:''}).includes(when))fail('这张牌不支持该触发时机')
   const status=desc.match(/^对(.+?)施加(\d+)层(感电|风化)$/)||desc.match(/^冰冻(.+)$/)
   if(status){
    const who=status[1],action=status[3]?status[3]==='感电'?'shockT':'windT':'iceT'
    const chosen=who==='目标'?card.target:Object.keys(targets).find(k=>targets[k]===who||targets[k].replace(/^一个/,'')===who)
    if(when!=='play'||chosen===undefined||target&&chosen!==target)fail('请使用同一'+playWord+'目标或改用动作编辑器')
    target=chosen||''
    return {when,action,n:Number(status[2]||1),target:'chosen'}
   }
   const hit=desc.match(/^(?:对(.+?))?造成(\d+)点伤害$/)
   if(hit){
    const n=Number(hit[2]),who=hit[1]
    const simple={'敌方英雄':'damage','所有敌方随从':'area','所有敌方角色':'sweep'}
    if(Object.hasOwn(simple,who))return {when,action:simple[who],n}
    const chosen=(!who||who==='目标')?card.target:Object.keys(targets).find(k=>targets[k]===who||targets[k].replace(/^一个/,'')===who)
    if(chosen===undefined||chosen&&!targets[chosen])fail('未识别的伤害目标')
    if(when!=='play'||target&&target!==chosen)fail('只有'+playWord+'能选择目标，各条效果须共用同一目标')
    target=chosen
    return {when,action:'strike',n,target:'chosen'}
   }
   for(const action of ['draw','self','heal','shield','mana','scry','burn','burnAll','discard','healAll','shieldAll','weakenAll','buffAll']){
    const num=desc.match(/\d+/)
    if(num&&actions[action].replace(/\s+/g,'').replaceAll('{n}',num[0])===desc.replace(/^抽(\d)/,'抽取$1'))return {when,action,n:Number(num[0])}
   }
   fail('未识别「'+desc+'」，请改用下方动作编辑器')
  })
  const next={...card,target,effects,manualText:false,extra:0}
  validateCard(next,card)
  next.text=render(next).text
  return next
 }
 // Install structured effects returned by an external parser (for example the AI parse API).
 function applyEffects(card,result){
  if(!result||!Array.isArray(result.effects))throw Error('缺少效果动作，无法应用到卡牌。')
  const target=result.target==null?card.target||'':result.target
  const effects=result.effects.map(row=>({...row}))
  const next={...card,target,effects,manualText:false,extra:0}
  validateCard(next,card)
  next.text=render(next).text
  return next
 }
 function render(c){
  if(c.manualText)return {...c,text:c.text,uses:c.native?(c.params.次数||0):0,extra:c.extra,boost:c.boost}
  const fmt=t=>t.replace(/\{([^{}]+)\}/g,(_,key)=>c.params[key]??'?')
  const extra=[]
  let previous
  for(const row of c.effects){
   const custom=row.action==='custom'
   let desc=custom?(row.label||'自定义效果'):actions[row.action].replaceAll('{n}',row.n)
   if(row.action==='summon'){const target=summonable(row.token);if(target)desc='召唤'+row.n+'个「'+target.name+'」'}
   if(custom){
    const own=row.when==='play'?(isSpell(c)?'施放':'登场'):triggers[row.when]
    for(const prefix of [own,triggers[row.when],'登场','施放']){
     if(prefix&&(desc.startsWith(prefix+'：')||desc.startsWith(prefix+':'))){desc=desc.slice(prefix.length+1);break}
    }
   }
   const name=custom?null:{self:'自身',ownHero:'己方英雄',enemyHero:'敌方英雄',random:'一个随机角色',randomMinion:'一个随机随从',randomEnemy:'一个随机敌方角色',randomEnemyMinion:'一个随机敌方随从',randomAlly:'一个随机友方角色',randomAllyMinion:'一个随机友方随从',attack:'攻击目标'}[row.target]
   if(name)desc=desc.replace('目标',name)
   else if(!custom&&needsAim(row)&&targets[playMode(c)])desc=desc.replace('目标',targets[playMode(c)])
   if(isSpell(c)){
    const statPair=previous?.action==='attackUp'&&row.action==='healthUp'&&row.when==='play'&&previous.when==='play'&&row.target===previous.target&&c.target==='ally'
    if(statPair)extra[extra.length-1]='施放：使一个友方随从获得 +'+previous.n+'/+'+row.n+'。'
    else if(row.when==='play'){
     extra.push('施放：'+desc.replace('目标',targets[c.target]||'目标')+'。')
    }
    else extra.push('施放：赋予该随从「'+triggers[row.when]+'：'+(custom?desc:desc.replace('目标','自身'))+'」。')
   }else if(previous?.when===row.when){
    extra[extra.length-1]=extra.at(-1).slice(0,-1)+'，然后'+desc+'。'
   }else{
    extra.push((row.when==='play'&&isMinion(c)?'登场':triggers[row.when])+'：'+desc+'。')
   }
   previous=row
  }
  if(c.params?.里程&&c.effects.some(r=>r.when==='crown'))extra.unshift('加冕条件：每累计对敌方造成 '+c.params.里程+' 点伤害，加冕一次。')
  const kw=c.native?c.kw:keywords(c.kw).filter(k=>keywordList.includes(k)).join('；')
  return {...c,kw,text:[c.native?fmt(c.text):kw,isBlessing(c)&&c.field==="特殊"?"特殊场地效果：不可摧毁，每方限一个，不占场地。":"",c.aeonSkills?"星神：每回合可用两项技能，四项各用一次，从下个己方回合起可攻击。":"",...extra.map(compact)].filter(Boolean).join('\n'),uses:c.native?(c.params.次数||0):0,extra:c.native?c.extra:0,boost:c.native?fmt(c.boost):''}
 }
 function install(list){
  if(Array.isArray(list))list=list.map(migrateCard)
  const prior=DB.derivatives
  DB.derivatives=list.filter(c=>c&&kindOf(c)==='衍生物')
  try{validate(list)}catch(e){DB.derivatives=prior;throw e}
  DB.source=clone(list)
  DB.cards=[]
  for(const c of list)DB.cards[c.id]=render(c)
 }
 globalThis.Forge={journey,expansions:EXPANSIONS,extraPaths:EXTRA_PATHS,types:TYPES,isMinion,isSpell,isBlessing,passives,aeonActions,aeonText,randomModes,playMode,keywords,traits:traitList,kind:kindOf,paths:pathList,inPath,migrateCard,skills,createCard,parseEffects,applyEffects,clone,actions,arrival,triggers,allowed,limit,min,validate,validateCard,validateCustomRow,customProgramUsesTarget,install,render,targetLabels:targets,targetList,rowTargetList,needsAim,minionOnly,rawURL,editURL:address+'/edit/main/cards.json'}
})();
