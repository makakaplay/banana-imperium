// Balance sheet. Prices and wages in whole denarii; time in simulation seconds.
// Container capacities are fruit, not stacks. No fees can be paid with future sales.
export const GRADES = {
  ordinary: { name: 'Обычные', price: 5, color: '#f5cb50' },
  choice: { name: 'Отборные', price: 9, color: '#aada73' },
  gold: { name: 'Золотые', price: 28, color: '#ff9d38' }
}

// Full ordinary first sale = 151. Keep land + first hull + worker reachable
// in the opening loop. Fast leisure hulls are priced on a mature trade route.
export const VESSELS = {
  raft:    { name: 'Плот',                  speed:  6, capacity:  20, cost:  180, length:  4.0, upkeep:  2 },
  fishing: { name: 'Рыбацкая лодка',        speed: 12, capacity:  30, cost:  240, length:  6.4, upkeep:  3 },
  trade:   { name: 'Торговая лодка',        speed: 15, capacity:  90, cost:  420, length:  9.2, upkeep:  5 },
  sail:    { name: 'Парусный корабль',      speed: 19, capacity: 180, cost: 1250, length: 12.0, upkeep:  9 },
  large:   { name: 'Большое торговое судно', speed: 23, capacity: 360, cost: 3200, length: 15.6, upkeep: 14 },
  balsa:    { name: 'Плот «Бальса»',           speed:  7, capacity:  12, cost:  200, length:  3.2, upkeep: 2 },
  canoe:    { name: 'Каноэ «Иволга»',          speed: 13, capacity:  24, cost:  350, length:  4.7, upkeep: 3 },
  jetski:   { name: 'Гидроцикл «Ласточка»',    speed: 25, capacity:  12, cost: 3900, length:  3.4, upkeep: 4 },
  speedboat:{ name: 'Катер «Бриз»',            speed: 24, capacity:  56, cost: 3550, length:  6.1, upkeep: 6 },
  yacht:    { name: 'Яхта «Аврора»',           speed: 21, capacity: 120, cost: 2200, length: 10.1, upkeep: 7 }
}

// Demand and money refill independently. The 4th merchant unlocks at rank 7.
// price factor = grade preference × reputation × remaining regional appetite.
export const MERCHANTS = {
  market: {
    name: 'Рынок · Ливия', demand: 84, budget: 650, rank: 1, refill: 9, income: 66,
    multiplier: { ordinary: 1.10, choice: 1.05, gold: 0.96 }
  },
  harbor: {
    name: 'Гавань · Тит', demand: 45, budget: 300, rank: 1, refill: 6, income: 42,
    multiplier: { ordinary: 0.91, choice: 0.94, gold: 0.86 }
  },
  warehouse: {
    name: 'Оптовый дом · Севера', demand: 220, budget: 1250, rank: 2, refill: 15, income: 94,
    multiplier: { ordinary: 0.96, choice: 1.14, gold: 1.02 }
  },
  court: {
    name: 'Императорский двор', demand: 160, budget: 1920, rank: 7, refill: 14, income: 148,
    multiplier: { ordinary: 1.15, choice: 1.43, gold: 1.60 }
  }
}

export const FARMS = [
  { name: 'Земля в аренду', cost: 0, plants: 0, yield: 0, growth: 0, storage: 0, staff: 0, choice: 0 },
  { name: 'Небольшой участок', cost: 95, plants: 4, yield: 16, growth: 25, storage: 45, staff: 1, choice: 1 },
  { name: 'Фермерское хозяйство', cost: 220, plants: 8, yield: 32, growth: 24, storage: 96, staff: 2, choice: 4 },
  { name: 'Крупная плантация', cost: 480, plants: 14, yield: 62, growth: 22, storage: 180, staff: 4, choice: 10 },
  { name: 'Банановый комплекс', cost: 930, plants: 22, yield: 104, growth: 20, storage: 360, staff: 6, choice: 20 }
]

export const JOBS = {
  farmer: { name: 'Сборщик', wage: 3, description: 'Снимает до 24 плодов за подход и относит на склад.' },
  porter: { name: 'Грузчик', wage: 2, description: 'Загружает судно быстрее портовой артели.' },
  sailor: { name: 'Моряк', wage: 4, description: 'Ведёт судно вместо наёмного перевозчика.' }
}

export const PRICES = {
  bag: [65, 155, 310], warehouse: [115, 245, 490], hire: 45, rental: 0
}

export const RANKS = [
  null,
  { name: 'Сборщик бананов', goal: 'Начать торговлю', reward: 'Бесплатная лодка', bonus: 0 },
  { name: 'Мелкий торговец', goal: 'Продать первую партию', reward: 'Оптовые закупки', bonus: 0.02, sold: 1 },
  { name: 'Владелец судна', goal: 'Купить судно', reward: 'Скидка портовой артели', bonus: 0.04, ships: 1 },
  { name: 'Владелец плантации', goal: 'Купить землю', reward: 'Надбавка к цене', bonus: 0.06, land: 1 },
  { name: 'Глава хозяйства', goal: 'Нанять работника', reward: 'Регулярные рейсы', bonus: 0.09, workers: 1 },
  { name: 'Владелец флота', goal: 'Два судна и выполненный рейс', reward: 'Торговая надбавка', bonus: 0.12, ships: 2, contracts: 1 },
  { name: 'Поставщик двора', goal: '300 продаж и ферма II', reward: 'Доступ к дворцу', bonus: 0.16, sold: 300, land: 2 },
  { name: 'Банановый магнат', goal: '1000 плодов, 5000 ден., ферма IV, 3 судна, 5 рейсов', reward: 'Высшая торговая надбавка', bonus: 0.22, sold: 1000, earned: 5000, land: 4, ships: 3, contracts: 5 }
]

export const BALANCE = {
  money: 0, surveyMoney: 15000, loan: 'fishing',
  capacities: { bag: [30, 50, 80, 120], basket: 12, crate: 30, warehouse: [45, 120, 240, 480], rome: [60, 160, 320, 640] },
  farmStorageBonus: [0, 60, 180, 360],
  demandPeriod: 12, saturation: 0.42,
  harvestPeriod: 5, perWorker: 24, goldenCycle: 5, goldenMinLevel: 3,
  portFee: 8, portDiscount: 2, crewFare: 10, distance: 300, turnTime: 3, loadingRate: 6,
  regrow: 90, maxCrop: 120, maxNodes: 20000, maxDay: 86400,
  maxBalance: 1_000_000_000, maxTime: 1_000_000_000
}
