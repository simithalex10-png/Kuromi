/* Sanrio Life Core v1 — estado compartilhado, progresso e painel do jogador. */
(()=>{'use strict';
const KEY='sanrioLifeCore_v1';
const today=()=>new Date().toLocaleDateString('en-CA');
const defaults=()=>({version:1,createdAt:Date.now(),coins:120,xp:0,level:1,friendship:{kitty:0,melody:0,kuromi:0,cinnamoroll:0,pompompurin:0},inventory:[{id:'heart-sticker',name:'Adesivo de coração',type:'sticker',rarity:'comum',qty:1}],collections:[],achievements:[],quests:{date:today(),daily:[{id:'visit-world',title:'Visite o Meu Mundinho',detail:'Explore o mapa e visite um lugar.',reward:20,done:false},{id:'play-game',title:'Hora de brincar',detail:'Jogue um dos minijogos disponíveis.',reward:25,done:false},{id:'make-friend',title:'Um gesto de carinho',detail:'Converse com uma personagem.',reward:15,done:false}]},settings:{music:true,sfx:true,reducedMotion:false},home:{wallpaper:'clouds',furniture:[]},photos:[],history:[]});
function load(){try{const raw=JSON.parse(localStorage.getItem(KEY));if(!raw||typeof raw!=='object')return defaults();const d=defaults();return {...d,...raw,friendship:{...d.friendship,...raw.friendship},settings:{...d.settings,...raw.settings},quests:raw.quests?.date===today()?raw.quests:d.quests,inventory:Array.isArray(raw.inventory)?raw.inventory:d.inventory,collections:Array.isArray(raw.collections)?raw.collections:[],achievements:Array.isArray(raw.achievements)?raw.achievements:[],history:Array.isArray(raw.history)?raw.history:[]};}catch(e){return defaults()}}
let state=load();let listeners=new Set();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){console.warn('Sanrio Life: não foi possível salvar',e);return false}}
function emit(type,detail={}){listeners.forEach(fn=>{try{fn({type,detail,state:api.getState()})}catch(e){console.error(e)}});document.dispatchEvent(new CustomEvent('sanrio:life',{detail:{type,...detail}}));}
function snapshot(){return JSON.parse(JSON.stringify(state))}
function addXp(amount,reason='atividade'){amount=Math.max(0,Math.floor(Number(amount)||0));state.xp+=amount;let old=state.level;while(state.xp>=state.level*100)state.level++;state.history.unshift({type:'xp',amount,reason,at:Date.now()});state.history=state.history.slice(0,80);save();emit('xp',{amount,reason,levelUp:state.level>old});return state.level>old}
function addCoins(amount,reason='recompensa'){state.coins=Math.max(0,state.coins+Math.floor(Number(amount)||0));state.history.unshift({type:'coins',amount,reason,at:Date.now()});state.history=state.history.slice(0,80);save();emit('coins',{amount,reason})}
function addFriendship(character,amount=1){if(!(character in state.friendship))return false;state.friendship[character]=Math.max(0,state.friendship[character]+Math.floor(amount));save();emit('friendship',{character,amount});return true}
function addItem(item){if(!item||!item.id)return false;const found=state.inventory.find(x=>x.id===item.id);if(found)found.qty=(found.qty||1)+(item.qty||1);else state.inventory.push({...item,qty:item.qty||1});save();emit('inventory',{item});return true}
function completeQuest(id){const q=state.quests.daily.find(x=>x.id===id);if(!q||q.done)return false;q.done=true;state.coins+=q.reward;state.xp+=q.reward;while(state.xp>=state.level*100)state.level++;save();emit('quest',{id,reward:q.reward});return true}
function claimDaily(){if(state.quests.date!==today())state.quests=defaults().quests;const q=state.quests.daily.find(x=>x.id==='visit-world');if(q&&!q.done)completeQuest(q.id);else return false;return true}
const api={getState:snapshot,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},addXp,addCoins,addFriendship,addItem,completeQuest,claimDaily,save,reset(){state=defaults();save();emit('reset')},KEY};
window.SanrioLife=api;
function mount(){
 if(document.getElementById('sanrio-life-view'))return;
 const nav=document.querySelector('.bottom-nav');const main=document.querySelector('#mainContent');if(!nav||!main)return;
 const btn=document.createElement('button');btn.type='button';btn.dataset.go='sanrio-life';btn.innerHTML='<span>🎀</span>Minha Vida';nav.appendChild(btn);
 const view=document.createElement('section');view.className='view';view.id='sanrio-life-view';view.innerHTML=`
 <button class="back" data-go="home">← Voltar ao início</button>
 <div class="kicker">seu cantinho pessoal</div><h1 class="title">Sanrio Life 🎀</h1>
 <p class="lead">Seu progresso, suas amizades e suas pequenas conquistas em um só lugar.</p>
 <div class="sl-profile">
  <div class="sl-profile-head"><div class="sl-avatar">♡</div><div><small>PERFIL DE AVENTUREIRA</small><h2>Minha jornada</h2><span id="sl-level">Nível 1 · Exploradora</span></div><div class="sl-wallet" id="sl-wallet">💗 120</div></div>
  <div class="sl-xp"><div><span>Experiência</span><b id="sl-xp">0 / 100 XP</b></div><div class="sl-track"><i id="sl-xpbar"></i></div></div>
 </div>
 <div class="sl-grid">
  <article class="sl-card"><div class="sl-card-title">🌷 Amizades <small>carinho construído nas aventuras</small></div><div id="sl-friends" class="sl-friends"></div></article>
  <article class="sl-card"><div class="sl-card-title">🎁 Inventário <small>itens que você já encontrou</small></div><div id="sl-inventory" class="sl-items"></div></article>
 </div>
 <article class="sl-card sl-quests"><div class="sl-card-title">✨ Missões de hoje <small>complete atividades e receba recompensas</small></div><div id="sl-quests"></div></article>
 <article class="sl-card"><div class="sl-card-title">🏆 Coleção e conquistas</div><p id="sl-achievements" class="sl-muted">Suas próximas lembranças começam com uma aventura.</p><div class="sl-actions"><button type="button" id="sl-visit">🌈 Explorar o mundo</button><button type="button" id="sl-reset">Reiniciar perfil</button></div></article>
 <p class="sl-footnote">O progresso fica salvo neste navegador e neste aparelho. Ainda não há sincronização entre dispositivos.</p>`;
 main.appendChild(view);
 function render(){
 const s=snapshot();const next=s.level*100;document.getElementById('sl-level').textContent='Nível '+s.level+' · '+(s.level<3?'Exploradora':s.level<6?'Aventureira':'Estrela Sanrio');document.getElementById('sl-wallet').textContent='💗 '+s.coins;document.getElementById('sl-xp').textContent=(s.xp%100)+' / '+next+' XP';document.getElementById('sl-xpbar').style.width=((s.xp%100))+'%';
 const names={kitty:'Hello Kitty',melody:'My Melody',kuromi:'Kuromi',cinnamoroll:'Cinnamoroll',pompompurin:'Pompompurin'};
 document.getElementById('sl-friends').innerHTML=Object.entries(s.friendship).map(([id,n])=>'<div class="sl-friend"><span>'+names[id]+'</span><b>♡ '+n+'</b></div>').join('');
 document.getElementById('sl-inventory').innerHTML=s.inventory.length?s.inventory.map(it=>'<div class="sl-item"><span>🎀 '+it.name+'</span><small>'+it.rarity+' · ×'+it.qty+'</small></div>').join(''):'<p class="sl-muted">Seu inventário está vazio.</p>';
 document.getElementById('sl-quests').innerHTML=s.quests.daily.map(q=>'<div class="sl-quest '+(q.done?'is-done':'')+'"><div><b>'+(q.done?'✓ ':'')+q.title+'</b><small>'+q.detail+'</small></div><button type="button" data-quest="'+q.id+'" '+(q.done?'disabled':'')+'>'+(q.done?'Concluída':'+'+q.reward+' 💗')+'</button></div>').join('');
 document.getElementById('sl-achievements').textContent=s.achievements.length?s.achievements.join(' · '):'Nenhuma conquista desbloqueada ainda. Continue explorando!';
 }
 view.addEventListener('click',e=>{const q=e.target.closest('[data-quest]');if(q&&completeQuest(q.dataset.quest)){render();return}});
 document.getElementById('sl-visit').addEventListener('click',()=>{if(window.go)window.go('world');else document.querySelector('[data-go="world"]')?.click()});
 document.getElementById('sl-reset').addEventListener('click',()=>{if(confirm('Reiniciar todo o progresso do Sanrio Life neste aparelho?')){api.reset();render()}});
 api.subscribe(render);
 document.addEventListener('click',e=>{const friend=e.target.closest('[data-friend]');if(!friend)return;const key=friend.dataset.friend;if(api.addFriendship(key,1)){const quest=state.quests.daily.find(x=>x.id==='make-friend');if(quest&&!quest.done)completeQuest(quest.id);}});
 if(typeof window.awardGame==='function'&&!window.awardGame.__sanrioLifeWrapped){const original=window.awardGame;const wrapped=function(...args){const result=original.apply(this,args);api.addXp(10,'minijogo');const q=state.quests.daily.find(x=>x.id==='play-game');if(q&&!q.done)completeQuest(q.id);return result};wrapped.__sanrioLifeWrapped=true;window.awardGame=wrapped;}
 const worldQuest=state.quests.daily.find(x=>x.id==='visit-world');if(worldQuest&&!worldQuest.done){document.addEventListener('click',e=>{if(e.target.closest('[data-go="world"]'))completeQuest('visit-world')},{once:true});}
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();