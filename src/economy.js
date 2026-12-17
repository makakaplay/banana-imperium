import { BALANCE as B, FARMS, GRADES, JOBS, MERCHANTS, PRICES, RANKS, VESSELS } from './economy-config.js'

import {titleFor,restoreTitle,resale} from './transport-title.js'

export const ECONOMY_VERSION = 1
const grades = Object.keys(GRADES).reverse() // fill limited space with rare fruit first
const stores = ['bag', 'basket', 'crate', 'warehouse', 'farm', 'cargo', 'rome']
const retail = ['bag', 'basket', 'crate', 'cargo', 'rome']
const phases = ['waiting', 'loading', 'out', 'selling', 'back']
const buyers = Object.keys(MERCHANTS)
const empty = () => ({ ordinary: 0, choice: 0, gold: 0 })
const size = bag => bag.ordinary + bag.choice + bag.gold
const has = (obj, key) => typeof key === 'string' && Object.hasOwn(obj, key)
const safeId = id => typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/.test(id) && !has(Object.prototype,id)
const positive = n => Number.isSafeInteger(n) && n > 0
const nat = (n, maximum = B.maxBalance, fallback = 0) =>
  Number.isSafeInteger(n) && n >= 0 && n <= maximum ? n : fallback
const clock = value => Number.isFinite(value) && value >= 0 && value <= B.maxTime
const ok = (message, detail) => ({ ok: true, message, ...detail })
const fail = (message, detail) => ({ ok: false, message, ...detail })
const priceError = cost => fail('Не хватает денариев. Нужно: ' + cost + '.', { cost })
const filled = () => fail('Нет места. Сначала переложи часть груза.')
const sanitize = (source, capacity) => {
  const values = empty()
  for (const grade of grades) {
    values[grade] = Math.min(capacity, nat(source?.[grade]))
    capacity -= values[grade]
  }
  return values
}

// Move actual fruit only. The caller validates both distinct endpoints beforehand.
function shiftAll(source, target, limit) {
  let amount = 0
  for (const grade of grades) {
    const n = Math.min(limit - amount, source[grade])
    if (n <= 0) continue
    source[grade] -= n
    target[grade] += n
    amount += n
  }
  return amount
}

function storage(s, id) {
  switch (id) {
    case 'bag': return B.capacities.bag[s.bagLevel]
    case 'cargo': return VESSELS[s.vessel].capacity
    case 'farm': return s.farm.level ? FARMS[s.farm.level].storage + B.farmStorageBonus[s.warehouseLevel] : 0
    case 'warehouse':
    case 'rome': return B.capacities[id][s.warehouseLevel]
    case 'basket':
    case 'crate': return B.capacities[id]
    default: return 0
  }
}

function updateRank(s) {
  const stats = s.stats
  let rank = 1
  for (let i = 2; i < RANKS.length; i++) {
    const r = RANKS[i]
    if (stats.sold < (r.sold ?? 0) || stats.earned < (r.earned ?? 0) ||
        stats.contracts < (r.contracts ?? 0) || s.ships.length < (r.ships ?? 0) ||
        s.farm.level < (r.land ?? 0) || s.workers.length < (r.workers ?? 0)) break
    rank = i
  }
  s.rank = rank
}

function fieldLevel(f) {
  return f.planted > 0 ? FARMS.findIndex(level => level.plants === f.planted) : 0
}

function newRoute(vessel, merchant) {
  return {
    active: true, vessel, merchant, phase: 'waiting', load: empty(), until: 0, startedAt: 0,
    reason: 'Ожидание товара на складе плантации.', cost: 0, revenue: 0,
    lastRevenue: 0, lastCost: 0, completed: 0
  }
}

