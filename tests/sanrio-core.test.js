'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function boot(storage={}){
 const values=new Map(Object.entries(storage));
 const localStorage={getItem:key=>values.has(key)?values.get(key):null,setItem:(key,value)=>values.set(key,String(value))};
 const document={readyState:'loading',addEventListener(){},dispatchEvent(){}};
 const window={};
 const context={window,document,localStorage,CustomEvent:function(type,init){this.type=type;this.detail=init?.detail},console,Date,Math,JSON,Number,String,Object,Array,Set};
 vm.runInNewContext(fs.readFileSync('js/sanrio-core.js','utf8'),context,{filename:'sanrio-core.js'});
 return {api:window.SanrioLife,values,localStorage};
}

test('initial state and currency operations stay within valid bounds',()=>{
 const {api}=boot();
 assert.equal(api.getState().coins,120);
 assert.equal(api.spendCoins(30),true);
 assert.equal(api.getState().coins,90);
 assert.equal(api.spendCoins(1000),false);
 assert.equal(api.getState().coins,90);
 api.addCoins(-500);
 assert.equal(api.getState().coins,0);
});

test('friendship and inventory reject malformed input',()=>{
 const {api}=boot();
 assert.equal(api.addFriendship('unknown',5),false);
 assert.equal(api.addFriendship('kitty',Number.NaN),false);
 assert.equal(api.addItem({id:'<img>',name:'<script>alert(1)</script>',qty:1}),true);
 assert.equal(api.getState().inventory.length,2);
 assert.equal(api.addItem({id:'',name:'item'}),false);
});

test('daily quests can only pay once',()=>{
 const {api}=boot();
 assert.equal(api.completeQuest('visit-world'),true);
 assert.equal(api.getState().coins,140);
 assert.equal(api.completeQuest('visit-world'),false);
 assert.equal(api.getState().coins,140);
});

test('photo storage accepts bounded raster data URLs only',()=>{
 const {api}=boot();
 assert.equal(api.savePhoto('data:image/svg+xml;base64,PHN2Zz4='),false);
 assert.equal(api.savePhoto('data:image/png;base64,AAAA'),true);
 assert.equal(api.getState().photos.length,1);
 assert.equal(api.savePhoto('data:image/png;base64,'+'A'.repeat(1500000)),false);
});

test('persisted state is normalized instead of trusting corrupt values',()=>{
 const {api}=boot({sanrioLifeCore_v2:JSON.stringify({coins:-20,xp:'NaN',level:0,friendship:{kitty:'bad',kuromi:12},inventory:[{id:'ok',name:'Item',qty:-8},null],home:{plants:'Infinity'},photos:[{data:'javascript:alert(1)'}]})});
 const state=api.getState();
 assert.equal(state.coins,0);
 assert.equal(state.xp,0);
 assert.equal(state.level,1);
 assert.equal(state.friendship.kitty,0);
 assert.equal(state.friendship.kuromi,12);
 assert.equal(state.inventory[0].qty,1);
 assert.equal(state.home.plants,0);
 assert.equal(state.photos.length,0);
});


test('inventory quantity and collection identifiers stay bounded',()=>{
 const {api}=boot();
 assert.equal(api.addItem({id:'heart-sticker',name:'Adesivo de coração',qty:10000}),true);
 assert.equal(api.getState().inventory[0].qty,9999);
 assert.equal(api.addCollection(''),false);
 assert.equal(api.addCollection(null),false);
 assert.equal(api.addCollection('x'.repeat(101)),false);
 assert.equal(api.addCollection('fav-kuromi'),true);
 assert.equal(api.addCollection('fav-kuromi'),false);
});

test('failed core mutations roll back coins, XP, friendship, inventory, home and quests',()=>{
 const {api,localStorage}=boot();
 const before=api.getState();
 localStorage.setItem=()=>{throw new Error('quota exceeded')};
 assert.equal(api.addCoins(25),false);
 assert.equal(api.addXp(25),false);
 assert.equal(api.spendCoins(10),false);
 assert.equal(api.addFriendship('kitty',2),false);
 assert.equal(api.addItem({id:'quota-item',name:'Item de teste'}),false);
 assert.equal(api.setHome('wallpaper','berry'),false);
 assert.equal(api.completeQuest('visit-world'),false);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getState())),JSON.parse(JSON.stringify(before)));
});

test('failed reward claim preserves previously persisted reward identifiers',()=>{
 const {api,localStorage}=boot();
 assert.equal(api.claimReward('already-claimed'),true);
 localStorage.setItem=()=>{throw new Error('quota exceeded')};
 assert.equal(api.claimReward('new-reward'),false);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getState().claimedRewards)),['already-claimed']);
});

