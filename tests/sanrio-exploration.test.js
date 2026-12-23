'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('exploration math normalizes diagonal movement',()=>{
 const window={};const document={readyState:'loading',addEventListener(){}};
 vm.runInNewContext(fs.readFileSync('js/sanrio-exploration.js','utf8'),{window,document,localStorage:{getItem(){return null}},console,Math,Set});
 const v=window.SanrioExplorationMath.normalize(1,1);
 assert.ok(Math.abs(v.x-Math.SQRT1_2)<1e-10);
 assert.ok(Math.abs(v.z-Math.SQRT1_2)<1e-10);
 assert.ok(Math.abs(Math.hypot(v.x,v.z)-1)<1e-10);
});
test('exploration movement clamps the player to the world boundary',()=>{
 const window={};const document={readyState:'loading',addEventListener(){}};
 vm.runInNewContext(fs.readFileSync('js/sanrio-exploration.js','utf8'),{window,document,localStorage:{getItem(){return null}},console,Math,Set});
 assert.equal(window.SanrioExplorationMath.clamp(9,-4.18,4.18),4.18);
 assert.equal(window.SanrioExplorationMath.clamp(-9,-4.18,4.18),-4.18);
});
test('solid scenery blocks overlapping player positions',()=>{
 const window={};const document={readyState:'loading',addEventListener(){}};
 vm.runInNewContext(fs.readFileSync('js/sanrio-exploration.js','utf8'),{window,document,localStorage:{getItem(){return null}},console,Math,Set});
 const obstacle=[{x:1,z:2,w:1,d:1}];
 assert.equal(window.SanrioExplorationMath.collides(1,2,.32,obstacle),true);
 assert.equal(window.SanrioExplorationMath.collides(3,3,.32,obstacle),false);
});
test('exploration controller exposes a non-official avatar fallback marker in source',()=>{
 const source=fs.readFileSync('js/sanrio-exploration.js','utf8');
 assert.match(source,/Avatar provisório/);
 assert.match(source,/userData\.fallback=true/);
});

test('exploration exposes matching dialogue entries for all five 3D friends',()=>{
 const source=fs.readFileSync('js/sanrio-exploration.js','utf8');
 for(const id of ['kitty','melody','kuromi','cinnamoroll','pompompurin']) assert.ok(source.includes("id:'"+id+"'"), 'missing exploration id '+id);
 for(const name of ['Hello Kitty','My Melody','Kuromi','Cinnamoroll','Pompompurin']) assert.ok(source.includes("name:'"+name+"'"), 'missing dialogue for '+name);
});

test('exploration declares persistent dream-star collectibles and central rewards',()=>{
 const source=fs.readFileSync('js/sanrio-exploration.js','utf8');
 assert.match(source,/const starLocations=\[/);
 assert.ok(source.includes("'exploration-star-'+star.id"));
 assert.match(source,/remainingStars/);
 assert.match(source,/ex-stars/);
});