function restore(raw, survey) {
  // Version 0 used coins and a single inventory. Take no references to caller-owned data.
  const source = raw && typeof raw === 'object' && (!raw.version || raw.version === ECONOMY_VERSION) ? raw : {}
  const old = source.farm ?? {}
  const level = nat(old.level, FARMS.length - 1)
  const time = clock(source.time) ? source.time : 0
  const planted = FARMS.slice(1,level+1).some(l => l.plants === old.planted) ? old.planted : 0
  const field = FARMS[planted ? fieldLevel({ planted }) : 0]
  const readyAt = !planted ? 0 : clock(old.readyAt) && old.readyAt <= time + field.growth + 1
    ? old.readyAt : time + field.growth
  const crop = readyAt <= time ? sanitize(old.crop,field.yield) : empty()
  const ships = Array.isArray(source.ships)
    ? [...new Set(source.ships.filter(key => has(VESSELS,key)))] : []
  const s = {
    version: ECONOMY_VERSION, time, money: nat(source.money ?? source.coins,B.maxBalance,B.money),
    bagLevel: nat(source.bagLevel,PRICES.bag.length), warehouseLevel: nat(source.warehouseLevel,PRICES.warehouse.length),
    containers: {}, ships, vessel: ships.includes(source.vessel) ? source.vessel : B.loan,
    loan: true, shipPapers: {}, workers: [], harvests: {}, partial: {}, merchants: {}, route: null,
    farm: { level, planted, readyAt, crop, available: size(crop), cycle: nat(old.cycle), reason: '' },
    stats: {}, rank: 1
  }
  for (const id of stores) {
    const sourceBin = source.containers?.[id] ?? (id === 'bag' ? source.inventory : null)
    s.containers[id] = sanitize(sourceBin,storage(s,id))
  }
  if (source.guestBag !== undefined || source.guestBagLevel !== undefined) {
    s.guestBagLevel = nat(source.guestBagLevel,PRICES.bag.length)
    s.guestBag = sanitize(source.guestBag,B.capacities.bag[s.guestBagLevel])
  }
  const statKeys = ['sold', 'earned', 'spent', 'harvested', 'produced', 'wages', 'trips', 'contracts',
                    'autoSold', 'discarded', 'manualSales', 'farmHarvested', 'planted']
  for (const id of statKeys) s.stats[id] = nat(source.stats?.[id], Number.MAX_SAFE_INTEGER)
  for (const id of buyers) {
    const cfg = MERCHANTS[id], m = source.merchants?.[id]
    s.merchants[id] = {
      demand: nat(m?.demand,cfg.demand,cfg.demand),
      budget: nat(m?.budget,cfg.budget,cfg.budget),
      stock: sanitize(m?.stock,cfg.demand)
    }
  }
  for (const [id, at] of Object.entries(source.harvests ?? {}).slice(0, B.maxNodes)) {
    if (safeId(id) && clock(at) && at > time && at <= time + B.maxDay) s.harvests[id] = at
  }
  for (const [id, node] of Object.entries(source.partial ?? {}).slice(0, B.maxNodes)) {
    if (!safeId(id) || has(s.harvests,id) || !has(GRADES,node?.grade) || !nat(node.remaining,B.maxCrop)) continue
    s.partial[id] = { grade: node.grade, remaining: node.remaining }
  }
  if (Array.isArray(source.workers)) {
    for (const w of source.workers.slice(0,FARMS[level].staff)) {
      if (has(JOBS,w?.role)) s.workers.push({ id: 'w' + (s.workers.length + 1), role: w.role, paid: nat(w.paid) })
    }
  }
  if (survey) {
    s.ships = Object.keys(VESSELS)
    if (!raw) s.money = B.surveyMoney
    s.rank = RANKS.length - 1
  } else updateRank(s)
  for (const id of s.ships) {
    // Cosmetic data is deliberately not considered evidence of a purchase.
    s.shipPapers[id] = survey ? titleFor('crew',0) : restoreTitle(source.shipPapers?.[id], id, VESSELS[id].cost)
  }
  const r = source.route
  if (r && s.workers.length && planted && ships.includes(r.vessel) &&
      has(MERCHANTS,r.merchant) && MERCHANTS[r.merchant].rank <= s.rank && phases.includes(r.phase)) {
    const load = sanitize(r.load,VESSELS[r.vessel].capacity)
    const phase = !size(load) ? (r.phase === 'back' ? 'back' : 'waiting')
      : (['loading','out','selling'].includes(r.phase) ? r.phase : 'loading')
    s.route = {
      ...newRoute(r.vessel, r.merchant), phase, active: r.active !== false, load,
      until: clock(r.until) ? Math.min(time + B.maxDay,r.until) : time,
      startedAt: clock(r.startedAt) ? Math.min(time,r.startedAt) : time,
      cost: nat(r.cost), revenue: nat(r.revenue), lastRevenue: nat(r.lastRevenue),
      lastCost: nat(r.lastCost), completed: nat(r.completed),
      reason: typeof r.reason === 'string' ? r.reason.slice(0,150) : ''
    }
    if (s.vessel === r.vessel && s.vessel !== B.loan) {
      // Corrupt saves may nominate the same ship twice. Never throw out the manual hold.
      if (size(s.containers.cargo) <= VESSELS[B.loan].capacity) s.vessel = B.loan
      else s.route = null
    }
  }
  s.loan = s.vessel === B.loan && (!s.ships.includes(B.loan) || s.route?.vessel === B.loan)
  if (typeof old.reason === 'string') s.farm.reason = old.reason.slice(0,150)
  return s
}

