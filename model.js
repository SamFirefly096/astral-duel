'use strict';
(() => {
 const address='https://github.com/SamFirefly096/astral-duel'
 const rawURL='https://raw.githubusercontent.com/SamFirefly096/astral-duel/main/cards.json'
 const triggers={play:'打出时',ult:'终结技',death:'谢幕时',start:'己方回合开始',end:'己方回合结束',spell:'己方施法后',attack:'攻击后',damaged:'受到攻击后',crown:'每次加冕'}
 const actions={
  draw:'抽取 {n} 张牌',damage:'对敌方英雄造成 {n} 点伤害',area:'对所有敌方随从造成 {n} 点伤害',shield:'己方英雄获得 {n} 点护盾',heal:'为己方英雄恢复 {n} 点生命',self:'己方英雄受到 {n} 点伤害',buff:'己方随从获得 +{n}/+{n}',burn:'给敌方英雄附加燃烧 {n}',scry:'推演 {n}',
  mana:'获得 {n} 点战技点',energy:'获得 {n} 点能量',strike:'对目标造成 {n} 点伤害',splash:'对目标以外的敌方随从造成 {n} 点伤害',sweep:'对所有敌方角色造成 {n} 点伤害',shieldT:'使目标获得 {n} 点护盾',healT:'恢复目标 {n} 点生命',buffT:'使目标获得 +{n}/+{n}',weakenT:'使目标失去 {n} 点攻击',burnT:'对目标施加 {n} 层燃烧',erodeT:'对目标施加 {n} 层侵蚀',freezeT:'禁锢目标',summon:'召唤 {n} 个召唤物',discard:'使对手随机弃掉 {n} 张牌',shieldAll:'使己方全体角色获得 {n} 点护盾',healAll:'使己方全体角色恢复 {n} 点生命',buffAll:'使己方所有随从获得 +{n}/+{n}',weakenAll:'使所有敌方随从失去 {n} 点攻击'
 }
 const clone=x=>JSON.parse(JSON.stringify(x))
 const keywordList=['嘲讽','突进','冲锋','屏障','隐匿','汲取','致命','反击','锁敌','燃魂','猎杀','虫群']
 const targetList=['','foe','enemy','ally','allies','any','hurt','broken','attack']
 const rowTargetList=[...targetList,'chosen','self','enemyHero','ownHero','randomEnemy','randomEnemyMinion','randomAlly','randomAllyMinion']
 function allowed(c){
  const list=['play','start','end']
  if(c.type!=='法')list.push('spell')
  if(c.type==='随'||c.type==='装')list.push('death')
  if(c.type==='随'||c.type==='装')list.push('attack','damaged')
  if(c.type==='随')list.push('ult')
  if(c.native&&[50,53].includes(c.id))list.push('crown')
  return list
 }
 const limit=key=>['里程','生命','攻击','加冕攻击'].includes(key)?30:key==='推演'?5:10
 const min=key=>['里程','冷却','次数','推演','连携'].includes(key)?1:0
 function validateCard(c,base){
  const fail=s=>{throw Error('第 '+(c?.id||'?')+' 张牌 · '+s)}
  const int=(n,a,b,label)=>{if(!Number.isInteger(n)||n<a||n>b)fail(label+' 应为 '+a+' 至 '+b+' 的整数')}
  if(!c||!Number.isInteger(c.id)||!['随','法','战','装'].includes(c.type)||typeof c.native!=='boolean')fail('卡牌格式不正确')
  for(const k of ['name','key','path','type','kw','text','boost','set','rarity','field','source','group','tags']){
   const v=c[k]
   if(v==null&&['source','group','tags'].includes(k))continue
   if(typeof v!=='string'||v.length>600||/[<>&"']/.test(v))fail(k+' 内容无效')
  }
  for(const k of ['lore','version','element','weak','rank']){
   const v=c[k]
   if(v==null)continue
   if(typeof v!=='string'||v.length>2000||/[<>&"']/.test(v))fail(k+' 内容无效')
  }
  if(base&&['id','key','type','path','name','rarity'].some(k=>c[k]!==base[k]))fail('卡牌身份与版本不匹配')
  if(!c.params||Array.isArray(c.params)||typeof c.params!=='object')fail('缺少参数')
  if(base&&Object.keys(base.params).sort().join()!==Object.keys(c.params).sort().join())fail('参数名不匹配')
  int(c.cost,0,10,'费用')
  int(c.extra,0,10-c.cost,'爆能消耗')
  if(c.extra&&![55,59].includes(c.id))fail('这张牌没有原生爆能')
  int(c.atk,0,c.type==='随'?30:0,'攻击')
  int(c.hp,c.type==='随'?1:0,c.type==='随'?30:0,'生命')
  if(c.target!=null&&!targetList.includes(c.target))fail('目标类型无效')
  if(c.energy!=null)int(c.energy,0,10,'终结技能量')
  if(c.equipAtk!=null)int(c.equipAtk,0,10,'装备攻击')
  if(c.equipHp!=null)int(c.equipHp,0,10,'装备生命')
  for(const [k,v] of Object.entries(c.params)){
   if(!/^[\u4e00-\u9fff]+$/.test(k))fail('参数名无效')
   int(v,min(k),limit(k),k)
  }
  for(const [,key] of (c.text+c.boost).matchAll(/\{([^{}]+)\}/g))if(!Object.hasOwn(c.params,key))fail('没有参数 '+key)
  if(!Array.isArray(c.effects)||c.effects.length>6)fail('最多添加 6 条效果')
  for(const row of c.effects){
   if(!row||!allowed(c).includes(row.when)||!Object.hasOwn(actions,row.action))fail('无法使用该触发时机或动作')
   int(row.n,1,row.action==='scry'?5:10,'效果数值')
   if(row.target!=null&&!rowTargetList.includes(row.target))fail('效果目标无效')
   if(row.token!=null&&(typeof row.token!=='string'||!row.token||/[<>&"'\s]/.test(row.token)))fail('召唤物标识无效')
  }
  if(!c.native&&!c.effects.length&&!(c.equipAtk>0)&&!(c.equipHp>0))fail('替换原效果时请先添加一条效果')
  if(c.kw&&c.kw.split('、').some(k=>!Object.hasOwn(DB.keywords,k)))fail('未知关键词，请用顿号分隔')
  return c
 }
 function validate(list,base){
  if(!Array.isArray(list)||!list.length)throw Error('需要至少一张卡牌')
  const seen=new Set()
  list.forEach((c,i)=>{
   if(!c||!Number.isInteger(c.id)||c.id<1||seen.has(c.id))throw Error('卡牌编号重复或不合法')
   seen.add(c.id)
   validateCard(c,base?base.find(b=>b?.id===c.id):undefined)
   const schema=DB.schema?.[i]
   if(schema&&(schema[0]!==c.key||schema[1]!==c.type||schema[2]!==Object.keys(c.params).sort().join()))throw Error('卡牌结构与引擎不匹配 · '+c.id)
  })
  return list
 }
 function render(c){
  const fmt=t=>t.replace(/\{([^{}]+)\}/g,(_,key)=>c.params[key]??'?')
  const extra=c.effects.map(row=>{
   const label=row.when==='ult'&&c.energy?'终结技（'+c.energy+' 能量）':triggers[row.when]
   return label+'：'+actions[row.action].replace('{n}',row.n)+'。'
  })
  if(c.equipAtk||c.equipHp)extra.unshift('装备随从获得 +'+(c.equipAtk||0)+' 攻击 / +'+(c.equipHp||0)+' 生命。')
  const kw=c.native?c.kw:c.kw.split('、').filter(k=>keywordList.includes(k)).join('、')
  return {...c,kw,text:[c.native?fmt(c.text):kw,...extra].filter(Boolean).join('\n'),uses:c.native?(c.params.次数||0):0,extra:c.native?c.extra:0,boost:c.native?fmt(c.boost):''}
 }
 function install(list){
  validate(list)
  DB.source=clone(list)
  DB.cards=[]
  for(const c of list)DB.cards[c.id]=render(c)
 }
 globalThis.Forge={clone,actions,triggers,allowed,limit,min,validate,validateCard,install,render,rawURL,editURL:address+'/edit/main/cards.json'}
})();
