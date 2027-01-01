'use strict';
// Generate design/expansion-tree.md from cards.json and the six-pack target plan.
const fs=require('fs');
const path=require('path');
const assert=require('node:assert/strict');
const cards=JSON.parse(fs.readFileSync(path.join(__dirname,'..','cards.json'),'utf8'));
const RARITIES=['普通','稀有','史诗','传说'];
const TARGET_RARITIES=[49,36,27,23];
const PLAN=[
 {
  "name": "踏上旅途",
  "target": 289,
  "class": 206,
  "neutral": 83,
  "rarities": [
   152,
   58,
   38,
   41
  ],
  "paths": [
   [
    "毁灭",
    29
   ],
   [
    "巡猎",
    30
   ],
   [
    "智识",
    29
   ],
   [
    "同谐",
    29
   ],
   [
    "存护",
    30
   ],
   [
    "丰饶",
    30
   ],
   [
    "虚无",
    29
   ]
  ],
  "neutralRarity": [
   43,
   14,
   9,
   17
  ],
  "rarity": {
   "毁灭": [
    15,
    6,
    4,
    4
   ],
   "巡猎": [
    16,
    7,
    5,
    2
   ],
   "智识": [
    15,
    6,
    4,
    4
   ],
   "同谐": [
    15,
    6,
    4,
    4
   ],
   "存护": [
    17,
    6,
    4,
    3
   ],
   "丰饶": [
    16,
    7,
    4,
    3
   ],
   "虚无": [
    15,
    6,
    4,
    4
   ]
  },
  "cost": {
   "0": 5,
   "1": 48,
   "2": 72,
   "3": 54,
   "4": 38,
   "5": 19,
   "6": 18,
   "7": 18,
   "8": 10,
   "9": 6,
   "10": 1
  },
  "types": {
   "随从": 179,
   "法术": 99
  }
 },
 {
  "name": "模拟宇宙",
  "paths": [
   [
    "毁灭",
    13
   ],
   [
    "巡猎",
    13
   ],
   [
    "智识",
    13
   ],
   [
    "同谐",
    13
   ],
   [
    "存护",
    13
   ],
   [
    "丰饶",
    13
   ],
   [
    "虚无",
    12
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    4,
    3,
    2
   ],
   "巡猎": [
    4,
    4,
    2,
    3
   ],
   "智识": [
    4,
    4,
    3,
    2
   ],
   "同谐": [
    4,
    4,
    2,
    3
   ],
   "存护": [
    4,
    4,
    3,
    2
   ],
   "丰饶": [
    4,
    4,
    2,
    3
   ],
   "虚无": [
    3,
    3,
    3,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "匹诺康尼",
  "paths": [
   [
    "毁灭",
    13
   ],
   [
    "巡猎",
    13
   ],
   [
    "智识",
    13
   ],
   [
    "同谐",
    12
   ],
   [
    "存护",
    13
   ],
   [
    "丰饶",
    13
   ],
   [
    "虚无",
    13
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    4,
    3,
    2
   ],
   "巡猎": [
    4,
    4,
    2,
    3
   ],
   "智识": [
    4,
    4,
    3,
    2
   ],
   "同谐": [
    3,
    3,
    3,
    3
   ],
   "存护": [
    4,
    4,
    2,
    3
   ],
   "丰饶": [
    4,
    4,
    3,
    2
   ],
   "虚无": [
    4,
    4,
    2,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "差分宇宙",
  "paths": [
   [
    "毁灭",
    13
   ],
   [
    "巡猎",
    13
   ],
   [
    "智识",
    13
   ],
   [
    "同谐",
    12
   ],
   [
    "存护",
    13
   ],
   [
    "丰饶",
    13
   ],
   [
    "虚无",
    13
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    4,
    3,
    2
   ],
   "巡猎": [
    4,
    4,
    2,
    3
   ],
   "智识": [
    4,
    4,
    3,
    2
   ],
   "同谐": [
    3,
    3,
    3,
    3
   ],
   "存护": [
    4,
    4,
    2,
    3
   ],
   "丰饶": [
    4,
    4,
    3,
    2
   ],
   "虚无": [
    4,
    4,
    2,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "翁法洛斯",
  "paths": [
   [
    "毁灭",
    11
   ],
   [
    "巡猎",
    11
   ],
   [
    "智识",
    11
   ],
   [
    "同谐",
    12
   ],
   [
    "存护",
    12
   ],
   [
    "丰饶",
    11
   ],
   [
    "虚无",
    11
   ],
   [
    "记忆",
    11
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    3,
    2,
    2
   ],
   "巡猎": [
    3,
    4,
    2,
    2
   ],
   "智识": [
    4,
    3,
    2,
    2
   ],
   "同谐": [
    4,
    3,
    3,
    2
   ],
   "存护": [
    3,
    4,
    2,
    3
   ],
   "丰饶": [
    3,
    4,
    2,
    2
   ],
   "虚无": [
    3,
    3,
    3,
    2
   ],
   "记忆": [
    3,
    3,
    2,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "二相乐园",
  "paths": [
   [
    "毁灭",
    10
   ],
   [
    "巡猎",
    10
   ],
   [
    "智识",
    10
   ],
   [
    "同谐",
    10
   ],
   [
    "存护",
    10
   ],
   [
    "丰饶",
    10
   ],
   [
    "虚无",
    10
   ],
   [
    "记忆",
    10
   ],
   [
    "欢愉",
    10
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    3,
    3,
    2,
    2
   ],
   "巡猎": [
    3,
    3,
    2,
    2
   ],
   "智识": [
    3,
    3,
    2,
    2
   ],
   "同谐": [
    3,
    3,
    2,
    2
   ],
   "存护": [
    3,
    3,
    2,
    2
   ],
   "丰饶": [
    3,
    3,
    2,
    2
   ],
   "虚无": [
    3,
    3,
    2,
    2
   ],
   "记忆": [
    3,
    3,
    2,
    2
   ],
   "欢愉": [
    3,
    3,
    2,
    2
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 }
]
assert.equal(PLAN.length,6,'目标计划必须为六包')
assert.deepEqual(PLAN.map(p=>p.name),['踏上旅途','模拟宇宙','匹诺康尼','差分宇宙','翁法洛斯','二相乐园'],'六包顺序错误')
for(const p of PLAN){
 const totals=[0,0,0,0]
 for(const [path,count] of p.paths){
  const arr=p.rarity[path]
  assert(Array.isArray(arr),p.name+'/'+path+' 缺少稀有度目标')
  assert.equal(arr.reduce((n,x)=>n+x,0),count,p.name+'/'+path+' 稀有度目标与命途目标不一致')
  for(let i=0;i<4;i++)totals[i]+=arr[i]
 }
 const wantClass=p.name==='踏上旅途'?[109,44,29,24]:[27,27,18,18]
 assert.deepEqual(totals,wantClass,p.name+' 职业稀有度目标合计错误')
 for(let i=0;i<4;i++)totals[i]+=p.neutralRarity[i]
 assert.deepEqual(totals,p.rarities,p.name+' 扩展稀有度目标合计错误')
 assert.equal(p.neutralRarity.reduce((n,x)=>n+x,0),p.neutral,p.name+' 中立目标错误')
 assert.equal(p.paths.reduce((n,[,c])=>n+c,0),p.class,p.name+' 职业目标错误')
 assert.equal(p.class+p.neutral,p.target,p.name+' 总目标错误')
}
const corePlan=PLAN[0]
assert.equal(Object.values(corePlan.cost).reduce((a,b)=>a+b,0),corePlan.target,'核心费用目标不符')
assert.deepEqual(corePlan.types,{随从:179,法术:99},'核心随从/法术目标不符')
const live=cards.filter(c=>!c.deleted)
const core=live.filter(c=>c.expansion==='踏上旅途')
assert.equal(cards.length,1158,'当前卡牌总数应为1158（含10张已删除的星/穹重复卡）')
assert.equal(live.length,1148,'可见卡牌应为1148')
assert.equal(cards.filter(c=>c.deleted).length,10,'应标记10张星/穹重复牌为已删除')
assert.equal(core.length,308,'踏上旅途可见卡牌应为308张')
assert.equal(core.filter(c=>c.key?.startsWith('hsr-c-')).length,42,'踏上旅途应有42名角色')
assert.equal(core.filter(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='传说').length,23,'踏上旅途应有23名5★')
assert.equal(core.filter(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='稀有').length,19,'踏上旅途应有19名4★')
assert.equal(core.filter(c=>c.key?.startsWith('hsr-s-')).length,23,'踏上旅途应有23张终结技')
assert.equal(core.filter(c=>c.type==='祝福').length,12,'踏上旅途应有12张祝福')
assert.equal(core.filter(c=>c.type==='衍生物').length,3,'踏上旅途应有3张衍生物')
const five=live.filter(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='传说')
assert.equal(five.length,73,'5★角色应全部为传说，可见73名')
assert.equal(live.filter(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='稀有').length,23,'4★角色应为稀有')
assert.equal(live.filter(c=>c.key?.startsWith('hsr-s-')).length,73,'5★终结技牌应为73张')
assert.equal(five.reduce((n,c)=>n+(c.skills?.length||0),0),592,'5★技能记录应为592条')
const tb=live.filter(c=>c.key?.startsWith('hsr-c-')&&c.name.startsWith('开拓者'))
assert.deepEqual(tb.map(c=>c.name).sort(),['开拓者·毁灭','开拓者·存护','开拓者·同谐','开拓者·记忆','开拓者·欢愉'].sort(),'开拓者应每命途独立一张')
assert(live.filter(c=>c.name.startsWith('开拓者')).every(c=>!/（星）|（穹）/.test(c.name)),'开拓者卡名不应再有星/穹')
const byExpansion={}
for(const c of live){
 const e=c.expansion||'未分类';
 byExpansion[e]=byExpansion[e]||[];
 byExpansion[e].push(c)
}
const countBy=(list,fn)=>list.reduce((m,c)=>{const k=fn(c);m[k]=(m[k]||0)+1;return m},{})
function rarityLine(cur){return RARITIES.map(r=>r+' '+(cur[r]||0)).join(' / ')}
const out=[]
out.push('# 命途对决 · 六扩展卡牌树')
out.push('')
out.push('> 数据源：`cards.json`（共 '+cards.length+' 行，其中 10 张为已删除的开拓者星/穹重复牌；可见 '+live.length+' 张）。目标：「踏上旅途」1.0核心 289 张（7命途+83中立，普通152/稀有58/史诗38/传说41，随从179/法术99，费用按炉石核心曲线）+ 其余5包各135，共964张；5★73/4★23；5★终结技73。')
out.push('')
out.push('当前可见卡牌：**'+live.length+'**；职业 '+live.filter(c=>c.path!=='中立').length+' 张，中立 '+live.filter(c=>c.path==='中立').length+' 张。')
out.push('')
out.push('当前稀有度：'+RARITIES.map(r=>r+' '+live.filter(c=>c.rarity===r).length).join(' / ')+'；目标稀有度：普通397/稀有238/史诗173/传说156。')
out.push('')
out.push('1.0核心「踏上旅途」308张（5★23/4★19/42角色、23张终结技、12张祝福、3张衍生物）；目标289，超出19。其余5包当前：模拟宇宙184、匹诺康尼216、差分宇宙138、翁法洛斯152、二相乐园150；目标各135。')
out.push('')
out.push('5★73名全部传说、4★23名稀有；5★终结技73张全部史诗。开拓者不再区分星/穹，按毁灭、存护、同谐、记忆、欢愉五个命途各保留一张；多出的5名星版角色与5张终结技已标记删除（保留在回收站，ID/顺序不变）。2.4-2.7仙舟9名角色/72张与幻胧归入匹诺康尼；3.0/4.0的49张模拟宇宙/差分宇宙牌与3张未标注SU牌按来源归回模拟宇宙/差分宇宙。星穹数据库角色 96 名。')
out.push('')
out.push('当前核心费用：'+[0,1,2,3,4,5,6,7,8,9,10].map(c=>c+'费 '+(core.filter(x=>x.cost===c).length)+'/'+(corePlan.cost[c]||0)).join('、')+'；随从 157/179、法术 136/99；祝福12、衍生物3不设核心目标。')
out.push('')
for(const p of PLAN){
 const cur=byExpansion[p.name]||[]
 const rarityMap=countBy(cur,c=>c.rarity)
 const classCount=cur.filter(c=>c.path!=='中立').length
 const neutralCount=cur.filter(c=>c.path==='中立').length
 out.push('## '+p.name)
 out.push('')
 const expansionGap=p.target-cur.length
 out.push('目标 '+p.target+'｜当前 '+cur.length+'｜'+(expansionGap>=0?'不足 '+expansionGap:'超出 '+(-expansionGap))+'；职业 目标 '+p.class+' / 当前 '+classCount+'；中立 目标 '+p.neutral+' / 当前 '+neutralCount+'；稀有度 目标 '+p.rarities.join(' / ')+' / 当前 '+rarityLine(rarityMap))
 out.push('')
 const targetPaths=new Map(p.paths)
 const paths=[...p.paths.map(([k])=>k),'中立']
 const extraPaths=[...new Set(cur.map(c=>c.path))].filter(k=>!paths.includes(k))
 for(const path of [...paths,...extraPaths]){
  const list=cur.filter(c=>c.path===path)
  const target=path==='中立'?p.neutral:(targetPaths.get(path)||0)
  const targetRarity=path==='中立'?p.neutralRarity:(p.rarity[path]||[0,0,0,0])
  out.push('### '+path+'（目标 '+target+' / 当前 '+list.length+'；目标稀有度 '+RARITIES.map((r,i)=>r+' '+targetRarity[i]).join(' / ')+'）')
  out.push('')
  for(const rarity of RARITIES){
   const items=list.filter(c=>c.rarity===rarity).sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true}))
   if(!items.length)continue
   out.push('- '+rarity+'（'+items.length+'）：'+items.map(c=>c.name).join('、'))
  }
  const other=list.filter(c=>!RARITIES.includes(c.rarity))
  if(other.length)out.push('- 其他稀有度：'+other.map(c=>c.name).join('、'))
  if(!list.length)out.push('- 暂无卡牌')
  out.push('')
 }
}
out.push('## 目标配额明细')
out.push('')
out.push('| 扩展 | 目标总数 | 普通 | 稀有 | 史诗 | 传说 | 命途牌 | 中立 | 目标差额 |')
out.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
for(const p of PLAN){
 const cur=(byExpansion[p.name]||[]).length
 const gap=p.target-cur
 out.push('| '+p.name+' | '+p.target+' | '+p.rarities.join(' | ')+' | '+p.class+' | '+p.neutral+' | '+(gap>0?'不足 '+gap:gap<0?'超出 '+(-gap):'已达标')+' |')
}
out.push('| **合计** | **964** | **397** | **238** | **173** | **156** | **656** | **308** | **'+(live.length>964?'超出 '+(live.length-964):'不足 '+(964-live.length))+'** |')
out.push('')
out.push('## 核心费用/类型目标（炉石核心参考）')
out.push('')
out.push('| 费用 | 目标 | 当前 | 差额 |')
out.push('| ---: | ---: | ---: | ---: |')
for(let cost=0;cost<=10;cost++){
 const tn=corePlan.cost[cost]||0, cn=core.filter(c=>c.cost===cost).length, d=cn-tn
 out.push('| '+cost+' | '+tn+' | '+cn+' | '+(d>0?'超出 '+d:d<0?'不足 '+(-d):'已达标')+' |')
}
out.push('')
out.push('类型：随从 目标179 / 当前157；法术 目标99 / 当前136；祝福12、衍生物3不设核心目标。')
out.push('')
out.push('炉石核心参考：最新核心289张，职业206/中立83，普通152/稀有58/史诗38/传说41，随从179/法术99/其他11；费用0:5、1:48、2:72、3:54、4:38、5:19、6:18、7:18、8:10、9:6、10:1。本项目把11职业映射为7命途（4×29+3×30=206），其余5包沿用135张与49/36/27/23模板。开拓者合并后 5★73、4★23、5★终结技73、5★技能记录592，星穹数据库96名角色。')
const target=path.join(__dirname,'..','design','expansion-tree.md')
fs.writeFileSync(target,out.join('\n')+'\n')
console.log('已生成',target,'（'+live.length+' 张可见，'+out.length+' 行）')
