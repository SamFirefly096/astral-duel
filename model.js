'use strict';
(() => {
 const address='https://github.com/SamFirefly096/astral-duel'
 const rawURL='https://raw.githubusercontent.com/SamFirefly096/astral-duel/main/cards.json'
 const triggers={play:'登场',death:'谢幕',start:'己方回合开始',end:'己方回合结束',spell:'己方施法后',attack:'攻击后',damaged:'受到攻击后',wounded:'每回合首次受伤并存活后',crown:'每次加冕'}
 const arrival={
  annihilate:'摧毁所有其他随从和双方普通战场',
  purgeCreated:'摧毁双方场上、手牌、牌库和弃牌堆中所有非初始牌，包括衍生随从和普通战场，特殊战场除外',
  melt:'移除双方所有护盾与屏障。每有一个角色失去保护，此随从获得 +1 攻击，最多 +{n}',
  dissonance:'移除所有随从的额外攻防和法术赋予的能力，保留已受伤害',
  ignite:'清除全场燃烧和侵蚀。每清除一层，对敌方英雄造成 1 点伤害，最多 {n} 点',
  betray:'令一个敌方随从对其英雄造成等同于自身攻击力的伤害（最多 {n} 点）。若其攻击力高于 1，再降至 1',
  scramble:'双方随机将超出 {n} 张的手牌洗回牌库，然后各自洗牌',
  swallow:'吞噬一个敌方随从，不触发谢幕。此随从获得等同于其生命上限的生命，最多 +{n}',
  quake:'对所有其他随从造成 {n} 点伤害'
 }
 const actions={
  ...arrival,
  rallySurvivor:'若该随从是友方且存活，使其获得 +{n} 攻击',
  iceT:'冰冻目标',shockT:'对目标施加 {n} 层感电',windT:'对目标施加 {n} 层风化',
  burnAll:'给所有敌方角色附加 {n} 层燃烧',
  draw:'抽取 {n} 张牌',damage:'对敌方英雄造成 {n} 点伤害',area:'对所有敌方随从造成 {n} 点伤害',shield:'己方英雄获得 {n} 点护盾',heal:'为己方英雄恢复 {n} 点生命',self:'己方英雄受到 {n} 点伤害',buff:'己方随从获得 +{n}/+{n}',burn:'给敌方英雄附加燃烧 {n}',scry:'推演 {n}',
  mana:'获得 {n} 点战技点',attackUp:'使目标获得 +{n} 攻击',healthUp:'使目标获得 +{n} 生命',strike:'对目标造成 {n} 点伤害',splash:'对目标以外的敌方随从造成 {n} 点伤害',sweep:'对所有敌方角色造成 {n} 点伤害',shieldT:'使目标获得 {n} 点护盾',healT:'恢复目标 {n} 点生命',buffT:'使目标获得 +{n}/+{n}',weakenT:'使目标失去 {n} 点攻击',burnT:'对目标施加 {n} 层燃烧',erodeT:'对目标施加 {n} 层侵蚀',freezeT:'禁锢目标',summon:'召唤 {n} 个召唤物',discard:'使对手随机弃掉 {n} 张牌',shieldAll:'使己方全体角色获得 {n} 点护盾',healAll:'使己方全体角色恢复 {n} 点生命',buffAll:'使己方所有随从获得 +{n}/+{n}',weakenAll:'使所有敌方随从失去 {n} 点攻击'
 }
 const passives={}
 for(const when of ['start','end','spell'])for(const action of ['draw','damage','shield','heal','area','buffAll']){
  const key='passive_'+when+'_'+action
  passives[key]={when,action}
  actions[key]='赋予己方英雄被动「'+triggers[when]+'：'+actions[action]+'」'
 }
 const clone=x=>JSON.parse(JSON.stringify(x))
 const keywordList=['嘲讽','突进','冲锋','屏障','隐匿','汲取','致命','反击','锁敌','燃魂','猎杀','虫群','加冕']
 const randomModes={random:'character',randomMinion:'any',randomAlly:'allies',randomAllyMinion:'ally',randomEnemy:'foe',randomEnemyMinion:'enemy'}
 const targetList=['','foe','enemy','ally','allies','any','hurt','broken','attack','character','ownHero','enemyHero',...Object.keys(randomModes)]
 const minionOnly=['iceT','freezeT','attackUp','healthUp','buffT','weakenT','rallySurvivor']
 const needsAim=r=>r.when==='play'&&(!r.target||r.target==='chosen')&&actions[r.action]?.includes('目标')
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
 const rowTargetList=[...targetList,'chosen','self','enemyHero','ownHero','randomEnemy','randomEnemyMinion','randomAlly','randomAllyMinion']
 function allowed(c){
  if(c.type==='法')return c.target==='ally'?['play','start','end','attack','damaged','death']:['play']
  const list=['play','start','end','spell']
  if(c.type==='随')list.push('death','attack','damaged','wounded')
  if(c.type==='随'&&c.params?.里程)list.push('crown')
  return list
 }
 const limit=key=>['里程','生命','攻击','加冕攻击'].includes(key)?30:key==='推演'?5:10
 const min=key=>['里程','冷却','次数','推演','连携'].includes(key)?1:0
 function skills(c){
  return [...(c.lore||'').matchAll(/【([^】\n]{1,16})】([^：\n【]{1,60})：([\s\S]*?)(?=；?【[^】\n]{1,16}】[^：\n【]{1,60}：|$)/g)].map(([,kind,name,body])=>({kind,name,body}))
 }
 function createCard(list,hero,skill){
  const id=1+Math.max(10000,...list.map(c=>c.id))
  const source=skill?.body||''
  const card={id,key:'custom-'+id,name:skill?.name||hero?.name||'新卡牌',version:hero?.version||'1.0',
   type:skill?'法':'随',path:hero?.path||'毁灭',rarity:hero?.rarity||'普通',cost:skill?2:3,
   atk:skill?0:3,hp:skill?0:3,group:hero?.group||'自制',set:'自制卡牌',source:'命途工坊',
   tags:hero?[hero.name,skill?.kind].filter(Boolean).join('、'):'',lore:skill?'【'+skill.kind+'】'+skill.name+'：'+source:hero?.lore||'',
   kw:'',text:'',extra:0,boost:'',field:'无',uses:0,params:{},native:false,target:'',effects:[{when:'play',action:'draw',n:1}]}
  if(hero){
   card.sourceKey=hero.key
   if(skill)card.sourceSkill=skill.name
  }
  if(hero&&!skill&&hero.effects?.length){
   for(const k of ['type','cost','atk','hp','kw','target','effects','params'])card[k]=clone(hero[k]??'')
  }else if(hero&&!skill){
   card.atk=hero.atk||1;card.hp=hero.hp||1;card.cost=Math.max(1,Math.ceil((card.atk+card.hp-1)/2))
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
  annihilate:'摧毁所有其他随从和双方普通战场',
  halve:'摧毁双方各自牌库顶一半的牌（向下取整）',
  sweep:'对所有敌人造成 {n} 点伤害',
  portal:'开启不可摧毁的特殊战场，每个己方回合结束时随机召唤一个非星神反物质军团随从',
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
  if(!c||!Number.isInteger(c.id)||!['随','法','战'].includes(c.type)||typeof c.native!=='boolean')fail('卡牌格式不正确')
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
  if(c.aeonSkills!==undefined){
   const list=c.aeonSkills
   if(c.type!=='随'||!Array.isArray(list)||list.length!==4)fail('星神随从需要四个技能')
   for(const skill of list){
    if(typeof skill?.name!=='string'||!skill.name.trim()||skill.name.length>16||/[<>&"']/.test(skill.name))fail('请填写有效的星神技能名')
    if(!Object.hasOwn(aeonActions,skill.action))fail('星神技能效果无效')
    int(skill.n,1,10,'技能数值')
   }
   if(new Set(list.map(s=>s.name.trim())).size!==4)fail('星神技能名不能重复')
  }
  if(c.deleted!=null&&typeof c.deleted!=='boolean')fail('删除标记不合法')
  if(c.sourceKey!=null&&(typeof c.sourceKey!=='string'||!/^[a-zA-Z0-9_.-]{1,100}$/.test(c.sourceKey)))fail('来源标识不合法')
  if(c.sourceSkill!=null&&(typeof c.sourceSkill!=='string'||c.sourceSkill.length>100))fail('来源技能无效')
  if(c.id>=10001){
   if(c.id>99999||c.key!=='custom-'+c.id||c.native||!['随','法','战'].includes(c.type))fail('自制牌编号或类型不合法')
   if(!c.name.trim()||c.name.length>60||!c.version?.trim()||c.version.length>24)fail('请填写名称和版本')
   if(![...Object.keys(DB.powers),'开拓'].includes(c.path)||!['普通','精良','稀有','传说'].includes(c.rarity))fail('命途或稀有度不合法')
  }
  if(base&&['id','key','type','path','name','rarity'].some(k=>c[k]!==base[k]))fail('卡牌身份与版本不匹配')
  if(!c.params||Array.isArray(c.params)||typeof c.params!=='object')fail('缺少参数')
  if(base&&Object.keys(base.params).sort().join()!==Object.keys(c.params).sort().join())fail('参数名不匹配')
  int(c.cost,0,10,'费用')
  int(c.extra,0,10-c.cost,'爆能消耗')
  if(c.extra&&![55,59].includes(c.id))fail('这张牌没有原生爆能')
  int(c.atk,0,c.type==='随'?30:0,'攻击')
  int(c.hp,c.type==='随'?1:0,c.type==='随'?30:0,'生命')
  if(c.type==='战'&&!['无','普通','特殊'].includes(c.field))fail('请选择普通或特殊战场')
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
   if(Object.hasOwn(arrival,row.action)){
    if(row.when!=='play'||c.type!=='随')fail('此效果只能用于随从登场')
    if(['betray','swallow'].includes(row.action)&&(c.target!=='enemy'||row.target!=='chosen'))fail('这个登场效果需要指定一个敌方随从')
   }
   if(row.action==='rallySurvivor'&&(row.when!=='play'||!['ally','any'].includes(c.target)))fail('此动作须在登场选择任一随从或友方随从')
   int(row.n,1,row.action==='scry'?5:10,'效果数值')
   if(row.target!=null&&!rowTargetList.includes(row.target))fail('效果目标无效')
   if(row.token!=null&&(typeof row.token!=='string'||!row.token||/[<>&"'\s]/.test(row.token)))fail('召唤物标识无效')
  }
  if(c.effects.some(r=>r.action==='iceT'&&(['ownHero','enemyHero'].includes(r.target)||needsAim(r)&&['ownHero','enemyHero'].includes(c.target))))fail('冰冻只能选择随从')
  if(!c.native&&!c.effects.length&&!c.aeonSkills)fail('替换原效果时请先添加一条效果')
  if(c.kw&&keywords(c.kw).some(k=>!Object.hasOwn(DB.keywords,k)))fail('未知关键词，请用分号分隔')
  return c
 }
 function validate(list,base){
  if(!Array.isArray(list)||!list.length)throw Error('需要至少一张卡牌')
  if(list.length<DB.schema.length||base?.some((c,i)=>list[i]?.id!==c.id))throw Error('已有卡牌编号与顺序必须保留')
  const seen=new Set()
  list.forEach((c,i)=>{
   if(!c||!Number.isInteger(c.id)||c.id<1||seen.has(c.id))throw Error('卡牌编号重复或不合法')
   seen.add(c.id)
   validateCard(c,base?base.find(b=>b?.id===c.id):undefined)
   const schema=DB.schema?.[i]
   if(!schema&&c.id<10001||schema&&c.id!==111+i)throw Error('卡牌编号与牌库不匹配')
   if(schema&&(schema[0]!==c.key||schema[1]!==c.type||schema[2]!==Object.keys(c.params).sort().join()))throw Error('卡牌结构与引擎不匹配 · '+c.id)
  })
  return list
 }
 const targets={character:'任一角色',random:'一个随机角色',randomMinion:'一个随机随从',randomAlly:'一个随机友方角色',randomAllyMinion:'一个随机友方随从',randomEnemy:'一个随机敌方角色',randomEnemyMinion:'一个随机敌方随从',ownHero:'己方英雄',enemyHero:'敌方英雄',ally:'一个友方随从',enemy:'一个敌方随从',any:'一个随从',foe:'一个敌方角色',allies:'一个友方角色'}
 const compact=s=>s.replace(/(\d) (?=[点张个层])/g,'$1').replace(/([\u4e00-\u9fff]) (?=\d)/g,'$1')
 // Only compile known card templates. Do not execute user-supplied code.
 function parseEffects(card,input){
  const lines=input.trim().split(/\n|。/).map(x=>x.replace(/\s+/g,'')).filter(Boolean)
  if(!lines.length||lines.length>6)throw Error('请输入 1 至 6 条效果，每行一条。')
  let target=''
  const effects=lines.map((line,i)=>{
   const fail=msg=>{throw Error('第 '+(i+1)+' 条 · '+msg)}
   const parts=line.match(/^([^:：]+)[:：](.+)$/)
   if(!parts)fail('请写明触发时机，例如「登场：抽取1张牌。」')
   const [,label,desc]=parts
   const when=label==='登场'&&card.type==='随'||label==='施放'&&card.type==='法'?'play':Object.keys(triggers).find(k=>triggers[k]===label)
   if(!allowed({...card,target:''}).includes(when))fail('这张牌不支持该触发时机')
   const status=desc.match(/^对(.+?)施加(\d+)层(感电|风化)$/)||desc.match(/^冰冻(.+)$/)
   if(status){
    const who=status[1],action=status[3]?status[3]==='感电'?'shockT':'windT':'iceT'
    const chosen=who==='目标'?card.target:Object.keys(targets).find(k=>targets[k]===who||targets[k].replace(/^一个/,'')===who)
    if(when!=='play'||chosen===undefined||target&&chosen!==target)fail('请使用同一登场目标或改用动作编辑器')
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
    if(when!=='play'||target&&target!==chosen)fail('只有登场能选择目标，各条效果须共用同一目标')
    target=chosen
    return {when,action:'strike',n,target:'chosen'}
   }
   for(const action of ['draw','self','heal','shield','mana','scry','burn','burnAll','discard','healAll','shieldAll','weakenAll','buffAll']){
    const num=desc.match(/\d+/)
    if(num&&actions[action].replace(/\s+/g,'').replaceAll('{n}',num[0])===desc.replace(/^抽(\d)/,'抽取$1'))return {when,action,n:Number(num[0])}
   }
   fail('未识别「'+desc+'」，请改用下方动作编辑器')
  })
  const next={...card,target,effects}
  validateCard(next,card)
  next.text=render(next).text
  return next
 }
 // Install structured effects returned by an external parser (for example the AI parse API).
 function applyEffects(card,result){
  if(!result||!Array.isArray(result.effects))throw Error('缺少效果动作，无法应用到卡牌。')
  const target=result.target==null?card.target||'':result.target
  const effects=result.effects.map(row=>({...row}))
  const next={...card,target,effects}
  validateCard(next,card)
  next.text=render(next).text
  return next
 }
 function render(c){
  const fmt=t=>t.replace(/\{([^{}]+)\}/g,(_,key)=>c.params[key]??'?')
  const extra=[]
  let previous
  for(const row of c.effects){
   let desc=actions[row.action].replaceAll('{n}',row.n)
   const name={self:'自身',ownHero:'己方英雄',enemyHero:'敌方英雄',random:'一个随机角色',randomMinion:'一个随机随从',randomEnemy:'一个随机敌方角色',randomEnemyMinion:'一个随机敌方随从',randomAlly:'一个随机友方角色',randomAllyMinion:'一个随机友方随从',attack:'攻击目标'}[row.target]
   if(name)desc=desc.replace('目标',name)
   else if(needsAim(row)&&targets[playMode(c)])desc=desc.replace('目标',targets[playMode(c)])
   if(c.type==='法'){
    const statPair=previous?.action==='attackUp'&&row.action==='healthUp'&&row.when==='play'&&previous.when==='play'&&row.target===previous.target&&c.target==='ally'
    if(statPair)extra[extra.length-1]='施放：使一个友方随从获得 +'+previous.n+'/+'+row.n+'。'
    else if(row.when==='play'){
     extra.push('施放：'+desc.replace('目标',targets[c.target]||'目标')+'。')
    }
    else extra.push('施放：赋予该随从「'+triggers[row.when]+'：'+desc.replace('目标','自身')+'」。')
   }else if(previous?.when===row.when){
    extra[extra.length-1]=extra.at(-1).slice(0,-1)+'，然后'+desc+'。'
   }else{
    extra.push((row.when==='play'&&c.type==='随'?'登场':triggers[row.when])+'：'+desc+'。')
   }
   previous=row
  }
  if(c.params?.里程&&c.effects.some(r=>r.when==='crown'))extra.unshift('加冕条件：每累计对敌方造成 '+c.params.里程+' 点伤害，加冕一次。')
  const kw=c.native?c.kw:keywords(c.kw).filter(k=>keywordList.includes(k)).join('；')
  return {...c,kw,text:[c.native?fmt(c.text):kw,c.type==="战"&&c.field==="特殊"?"特殊战场：不可摧毁，每方限一个。":"",c.aeonSkills?"星神：每回合可用两项技能，四项各用一次，从下个己方回合起可攻击。":"",...extra.map(compact)].filter(Boolean).join('\n'),uses:c.native?(c.params.次数||0):0,extra:c.native?c.extra:0,boost:c.native?fmt(c.boost):''}
 }
 function install(list){
  validate(list)
  DB.source=clone(list)
  DB.cards=[]
  for(const c of list)DB.cards[c.id]=render(c)
 }
 globalThis.Forge={passives,aeonActions,aeonText,randomModes,playMode,keywords,skills,createCard,parseEffects,applyEffects,clone,actions,arrival,triggers,allowed,limit,min,validate,validateCard,install,render,targetLabels:targets,targetList,rowTargetList,needsAim,minionOnly,rawURL,editURL:address+'/edit/main/cards.json'}
})();
