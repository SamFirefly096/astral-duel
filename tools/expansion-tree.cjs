'use strict';
// Generate design/expansion-tree.md from cards.json and the eight-pack target plan.
const fs=require('fs');
const path=require('path');
const assert=require('node:assert/strict');
const cards=JSON.parse(fs.readFileSync(path.join(__dirname,'..','cards.json'),'utf8'));
const RARITIES=['普通','稀有','史诗','传说'];
const TARGET_RARITIES=[49,36,27,23];
const PLAN=[
 {name:'黑塔空间站',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',13],['存护',13],['丰饶',13],['虚无',12]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[4,4,3,2],巡猎:[4,4,2,3],智识:[4,4,3,2],同谐:[4,4,2,3],存护:[4,4,3,2],丰饶:[4,4,2,3],虚无:[3,3,3,3]}},
 {name:'模拟宇宙',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',13],['存护',13],['丰饶',13],['虚无',12]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[4,4,3,2],巡猎:[4,4,2,3],智识:[4,4,3,2],同谐:[4,4,2,3],存护:[4,4,3,2],丰饶:[4,4,2,3],虚无:[3,3,3,3]}},
 {name:'雅利洛-VI号',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',13],['存护',12],['丰饶',13],['虚无',13]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[4,4,3,2],巡猎:[4,4,3,2],智识:[4,4,2,3],同谐:[4,4,2,3],存护:[3,3,3,3],丰饶:[4,4,3,2],虚无:[4,4,2,3]}},
 {name:'仙舟罗浮',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',13],['存护',13],['丰饶',12],['虚无',13]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[4,4,3,2],巡猎:[4,4,2,3],智识:[4,4,3,2],同谐:[4,4,2,3],存护:[4,4,3,2],丰饶:[3,3,3,3],虚无:[4,4,2,3]}},
 {name:'匹诺康尼',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',12],['存护',13],['丰饶',13],['虚无',13]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[4,4,3,2],巡猎:[4,4,2,3],智识:[4,4,3,2],同谐:[3,3,3,3],存护:[4,4,2,3],丰饶:[4,4,3,2],虚无:[4,4,2,3]}},
 {name:'差分宇宙',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',12],['存护',13],['丰饶',13],['虚无',13]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[4,4,3,2],巡猎:[4,4,2,3],智识:[4,4,3,2],同谐:[3,3,3,3],存护:[4,4,2,3],丰饶:[4,4,3,2],虚无:[4,4,2,3]}},
 {name:'翁法洛斯',paths:[['毁灭',11],['巡猎',11],['智识',11],['同谐',12],['存护',12],['丰饶',11],['虚无',11],['记忆',11]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[4,3,2,2],巡猎:[3,4,2,2],智识:[4,3,2,2],同谐:[4,3,3,2],存护:[3,4,2,3],丰饶:[3,4,2,2],虚无:[3,3,3,2],记忆:[3,3,2,3]}},
 {name:'二相乐园',paths:[['毁灭',10],['巡猎',10],['智识',10],['同谐',10],['存护',10],['丰饶',10],['虚无',10],['记忆',10],['欢愉',10]],neutral:45,neutralRarity:[22,9,9,5],
  rarity:{毁灭:[3,3,2,2],巡猎:[3,3,2,2],智识:[3,3,2,2],同谐:[3,3,2,2],存护:[3,3,2,2],丰饶:[3,3,2,2],虚无:[3,3,2,2],记忆:[3,3,2,2],欢愉:[3,3,2,2]}}
];
assert.equal(PLAN.length,8,'目标计划必须为八包')
assert.deepEqual(PLAN.map(p=>p.name),['黑塔空间站','模拟宇宙','雅利洛-VI号','仙舟罗浮','匹诺康尼','差分宇宙','翁法洛斯','二相乐园'],'八包顺序错误')
for(const p of PLAN){
 const totals=[0,0,0,0]
 for(const [path,count] of p.paths){
  const arr=p.rarity[path]
  assert(Array.isArray(arr),p.name+'/'+path+' 缺少稀有度目标')
  assert.equal(arr.reduce((n,x)=>n+x,0),count,p.name+'/'+path+' 稀有度目标与命途目标不一致')
  for(let i=0;i<4;i++)totals[i]+=arr[i]
 }
 assert.deepEqual(totals,[27,27,18,18],p.name+' 职业稀有度目标合计错误')
 for(let i=0;i<4;i++)totals[i]+=p.neutralRarity[i]
 assert.deepEqual(totals,[49,36,27,23],p.name+' 扩展稀有度目标合计错误')
 assert.equal(p.neutralRarity.reduce((n,x)=>n+x,0),45,p.name+' 中立目标错误')
}
assert.equal(cards.filter(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='传说').length,78,'5★角色应全部为传说')
assert.equal(cards.filter(c=>c.key?.startsWith('hsr-c-')&&c.rarity==='稀有').length,23,'4★角色应为稀有')
assert.equal(cards.filter(c=>c.key?.startsWith('hsr-s-')).length,399,'5★技能牌应为 399 张')
const byExpansion={};
for(const c of cards){
 const e=c.expansion||'未分类';
 byExpansion[e]=byExpansion[e]||[];
 byExpansion[e].push(c);
}
const countBy=(list,fn)=>list.reduce((m,c)=>{const k=fn(c);m[k]=(m[k]||0)+1;return m},{});
function rarityLine(cur){return RARITIES.map(r=>r+' '+(cur[r]||0)).join(' / ');}
const out=[];
out.push('# 命途对决 · 八扩展卡牌树');
out.push('');
out.push('> 数据源：`cards.json`（当前 '+cards.length+' 张）。目标：8×135＝1080 张；目标稀有度每包 49 普通 / 36 稀有 / 27 史诗 / 23 传说；命途按原作节奏 7→8→9 开放。');
out.push('');
out.push('当前卡牌总数：**'+cards.length+'**；职业命途牌 '+cards.filter(c=>c.path!=='中立').length+' 张，中立 '+cards.filter(c=>c.path==='中立').length+' 张。');
out.push('');
out.push('目标合计：职业 720、中立 360、总 1080；目标稀有度 392 普通 / 288 稀有 / 216 史诗 / 184 传说。当前稀有度：'+RARITIES.map(r=>r+' '+cards.filter(c=>c.rarity===r).length).join(' / ')+'。');
out.push('');
out.push('命途内稀有度目标：职业命途每包合计 27 普通 / 27 稀有 / 18 史诗 / 18 传说，中立 22 普通 / 9 稀有 / 9 史诗 / 5 传说；各命途的完整目标见下方每个命途标题。');
out.push('');
out.push('当前 '+cards.length+' 张（旧目标 1080 张）：78 名 5★角色全部为传说、399 张 5★技能牌（普攻/战技/终结技/天赋/秘技/欢愉技）为史诗法术牌；原有 493 张模拟宇宙/差分宇宙牌、64 张中立转职与 29 张双命途光锥保留。六包超过旧目标，模拟宇宙/差分宇宙仍各 135 张。分类口径：1.0/1.1 标准光锥暂归黑塔空间站；1.0/1.1 角色与敌人按派系/地区归入黑塔、雅利洛或仙舟；1.2–1.6 与 2.4–2.7 归仙舟罗浮；2.0–2.3 归匹诺康尼；3.x 归翁法洛斯；4.x 归二相乐园；9 张无版本命途工坊（毁灭星神/绝灭大君）8 张归翁法洛斯、幻胧归仙舟罗浮。');
out.push('');
for(const p of PLAN){
 const cur=byExpansion[p.name]||[];
 const pathMap=countBy(cur,c=>c.path);
 const rarityMap=countBy(cur,c=>c.rarity);
 const classCount=cur.filter(c=>c.path!=='中立').length;
 const neutralCount=cur.filter(c=>c.path==='中立').length;
 out.push('## '+p.name);
 out.push('');
 const expansionGap=135-cur.length
 out.push('目标 135｜当前 '+cur.length+'｜'+(expansionGap>=0?'不足 '+expansionGap:'超出 '+(-expansionGap))+'；职业 目标 90 / 当前 '+classCount+'；中立 目标 '+p.neutral+' / 当前 '+neutralCount+'；稀有度 目标 '+TARGET_RARITIES.join(' / ')+' / 当前 '+rarityLine(rarityMap));
 out.push('');
 const targetPaths=new Map(p.paths);
 const paths=[...p.paths.map(([k])=>k),'中立'];
 const extraPaths=[...new Set(cur.map(c=>c.path))].filter(k=>!paths.includes(k));
 for(const path of [...paths,...extraPaths]){
  const list=cur.filter(c=>c.path===path);
  const target=path==='中立'?p.neutral:(targetPaths.get(path)||0);
  const targetRarity=path==='中立'?p.neutralRarity:(p.rarity[path]||[0,0,0,0]);
  out.push('### '+path+'（目标 '+target+' / 当前 '+list.length+'；目标稀有度 '+RARITIES.map((r,i)=>r+' '+targetRarity[i]).join(' / ')+'）');
  out.push('');
  for(const rarity of RARITIES){
   const items=list.filter(c=>c.rarity===rarity).sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true}));
   if(!items.length)continue;
   out.push('- '+rarity+'（'+items.length+'）：'+items.map(c=>c.name).join('、'));
  }
  const other=list.filter(c=>!RARITIES.includes(c.rarity));
  if(other.length)out.push('- 其他稀有度：'+other.map(c=>c.name).join('、'));
  if(!list.length)out.push('- 暂无卡牌');
  out.push('');
 }
}
out.push('## 目标配额明细');
out.push('');
out.push('| 扩展 | 目标总数 | 普通 | 稀有 | 史诗 | 传说 | 命途牌 | 中立 | 目标差额 |');
out.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for(const p of PLAN){
 const cur=(byExpansion[p.name]||[]).length;
 const gap=135-cur
 out.push('| '+p.name+' | 135 | 49 | 36 | 27 | 23 | 90 | 45 | '+(gap>0?'不足 '+gap:gap<0?'超出 '+(-gap):'已达标')+' |');
}
out.push('| **合计** | **1080** | **392** | **288** | **216** | **184** | **720** | **360** | **'+(cards.length>=1080?'超出 '+(cards.length-1080):'不足 '+(1080-cards.length))+'** |');
out.push('');
out.push('炉石模板参考：普通/稀有/史诗/传说；常规 135 张扩展为 49/36/27/23。本项目九命途对应九职业；前六包沿用 7 命途、翁法洛斯 8 命途、二相乐园 9 命途，故前六包职业牌在 7 命途间分摊。');
const target=path.join(__dirname,'..','design','expansion-tree.md');
fs.writeFileSync(target,out.join('\n')+'\n');
console.log('已生成',target,'（'+cards.length+' 张，'+out.length+' 行）');
