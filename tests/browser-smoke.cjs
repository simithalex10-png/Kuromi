'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const { chromium }=require('playwright');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
function serve(){
 return http.createServer((req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end();return}
  if(pathname==='/')pathname='/index.html';
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep)&&file!==path.join(root,'index.html')){res.writeHead(403).end();return}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end('Not found');return}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(data)});
 });
}
(async()=>{
 const server=serve();await new Promise(resolve=>server.listen(4173,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const pageErrors=[],failedLocal=[];
  page.on('pageerror',e=>pageErrors.push(e.stack||e.message));
  page.on('requestfailed',r=>{if(r.url().startsWith('http://127.0.0.1:4173/'))failedLocal.push(r.url()+' '+(r.failure()?.errorText||''))});
  const response=await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200,'home não carregou');
  await page.waitForFunction(()=>document.readyState==='complete',null,{timeout:15000});
  const boot=await page.evaluate(()=>({ready:document.readyState,core:!!window.SanrioLife,nav:!!document.querySelector('.bottom-nav'),main:!!document.querySelector('#mainContent'),view:!!document.querySelector('#sanrio-life-view')}));
  if(!boot.view)throw new Error('Sanrio Life não iniciou: '+JSON.stringify(boot)+'; pageErrors='+pageErrors.join(' | '));
  const heroDecoration=await page.locator('#duo.hero-duo').evaluate(el=>({
   before:getComputedStyle(el,'::before').display,
   after:getComputedStyle(el,'::after').display,
   aura:!!el.querySelector('.friend-aura')
  }));
  assert.equal(heroDecoration.before,'none','pseudo-elemento frontal do hero reapareceu');
  assert.equal(heroDecoration.after,'none','pseudo-elemento traseiro do hero reapareceu');
  assert.equal(heroDecoration.aura,false,'halo circular decorativo reapareceu junto das personagens');
  const homeHeroDecoration=await page.locator('#home > .hero').evaluate(el=>({
   before:getComputedStyle(el,'::before').display,
   after:getComputedStyle(el,'::after').display,
   beforeContent:getComputedStyle(el,'::before').content,
   afterContent:getComputedStyle(el,'::after').content
  }));
  assert.equal(homeHeroDecoration.before,'none','decoração circular ::before do hero pai reapareceu');
  assert.equal(homeHeroDecoration.after,'none','círculo decorativo ::after ainda cobre a foto das personagens');
  assert.equal(homeHeroDecoration.beforeContent,'none','conteúdo ::before ainda está ativo no hero pai');
  assert.equal(homeHeroDecoration.afterContent,'none','conteúdo ::after ainda está ativo no hero pai');
  const navTargets=await page.locator('[data-go]').evaluateAll(els=>[...new Set(els.map(e=>e.dataset.go))]);
  for(const target of navTargets){
   await page.locator('[data-go="'+target+'"]').first().evaluate(el=>el.click());
   await page.waitForFunction(id=>{const el=document.getElementById(id==='sanrio-life'?'sanrio-life-view':id);return !!el&&el.classList.contains('active')},target,{timeout:3000}).catch(()=>{throw new Error('Navegação não abriu a tela: '+target)});
  }
  await page.locator('[data-go="map"]').first().evaluate(el=>el.click());
  const places=await page.locator('[data-place]').evaluateAll(els=>[...new Set(els.map(e=>e.dataset.place))]);
  for(const place of places){
   await page.locator('[data-place="'+place+'"]').first().evaluate(el=>el.click());
   await page.waitForFunction(()=>document.getElementById('place')?.classList.contains('active')&&document.getElementById('ptitle')?.textContent.trim().length>0,null,{timeout:3000}).catch(()=>{throw new Error('Destino do mapa não abriu: '+place)});
  }
  await page.locator('[data-go="studio"]').first().evaluate(el=>el.click());
  const tabs=await page.locator('[data-studio-tab]').evaluateAll(els=>els.map(e=>e.dataset.studioTab));
  for(const tab of tabs){
   await page.locator('[data-studio-tab="'+tab+'"]').click();
   const panelState=await page.evaluate(t=>({studioActive:document.getElementById('studio')?.classList.contains('active'),panelHidden:document.getElementById('studio-'+t)?.hidden,panelClass:document.getElementById('studio-'+t)?.className,buttonActive:document.querySelector('[data-studio-tab="'+t+'"]')?.className}),tab);
   assert.equal(await page.locator('#studio-'+tab).isVisible(),true,'Aba do ateliê não abriu: '+tab+' state='+JSON.stringify(panelState)+' pageErrors='+pageErrors.join(' | '));
  }
  await page.locator('[data-studio-tab="gallery"]').click();
  const themes=await page.locator('[data-theme]').evaluateAll(els=>els.map(e=>e.dataset.theme));
  for(const theme of themes){
   await page.locator('[data-theme="'+theme+'"]').click();
   assert.equal(await page.locator('[data-theme="'+theme+'"]').evaluate(el=>el.classList.contains('active')),true,'Tema 3D não selecionado: '+theme);
  }
  await page.locator('#galleryEnter').click();
  await page.waitForFunction(()=>document.getElementById('studio-world3d')?.hidden===false,null,{timeout:3000});
  await page.locator('[data-studio-tab="world3d"]').click();
  await page.waitForTimeout(1200);
  const three=await page.evaluate(()=>({available:!!window.THREE,canvas:!!document.querySelector('#threeMount canvas'),canvasWidth:document.querySelector('#threeMount canvas')?.width||0,canvasHeight:document.querySelector('#threeMount canvas')?.height||0,loadingDone:document.querySelector('#threeLoading')?.classList.contains('done')||false,ready:document.querySelector('#threeMount')?.dataset.ready==='true',status:document.querySelector('#threeStatus')?.textContent||'',characters:typeof threeGroup!=='undefined'?threeGroup.children.filter(o=>o.userData.friendName).map(o=>({name:o.userData.friendName,arms:o.userData.armMeshes?.length||0})):[]}));
  if(three.available){
   assert.ok(three.canvas,'Three.js carregou, mas o canvas 3D não foi criado.');
   assert.ok(three.canvasWidth>0&&three.canvasHeight>0,'Canvas 3D sem dimensões de renderização.');
   assert.equal(three.loadingDone,true,'A tela 3D ainda está presa no estado de carregamento.');
   assert.equal(three.ready,true,'O cenário não marcou sua inicialização como concluída.');
   assert.deepEqual(three.characters.map(c=>c.name).sort(),['Cinnamoroll','Hello Kitty','Kuromi','My Melody','Pompompurin'],'Os cinco personagens 3D não foram montados.');
   assert.ok(three.characters.every(c=>c.arms===2),'Personagens 3D sem os dois braços animáveis.');
   for(const name of ['Hello Kitty','My Melody','Kuromi','Cinnamoroll','Pompompurin']){
    const interaction=await page.evaluate(character=>{
     const friend=threeGroup.children.find(o=>o.userData.friendName===character);
     const point=friend.localToWorld(new THREE.Vector3(0,1.45,0)).project(threeCamera);
     const rect=threeRenderer.domElement.getBoundingClientRect();
     const x=rect.left+(point.x+1)*rect.width/2,y=rect.top+(1-point.y)*rect.height/2;
     threeRenderer.domElement.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:x,clientY:y}));
     return {status:document.getElementById('threeStatus').textContent,waveUntil:friend.userData.waveUntil,elapsed:threeClock.elapsedTime};
    },name);
    assert.ok(interaction.status.includes(name),'Toque no personagem 3D não acionou a interação: '+name);
    assert.ok(interaction.waveUntil>interaction.elapsed,'Personagem não iniciou a animação de aceno: '+name);
   }
  }else assert.match(three.status,/biblioteca 3D|carregar/i,'Sem Three.js, a tela não informou a indisponibilidade.');
  await page.waitForFunction(()=>!!window.SanrioExploration,null,{timeout:5000});
  await page.evaluate(()=>SanrioExploration.enter());
  await page.waitForFunction(()=>document.getElementById('sanrio-explore-hud')?.classList.contains('active'),null,{timeout:3000});
  const explorationStart=await page.evaluate(()=>({active:SanrioExploration.active,player:!!SanrioExploration.player,joystick:!!document.getElementById('ex-stick'),starsCounter:!!document.getElementById('ex-stars'),remainingStars:SanrioExploration.remainingStars,interactDisabled:document.getElementById('ex-interact').disabled}));
  assert.equal(explorationStart.active,true,'Modo de exploração não iniciou');
  assert.equal(explorationStart.player,true,'Avatar provisório não foi criado');
  assert.equal(explorationStart.joystick,true,'Joystick móvel não foi criado');
   assert.equal(explorationStart.starsCounter,true,'Contador de estrelas não foi criado');
  assert.equal(explorationStart.remainingStars,8,'A exploração não começou com oito estrelas disponíveis');
  await page.evaluate(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'w',bubbles:true,cancelable:true}));document.dispatchEvent(new KeyboardEvent('keydown',{key:'d',bubbles:true,cancelable:true}))});
  await page.waitForFunction(()=>SanrioExploration.player.position.x>0&&SanrioExploration.player.position.z<3.55,null,{timeout:3000});
  await page.evaluate(()=>{document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{key:'d',bubbles:true}))});
  const moved=await page.evaluate(()=>({x:SanrioExploration.player.position.x,z:SanrioExploration.player.position.z}));
  assert.ok(moved.x>0&&moved.z<3.55,'Controles de teclado não moveram o personagem diagonalmente: '+JSON.stringify(moved));
  await page.evaluate(()=>SanrioExploration.player.position.set(0,0,-2.35));
  await page.waitForFunction(()=>SanrioExploration.nearby?.id==='kuromi'&&!document.getElementById('ex-interact').disabled,null,{timeout:3000}).catch(async()=>{
   const state=await page.evaluate(()=>({active:SanrioExploration.active,position:{x:SanrioExploration.player?.position.x,z:SanrioExploration.player?.position.z},nearby:SanrioExploration.nearby,buttonDisabled:document.getElementById('ex-interact')?.disabled,lastUpdateAt:SanrioExploration.lastUpdateAt,frame:SanrioExploration.frame,keys:SanrioExploration.keys}));
   throw new Error('Proximidade não atualizou: '+JSON.stringify(state));
  });
  assert.equal(await page.locator('#ex-interact').isEnabled(),true,'Interação por proximidade não foi ativada');
  await page.locator('#ex-interact').click();
  const friendshipAfterTalk=await page.evaluate(()=>SanrioLife.getState().friendship.kuromi);
  assert.equal(friendshipAfterTalk,2,'Conversa inicial não atualizou a amizade no estado central');
  await page.locator('#ex-interact').click();
  assert.equal(await page.evaluate(()=>SanrioLife.getState().friendship.kuromi),2,'Repetir conversa duplicou a recompensa de amizade');
  const beforeStar=await page.evaluate(()=>({coins:SanrioLife.getState().coins,xp:SanrioLife.getState().xp}));
  await page.evaluate(()=>SanrioExploration.player.position.set(-3.55,0,3.55));
  await page.waitForFunction(()=>SanrioLife.getState().claimedRewards.includes('exploration-star-northwest'),null,{timeout:3000});
  const afterStar=await page.evaluate(()=>({coins:SanrioLife.getState().coins,xp:SanrioLife.getState().xp,remaining:SanrioExploration.remainingStars}));
  assert.equal(afterStar.coins,beforeStar.coins+5,'Coleta da estrela não concedeu moedas');
  assert.equal(afterStar.xp,beforeStar.xp+8,'Coleta da estrela não concedeu XP');
  assert.equal(afterStar.remaining,7,'Coleta não atualizou o contador de estrelas');
  await page.locator('#ex-exit').click();
  assert.equal(await page.evaluate(()=>SanrioExploration.active),false,'Sair da exploração não encerrou o modo');
  await page.locator('[data-studio-tab="particles"]').click();
  await page.context().grantPermissions(['camera'],{origin:'http://127.0.0.1:4173'});
  const cameraRace=await page.evaluate(async()=>{
   const media=navigator.mediaDevices,original=media.getUserMedia;let calls=0;
   Object.defineProperty(media,'getUserMedia',{configurable:true,value:()=>{calls++;return new Promise((_,reject)=>setTimeout(()=>reject(Object.assign(new Error('simulated permission denial'),{name:'NotAllowedError'})),140))}});
   void window.startParticles();void window.startParticles();
   await new Promise(resolve=>setTimeout(resolve,35));const during=calls;
   await new Promise(resolve=>setTimeout(resolve,170));
   Object.defineProperty(media,'getUserMedia',{configurable:true,value:original});
   return {during,calls};
  });
  assert.equal(cameraRace.during,1,'Inicializações simultâneas solicitaram mais de um stream de câmera');
  assert.equal(cameraRace.calls,1,'A segunda tentativa duplicou getUserMedia');
  await page.locator('#cameraStart').click();
  await page.waitForFunction(()=>document.getElementById('particleVideo')?.videoWidth>0,null,{timeout:10000});
  await page.locator('#cameraStop').click();
  await page.locator('[data-go="stories"]').first().evaluate(el=>el.click());
  const storyIds=await page.locator('[data-story]').evaluateAll(els=>[...new Set(els.map(e=>e.dataset.story))]);
  for(const story of storyIds){
   await page.locator('[data-story="'+story+'"]').click();
   await page.waitForFunction(()=>document.getElementById('story')?.classList.contains('active')&&document.getElementById('stitle')?.textContent.trim().length>0,null,{timeout:3000});
   await page.locator('[data-go="stories"]').first().evaluate(el=>el.click());
  }
  await page.locator('[data-go="world"]').first().evaluate(el=>el.click());
  const worldCharacters=await page.locator('[data-world-character]').evaluateAll(els=>[...new Set(els.map(e=>e.dataset.worldCharacter))]);
  for(const character of worldCharacters){
   await page.locator('[data-world-character="'+character+'"]').click();
   assert.equal(await page.locator('[data-world-character="'+character+'"]').evaluate(el=>el.classList.contains('active')),true,'Personagem do mundo não selecionada: '+character);
  }
  await page.locator('#worldStoryStart').click();
  await page.waitForFunction(()=>document.getElementById('worldStory')?.hidden===false,null,{timeout:3000});
  assert.ok((await page.locator('#worldStoryTitle').textContent()).trim(),'História do mundo abriu sem título');
  const firstStoryProgress=(await page.locator('#worldStoryProgress').textContent()).trim();
  const firstStoryLine=(await page.locator('#worldStoryLine').textContent()).trim();
  await page.locator('#worldStoryChoices button').first().click();
  assert.notEqual((await page.locator('#worldStoryLine').textContent()).trim(),firstStoryLine,'Escolha da história não alterou a narrativa');
  assert.match((await page.locator('#worldStoryChoices button').first().textContent()).trim(),/Continuar a aventura/,'A escolha não apresentou a continuação do capítulo');
  await page.locator('#worldStoryChoices button').first().click();
  const nextStoryProgress=(await page.locator('#worldStoryProgress').textContent()).trim();
  assert.notEqual(nextStoryProgress,firstStoryProgress,'Continuar a história não avançou o capítulo');
  await page.locator('#worldStoryRestart').click();
  assert.equal((await page.locator('#worldStoryProgress').textContent()).trim(),firstStoryProgress,'Reiniciar história não voltou ao primeiro capítulo');
  await page.locator('#worldStoryClose').click();
  assert.equal(await page.locator('#worldStory').evaluate(el=>el.hidden),true,'Fechar história não ocultou o painel');
  await page.locator('[data-go="games"]').first().evaluate(el=>el.click());
  const playCharacters=await page.locator('[data-play-character]').evaluateAll(els=>[...new Set(els.map(e=>e.dataset.playCharacter))]);
  for(const character of playCharacters){
   await page.locator('[data-play-character="'+character+'"]').click();
   assert.equal(await page.locator('[data-play-character="'+character+'"]').evaluate(el=>el.classList.contains('active')),true,'Personagem do arcade não selecionada: '+character);
  }
  for(const game of ['dressup','quiz']){
   await page.locator('[data-game-open="'+game+'"]').click();
   assert.equal(await page.locator(game==='dressup'?'#dressupGame':'#quizGame').isVisible(),true,'Minijogo não abriu: '+game);
  }
  await page.locator('[data-go="album"]').first().evaluate(el=>el.click());
  await page.locator('[data-album-photo]').first().click();
  assert.equal(await page.locator('#albumViewer').isVisible(),true,'Visualizador de fotos não abriu');
  await page.locator('#albumClose').click();
  for(const tab of ['photos','memes','collections']){
   await page.locator('[data-album-tab="'+tab+'"]').click();
   assert.equal(await page.locator('#album-'+tab).isVisible(),true,'Aba do álbum não abriu: '+tab);
  }
  await page.locator('[data-go="memory"]').first().evaluate(el=>el.click());
  for(const level of ['4','6','8']){
   await page.locator('[data-memory-level="'+level+'"]').click();
   assert.equal(await page.locator('#memoryBoard .memory-card').count(),Number(level)*2,'Dificuldade de memória incorreta: '+level);
  }
  await page.locator('[data-go="sanrio-life"]').first().evaluate(el=>el.click());
  assert.equal(await page.locator('#sanrio-life-view').isVisible(),true,'Sanrio Life não abriu');
  for(const tab of ['city','home','museum','photo','arcade']){
   await page.locator('[data-life-tab="'+tab+'"]').click();
   assert.equal(await page.locator('#sl-panel-'+tab).isVisible(),true,'Aba Sanrio Life não abriu: '+tab);
  }
  await page.locator('#sl-cafe-start').click();
  assert.ok(await page.locator('#sl-game-stage [data-cafe]').count()>0,'Cafeteria não iniciou');
  await page.locator('#sl-game-stage [data-cafe]').first().evaluate(button=>{
   const title=document.querySelector('#sl-game-stage h3').textContent;
   const expected=title.includes('geleia')?'🍓':title.includes('chocolate')?'🍫':'🍰';
   const wrong=[...document.querySelectorAll('#sl-game-stage [data-cafe]')].find(item=>item.dataset.cafe!==expected);
   wrong.click();
  });
  assert.ok(await page.locator('#sl-game-stage #sl-cafe-start').isVisible(),'Erro da cafeteria não ofereceu nova tentativa');
  await page.locator('#sl-game-stage #sl-cafe-start').click();
  assert.equal(await page.locator('#sl-game-stage [data-cafe]').count(),3,'Botão de nova tentativa da cafeteria não reiniciou o pedido');
  await page.locator('#sl-game-stage [data-cafe]').first().evaluate(button=>{
   const title=document.querySelector('#sl-game-stage h3').textContent;
   const expected=title.includes('geleia')?'🍓':title.includes('chocolate')?'🍫':'🍰';
   document.querySelector('#sl-game-stage [data-cafe="'+expected+'"]')?.click();
  });
  assert.match(await page.locator('#sl-game-stage').textContent(),/Pedido perfeito/,'Resposta correta da cafeteria não concluiu o desafio');
  await page.locator('#sl-rhythm-start').click();
  const failedSequence=(await page.locator('#sl-game-stage .sl-rhythm-seq').textContent()).trim().split('　');
  await page.locator('#sl-rhythm-ready').click();
  assert.equal(await page.locator('#sl-game-stage [data-rhythm]').count(),3,'Ritmo não iniciou');
  const wrongSymbol=['💗','⭐','🌙'].find(symbol=>symbol!==failedSequence[0]);
  await page.locator('#sl-game-stage [data-rhythm="'+wrongSymbol+'"]').click();
  assert.ok(await page.locator('#sl-game-stage #sl-rhythm-start').isVisible(),'Erro de ritmo não ofereceu reinício');
  await page.locator('#sl-game-stage #sl-rhythm-start').click();
  assert.ok(await page.locator('#sl-game-stage .sl-rhythm-seq').isVisible(),'Botão de reinício do ritmo não iniciou nova sequência');
  const rhythmSequence=(await page.locator('#sl-game-stage .sl-rhythm-seq').textContent()).trim().split('　');
  await page.locator('#sl-rhythm-ready').click();
  assert.equal(await page.locator('#sl-game-stage [data-rhythm]').count(),3,'Ritmo reiniciado não avançou para a etapa de repetição');
  for(const symbol of rhythmSequence) await page.locator('#sl-game-stage [data-rhythm="'+symbol+'"]').click();
  assert.match(await page.locator('#sl-game-stage').textContent(),/Ritmo perfeito/,'Sequência correta não concluiu o minijogo');
  await page.locator('#sl-fashion-start').click();
  assert.equal(await page.locator('#sl-game-stage [data-fashion]').count(),3,'Desfile não iniciou');
  await page.locator('[data-life-tab="photo"]').click();
  const [photoDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#sl-photo-save').click()]);
  assert.equal(photoDownload.suggestedFilename(),'sanrio-memory.jpg','Foto não foi exportada como JPEG comprimido.');
  assert.equal(await page.locator('#sl-photo-gallery img').count(),1,'Foto salva não apareceu no álbum local.');
  assert.match(await page.locator('#sl-photo-status').textContent(),/salva no álbum/i,'O estado de salvamento da foto não foi informado.');
  const beforePersist=await page.evaluate(()=>SanrioLife.getState().coins);
  await page.evaluate(()=>{SanrioLife.addCoins(7);SanrioLife.addFriendship('kitty',2)});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.readyState==='complete'&&!!window.SanrioLife,null,{timeout:15000});
  await page.waitForFunction(()=>!!window.SanrioExploration,null,{timeout:5000});
  const afterPersist=await page.evaluate(()=>({coins:SanrioLife.getState().coins,kitty:SanrioLife.getState().friendship.kitty}));
  assert.equal(afterPersist.coins,beforePersist+7,'Moedas não persistiram após recarregar.');
  assert.equal(afterPersist.kitty,2,'Amizade não persistiu após recarregar.');
  await page.locator('[data-go="studio"]').first().evaluate(el=>el.click());
  await page.locator('[data-studio-tab="world3d"]').click();
  await page.evaluate(()=>SanrioExploration.enter());
  await page.waitForFunction(()=>document.getElementById('sanrio-explore-hud')?.classList.contains('active'),null,{timeout:3000});
  assert.equal(await page.evaluate(()=>SanrioExploration.remainingStars),7,'Estrela coletada reapareceu após recarregar a página');
  const coinsAfterStarReload=await page.evaluate(()=>SanrioLife.getState().coins);
  await page.evaluate(()=>SanrioExploration.player.position.set(-3.55,0,3.55));
  await page.waitForTimeout(180);
  assert.equal(await page.evaluate(()=>SanrioLife.getState().coins),coinsAfterStarReload,'A mesma estrela concedeu recompensa duplicada após reload');
  await page.evaluate(()=>SanrioExploration.exit());
  await page.locator('[data-go="sanrio-life"]').first().evaluate(el=>el.click());
  const originalCoins=await page.evaluate(()=>SanrioLife.getState().coins);
  page.once('dialog',dialog=>dialog.accept());
  const [invalidBackupDownload]=await Promise.all([
   page.waitForEvent('download'),
   page.locator('#sl-import').setInputFiles({name:'corrompido.json',mimeType:'application/json',buffer:Buffer.from('{')})
  ]);
  assert.equal(invalidBackupDownload.suggestedFilename(),'sanrio-life-pre-import-backup.json','Backup anterior não foi baixado antes da validação do arquivo.');
  await page.waitForFunction(()=>document.querySelector('#sl-vault-status')?.textContent.includes('JSON inválido'),null,{timeout:5000});
  assert.equal(await page.evaluate(()=>SanrioLife.getState().coins),originalCoins,'Arquivo corrompido alterou o progresso.');
  const modifiedBackup=await page.evaluate(()=>{
   const data=JSON.parse(SanrioSaveVault.exportSave(localStorage));
   const core=JSON.parse(data.entries.sanrioLifeCore_v2);
   core.coins=777;
   data.entries.sanrioLifeCore_v2=JSON.stringify(core);
   return JSON.stringify(data);
  });
  page.once('dialog',dialog=>dialog.accept());
  const [preImportDownload]=await Promise.all([
   page.waitForEvent('download'),
   page.locator('#sl-import').setInputFiles({name:'save-de-teste.json',mimeType:'application/json',buffer:Buffer.from(modifiedBackup)})
  ]);
  assert.equal(preImportDownload.suggestedFilename(),'sanrio-life-pre-import-backup.json','Backup anterior não foi exportado antes da restauração.');
  await page.waitForFunction(()=>window.SanrioLife?.getState().coins===777,null,{timeout:10000});
  assert.equal(await page.evaluate(()=>SanrioLife.getState().coins),777,'Save importado não foi aplicado após recarregar.');
  assert.deepEqual(failedLocal,[],'Recursos locais falharam: '+failedLocal.join(', '));
  assert.deepEqual(pageErrors,[],'Erros JavaScript em execução: '+pageErrors.join(' | '));
  process.stdout.write(JSON.stringify({status:'passed',viewport:'iPhone 390x844',navigationTargets:navTargets.length,mapDestinations:places.length,storyChoices:storyIds.length,worldCharacters:worldCharacters.length,playCharacters:playCharacters.length,studioTabs:tabs.length,three,themes:themes.length,camera:'fake-device-started-and-stopped',lifeTabs:5,lifeArcadeGames:3,jsErrors:pageErrors.length,localRequestFailures:failedLocal.length},null,2)+'\n');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exitCode=1});
