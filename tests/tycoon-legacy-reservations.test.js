import test from 'node:test';
import assert from 'node:assert/strict';
import {createEconomy} from '../src/economy.js';

test('legacy ship hold, active hull and routes respect company reservations without changing funds',()=>{
 const loaded=new Set(['trade']),reserved=new Set(['canoe']);
 const guard=(kind,id,from)=>kind==='cargo'&&loaded.has(id)||
  kind==='select'&&(reserved.has(id)||id!==from&&loaded.has(from))||
  kind==='route'&&(reserved.has(id)||loaded.has(id))?'Судно используется компанией.':null;
 const ec=createEconomy({money:10000,ships:['trade','canoe','raft'],vessel:'trade'},{transportGuard:guard});
 ec.state.containers.bag.ordinary=4;
 const before=ec.snapshot();
 assert.equal(ec.transfer('bag','cargo','ordinary',2).ok,false);
 assert.equal(ec.moveAll('bag','cargo').ok,false);
 assert.equal(ec.selectShip('canoe').ok,false);
 assert.equal(ec.selectShip('raft').ok,false);
 assert.equal(ec.state.money,before.money);
 assert.equal(ec.state.containers.bag.ordinary,4);
 assert.equal(ec.state.vessel,'trade');
 loaded.clear();
 assert.equal(ec.selectShip('raft').ok,true);
 assert.equal(ec.moveAll('bag','cargo').amount,4);
 ec.buy('land');ec.plant();ec.hire('farmer');
 assert.equal(ec.assignRoute('market','canoe').ok,false);
 assert.equal(ec.state.route,null);
});
