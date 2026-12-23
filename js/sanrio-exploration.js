(()=>{'use strict';
const KEY='sanrioExplorationRewards_v1';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const normalize=(x,z)=>{const m=Math.hypot(x,z);return m>1?{x:x/m,z:z/m}:{x,z}};
const collides=(x,z,r,obstacles)=>obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
window.SanrioExplorationMath={clamp,normalize,collides};
const $=id=>document.getElementById(id);
let mounted=false,active=false,player=null,frame=0,last=0,keys=new Set(),stick={x:0,z:0},cameraYaw=0,zoom=6,dialogue=null,nearby=null,claimed={};
const speed=3.25,radius=.32,bounds=4.18;
const obstacles=[{x:-3.15,z:-.9,w:.85,d:.85},{x:3.05,z:1.05,w:1,d:.75},{x:.15,z:2.6,w:1.15,d:.55},{x:-.8,z:-2.9,w:.8,d:.8}];
const friends=[
{id:'kitty',name:'Hello Kitty',x:-2.25,z:.35,line:'Olá! Que bom encontrar você por aqui. Vamos deixar esta praça ainda mais bonita?',reply:'Adoro quando fazemos coisas boas juntos!'},
{id:'melody',name:'My Melody',x:2.15,z:.45,line:'Oi! Eu estava cuidando das flores. Você gosta deste jardim?',reply:'Fico feliz que tenha vindo conversar comigo!'},
{id:'kuromi',name:'Kuromi',x:0,z:-2.35,line:'Ei! Estava achando que você não teria coragem de vir falar comigo.',reply:'Hehe. Você até que é uma boa companhia.'}
];
function readClaims(){try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}}
function saveClaims(){try{localStorage.setItem(KEY,JSON.stringify(claimed))}catch{}}
function addStyles(){if($('sanrio-explore-style'))return;const s=document.createElement('style');s.id='sanrio-explore-style';s.textContent=`
#sanrio-explore-hud{position:absolute;inset:10px;z-index:5;pointer-events:none;display:none;font:800 12px 'DM Sans',sans-serif;color:#594361}
#sanrio-explore-hud.active{display:block}
#sanrio-explore-hud .ex-top{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
#sanrio-explore-hud .ex-pill{background:#fffE;padding:9px 12px;border:1px solid #fff;border-radius:15px;box-shadow:0 4px 16px #59436120}
#sanrio-explore-hud button{pointer-events:auto;border:1px solid #fff;background:#fffF;color:#634d70;border-radius:14px;padding:10px 13px;font-weight:900}
#sanrio-explore-hud .ex-bottom{position:absolute;inset:auto 0 0;display:flex;justify-content:space-between;align-items:end;gap:12px}
#sanrio-explore-hud .ex-stick{width:116px;height:116px;border-radius:50%;background:#fff9;border:2px solid #fff;pointer-events:auto;touch-action:none;position:relative;box-shadow:0 5px 18px #59436120}
#sanrio-explore-hud .ex-knob{position:absolute;width:46px;height:46px;left:33px;top:33px;border-radius:50%;background:linear-gradient(145deg,#f7c8df,#c9b6ef);box-shadow:0 3px 10px #59436130}
#sanrio-explore-hud .ex-actions{display:flex;flex-direction:column;gap:8px;align-items:end}
#sanrio-explore-hud .ex-talk{background:#fff!important;max-width:min(310px,70vw);text-align:left;line-height:1.45}
#sanrio-explore-hud .ex-talk[hidden]{display:none}
#sanrio-explore-hud .ex-hint{font-size:10px;color:#8c7796;margin-top:4px}
#threeMount{position:relative}
@media(max-width:600px){#sanrio-explore-hud{inset:7px}#sanrio-explore-hud .ex-stick{width:104px;height:104px}#sanrio-explore-hud .ex-knob{left:28px;top:28px}#sanrio-explore-hud .ex-pill{padding:7px 9px;font-size:10px}}
`;document.head.append(s)}
function makePlayer(){const g=new THREE.Group();const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.72});const body=new THREE.Mesh(new THREE.SphereGeometry(.34,18,14),mat(0xffc8df));body.scale.set(.82,1.05,.7);body.position.y=.65;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.31,20,16),mat(0xfff5fa));head.position.y=1.18;g.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.325,18,14),mat(0x8c72a7));hair.scale.set(1,.72,.95);hair.position.set(0,1.31,-.035);g.add(hair);const eyeMat=mat(0x49394e);for(const x of [-.105,.105]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),eyeMat);eye.position.set(x,1.19,.29);g.add(eye)}const footMat=mat(0x725d85);for(const x of [-.15,.15]){const foot=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),footMat);foot.scale.set(1,.65,1.3);foot.position.set(x,.17,.04);g.add(foot)}g.userData.step=0;g.userData.fallback=true;g.position.set(0,0,3.55);return g}
function mount(){if(mounted)return;const panel=$('studio-world3d'),mount=$('threeMount');if(!panel||!mount)return;mounted=true;addStyles();const hud=document.createElement('div');hud.id='sanrio-explore-hud';hud.innerHTML='<div class="ex-top"><div class="ex-pill">🌸 Praça central <span id="ex-coords"></span><div class="ex-hint">WASD / setas · Arraste para girar a câmera</div></div><button id="ex-exit" type="button">Sair da exploração</button></div><div class="ex-bottom"><div class="ex-stick" id="ex-stick" aria-label="Joystick virtual"><div class="ex-knob" id="ex-knob"></div></div><div class="ex-actions"><div class="ex-pill" id="ex-hintbox">Explore e aproxime-se de alguém.</div><button id="ex-interact" type="button" disabled>♡ Interagir</button><div class="ex-talk" id="ex-talk" hidden></div></div></div>';
mount.append(hud);$('ex-exit').addEventListener('click',()=>setActive(false));$('ex-interact').addEventListener('click',interact);const stickEl=$('ex-stick'),knob=$('ex-knob');let pointer=null;const resetStick=()=>{stick={x:0,z:0};knob.style.transform='translate(0,0)';pointer=null};stickEl.addEventListener('pointerdown',e=>{pointer=e.pointerId;stickEl.setPointerCapture(pointer);moveStick(e)});stickEl.addEventListener('pointermove',e=>{if(pointer===e.pointerId)moveStick(e)});stickEl.addEventListener('pointerup',resetStick);stickEl.addEventListener('pointercancel',resetStick);function moveStick(e){const r=stickEl.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),m=Math.hypot(dx,dy),max=r.width*.34,k=m>max?max/m:1;stick={x:dx*k/max,z:dy*k/max};knob.style.transform='translate('+dx*k+'px,'+dy*k+'px)'}
document.addEventListener('keydown',e=>{if(!active)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);e.preventDefault()}if(k==='e'||k===' '){e.preventDefault();interact()}if(k==='escape')setActive(false)});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();resetStick()});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();resetStick();stopLoop()}else if(active)startLoop()});
mount.addEventListener('wheel',e=>{if(!active)return;zoom=clamp(zoom+Math.sign(e.deltaY)*.5,4,8);e.preventDefault()},{passive:false});
}
function setActive(value){active=!!value;if(!mounted)mount();const hud=$('sanrio-explore-hud');if(!hud)return;hud.classList.toggle('active',active);if(active){startThreeWorld();if(!threeScene||!threeRenderer)return;claimed=readClaims();if(!player){player=makePlayer();threeScene.add(player)}player.visible=true;threeGroup.visible=true;dialogue=null;updateHUD();startLoop();}else{stopLoop();keys.clear();stick={x:0,z:0};if(player)player.visible=false;const talk=$('ex-talk');if(talk)talk.hidden=true;}}
function updateHUD(){const h=$('ex-hintbox'),btn=$('ex-interact');if(!h||!btn)return;const near=nearby;h.textContent=near?'💗 '+near.name+' está por perto.':'Explore e aproxime-se de alguém.';btn.disabled=!near;btn.textContent=near?'♡ Conversar com '+near.name:'♡ Interagir';const c=$('ex-coords');if(c&&player)c.textContent=' · '+player.position.x.toFixed(1)+', '+player.position.z.toFixed(1)}
function interact(){if(!active||!nearby)return;const f=nearby;const box=$('ex-talk');if(!box)return;const first=!claimed[f.id];if(first){claimed[f.id]=new Date().toISOString().slice(0,10);saveClaims();if(window.SanrioLife){window.SanrioLife.addFriendship(f.id,2);window.SanrioLife.completeQuest('make-friend')}box.textContent=f.name+': '+f.line+' Você ganhou +2 de amizade!'}else box.textContent=f.name+': '+f.reply;box.hidden=false;const target=threeGroup.children.find(o=>o.userData.friendName===f.name);if(target)target.userData.waveUntil=threeClock.elapsedTime+1.4;updateHUD()}
function update(dt){if(!player||!active)return;let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stick.x,z=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+stick.z;const dir=normalize(x,z),moving=Math.hypot(dir.x,dir.z)>.01;const oldX=player.position.x,oldZ=player.position.z;const nx=clamp(oldX+dir.x*speed*dt,-bounds,bounds),nz=clamp(oldZ+dir.z*speed*dt,-bounds,bounds);if(!collides(nx,oldZ,radius,obstacles))player.position.x=nx;if(!collides(player.position.x,nz,radius,obstacles))player.position.z=nz;if(moving){player.rotation.y=Math.atan2(dir.x,dir.z);player.userData.step+=dt*10;player.position.y=.025+Math.abs(Math.sin(player.userData.step))*.045}else player.position.y=0;
const cameraAngle=player.rotation.y+cameraYaw;const desired=new THREE.Vector3(player.position.x-Math.sin(cameraAngle)*zoom,3.1,player.position.z-Math.cos(cameraAngle)*zoom);threeCamera.position.lerp(desired,Math.min(1,dt*5));threeCamera.lookAt(player.position.x,.9,player.position.z);
nearby=null;for(const f of friends){const d=Math.hypot(player.position.x-f.x,player.position.z-f.z);if(d<1.45&&(!nearby||d<nearby.distance))nearby={...f,distance:d}}updateHUD()}
function tick(t){if(!active||!threeRenderer||!threeScene)return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;update(dt);threeRenderer.render(threeScene,threeCamera);frame=requestAnimationFrame(tick)}
function startLoop(){if(!active||frame)return;last=performance.now();frame=requestAnimationFrame(tick)}
function stopLoop(){if(frame)cancelAnimationFrame(frame);frame=0}
window.SanrioExploration={enter:()=>setActive(true),exit:()=>setActive(false),get active(){return active},get player(){return player}};
function waitForThree(){mount();const panel=$('studio-world3d');if(panel&&!panel.querySelector('#ex-enter')){const btn=document.createElement('button');btn.id='ex-enter';btn.type='button';btn.className='cta';btn.textContent='🕹️ Entrar na exploração';btn.addEventListener('click',()=>setActive(true));const status=$('threeStatus');if(status&&status.parentElement)status.parentElement.append(btn);else panel.append(btn)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',waitForThree,{once:true});else waitForThree();
})();