import test from 'node:test';
import assert from 'node:assert/strict';
import {PLOTS, HOUSE_KITS, PROJECTS, BUNDLES, emptyBuild, cleanBuild, applyBuild, checkPlacement, previewEdit, pointAt} from '../src/sweet-build.js';
import {createSweetHome} from '../src/sweet-home.js';
import {CATALOG} from '../src/sweet-assets/catalog.js';
const lot='jungle',c='#b68f65';
function setup(money=5000) {
 const b=emptyBuild(),wallet={money,stats:{spent:0}},session={};
 const run=(op,...args)=>applyBuild(b,op,[lot,...args],{wallet,session});
 const ok=(op,...args)=>{const a=run(op,...args);assert.ok(a.ok,op+' '+args+' '+a.message);return a;};
 const no=(op,...args)=>{const snapshot=structuredClone([b,wallet]);const a=run(op,...args);assert.equal(a.ok,false,op+' '+args);assert.deepEqual([b,wallet],snapshot);};
 ok('plotBuy');return {b,wallet,run,ok,no,session,get home(){return b.owned[lot];}};
}
test('Comfort • rotating a prefab rotates the footprint, entrance and furniture; old lots stay unchanged',()=>{
 for(const project of PROJECTS)for(let turn=0;turn<4;turn++){
  const t=setup(),args=[lot,project.id,turn,0,0],preview=previewEdit(t.b,'kitBuy',args);
  assert.ok(preview.ok,project.id+': '+preview.message);
  assert.equal(t.home.kit,null);
  t.ok('kitBuy',...args.slice(1));assert.deepEqual(t.home,preview.after);
  assert.deepEqual(cleanBuild(structuredClone(t.b)),t.b);
  const a=pointAt(t.home,0,3),bed=pointAt(t.home,-2,-1);
  assert.ok(t.home.objects.some(o=>o.kind==='bed'&&o.x===bed.x&&o.z===bed.z));
  t.no('place','chair',a.x,a.z,0,c);
  t.ok('surface','wall','#dddabb','brick');t.ok('surface','floor','#f5ede1','tile');
  t.ok('surface','roof','#487477','stone');
  assert.deepEqual(cleanBuild(structuredClone(t.b)),t.b);
 }
 const t=setup();t.no('kitBuy','hut',1,5,4);t.ok('kitBuy','hut',2,.5,.5);
 assert.equal(t.home.kitX,.5);assert.equal(t.home.kitZ,.5);
 assert.deepEqual(cleanBuild(t.b),t.b);
});
test('Comfort • rectangular fill, line joins, replacement, auto roof and batch collision rollback',()=>{
 const t=setup();
 t.ok('fill','floor',-2,-2,2,2,c);
 assert.equal(t.home.objects.length,4);assert.equal(t.home.objects[0].kind,'floor');
 t.ok('fill','line',-2,-2,2,-2,c);t.ok('fill','line',2,-2,2,2,c);
 t.ok('fill','line',2,2,-2,2,c);t.no('fill','cover',0,0,0,0,c);
 t.ok('fill','line',-2,2,-2,-2,c);
 t.ok('replace',t.home.objects[4].id,'door');
 t.ok('replace',t.home.objects[6].id,'window');
 t.no('replace',t.home.objects[0].id,'door');
 t.ok('fill','cover',0,0,0,0,c);
 assert.equal(t.home.objects.filter(o=>o.kind==='roof').length,4);
 t.no('fill','line',-4,-2,2,-2,c);
 t.no('fill','floor',-10,-9,3,3,c);
 t.ok('decorate',t.home.objects[4].id,'#764c39','plaster');
 assert.equal(t.home.objects.filter(o=>o.material==='plaster').length,8);
 assert.deepEqual(cleanBuild(t.b),t.b);
});
test('Comfort • switch grid off, move, retint, copy, sell, undo/redo with no extra credit',()=>{
 const t=setup();
 t.ok('place','lamp',.12,2.1,1,c,'free');const id=t.home.objects[0].id;
 t.ok('move',id,.34,2.2,2,'free');t.ok('paint',id,'#547773','linen');
 t.ok('place','lamp',-1,2,1,c,'linen');t.no('place','lamp',-1,2,1,c,'free');
 assert.deepEqual(cleanBuild(t.b),t.b);
 const before=t.wallet.money;t.ok('resell',id);t.no('resell',id);
 const after=t.wallet.money;assert.ok(after>before&&after-before<CATALOG.lamp.price);
 t.ok('undo');assert.equal(t.wallet.money,before);t.ok('redo');t.no('redo');assert.equal(t.wallet.money,after);
 assert.deepEqual(cleanBuild(t.b),t.b);
});
test('Comfort • six furnished sets adapt to the existing room, charged once as one undoable edit',()=>{
 assert.ok(BUNDLES.length>=6);
 for(const kit of BUNDLES){
  const t=setup();t.ok('kitBuy','hut');
  const before=structuredClone(t.home),saved=t.wallet.money;
  t.ok('bundle',kit.id,0,0,0);
  assert.equal(t.wallet.money,saved-kit.price);
  assert.ok(t.home.objects.length>=before.objects.length+3);
  assert.deepEqual(cleanBuild(t.b),t.b);
  t.ok('undo');assert.deepEqual(t.home,before);assert.equal(t.wallet.money,saved);
  t.ok('redo');assert.equal(t.wallet.money,saved-kit.price);
 }
});
test('Comfort • own funds are isolated; co-op undo cannot redirect a refund or erase a partner edit',()=>{
 const wallet={money:500},local=()=>({x:-441,y:2.6,z:38});
 const home=createSweetHome({coop:{},guest:false,raw:null,wallet:()=>wallet,clock:()=>0,local,peer:local});
 const run=(actor,op,...args)=>home.apply(op,args,actor,local()).ok;
 assert.ok(run('host','plotBuy',lot));
 assert.ok(run('guest','withdraw',40));
 const funds=wallet.money;
 assert.ok(run('guest','place',lot,'chair',0,0,0,c,'personal'));
 assert.equal(wallet.money,funds);assert.equal(home.state.life.purse.guest,35);
 assert.equal(run('host','undo',lot),false);
 assert.equal(run('guest','undo',lot),false);
 assert.ok(run('guest','undo',lot,'personal'));
 assert.equal(home.state.life.purse.guest,40);assert.equal(wallet.money,funds);
 assert.ok(run('host','place',lot,'chair',0,0,0,c));
 assert.equal(run('guest','redo',lot,'personal'),false);
 assert.equal(run('guest','place',lot,'chair',0,0,0,c,'personal'),false);
 assert.equal(home.state.life.purse.guest,40);assert.equal(wallet.money,funds-5);
});
