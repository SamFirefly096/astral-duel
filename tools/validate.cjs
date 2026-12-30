#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
require(path.join(root,'rules.js'));
require(path.join(root,'model.js'));
const file=process.argv[2];
try{
 if(!file)throw Error('缺少待校验的牌库文件');
 const list=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
 const base=JSON.parse(fs.readFileSync(path.join(root,'cards.json'),'utf8').replace(/^\uFEFF/,''));
 if(!Array.isArray(list)||list.length!==base.length)throw Error('卡牌数量必须保持 '+base.length+' 张');
 if(list.map(c=>c.id).join(',')!==base.map(c=>c.id).join(','))throw Error('卡牌编号与顺序必须保持不变');
 Forge.validate(list,base);
 console.log(JSON.stringify({ok:true,count:list.length}));
}catch(e){console.error(JSON.stringify({ok:false,error:e.message}));process.exitCode=1}
