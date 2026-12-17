import test from 'node:test'
import assert from 'node:assert/strict'
import { CROPS, SUPPLIES, GOODS, SITES, RECIPES, capacity, freeStorage } from '../src/tycoon-catalog.js'

test('all recipes have a market and attainable ingredients; no free manufacturing', () => {
  const reachable = new Set(Object.keys(CROPS))
  assert.equal(reachable.size, 17)
  for(const v of Object.values(SUPPLIES)){
    assert.ok(v.cost>v.price&&SITES[v.site])
    reachable.add(v.id)
  }
  for(const crop of Object.values(CROPS)) assert.ok(crop.seed > 0 && crop.time > 0 && crop.yield >= 1)
  for(const [id,r] of Object.entries(RECIPES)){
    assert.equal(r.id,id)
    assert.ok(r.qty>0 && r.cost>0 && r.time>0 && Object.keys(r.inputs).length)
    let base=r.cost
    for(const [ingredient,q] of Object.entries(r.inputs)){
      assert.ok(reachable.has(ingredient), ingredient)
      assert.ok(Number.isInteger(q) && q>0)
      base+=GOODS[ingredient].price*q
    }
    assert.ok(GOODS[id].price*r.qty>base, id+' adds value')
    reachable.add(id)
  }
  assert.equal(reachable.size,Object.keys(GOODS).length)
})
test('available capacity reserves inbound cargo, pending production and sales returns', () => {
  const org={sites:{factory:{level:1,stock:{banana:4},shelf:{juice:2},job:{qty:3}}},routes:[{to:'factory',cargo:7},{to:'shop',cargo:9}]}
  assert.equal(capacity(org,'factory'),SITES.factory.capacity)
  assert.equal(freeStorage(org,'factory'),SITES.factory.capacity-16)
  assert.equal(freeStorage(org,'farm'),0)
  assert.equal(freeStorage(org,'__proto__'),0)
})
