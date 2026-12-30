'use strict';
(() => {
 const address='https://github.com/SamFirefly096/astral-duel'
 const rawURL='https://raw.githubusercontent.com/SamFirefly096/astral-duel/main/cards.json'
 const triggers={play:'打出时',death:'谢幕时',start:'己方回合开始',end:'己方回合结束',spell:'己方施法后',crown:'每次加冕'}
 const actions={draw:'抽取 {n} 张牌',damage:'对敌方英雄造成 {n} 点伤害',area:'对所有敌方随从造成 {n} 点伤害',shield:'己方英雄获得 {n} 点护盾',heal:'为己方英雄恢复 {n} 点生命',self:'己方英雄受到 {n} 点伤害',buff:'己方随从获得 +{n}/+{n}',burn:'给敌方英雄附加燃烧 {n}',scry:'推演 {n}'}
 const clone=x=>JSON.parse(JSON.stringify(x))
 function allowed(c){
  const list=['play']
  if(c.type!=='法')list.push('start','end','spell')
  if(c.type==='随'||c.type==='装')list.push('death')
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
  if(base&&['id','key','type','path','name','rarity'].some(k=>c[k]!==base[k]))fail('卡牌身份与版本不匹配')
  if(!c.params||Array.isArray(c.params)||typeof c.params!=='object')fail('缺少参数')
  if(base&&Object.keys(base.params).sort().join()!==Object.keys(c.params).sort().join())fail('参数名不匹配')
  int(c.cost,0,10,'费用')
  int(c.extra,0,10-c.cost,'爆能消耗')
  if(c.extra&&![55,59].includes(c.id))fail('这张牌没有原生爆能')
  int(c.atk,0,c.type==='随'?30:0,'攻击')
  int(c.hp,c.type==='随'?1:0,c.type==='随'?30:0,'生命')
  for(const [k,v] of Object.entries(c.params)){
   if(!/^[\u4e00-\u9fff]+$/.test(k))fail('参数名无效')
   int(v,min(k),limit(k),k)
  }
  for(const [,key] of (c.text+c.boost).matchAll(/\{([^{}]+)\}/g))if(!Object.hasOwn(c.params,key))fail('没有参数 '+key)
  if(!Array.isArray(c.effects)||c.effects.length>6)fail('最多添加 6 条效果')
  for(const row of c.effects){
   if(!row||!allowed(c).includes(row.when)||!Object.hasOwn(actions,row.action))fail('无法使用该触发时机或动作')
   int(row.n,1,row.action==='scry'?5:10,'效果数值')
  }
  if(!c.native&&!c.effects.length)fail('替换原效果时请先添加一条效果')
  if(c.kw&&c.kw.split('、').some(k=>!Object.hasOwn(DB.keywords,k)))fail('未知关键词，请用顿号分隔')
  return c
 }
 function validate(list,base){
  if(!Array.isArray(list)||list.length!==106)throw Error('需要完整的 106 张卡牌')
  list.forEach((c,i)=>{
   if(c?.id!==i+1)throw Error('请保持卡牌编号和顺序')
   validateCard(c,base?.[i])
   const schema=DB.schema?.[i]
   if(schema&&(schema[0]!==c.key||schema[1]!==c.type||schema[2]!==Object.keys(c.params).sort().join()))throw Error('卡牌结构与引擎不匹配 · '+c.id)
  })
  return list
 }
 function render(c){
  const fmt=t=>t.replace(/\{([^{}]+)\}/g,(_,key)=>c.params[key]??'?')
  const extra=c.effects.map(row=>triggers[row.when]+'：'+actions[row.action].replace('{n}',row.n)+'。')
  const kw=c.native?c.kw:c.kw.split('、').filter(k=>['突进','屏障','嘲讽','隐匿','冲锋','锁敌','燃魂','汲取','致命','虫群'].includes(k)).join('、')
  return {...c,kw,text:[c.native?fmt(c.text):kw,...extra].filter(Boolean).join('\n'),uses:c.native?(c.params.次数||0):0,extra:c.native?c.extra:0,boost:c.native?fmt(c.boost):''}
 }
 function install(list){
  validate(list)
  DB.source=clone(list)
  DB.cards=[null,...list.map(render)]
 }
 globalThis.Forge={clone,actions,triggers,allowed,limit,min,validate,validateCard,install,render,rawURL,editURL:address+'/edit/main/cards.json'}
})()