export function createEconomy(saved, { survey = false, transportGuard = () => null } = {}) {
  const state = restore(saved, survey)
  const runtime = {nextRegrow: Math.min(Infinity,...Object.values(state.harvests))}
  const host = bindEconomy(state,survey,transportGuard,runtime)
  // Preserve the references used by both bound views (especially guestBag)
  // when a world write does not complete.
  function restoreInPlace(dst,src){
    for(const key of Object.keys(dst))if(!Object.hasOwn(src,key))delete dst[key]
    for(const [key,value] of Object.entries(src)){
      const previous=dst[key]
      if(previous&&value&&typeof previous==='object'&&typeof value==='object'&&Array.isArray(previous)===Array.isArray(value)){
        restoreInPlace(previous,value)
        if(Array.isArray(value))previous.length=value.length
      }else dst[key]=value
    }
  }
  host.transaction=(operation,write)=>{
    const before=host.snapshot(),beforeRegrow=runtime.nextRegrow
    const rollback=()=>{restoreInPlace(state,before);runtime.nextRegrow=beforeRegrow}
    try{
      const result=operation()
      if(!result?.ok||write())return result
      rollback()
      return {ok:false,storage:true,message:'Не удалось сохранить изменение. Баланс и товары не изменились.'}
    }catch(error){rollback();throw error}
  }
  let guest
  host.forGuest = () => {
    if (guest) return guest
    // Existing shared saves keep their old stock in the host bag once. The
    // guest starts empty; the world owns both bags and every other ledger.
    state.guestBag ??= empty()
    state.guestBagLevel ??= 0
    const bins = {...state.containers,bag:state.guestBag}
    const view = new Proxy(state,{
      get: (record,key) => key==='containers'?bins:record[key==='bagLevel'?'guestBagLevel':key],
      set: (record,key,value) => Reflect.set(record,key==='bagLevel'?'guestBagLevel':key,value)
    })
    return guest = bindEconomy(view,survey,transportGuard,runtime)
  }
  return host
}