test('failed photo persistence rolls back instead of showing an unsaved photo',()=>{
 const {api,localStorage}=boot();
 localStorage.setItem=()=>{throw new Error('quota exceeded')};
 assert.equal(api.savePhoto('data:image/jpeg;base64,AAAA'),false);
 assert.equal(api.getState().photos.length,0);
});


test('XP progress reflects the current level threshold instead of using a fixed modulo',()=>{
 const {api}=boot();
 api.addXp(150);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getProgress())),{level:2,total:150,current:50,required:100,percent:50});
 api.addXp(150);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getProgress())),{level:4,total:300,current:0,required:100,percent:0});
 api.addXp(150);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getProgress())),{level:5,total:450,current:50,required:100,percent:50});
});


test('reward claims are idempotent and persist in the central player state',()=>{
 const {api,values}=boot();
 assert.equal(api.claimReward('exploration-friend-kitty'),true);
 assert.equal(api.claimReward('exploration-friend-kitty'),false);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getState().claimedRewards)),['exploration-friend-kitty']);
 const restored=boot({sanrioLifeCore_v2:values.get('sanrioLifeCore_v2')});
 assert.equal(restored.api.claimReward('exploration-friend-kitty'),false);
 assert.equal(restored.api.claimReward('exploration-friend-kuromi'),true);
});

test('exploration reward claims atomically grant coins and XP exactly once',()=>{
 const {api,values}=boot();
 assert.equal(api.claimReward('exploration-star-northwest',{coins:5,xp:8}),true);
 assert.equal(api.getState().coins,125);
 assert.equal(api.getState().xp,8);
 assert.equal(api.claimReward('exploration-star-northwest',{coins:500,xp:500}),false);
 assert.equal(api.getState().coins,125);
 assert.equal(api.getState().xp,8);
 const restored=boot({sanrioLifeCore_v2:values.get('sanrioLifeCore_v2')});
 assert.equal(restored.api.claimReward('exploration-star-northwest',{coins:5,xp:8}),false);
 assert.equal(restored.api.getState().coins,125);
});

test('exploration reward and ledger roll back together when storage fails',()=>{
 const {api,localStorage}=boot();
 const before=api.getState();
 localStorage.setItem=()=>{throw new Error('quota exceeded')};
 assert.equal(api.claimReward('exploration-star-northwest',{coins:5,xp:8}),false);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getState())),JSON.parse(JSON.stringify(before)));
});

test('reward claims reject invalid identifiers and roll back when storage fails',()=>{
 const {api,localStorage}=boot();
 assert.equal(api.claimReward(''),false);
 assert.equal(api.claimReward('x'.repeat(121)),false);
 localStorage.setItem=()=>{throw new Error('quota exceeded')};
 assert.equal(api.claimReward('unique-reward'),false);
 assert.equal(api.getState().claimedRewards.length,0);
});


test('NPC first-meeting reward atomically grants friendship and daily quest exactly once',()=>{
 const {api,values}=boot();
 assert.equal(api.claimReward('exploration-friend-kuromi',{friendship:{kuromi:2},quest:'make-friend'}),true);
 const state=api.getState();
 assert.equal(state.friendship.kuromi,2);
 assert.equal(state.quests.daily.find(q=>q.id==='make-friend').done,true);
 assert.equal(state.coins,135);
 assert.equal(state.xp,15);
 assert.equal(api.claimReward('exploration-friend-kuromi',{friendship:{kuromi:2},quest:'make-friend'}),false);
 assert.equal(api.getState().friendship.kuromi,2);
 assert.equal(api.getState().coins,135);
 const restored=boot({sanrioLifeCore_v2:values.get('sanrioLifeCore_v2')});
 assert.equal(restored.api.getState().friendship.kuromi,2);
 assert.equal(restored.api.getState().quests.daily.find(q=>q.id==='make-friend').done,true);
});

test('NPC reward rejects unknown friendship and quest targets without mutating state',()=>{
 const {api}=boot();
 const before=api.getState();
 assert.equal(api.claimReward('invalid-friend',{friendship:{unknown:2}}),false);
 assert.equal(api.claimReward('invalid-quest',{friendship:{kitty:2},quest:'missing-quest'}),false);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getState())),JSON.parse(JSON.stringify(before)));
});

test('NPC friendship, quest reward and claim ledger roll back together when storage fails',()=>{
 const {api,localStorage}=boot();
 const before=api.getState();
 localStorage.setItem=()=>{throw new Error('quota exceeded')};
 assert.equal(api.claimReward('exploration-friend-melody',{friendship:{melody:2},quest:'make-friend'}),false);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getState())),JSON.parse(JSON.stringify(before)));
});


test('NPC reward rejects negative friendship amounts without mutating state',()=>{
 const {api}=boot();
 const before=api.getState();
 assert.equal(api.claimReward('negative-friendship',{friendship:{kitty:-1}}),false);
 assert.deepEqual(JSON.parse(JSON.stringify(api.getState())),JSON.parse(JSON.stringify(before)));
});
