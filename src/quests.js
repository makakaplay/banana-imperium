import { FARMS, PRICES, RANKS, VESSELS } from './economy-config.js'

// The journal owns no money, cargo or simulation clock. Only facts that have actually
// happened are latched; optional and skipped lessons never count as completed.
const FIRST_BATCH = 20
const FIRST_REVENUE = 100
const hulls = Object.entries(VESSELS).sort((a,b) => a[1].cost - b[1].cost)
const count = bin => (bin?.ordinary || 0) + (bin?.choice || 0) + (bin?.gold || 0)
const progress = (n,total) => Math.min(n,total) + '/' + total
const phases = {loading:'Идёт погрузка',out:'Корабль в пути',selling:'Идёт продажа',back:'Судно возвращается'}
const hasDeal = stats => stats.manualSales > 0 || stats.sold > (stats.autoSold || 0)
const hasReturn = flags => !!(flags.tradeReturn || flags.return)
function crew(s, flags) {
  if(!flags['q:crew'] && ['farmer','porter','sailor'].every(role=>s.workers.some(w=>w.role===role))) flags['q:crew']=true
  return flags['q:crew'] === true
}
const islets = ['islet','southislet','reef']
const incomeHint = 'Вези ещё одну партию или найди сундук на острове. Заёмная лодка остаётся доступной.'