function bindEconomy(state,survey,transportGuard,runtime) {
  const s = state, c = s.containers, stats = s.stats, f = s.farm
  const count = (id = 'bag') => has(c,id) ? size(c[id]) : 0
  const capacity = (id = 'bag') => storage(s,id)
  const space = id => capacity(id) - count(id)
  const snapshot = () => JSON.parse(JSON.stringify(s))
  const spend = cost => { s.money -= cost; stats.spent += cost }
  const changedRank = () => { if (!survey) updateRank(s) }
  const farmProgress = () => f.planted ? Math.max(0,Math.min(1,1 - (f.readyAt - s.time) / FARMS[fieldLevel(f)].growth)) : 0

  function harvest(node = {}, now = s.time) {
    const { id, grade, amount, regrow = B.regrow } = node ?? {}
    if (!safeId(id) || !has(GRADES,grade) || !nat(amount,B.maxCrop) ||
        !Number.isFinite(regrow) || regrow <= 0 || regrow > B.maxDay || !clock(now))
      return fail('Некорректная гроздь.')
    const ready = s.harvests[id] ?? 0
    if (ready > now) return fail('Созреет через ' + Math.ceil(ready-now) + ' с.', { readyAt: ready })
    const part = s.partial[id]
    if (part && part.grade !== grade) return fail('Сорт грозди изменился.')
    const remaining = part?.remaining ?? amount
    const n = Math.min(remaining, space('bag'))
    if (!n) return filled()
    c.bag[grade] += n
    stats.harvested += n
    if (remaining > n) {
      s.partial[id] = { grade, remaining: remaining - n }
      delete s.harvests[id]
    } else {
      delete s.partial[id]
      s.harvests[id] = now + regrow
      runtime.nextRegrow = Math.min(runtime.nextRegrow, s.harvests[id])
    }
    return ok('+' + n + ' · ' + GRADES[grade].name + (remaining > n ? '. Остаток на растении: ' + (remaining - n) : ''),
      { grade, amount: n, remaining: remaining-n, readyAt: s.harvests[id] ?? 0 })
  }

  function transfer(from, to, grade, amount) {
    if (!has(c,from) || !has(c,to) || from === to || !has(GRADES,grade) || !positive(amount))
      return fail('Выбери два разных хранилища и целое количество.')
    const block=to==='cargo'&&transportGuard('cargo',s.vessel);if(block)return fail(block)
    if (c[from][grade] < amount) return fail('Товара недостаточно.')
    if (space(to) < amount) return filled()
    c[from][grade] -= amount
    c[to][grade] += amount
    return ok('Переложено: ' + amount, { from, to, grade, amount })
  }
  function moveAll(from,to) {
    if (!has(c,from) || !has(c,to) || from === to) return fail('Нужны два разных хранилища.')
    const block=to==='cargo'&&transportGuard('cargo',s.vessel);if(block)return fail(block)
    if (!count(from)) return fail('Здесь пока пусто.')
    const amount = shiftAll(c[from],c[to],space(to))
    if (!amount) return filled()
    return ok('Переложено: ' + amount + (count(from) ? '. Осталось: ' + count(from) : ''),
      { from, to, amount, remaining: count(from) })
  }
  function discard(from,grade,amount) {
    if (!has(c,from) || !has(GRADES,grade) || !positive(amount) || c[from][grade] < amount)
      return fail('Недостаточно товара.')
    c[from][grade] -= amount
    stats.discarded += amount
    return ok('Выброшено: ' + amount, { from, grade, amount })
  }

  // Quote and execution share a marginal price curve: splitting the batch never resets demand.
  function offer(merchant, grade, amount, bin) {
    const invalid = { amount: 0, total: 0, price: 0 }
    if (!has(MERCHANTS,merchant) || !has(GRADES,grade) || !bin ||
        (amount !== undefined && !positive(amount))) return fail('Проверь данные сделки.', invalid)
    const m = s.merchants[merchant], target = MERCHANTS[merchant]
    const nominal = GRADES[grade].price * target.multiplier[grade] * (1 + RANKS[s.rank].bonus)
    const rate = i => Math.max(1,Math.round(nominal * (1 - B.saturation * (1 - (m.demand-i) / target.demand))))
    const possible = Math.min(bin[grade],m.demand,amount ?? bin[grade])
    const detail = { merchant, grade, amount: 0, price: rate(0), lastPrice: 0, total: 0,
      demand: m.demand, budget: m.budget, available: bin[grade] }
    if (target.rank > s.rank) return fail('Нужен статус «' + RANKS[target.rank].name + '».',detail)
    if (!bin[grade]) return fail('Этот сорт закончился.',detail)
    const cap = Math.min(m.budget, B.maxBalance - s.money)
    for (let i=0; i<possible; i++) {
      const current = rate(i)
      if (detail.total + current > cap) break
      detail.total += current
      detail.amount++
      detail.lastPrice = current
    }
    if (!detail.amount) return fail(s.money >= B.maxBalance ? 'Казна заполнена.' : 'Покупатель пополнит запас и спрос позже.',detail)
    return ok('За партию: ' + detail.total + ' ден.',detail)
  }
  function quote(merchant,grade,amount,from='bag') {
    return offer(merchant,grade,amount, retail.includes(from) ? c[from] : null)
  }
  function complete(q, bin, automated) {
    if (!q.ok) return q
    const m = s.merchants[q.merchant]
    bin[q.grade] -= q.amount
    m.budget -= q.total
    m.demand -= q.amount
    m.stock[q.grade] += q.amount
    s.money += q.total
    stats.sold += q.amount
    stats.earned += q.total
    if (automated) stats.autoSold += q.amount
    else stats.manualSales++
    changedRank()
    return { ...q, message: 'Продано: ' + q.amount + ' · +' + q.total + ' ден.' }
  }
  function sell(merchant,grade,amount,from='bag') {
    return complete(quote(merchant,grade,amount,from),c[from],false)
  }

  function price(id) {
    if (has(VESSELS,id)) return s.ships.includes(id) ? null : VESSELS[id].cost
    if (id === 'land') return FARMS[f.level+1]?.cost ?? null
    if (id === 'bag') return PRICES.bag[s.bagLevel] ?? null
    if (id === 'warehouse') return PRICES.warehouse[s.warehouseLevel] ?? null
    if (id === 'hire') return PRICES.hire
    return null
  }
  function selectShip(id) {
    if (!has(VESSELS,id) || (id !== B.loan && !s.ships.includes(id))) return fail('Такого судна нет во флоте.')
    const block=transportGuard('select',id,s.vessel);if(block)return fail(block)
    if (id === s.route?.vessel && id !== B.loan) return fail('Судно занято на торговом маршруте.')
    if (count('cargo') > VESSELS[id].capacity) return fail('Разгрузи трюм перед сменой судна.')
    s.vessel = id
    s.loan = id === B.loan && (!s.ships.includes(id) || s.route?.vessel === id)
    return ok(VESSELS[id].name + (s.loan ? ' · во временное пользование' : ' · у причала'), { vessel: id })
  }
  function buy(id, actor = 'host') {
    const cost = price(id)
    if (cost === null || id === 'hire') return fail('Покупка недоступна или уже сделана.')
    if (s.money < cost) return priceError(cost)
    let name
    if (has(VESSELS,id)) {
      s.ships.push(id)
      s.shipPapers[id] = titleFor(actor==='guest'?'guest':'host', cost)
      name = VESSELS[id].name
      if (count('cargo') <= VESSELS[id].capacity) selectShip(id)
    } else if (id === 'land') {
      f.level++
      name = FARMS[f.level].name
    } else if (id === 'bag') {
      s.bagLevel++
      name = 'Сумка на ' + capacity('bag') + ' плодов'
    } else {
      s.warehouseLevel++
      name = 'Склады расширены · уровень ' + s.warehouseLevel
    }
    spend(cost)
    changedRank()
    return ok(name + ' · −' + cost + ' ден.', { id, cost })
  }

  function plant() {
    if (!f.level) return fail('Сначала купи участок.')
    if (f.available) return fail('Сначала собери оставшийся урожай.')
    const level = FARMS[f.level]
    if (f.planted >= level.plants) return fail('Вся земля уже засажена.')
    const amount = level.plants - f.planted
    // Saplings are included with the land. Replanting an expanded field starts a fresh cycle.
    f.planted = level.plants
    f.readyAt = s.time + level.growth
    f.reason = ''
    stats.planted += amount
    return ok('Высажено: ' + amount + '. Первый урожай через ' + level.growth + ' с.', { amount, readyAt: f.readyAt })
  }
  function mature() {
    if (!f.planted || f.available || s.time < f.readyAt) return
    const level = fieldLevel(f)
    const field = FARMS[level]
    const gold = level >= B.goldenMinLevel && ((f.cycle+1) % B.goldenCycle === 0) ? 1 : 0
    f.crop = { ordinary: field.yield - field.choice - gold, choice: field.choice, gold }
    f.available = size(f.crop)
  }
  function pick(to, limit, automatic) {
    const n = shiftAll(f.crop,c[to],Math.min(limit,space(to)))
    f.available -= n
    stats.produced += n
    if (!automatic) stats.farmHarvested += n
    if (!f.available) {
      f.cycle++
      f.readyAt = s.time + FARMS[fieldLevel(f)].growth
      f.reason = ''
    }
    return n
  }
  function collect(to='bag') {
    if (!f.planted) return fail('Здесь ещё нет посадок.')
    if (to !== 'bag' && to !== 'farm') return fail('Урожай можно собрать в сумку или на склад плантации.')
    if (!f.available) return fail('До сбора: ' + Math.ceil(f.readyAt-s.time) + ' с.', { readyAt: f.readyAt })
    if (!space(to)) return filled()
    const amount = pick(to,f.available,false)
    return ok('Собрано на плантации: ' + amount + (f.available ? '. На ветках: ' + f.available : ''),
      { amount, remaining: f.available, to })
  }
  function hire(role='farmer') {
    if (!has(JOBS,role)) return fail('Неизвестная профессия.')
    if (!f.level) return fail('Сначала нужна своя земля.')
    if (s.workers.length >= FARMS[f.level].staff) return fail('Расширь плантацию, чтобы нанять больше работников.')
    if (s.money < PRICES.hire) return priceError(PRICES.hire)
    const worker = { id: 'w' + (s.workers.length+1), role, paid: 0 }
    spend(PRICES.hire)
    s.workers.push(worker)
    changedRank()
    return ok(JOBS[role].name + ' приступил к работе.', { id: worker.id, role, cost: PRICES.hire })
  }
  function assignWorker(id,role) {
    const w = s.workers.find(a => a.id === id)
    if (!w || !has(JOBS,role)) return fail('Неизвестный работник или профессия.')
    w.role = role
    f.reason = ''
    return ok('Новое поручение: ' + JOBS[role].name + '.', { id, role })
  }
  function payroll(worker) {
    const amount = JOBS[worker.role].wage
    worker.paid += amount
    stats.wages += amount
    spend(amount)
  }
  function farmShift() {
    if (!f.available || !s.workers.length) return
    f.reason = 'Нет сборщика. Переназначь работника или собери вручную.'
    for (const w of s.workers) {
      if (w.role !== 'farmer') continue
      if (!space('farm')) { f.reason = 'Склад плантации полон.'; break }
      if (s.money < JOBS.farmer.wage) { f.reason = 'Не хватает денариев на оплату сборщика.'; break }
      pick('farm',B.perWorker,true)
      payroll(w)
      f.reason = ''
      if (!f.available) break
    }
  }

  function assignRoute(merchant='market',vessel) {
    if (s.route) return fail('Сначала заверши действующий маршрут.')
    if (!has(MERCHANTS,merchant) || MERCHANTS[merchant].rank > s.rank) return fail('Этот покупатель пока недоступен.')
    if (!f.planted || !s.workers.length) return fail('Нужны посадки и хотя бы один работник.')
    if (!s.ships.length) return fail('Наёмные суда не работают на постоянных маршрутах. Купи собственное.')
    const id = vessel ?? s.ships.filter(id=>!transportGuard('route',id)).reduce((a,b) => a&&VESSELS[a].capacity>=VESSELS[b].capacity?a:b,null)
    if(!id)return fail('Нет свободных судов для маршрута.')
    const block=transportGuard('route',id);if(block)return fail(block)
    if (!s.ships.includes(id)) return fail('Это судно тебе не принадлежит.')
    if (s.vessel === id && count('cargo')) return fail('Сначала разгрузи своё судно.')
    s.route = newRoute(id,merchant)
    if (s.vessel === id) selectShip(B.loan)
    return ok(VESSELS[id].name + ' → ' + MERCHANTS[merchant].name + '. Рейс начнётся после погрузки.', { merchant, vessel: id })
  }
  function releaseShip() {
    s.route = null
    if (s.vessel === B.loan) s.loan = !s.ships.includes(B.loan)
  }
  function stopRoute() {
    const r = s.route
    if (!r) return fail('Нет активного маршрута.')
    // Reserved goods never teleport back to the farm, and the same ship cannot be reused.
    if (r.phase === 'waiting') { releaseShip(); return ok('Маршрут остановлен.') }
    if (!r.active) return fail('Судно уже завершает последний рейс.')
    r.active = false
    return ok('Маршрут закроется после возвращения судна.')
  }
  function routeCost(vessel = s.route?.vessel) {
    if (!has(VESSELS,vessel)) return null
    const porter = s.workers.some(w => w.role === 'porter')
    const sailor = s.workers.some(w => w.role === 'sailor')
    const loading = porter ? JOBS.porter.wage : B.portFee - (s.rank >= 3 ? B.portDiscount : 0)
    const crew = sailor ? JOBS.sailor.wage : B.crewFare
    const upkeep = VESSELS[vessel].upkeep
    return { loading, crew, upkeep, total: loading + crew + upkeep }
  }
  function phase(r, name, seconds, reason='') {
    r.phase = name
    r.startedAt = s.time
    r.until = s.time + seconds
    r.reason = reason
  }
  function dispatch(r) {
    if (!r.active) { releaseShip(); return }
    const available = count('farm')
    if (!available) { r.reason = f.reason || 'Ожидание товара на складе плантации.'; return }
    const bill = routeCost(r.vessel)
    if (s.money < bill.total) { r.reason = 'На рейс нужно ' + bill.total + ' ден.'; return }
    const n = Math.min(available,VESSELS[r.vessel].capacity)
    // Avoid a business loss from continually dispatching a nearly empty hold.
    const expected = B.saturation < 1 ? Math.max(1, Math.round(GRADES.ordinary.price *
      MERCHANTS[r.merchant].multiplier.ordinary * (1-B.saturation))) : 1
    if (n * expected <= bill.total) { r.reason = 'Ожидание более крупной партии.'; return }
    const porter = s.workers.find(w => w.role === 'porter')
    const sailor = s.workers.find(w => w.role === 'sailor')
    if (porter) payroll(porter)
    else spend(bill.loading)
    if (sailor) payroll(sailor)
    else spend(bill.crew)
    spend(bill.upkeep)
    r.cost = bill.total
    r.revenue = 0
    shiftAll(c.farm,r.load,n)
    phase(r,'loading',Math.ceil(n / (B.loadingRate * (porter ? 2 : 1))))
  }

  function logistics() {
    const r = s.route
    if (!r || r.until > s.time) return
    const transit = Math.ceil(B.distance / VESSELS[r.vessel].speed)
    if (r.phase === 'waiting') { dispatch(r); return }
    if (r.phase === 'loading') { phase(r,'out',transit); return }
    if (r.phase === 'back') {
      if (!r.active) { releaseShip(); return }
      phase(r,'waiting',B.turnTime,'Подготовка следующего рейса.')
      return
    }
    if (r.phase === 'out') phase(r,'selling',0)
    for (const grade of grades) {
      if (!r.load[grade]) continue
      const q = offer(r.merchant,grade,undefined,r.load)
      if (q.ok) r.revenue += complete(q,r.load,true).total
    }
    if (size(r.load)) {
      r.reason = 'Остаток в трюме: ' + size(r.load) + '. Ожидание спроса и бюджета.'
      r.until = (Math.floor(s.time / B.demandPeriod) + 1) * B.demandPeriod
      return
    }
    stats.trips++
    stats.contracts++
    r.completed++
    r.lastCost = r.cost
    r.lastRevenue = r.revenue
    phase(r,'back',transit)
    changedRank()
  }
  function refill() {
    for (const id of buyers) {
      const cfg = MERCHANTS[id], m = s.merchants[id]
      m.demand = Math.min(cfg.demand,m.demand + cfg.refill)
      m.budget = Math.min(cfg.budget,m.budget + cfg.income)
      // Retail customers consume finite stock; recovery is never income for the player.
      let remaining = cfg.refill
      for (const k of grades) {
        const used = Math.min(remaining,m.stock[k])
        m.stock[k] -= used
        remaining -= used
      }
    }
  }
  function tick(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > B.maxDay || !clock(s.time + seconds))
      return fail('Неверный шаг игрового времени.')
    const target = s.time + seconds
    const end = Math.floor(target + 1e-8)
    // The local clock is serializable; closed tabs and paused games do not mint resources.
    // Every whole second is processed once, independently of frame rate / long frames.
    const prev = stats.earned, sold = stats.sold
    for (let t = Math.floor(s.time + 1e-8) + 1; t <= end; t++) {
      s.time = t
      if (t % B.demandPeriod === 0) refill()
      mature()
      if (t % B.harvestPeriod === 0) farmShift()
      if (s.route) logistics()
    }
    s.time = Math.abs(target-end) <= 1e-8 ? end : target
    mature()
    if (s.time >= runtime.nextRegrow) {
      runtime.nextRegrow = Infinity
      for (const id of Object.keys(s.harvests)) {
        const when = s.harvests[id]
        if (when <= s.time) delete s.harvests[id]
        else runtime.nextRegrow = Math.min(runtime.nextRegrow,when)
      }
    }
    return ok('',{ earned: stats.earned-prev, sold: stats.sold-sold })
  }
  return {
    state, count, capacity, space, harvest, transfer, moveAll, discard, quote, sell, price,
    buy, selectShip, plant, collect, farmProgress, hire, assignWorker, routeCost, assignRoute, stopRoute,
    tick, snapshot
  }
}

