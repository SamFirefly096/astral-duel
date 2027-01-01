'use strict';
// Generate design/expansion-tree.md from cards.json and the six-pack target plan.
const fs=require('fs');
const path=require('path');
const cards=JSON.parse(fs.readFileSync(path.join(__dirname,'..','cards.json'),'utf8'));
const RARITIES=['普通','精良','稀有','传说'];
const TARGET_RARITIES=[49,36,27,23];
const PLAN=[
 {name:'黑塔空间站',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',13],['存护',13],['丰饶',13],['虚无',12]],neutral:45},
 {name:'雅利洛-VI号',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',13],['存护',12],['丰饶',13],['虚无',13]],neutral:45},
 {name:'仙舟罗浮',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',13],['存护',13],['丰饶',12],['虚无',13]],neutral:45},
 {name:'匹诺康尼',paths:[['毁灭',13],['巡猎',13],['智识',13],['同谐',12],['存护',13],['丰饶',13],['虚无',13]],neutral:45},
 {name:'翁法洛斯',paths:[['毁灭',11],['巡猎',11],['智识',11],['同谐',12],['存护',12],['丰饶',11],['虚无',11],['记忆',11]],neutral:45},
 {name:'二相乐园',paths:[['毁灭',10],['巡猎',10],['智识',10],['同谐',10],['存护',10],['丰饶',10],['虚无',10],['记忆',10],['欢愉',10]],neutral:45}
];
const byExpansion={};
for(const c of cards){
 const e=c.expansion||'未分类';
 byExpansion[e]=byExpansion[e]||[];
 byExpansion[e].push(c);
}
const countBy=(list,fn)=>list.reduce((m,c)=>{const k=fn(c);m[k]=(m[k]||0)+1;return m},{});
function rarityLine(cur){return RARITIES.map(r=>r+' '+(cur[r]||0)).join(' / ');}
const out=[];
out.push('# 命途对决 · 六扩展卡牌树');
out.push('');
out.push('> 数据源：`cards.json`（当前 '+cards.length+' 张）。目标：6×135＝810 张；目标稀有度每包 49 普通 / 36 精良 / 27 稀有 / 23 传说；命途按原作节奏 7→8→9 开放。');
out.push('');
out.push('当前卡牌总数：**'+cards.length+'**；职业命途牌 '+cards.filter(c=>c.path!=='中立').length+' 张，中立 '+cards.filter(c=>c.path==='中立').length+' 张。');
out.push('');
out.push('目标合计：职业 540、中立 270、总 810；目标稀有度 294 普通 / 216 精良 / 162 稀有 / 138 传说。当前稀有度：'+RARITIES.map(r=>r+' '+cards.filter(c=>c.rarity===r).length).join(' / ')+'。');
out.push('');
out.push('目标树尚需补 223 张命途牌，并做 32 张中立转职与稀有度重排；下表只做当前分类，不包含尚未编写的新卡。分类口径：1.0/1.1 标准光锥暂归黑塔空间站；1.0/1.1 角色与敌人按派系/地区归入黑塔、雅利洛或仙舟；1.2–1.6 与 2.4–2.7 归仙舟罗浮；2.0–2.3 归匹诺康尼；3.x 归翁法洛斯；4.x 归二相乐园；9 张无版本毁灭试作归黑塔空间站。');
out.push('');
for(const p of PLAN){
 const cur=byExpansion[p.name]||[];
 const pathMap=countBy(cur,c=>c.path);
 const rarityMap=countBy(cur,c=>c.rarity);
 const classCount=cur.filter(c=>c.path!=='中立').length;
 const neutralCount=cur.filter(c=>c.path==='中立').length;
 out.push('## '+p.name);
 out.push('');
 out.push('目标 135｜当前 '+cur.length+'｜待补 '+(135-cur.length)+'；职业 目标 90 / 当前 '+classCount+'；中立 目标 '+p.neutral+' / 当前 '+neutralCount+'；稀有度 目标 '+TARGET_RARITIES.join(' / ')+' / 当前 '+rarityLine(rarityMap));
 out.push('');
 const targetPaths=new Map(p.paths);
 const paths=[...p.paths.map(([k])=>k),'中立'];
 const extraPaths=[...new Set(cur.map(c=>c.path))].filter(k=>!paths.includes(k));
 for(const path of [...paths,...extraPaths]){
  const list=cur.filter(c=>c.path===path);
  const target=path==='中立'?p.neutral:(targetPaths.get(path)||0);
  out.push('### '+path+'（目标 '+target+' / 当前 '+list.length+'）');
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
out.push('| 扩展 | 目标总数 | 普通 | 精良 | 稀有 | 传说 | 命途牌 | 中立 | 待补 |');
out.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for(const p of PLAN){
 const cur=(byExpansion[p.name]||[]).length;
 out.push('| '+p.name+' | 135 | 49 | 36 | 27 | 23 | 90 | 45 | '+(135-cur)+' |');
}
out.push('| **合计** | **810** | **294** | **216** | **162** | **138** | **540** | **270** | **'+(810-cards.length)+'** |');
out.push('');
out.push('炉石模板参考：普通/精良/稀有/传说＝炉石普通/稀有/史诗/传说；常规 135 张扩展为 49/36/27/23。本项目九命途对应九职业；但前四包沿用原作 7 命途、翁法洛斯 8 命途、二相乐园 9 命途，故前四包职业牌在 7 命途间分摊。');
const target=path.join(__dirname,'..','design','expansion-tree.md');
fs.writeFileSync(target,out.join('\n')+'\n');
console.log('已生成',target,'（'+cards.length+' 张，'+out.length+' 行）');
