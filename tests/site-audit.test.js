'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');

test('scripts inline têm sintaxe válida individualmente e em sequência',()=>{
 const blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/\bsrc=/.test(m[1])).map(m=>m[2]);
 assert.ok(blocks.length>=4);
 blocks.forEach((source,index)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'inline-'+index+'.js'})));
 assert.doesNotThrow(()=>new vm.Script(blocks.join('\n;\n')));
});

test('recursos locais referenciados existem',()=>{
 const refs=[];
 for(const m of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)=["']([^"']+)["'][^>]*>/gi)){
  const ref=m[1];
  if(/^https?:|^data:|^#/.test(ref))continue;
  refs.push(ref.split(/[?#]/)[0].replace(/^\.\//,''));
 }
 const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
 for(const icon of manifest.icons||[])refs.push(icon.src.replace(/^\.\//,''));
 for(const ref of new Set(refs))assert.ok(fs.existsSync(ref),'recurso local ausente: '+ref);
});

test('destinos de navegação apontam para telas existentes',()=>{
 const views=[...html.matchAll(/<(?:section|main|div)\b(?=[^>]*\bclass=["'][^"']*\bview\b)(?=[^>]*\bid=["']([^"']+)["'])[^>]*>/gi)].map(m=>m[1]);
 const destinations=[...html.matchAll(/\bdata-go=["']([^"']+)["']/g)].map(m=>m[1]);
 assert.ok(views.length&&destinations.length);
 for(const target of destinations)assert.ok(views.includes(target),'destino sem tela: '+target);
 const calls=[...html.matchAll(/\bgo\(['"]([^'"]+)['"]\)/g)].map(m=>m[1]);
 for(const target of calls)if(target!=='sanrio-life')assert.ok(views.includes(target),'go() sem tela: '+target);
});

test('IDs não se repetem',()=>{
 const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);
 const duplicates=ids.filter((id,index)=>ids.indexOf(id)!==index);
 assert.deepEqual([...new Set(duplicates)],[]);
});

test('controles de interface têm referências a controladores',()=>{
 const blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/\bsrc=/.test(m[1])).map(m=>m[2]);
 const js=blocks.join('\n');
 for(const attr of ['data-go','data-place','data-story','data-game-open','data-world-move','data-world-action','data-world-character','data-studio-tab','data-theme','data-album-tab','data-memory-level','data-topping'])assert.ok(js.includes(attr),'controlador ausente: '+attr);
});

test('seletores usados como coleções usam querySelectorAll',()=>{
 const blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/\bsrc=/.test(m[1])).map(m=>m[2]);
 const js=blocks.join('\n');
 const misuse=js.match(/(?<!\$)\$\([^)]*\)\.(?:forEach|map|filter|find|some|every|reduce)\(/g)||[];
 assert.deepEqual(misuse,[],'querySelector retorna um elemento, não uma coleção: '+misuse.join(', '));
});

test('helpers DOM singular e plural permanecem distintos',()=>{
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/\bsrc=/.test(m[1])).map(m=>m[2]);
 const js=scripts.join('\n');
 assert.match(js,/const \$=s=>document\.querySelector\(s\),\$\$=s=>\[\.\.\.document\.querySelectorAll\(s\)\]/);
 assert.doesNotMatch(js,/\$\$\$/,'referência com três cifrões não existe no helper DOM');
});


test('orbe pulsante central permanece removido do palco 3D e halos do hero ficam ocultos',()=>{
 const marker=html.indexOf('/* Removido o grande orbe central');
 const next=html.indexOf('function makeSanrioFriend',marker);
 assert.ok(marker>=0&&next>marker,'marcador de remoção do orbe central ausente');
 const gap=html.slice(marker,next);
 assert.doesNotMatch(gap,/new THREE\.Mesh|SphereGeometry|RingGeometry|TorusGeometry/,'uma geometria decorativa voltou a ocupar o centro antes dos personagens');
 assert.match(html,/#duo\.hero-duo:before,#duo\.hero-duo:after,#duo\.hero-duo \.friend-aura\{content:none!important;display:none!important\}/,'pseudo-elementos e halos do hero devem permanecer desligados');
});


test('service worker atualiza recursos publicados em vez de servir CSS/JS antigos primeiro',()=>{
 const sw=fs.readFileSync('sw.js','utf8');
 assert.match(sw,/sanrio-life-shell-v7/,'a versão do cache precisa invalidar a versão anterior');
 assert.match(sw,/\.\/js\/sanrio-exploration\.js/,'o controlador de exploração precisa estar disponível no cache offline');
 assert.match(sw,/sanrio-life-polish\.css/,'o CSS de acabamento precisa entrar no cache offline');
 assert.match(sw,/const response=await fetch\(request\)/,'os recursos devem tentar a rede antes do cache');
 assert.match(sw,/catch\(error\)\{\s*const cached=await cache\.match\(request\)/,'o cache deve ser usado como fallback offline');
 assert.doesNotMatch(sw,/if\(cached\)\{event\.waitUntil\(network\.catch/,'não pode retornar cache antigo enquanto atualiza em segundo plano');
});


test('indisponibilidade de WebGL não derruba a inicialização do site',()=>{
 assert.match(html,/try\{threeRenderer=new THREE\.WebGLRenderer/);
 assert.match(html,/threeStarted=false;\$\('#threeLoading'\)\.textContent='Seu navegador não conseguiu iniciar o 3D/);
 assert.match(html,/3D indisponível neste aparelho/);
});

test('personagens 3D têm detalhes próprios e animação de interação',()=>{
 assert.match(html,/makeSanrioFriend\('Hello Kitty'[\s\S]*?\},'cat'\)/);
 assert.match(html,/makeSanrioFriend\('My Melody'[\s\S]*?innerEar:[\s\S]*?\},'bunny'\)/);
 assert.match(html,/makeSanrioFriend\('Kuromi'[\s\S]*?\},'jester'\)/);
 assert.match(html,/name==='Hello Kitty'[\s\S]*?whisker/);
 assert.match(html,/name==='Kuromi'[\s\S]*?skull/);
 assert.match(html,/waveUntil/);
 assert.match(html,/armMeshes/);
});


test('estúdio de memórias comprime a foto e usa rollback transacional no estado central',()=>{
 const core=fs.readFileSync('js/sanrio-core.js','utf8');
 assert.match(core,/toDataURL\('image\/jpeg',\.78\)/);
 assert.match(core,/id="sl-photo-status"[^>]*aria-live="polite"/);
 assert.match(core,/if\(!persisted\)state=JSON\.parse\(JSON\.stringify\(lastPersistedState\)\)/);
 assert.match(core,/return emit\('photo'\)/);
});


test('mundo 3D remove o estado de carregamento e anuncia quando está pronto',()=>{
 assert.match(html,/threeClock=new THREE\.Clock\(\);resizeThree\(\);mount\.dataset\.ready='true';\$\('#threeLoading'\)\.textContent='🌸 Cenário 3D carregado!'/);
 assert.match(html,/\$\('#threeLoading'\)\.classList\.add\('done'\)/);
 assert.doesNotMatch(html,/threeClock=new THREE\.Clock\(\);threeClock=new THREE\.Clock\(\)/);
});


test('decorative pseudo-elements are disabled on the home hero parent',()=>{
 assert.match(fs.readFileSync('css/sanrio-life-polish.css','utf8'),/#home > \.hero::before,[\s\S]*?#home > \.hero::after\{[\s\S]*?content:none!important;[\s\S]*?display:none!important;/);
});