// Mutate the host's actual wallet, never a reconstructed economy. Stage every
// check before crediting the sale or switching the shared active vessel.
export function sellShip(s,id,actor,occupied) {
  if (!has(VESSELS,id) || !s?.ships?.includes(id)) return fail('Можно продать только купленное судно.')
  const title = s.shipPapers?.[id], price = resale(title)
  if (!title || !price || (title.owner !== 'crew' && title.owner !== actor)) return fail('Продать судно может только владелец.')
  if (s.route?.vessel === id) return fail('Дождись завершения автоматического рейса.')
  if (s.route && MERCHANTS[s.route.merchant]?.rank >= 6 && s.ships.length <= 2)
    return fail('Сначала заверши действующий контракт с дворцом.')
  if (s.vessel === id && (occupied || size(s.containers.cargo))) return fail('Освободи судно и разгрузи трюм.')
  if (!Number.isSafeInteger(s.money) || s.money < 0 || s.money > B.maxBalance - price) return fail('Казна переполнена.')
  s.ships.splice(s.ships.indexOf(id),1)
  delete s.shipPapers[id]
  if (s.vessel === id) {
    s.vessel = B.loan
    s.loan = !s.ships.includes(B.loan) || s.route?.vessel === B.loan
  }
  s.money += price
  updateRank(s)
  return ok(VESSELS[id].name+' · продано за '+price+' ден.',{refund:price})
}
