'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');

test('todos os scripts inline têm sintaxe válida, inclusive em sequência',()=>{
 const blocks=[...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)].filter(m=>!/\\bsrc=/.test(m[1])).map(m=>m[2]);
 assert.ok(blocks.length>=4,'scripts inline esperados foram encontrados');
 blocks.forEach((source,index)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'index.inline.'+index+'.js'})));
 assert.doesNotThrow(()=>new vm.Script(blocks.join('\\n;\\n'),{filename:'index.inline.combined.js'}));
});

test('arquivos locais referenciados por scripts, estilos e manifest existem',()=>{
 const refs=[];
 for(const m of html.matchAll(/<(?:script|link)\\b[^>]*?(?:src|href)=["']([^"']+)["'][^>]*>/gi)){
  const ref=m[1];
  if(ref.startsWith('http:')||ref.startsWith('https:')||ref.startsWith('data:')||ref.startsWith('#'))continue;
  refs.push(ref.split(/[?#]/)[0].replace(/^\\.\\//,''));
 }
 const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
 for(const icon of manifest.icons||[])refs.push(icon.src.replace(/^\\.\\//,''));
 for(const ref of new Set(refs))assert.ok(fs.existsSync(ref),'recurso local ausente: '+ref);
});

test('todos os destinos de navegação apontam para uma tela existente',()=>{
 const viewIds=[...html.matchAll(/<(?:section|main|div)\\b(?=[^>]*\\bclass=["'][^"']*\\bview\\b)(?=[^>]*\\bid=["']([^"']+)["'])[^>]*>/gi)].map(m=>m[1]);
 assert.ok(viewIds.length>0,'nenhuma tela .view encontrada');
 const destinations=[...html.matchAll(/\\bdata-go=["']([^"']+)["']/g)].map(m=>m[1]);
 assert.ok(destinations.length>0,'nenhum controle data-go encontrado');
 for(const target of destinations)assert.ok(viewIds.includes(target),'destino sem tela: '+target);
 const calls=[...html.matchAll(/\\bgo\\(['"]([^'"]+)['"]\\)/g)].map(m=>m[1]);
 for(const target of calls)if(target!=='sanrio-life')assert.ok(viewIds.includes(target),'go() aponta para tela inexistente: '+target);
});

test('IDs HTML não se repetem e não há formulários com botões submit acidentais',()=>{
 const ids=[...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(m=>m[1]);
 const duplicates=ids.filter((id,index)=>ids.indexOf(id)!==index);
 assert.deepEqual([...new Set(duplicates)],[]);
 assert.equal((html.match(/<form\\b/gi)||[]).length,0,'revise botões dentro de formulários');
});

test('os principais sistemas interativos têm controladores conectados',()=>{
 const blocks=[...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)].filter(m=>!/\\bsrc=/.test(m[1])).map(m=>m[2]);
 const js=blocks.join('\\n');
 const expected=['data-go','data-place','data-story','data-game-open','data-world-move','data-world-action','data-world-character','data-studio-tab','data-theme','data-album-tab','data-memory-level','data-topping'];
 for(const attr of expected)assert.ok(js.includes(attr),'controlador ausente para '+attr);
});