// The caller may pass a lazy position reader, avoiding a dependency on Three.js.
// Optional jobs and medals use the same event flags as the main journal.
export function createQuestSystem(readPosition = () => ({})) {
  function list(s, flags = {}) {
    const { stats:t, farm:f, containers:c, route:r } = s
    const { x, aboard } = readPosition() || {}
    const inRome = Number.isFinite(x) ? x > 110 : flags.land && !hasReturn(flags)
    const bag = count(c.bag), hold = count(c.cargo), stored = count(c.rome)
    const sale = hasDeal(t)
    const crossed = flags.sail || flags.land
    const port = inRome ? 'rome' : 'jungle'
    const nextShip = hulls.find(([id]) => !s.ships.includes(id))?.[1]
    crew(s,flags)
    const rows = []
    let active

    function add(id, title, detail, target, condition, optional = false) {
      const key = 'q:' + id
      const done = !!condition || flags[key] === true
      if (done && flags[key] !== true) flags[key] = true
      const current = !active && !done && !optional
      const row = { id, title, detail, target, done, current, optional:!!optional }
      if (current) active = row
      rows.push(row)
    }

    // Only the active task gets context-sensitive detours. The original task ID
    // remains intact so a detour cannot accidentally grant a purchase or a sale.
    function redirect(title, target, detail = '') {
      active.title = title
      active.target = target
      if (detail) active.detail += ' ' + detail
    }
    function source() {
      if (count(c.farm) || f.available)
        redirect('Забери урожай на плантации','farm','Переложи плоды в сумку, затем вези их в порт.')
      else if(count(c.warehouse))
        redirect('Забери плоды со склада','jungle','Склад находится на подходе к порту джунглей.')
      else redirect('Собери новую партию','grove','В роще рядом с деревней созревают новые грозди.')
    }
    function tradeRun(destination = 'market') {
      if (aboard) {
        if (hold + bag + stored) redirect('К причалу Рима','rome')
        else redirect('Вернись за товаром','jungle')
      } else if (inRome) {
        if (bag || (stored && destination === 'market'))
          redirect(destination === 'market' ? 'Продай партию на рынке' : 'Доставь товар ко двору',destination)
        else if (hold) redirect('Разгрузи трюм в Риме','rome')
        else if (stored) redirect('Забери товар со склада Рима','rome','Для дворца возьми бананы в сумку.')
        else redirect('Вернись за товаром','jungle','Подойди к своей лодке в римском порту и плыви на запад.')
      } else if (hold || stored) redirect('Отправляйся в Рим','jungle','Взойди на борт у причала и держи курс на восток.')
      else if (bag) redirect('Загрузи лодку в порту','jungle')
      else source()
    }

    add('move','Осмотрись в деревне','У твоей хижины начинается торговый путь. Поверни камеру и пройди несколько шагов: WASD или джойстик.','home',flags.move,flags.port || crossed)
    add('harvest','Собери бананы · '+progress(t.harvested,FIRST_BATCH),'У тропы растут дикие бананы. Подойди к спелой грозди и нажми E или кнопку действия. Сорванные плоды вырастут снова.','grove',t.harvested>=FIRST_BATCH,aboard || crossed || hold>0)
    add('guide','Поговори с Капо','Перевозчик в деревне знает дорогу к морю. Он даст тебе рыбацкую лодку без залога.','home',flags.guide,flags.port || aboard || crossed)
    add('port','Найди порт джунглей','Следуй по восточной тропе к деревянному причалу. У настила открой меню лодки.','jungle',flags.port,aboard || crossed)
    add('load','Загрузи лодку','На причале выбери «Сложить всё в трюм». При желании можно везти небольшую партию прямо в сумке.','jungle',flags.load || hold>0,aboard || crossed)
    add('sail',aboard===false?'Взойди на борт':'Держи курс на восток','Выбери «Взойти на борт». Направляй судно к Риму: W — ход, A и D — поворот. На сенсорном экране используй джойстик.','rome',crossed)
    add('land','Причаль в Риме','У каменной набережной сбавь ход. Поравняйся с причалом и нажми E или кнопку действия.','rome',flags.land)
    add('unload','Разгрузи трюм в Риме','Снова открой меню у причала. Переложи бананы в сумку или на склад Рима.','rome',flags.unload,!hold || sale)
    add('sale','Продай первую партию','Пройди от порта к рынку. Сравни цену и спрос, выбери сорт и подтверди продажу. Можно договориться и с другим покупателем.','market',sale)
    add('return','Вернись в джунгли','Первые денарии у тебя! В римском порту снова взойди на борт, плыви на запад и пришвартуйся дома.','jungle',hasReturn(flags) && sale)
    add('farm','Купи участок · '+FARMS[1].cost+' ден.','К югу от главной тропы продаётся земля. Саженцы уже входят в цену.','farm',f.level>0)
    add('plant','Высади саженцы','На своём участке выбери «Посадить». При расширении фермы добавочные ряды тоже нужно засадить.','farm',f.planted>0 || t.planted>0)
    const wait = Math.max(0, Math.ceil(f.readyAt-s.time))
    add('collect',!t.produced && f.planted && wait?'До урожая · '+wait+' с':'Собери первый урожай','Закрой меню, чтобы прошло игровое время. Сними урожай в сумку или на склад. Сборщик может сделать это за тебя.','farm',t.produced>0)
    add('hire','Найми работника · '+PRICES.hire+' ден.','На плантации найми сборщика. Он относит плоды на склад за плату. Грузчик и моряк удешевляют рейсы, но не снимают урожай.','farm',s.workers.length>0)
    add('ship','Приобрети судно','Выбери судно у любого причала. Заёмная лодка не считается собственностью. Самый доступный вариант — плот за '+hulls[0][1].cost+' ден.',port,s.ships.length>0)
    add('route','Открой регулярную линию','В меню плантации назначь собственное судно на маршрут. Освободи трюм и оставь деньги на оплату экипажа.','farm',!!r || t.contracts>0)
    add('contract',r ? (phases[r.phase] || 'Первая автопоставка') : 'Выполни первый договор',
      'Доход появится после продажи в Риме. Рейс завершится, когда покупатель примет весь груз.'+(r && !t.contracts && r.reason?' '+r.reason:''),'farm',t.contracts>0 && t.autoSold>0)
    add('fleet','Собери флот · '+progress(s.ships.length,RANKS[6].ships),'Купи второе судно и выполни хотя бы одну регулярную поставку. Одно судно можно оставить себе.',port,s.rank>=6)
    add('patron','Стань поставщиком двора','Подними ферму до уровня '+RANKS[7].land+' и доведи продажи до '+RANKS[7].sold+' плодов. Продано: '+t.sold+'.','farm',s.rank>=7)
    add('court','Первый заказ дворца','Представитель дворца принимает поставщиков с седьмого ранга. Привези товар в сумке и продай хотя бы один плод казне.','palace',flags['sale:court'] || (r?.merchant==='court' && r.completed>0))
    const last = RANKS[8]
    add('magnate','Стань банановым магнатом','Продано: '+progress(t.sold,last.sold)+' · выручка: '+progress(t.earned,last.earned)+' · ферма: '+progress(f.level,last.land)+' · суда: '+progress(s.ships.length,last.ships)+' · рейсы: '+progress(t.contracts,last.contracts)+'. После этого торговля продолжается.','farm',s.rank>=8)

    // Optional commissions never delay a route or prevent free play.
    add('hundred','Первые '+FIRST_REVENUE+' денариев','Выручи за бананы '+FIRST_REVENUE+' денариев. Считается вся выручка, даже если ты уже потратил деньги.','market',t.earned>=FIRST_REVENUE,true)
    add('warehouse','Запас на два берега','Улучши склад у любого порта. Это увеличит вместимость на обоих берегах и на плантации.',port,s.warehouseLevel>0,true)
    add('customers','Три покупателя','Лично продай бананы в гавани, на рынке и оптовому дому. Оптовики принимают товар со второго ранга.','market',flags['sale:market'] && flags['sale:harbor'] && flags['sale:warehouse'],true)
    if (!active) return rows

    const cost = {farm:FARMS[1].cost,hire:PRICES.hire,ship:nextShip?.cost,fleet:nextShip?.cost}[active.id]
    if (cost && cost>s.money) {
      active.detail+=' Не хватает '+(cost-s.money)+' ден. '+incomeHint
      tradeRun()
    } else switch (active.id) {
      case 'load': if (!bag) source(); break
      case 'sail':
        if (aboard===false) {
          if (!hold && !bag) source()
          else redirect('Взойди на борт','jungle')
        }
        break
      case 'sale': if (!bag && !stored) tradeRun(); break
      case 'contract':
        if (!r) redirect('Возобнови торговую линию','farm','Назначь судно в меню плантации.')
        else if (r.phase==='waiting' && !count(c.farm) && !s.workers.some(w=>w.role==='farmer'))
          redirect('Собери урожай на склад','farm','Или переведи работника на поле.')
        else if (r.phase==='waiting' && /денар|ден\.|оплат/.test(r.reason || f.reason)) tradeRun()
        break
      case 'patron':
        if (f.level<RANKS[7].land) {
          if (s.money<FARMS[f.level+1].cost) tradeRun()
          else redirect('Расширь ферму до II уровня','farm')
        } else if (!r || r.phase==='waiting') tradeRun()
        else redirect('Продай бананы · '+progress(t.sold,RANKS[7].sold),'market')
        break
      case 'court': tradeRun('palace'); break
      case 'magnate':
        if (f.level<last.land && s.money>=FARMS[f.level+1].cost) redirect('Расширь плантацию','farm')
        else if (s.ships.length<last.ships && s.money>=nextShip?.cost) redirect('Пополни флот',port)
        else if (!r && t.contracts<last.contracts) redirect('Возобнови торговую линию','farm')
        else tradeRun()
        break
    }
    return rows
  }

  function awards(s, flags = {}) {
    const t=s.stats
    const found=islets.filter(id=>flags['treasure:sea-chest-'+id]).length
    const medals = []
    function medal(id,title,detail,done) {
      medals.push({id,title,detail,done:!!done,current:false})
    }
    medal('voyage','Два берега','Лично соверши сделку в Риме и вернись в родной порт.',hasReturn(flags) && hasDeal(t) && flags.land)
    medal('wildGold','Золото в листве','Сорви дикую золотую гроздь. Загляни за руины или к водопаду.',flags['wild:gold'])
    medal('islander','За пределами фарватера','Высадись на острове и открой сундук.',found>=1)
    medal('archipelago','Три острова','Открой все островные тайники · '+progress(found,islets.length),found===islets.length)
    medal('beacon','Огни Остии','В римском порту осмотри полосатый маяк.',flags['view:r-beacon'])
    medal('handgrown','Своими лапами','Лично собери урожай на своей земле.',t.farmHarvested>0)
    medal('crew','Вся артель','Назначь на ферме сборщика, грузчика и моряка одновременно.',crew(s,flags))
    medal('fleet','Своя флотилия','Владей тремя судами.',s.ships.length>=3)
    medal('patron','Под сенью лавра','Открой торговлю с императорским двором.',s.rank>=7)
    medal('empire','Банановая империя','Заслужи восьмой торговый ранг. Дальше путь выбираешь сам.',s.rank>=8)
    return medals
  }
  return {list, awards, currentTarget:(s,flags)=>list(s,flags).find(q=>q.current)?.target}
}
