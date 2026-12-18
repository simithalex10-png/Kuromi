(()=>{'use strict';
const root=document.getElementById('sl3d-canvas');
if(!root)return;
const $=id=>document.getElementById(id);
const savedKey='sanrioAdventureV1';
const friends=[
{id:'kitty',name:'Hello Kitty',color:0xffc5d9,accent:0xff6b9d,x:-8,z:-5,shape:'bow',line:'Vamos deixar esta ilha ainda mais bonita?'},
{id:'melody',name:'My Melody',color:0xffb7d0,accent:0xf08eb5,x:7,z:-7,shape:'hood',line:'Encontrei flores novas perto do lago!'},
{id:'kuromi',name:'Kuromi',color:0x343044,accent:0xb59be8,x:9,z:5,shape:'ears',line:'Aposto que você não encontra todas as estrelas!'},
{id:'cinnamoroll',name:'Cinnamoroll',color:0xe8f4ff,accent:0x9dcdf4,x:-8,z:7,shape:'ears',line:'Vamos passear pelas nuvens?'},
{id:'pompompurin',name:'Pompompurin',color:0xf3c978,accent:0xc58b45,x:0,z:-10,shape:'cap',line:'Depois da aventura, podemos fazer um piquenique!'}
];
let scene,camera,renderer,player,clock,raf=0,active=false,ready=false;
let move={up:false,down:false,left:false,right:false},stars=[],npcs=[],collected=new Set(),met=new Set(),lastReward=0,nearest=null;
let state={stars:[],friends:[]};
try{state=Object.assign(state,JSON.parse(localStorage.getItem(savedKey)||'{}'));collected=new Set(state.stars||[]);met=new Set(state.friends||[])}catch(e){}
const say=t=>{$('sl3d-message').textContent=t};
const life=()=>window.SanrioLife;
function persist(){state={stars:[...collected],friends:[...met]};try{localStorage.setItem(savedKey,JSON.stringify(state))}catch(e){};updateHud()}
function updateHud(){$('sl3d-stars').textContent='⭐ '+collected.size+' / 8';$('sl3d-friends').textContent='♡ '+met.size+' / 5';const s=life()?.getState?.();$('sl3d-coins').textContent='💗 '+(s?.coins??0);$('sl3d-quest-text').textContent=collected.size>=8&&met.size>=3?'Missão concluída! Você descobriu os segredos das ilhas. ✨':'Encontre '+Math.max(0,8-collected.size)+' estrelas e converse com '+Math.max(0,3-met.size)+' amigas.'}
function material(color,rough=.8){return new THREE.MeshStandardMaterial({color,roughness:rough})}
function addMesh(parent,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function buddy(color,accent){const g=new THREE.Group(),skin=material(0xfff0e8),main=material(color),detail=material(accent),dark=material(0x453849);
const body=addMesh(g,new THREE.SphereGeometry(.48,20,16),main,0,.75,0);body.scale.set(.82,1.05,.62);
const head=addMesh(g,new THREE.SphereGeometry(.63,24,20),skin,0,1.65,0);head.scale.set(1,.92,.78);
for(const x of [-.22,.22])addMesh(g,new THREE.SphereGeometry(.045,10,8),dark,x,1.68,.59);
const nose=addMesh(g,new THREE.SphereGeometry(.055,10,8),detail,0,1.52,.62);
const ear1=addMesh(g,new THREE.SphereGeometry(.25,16,12),main,-.43,2.15,0);ear1.scale.set(.62,1.3,.48);ear1.rotation.z=-.3;
const ear2=addMesh(g,new THREE.SphereGeometry(.25,16,12),main,.43,2.15,0);ear2.scale.set(.62,1.3,.48);ear2.rotation.z=.3;
const accessory=addMesh(g,new THREE.SphereGeometry(.2,14,12),detail,.34,2.08,.43);accessory.scale.set(1.35,.7,.45);
for(const x of [-.22,.22]){const leg=addMesh(g,new THREE.SphereGeometry(.19,12,10),main,x,.22,0);leg.scale.set(1,.8,1)}
g.userData.head=head;g.userData.body=body;return g}
function island(){const grass=material(0x9bd9b2),sand=material(0xf8dfbd),base=addMesh(scene,new THREE.CylinderGeometry(16,18,1.5,64),sand,0,-.85,0);base.scale.z=.78;addMesh(scene,new THREE.CylinderGeometry(15.8,16.4,.42,64),grass,0,-.05,0).scale.z=.78;
const pathMat=material(0xf7e8db);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const p=addMesh(scene,new THREE.CylinderGeometry(.8,.9,.08,12),pathMat,Math.cos(a)*5,.2,Math.sin(a)*5);p.scale.z=.8}
const water=addMesh(scene,new THREE.CylinderGeometry(4.2,4.4,.12,48),material(0x9edcf1),0,.12,0);water.scale.z=.8;
for(let i=0;i<22;i++){const a=i*2.399,r=8+(i%4)*1.2,x=Math.cos(a)*r,z=Math.sin(a)*r*.78;if(Math.hypot(x,z)<5)continue;const trunk=addMesh(scene,new THREE.CylinderGeometry(.12,.18,.9,8),material(0x9b704e),x,.55,z);addMesh(scene,new THREE.SphereGeometry(.72,12,10),material(i%2?0x9bd8aa:0xb9e4bd),x,1.45,z)}
for(let i=0;i<24;i++){const a=i*2.4,r=3+(i%5)*2.4,x=Math.cos(a)*r,z=Math.sin(a)*r*.78;const f=addMesh(scene,new THREE.SphereGeometry(.13,10,8),material([0xffb6d2,0xffe69c,0xcbb8f4][i%3]),x,.32,z);f.scale.set(1,.45,1)}
}
function makeStar(id,x,z){const g=new THREE.Group();const m=addMesh(g,new THREE.OctahedronGeometry(.38,1),material(0xffd76d,.35),0,0,0);m.rotation.z=.2;g.position.set(x,.8,z);scene.add(g);stars.push({id,mesh:g,baseY:.8})}
function build(){
if(!window.THREE){$('sl3d-loading').textContent='O motor 3D não carregou. Verifique a conexão e recarregue a página.';return}
scene=new THREE.Scene();scene.background=new THREE.Color(0xbde7f6);scene.fog=new THREE.Fog(0xbde7f6,24,48);
camera=new THREE.PerspectiveCamera(48,1,.1,100);camera.position.set(0,7,11);
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}catch(error){$('sl3d-loading').style.display='grid';$('sl3d-loading').textContent='Este navegador não conseguiu iniciar o modo 3D. Tente recarregar a página ou liberar a aceleração gráfica.';return}renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x8db49c,2));const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-7,14,8);scene.add(sun);
island();player=buddy(0xf3c4db,0xc58be0);player.position.set(0,.15,11);scene.add(player);
friends.forEach(f=>{const g=buddy(f.color,f.accent);g.position.set(f.x,.15,f.z);scene.add(g);npcs.push({data:f,mesh:g})});
[[-11,-2],[-5,-10],[4,-3],[11,-1],[7,10],[-4,9],[0,5],[12,7]].forEach((p,i)=>{if(!collected.has('s'+i))makeStar('s'+i,p[0],p[1])});
clock=new THREE.Clock();resize();$('sl3d-loading').style.display='none';ready=true;updateHud();animate()}
function resize(){if(!renderer)return;const w=Math.max(280,root.clientWidth),h=Math.max(260,Math.min(520,root.clientWidth*.62));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function animate(){if(!active||!ready)return;raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);const speed=4.4*dt;let dx=(move.right?1:0)-(move.left?1:0),dz=(move.down?1:0)-(move.up?1:0);if(dx||dz){const len=Math.hypot(dx,dz);dx/=len;dz/=len;player.position.x+=dx*speed;player.position.z+=dz*speed;player.rotation.y=Math.atan2(dx,dz);player.userData.body.rotation.x=Math.sin(clock.elapsedTime*12)*.08;player.userData.head.rotation.z=Math.sin(clock.elapsedTime*5)*.035}
player.position.x=Math.max(-14,Math.min(14,player.position.x));player.position.z=Math.max(-13,Math.min(13,player.position.z));
camera.position.x+=(player.position.x*.55-camera.position.x)*Math.min(1,dt*3);camera.position.z+=(player.position.z+8-camera.position.z)*Math.min(1,dt*3);camera.lookAt(player.position.x,.7,player.position.z-1);
npcs.forEach(n=>{n.mesh.rotation.y+=dt*.25;n.mesh.position.y=.15+Math.sin(clock.elapsedTime*2+n.data.x)*.08});
stars.forEach(s=>{s.mesh.rotation.y+=dt*1.8;s.mesh.position.y=s.baseY+Math.sin(clock.elapsedTime*3+Number(s.id.slice(1)))*.13});
nearest=null;let best=3.4;npcs.forEach(n=>{const d=player.position.distanceTo(n.mesh.position);if(d<best){best=d;nearest=n}});
$('sl3d-talk').disabled=!nearest;
stars.slice().forEach(s=>{if(player.position.distanceTo(s.mesh.position)<1.25){collected.add(s.id);scene.remove(s.mesh);stars=stars.filter(x=>x!==s);persist();const api=life();api?.addCoins?.(5);api?.addXp?.(8);api?.addItem?.({id:'dream-star',name:'Estrela dos Sonhos',rarity:'incomum'});say('Você encontrou uma Estrela dos Sonhos! +5 corações ✨');if(collected.size===8)say('Todas as estrelas foram encontradas! A ilha inteira está brilhando! 🌟')}});renderer.render(scene,camera)}
function setActive(on){active=on;if(active&&ready){clock.getDelta();animate()}else{cancelAnimationFrame(raf);raf=0;move={up:false,down:false,left:false,right:false}}}
function talk(){if(!nearest){say('Chegue mais perto de uma amiga para conversar.');return}const f=nearest.data;if(!met.has(f.id)){met.add(f.id);persist();life()?.addFriendship?.(f.id,2);life()?.addXp?.(12);life()?.addCoins?.(8);life()?.addItem?.({id:'friend-memory-'+f.id,name:'Lembrança de '+f.name,rarity:'especial'});say(f.name+': “'+f.line+'” Você ganhou uma lembrança e +8 corações! 💗')}else say(f.name+': “Que bom passear com você outra vez!” ♡');if(met.size>=3&&collected.size>=8)say('MISSÃO COMPLETA! Você explorou as ilhas, encontrou todas as estrelas e fez novas amizades! 🎉')}
function hint(){if(!player)return;const targets=npcs.filter(n=>!met.has(n.data.id)).sort((a,b)=>player.position.distanceTo(a.mesh.position)-player.position.distanceTo(b.mesh.position));if(!targets.length){say('Você já conversou com todas as amigas! Explore o restante da ilha.');return}const n=targets[0];say('A amiga mais próxima é '+n.data.name+'. Caminhe até ela: '+Math.round(player.position.distanceTo(n.mesh.position))+' passos de distância.')}
document.querySelectorAll('[data-sl3d-move]').forEach(b=>{const k=b.dataset.sl3dMove;const start=e=>{e.preventDefault();move[k]=true;b.setPointerCapture?.(e.pointerId)};const stop=e=>{e.preventDefault();move[k]=false};b.addEventListener('pointerdown',start);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,stop))});
const keys={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
window.addEventListener('keydown',e=>{if(keys[e.key]&&$('adventure3d')?.classList.contains('active')){e.preventDefault();move[keys[e.key]]=true}});window.addEventListener('keyup',e=>{if(keys[e.key])move[keys[e.key]]=false});window.addEventListener('blur',()=>move={up:false,down:false,left:false,right:false});
$('sl3d-talk').addEventListener('click',talk);$('sl3d-hint').addEventListener('click',hint);$('sl3d-reset').addEventListener('click',()=>{if(player){player.position.set(0,.15,11);say('Você voltou para a praça central. 🌷')}});
document.addEventListener('click',e=>{const go=e.target.closest('[data-go]');if(go?.dataset.go==='adventure3d'){if(!ready)build();setActive(true)}else if(go&&$('adventure3d')?.classList.contains('active'))setActive(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setActive(false);else if($('adventure3d')?.classList.contains('active'))setActive(true)});
if('ResizeObserver'in window)new ResizeObserver(resize).observe(root);else window.addEventListener('resize',resize);
life()?.subscribe?.(updateHud);updateHud();
})();