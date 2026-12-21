import {t,tr} from './i18n.js';
import {CUSTOM_BINDINGS,assignBinding,normalizeBindings} from './universe-input.js';
// Display defaults mirror performance.js and render-finish.js. Keep this table
// independent of the WebGL renderer: the title-screen controls run before Three.
export const visualDefaults={
 low:   {aa:'off',detail:.38,textures:.25,reflections:.25,post:'off',    water:.36,drawDistance:650, particles:.25,npcDensity:.42,vegetation:.70,shadows:'off',clouds:.25,faunaDensity:.37,birdDensity:.28,faunaDistance:.42},
 medium:{aa:'off',detail:.64,textures:.64,reflections:.52,post:'off',    water:.64,drawDistance:950, particles:.50,npcDensity:.65,vegetation:.82,shadows:'medium',clouds:.5,faunaDensity:.62,birdDensity:.54,faunaDistance:.64},
 high:  {aa:'fxaa',detail:.87,textures:.87,reflections:.85,post:'natural',water:.87,drawDistance:1300,particles:.75,npcDensity:.85,vegetation:.93,shadows:'high',clouds:.8,faunaDensity:.83,birdDensity:.77,faunaDistance:.83},
 ultra: {aa:'fxaa',detail:1,  textures:1,  reflections:1,  post:'natural',water:1,  drawDistance:1800,particles:1,  npcDensity:1,  vegetation:1,  shadows:'ultra',clouds:1,faunaDensity:1,birdDensity:1,faunaDistance:1}
};
visualDefaults.cinematic={...visualDefaults.ultra,post:'cinematic'};
const weather={live:'Как в мире',clear:'Ясно',wind:'Ветер',cloudy:'Облачно',fog:'Туман',rain:'Дождь',storm:'Шторм'};
const graphics={low:'Performance',medium:'Balanced',high:'High',ultra:'Ultra',cinematic:'Cinematic'};
const qualityNotes={
 low:'Для телефона или слабого компьютера. Без тяжёлых эффектов и дальних теней.',
 medium:'Для повседневной игры. Умеренная дальность, мягкие тени и живые улицы.',
 high:'Для мощного компьютера. Детальные пейзажи, отражения и сглаживание.',
 ultra:'Максимум деталей и дальности. На слабом устройстве игра может замедлиться.',
 cinematic:'Максимум деталей и кинематографическая обработка цвета. Для красивых кадров на мощном компьютере.'
};
const keyLabel=code=>({ShiftLeft:'Shift слева',Space:'Пробел'}[code]||code.replace(/^(Key|Digit)/,''));
const pct=v=>Math.round(v*100)+'%';
const time=v=>String(Math.floor(24*v)%24).padStart(2,'0')+':'+String(Math.floor(1440*v)%60).padStart(2,'0');
export function optionsUI(b,k,api){
 const defaults=visualDefaults[api.settings.quality]??visualDefaults.medium;
 const shortcuts=k.e('nav','settings-nav',undefined,b);
 shortcuts.setAttribute('aria-label','Разделы настроек');
 const h=(title,short=title)=>{
  const heading=k.e('h3','section-title',title,b);
  heading.tabIndex=-1;
  const jump=k.button(short,()=>{
   heading.focus({preventScroll:true});
   b.scrollTop+=heading.getBoundingClientRect().top-shortcuts.getBoundingClientRect().bottom-10;
  },shortcuts,'secondary');
  jump.setAttribute('aria-label',tr('К разделу «{0}»',t(title)));
 };
 const choice=(name,key,options)=>{
  const lab=k.e('label','',name,b),sel=k.e('select','',undefined,lab);
  sel.setAttribute('aria-label',name);
  for(const [v,t] of Object.entries(options)){
   const o=k.e('option','',t,sel);o.value=v;o.selected=String(api.settings[key]??defaults[key])===v;
  }
  sel.onchange=()=>api.setOption(key,sel.value);
 };
 const toggle=(name,key,initial=false)=>{
  const lab=k.e('label','lw-toggle',undefined,b),check=k.e('input','',undefined,lab);
  check.type='checkbox';check.checked=(api.settings[key]??initial)===true;check.setAttribute('aria-label',name);
  check.onchange=()=>api.setOption(key,check.checked);k.e('span','',name,lab);
 };
 const range=(name,key,min=0,max=1,step=.01,format=pct,initial=min)=>{
  const lab=k.e('label','range',undefined,b);
  k.e('span','',name,lab);
  const i=k.e('input','',undefined,lab),out=k.e('span','readout','',lab);
  Object.assign(i,{type:'range',min,max,step,value:api.settings[key]??defaults[key]??initial});
  i.setAttribute('aria-label',name);out.setAttribute('aria-hidden','true');
  const read=()=>{out.textContent=format(+i.value);i.setAttribute('aria-valuetext',out.textContent);};
  read();i.oninput=()=>{read();api.setOption(key,+i.value);};
 };
 if(api.mode==='survey'){
  h('Осмотр мира','Осмотр');
  choice('Погода','weather',weather);range('Время суток','dayTime',0,1,.005,time);
  k.button('Свободная камера',()=>api.toggleFree(),k.e('div','actions',undefined,b));
 }
 h('Изображение','Графика');
 choice('Качество графики','quality',graphics);
 k.e('p','profile-note',qualityNotes[api.settings.quality]??qualityNotes.medium,b);
 k.e('p','form-note','Смена профиля сбросит ручные настройки графики. Часть моделей обновится при следующем входе в мир.',b);
 toggle('Адаптивное разрешение','adaptive',true);
 k.e('p','form-note','Если игра замедлится, она временно снизит разрешение и дальность, упростит тени и сократит число частиц и прохожих.',b);
 range('Разрешение рендера','resolution',.5,1.4,.05);
 choice('Сглаживание','aa',{off:'Выключено',fxaa:'FXAA'});
 choice('Постобработка','post',{off:'Выключена',natural:'Естественная',cinematic:'Кинематографическая'});
 range('Дальность прорисовки','drawDistance',160,1800,10,v=>v+' м');
 range('Детализация объектов','detail');
 range('Текстуры','textures');
 choice('Тени','shadows',{off:'Только контактные',low:'Ближние',medium:'Средние',high:'Высокие',ultra:'Ультра'});
 range('Детали воды','water',.2);
 range('Отражения','reflections');
 range('Растительность','vegetation',.25);
 range('Осадки и частицы','particles');
 range('Плотность жителей','npcDensity',.25);
 h('Живой мир','Мир');
 range('Дополнительные животные','faunaDensity');
 range('Фоновые птицы','birdDensity');
 range('Дальность отображения существ','faunaDistance');
 range('Интенсивность погоды','weatherFx');
 range('Качество облаков','clouds');
 toggle('Динамическое освещение','animateLights');
 toggle('Ослабить вспышки молний','reduceFlashes');
 toggle('Ослабить качку камеры и палубы','reduceMotion');
 k.e('p','form-note','Ключевые животные, события, погода и награды доступны при любых настройках.',b);
 h('Звук');
 toggle('Без звука','muted');
 range('Громкость','volume');range('Музыка','music');range('Звуковые эффекты','effects');range('Окружающие звуки','ambient');
 h('Интерфейс и касания','Экран');
 toggle('Минимальный интерфейс','minimalHud');
 toggle('Мини-карта','miniMap',!matchMedia('(pointer:coarse)').matches);
 range('Размер кнопок','touchScale',.85,1.25,.05,pct,1);
 range('Непрозрачность кнопок','touchOpacity',.45,1,.05,pct,1);
 k.e('p','form-note','Слева движение, справа действия. Веди по свободной части экрана, чтобы повернуть камеру. Меняй расстояние двумя пальцами.',b);
 h('Управление и клавиши','Клавиши');
 toggle('Инверсия камеры по вертикали','invertCamera');
 range('Чувствительность камеры','sensitivity',.35,2.1,.05,v=>v.toFixed(2).replace('.',',')+'×');
 bindControls(b,k,api);
 const keys=k.e('div','key-guide',undefined,b);
 for(const [key,name]of [['← ↑ ↓ →','Движение'],['Shift справа','Бег'],['Ctrl слева','Погружение'],['B','Наш дом'],['T','Моя империя'],['U','Рим'],['G','События мира'],['Esc','Меню']]){
  const item=k.e('span','',name,keys);item.prepend(k.e('kbd','',key));
 }
}
function bindControls(b,k,api){
 const note=k.e('p','binding-note form-note','Выбери действие, затем нажми букву или цифру на клавиатуре.',b);
 note.setAttribute('role','status');note.id='binding-help';
 let assigned=normalizeBindings(api.settings.bindings);
 const buttons=new Map();
 function refresh(){
  for(const item of CUSTOM_BINDINGS){
   const btn=buttons.get(item.action);
   btn.textContent=keyLabel(assigned[item.action]||item.code);
   btn.setAttribute('aria-pressed','false');
   btn.title=t(item.label)+' · '+btn.textContent;
  }
 }
 for(const item of CUSTOM_BINDINGS){
  const row=k.e('div','binding-row',undefined,b);
  k.e('span','',item.label,row);
  const btn=k.button('',()=>{
   refresh();btn.focus({preventScroll:true});
   btn.textContent='…';btn.setAttribute('aria-pressed','true');
   note.textContent=tr('Нажми клавишу для действия «{0}». Tab для отмены.',t(item.label));
  },row);
  buttons.set(item.action,btn);btn.setAttribute('aria-label',tr('Переназначить: {0}',t(item.label)));
  btn.setAttribute('aria-describedby',note.id);
  btn.addEventListener('blur',()=>{
   if(btn.getAttribute('aria-pressed')==='true'){
    refresh();note.textContent='Назначение отменено.';
   }
  });
  btn.addEventListener('keydown',ev=>{
   if(btn.getAttribute('aria-pressed')!=='true'||ev.repeat||ev.isComposing||ev.code==='Tab'||ev.code==='Escape')return;
   if(ev.ctrlKey||ev.altKey||ev.metaKey)return;
   ev.preventDefault();ev.stopPropagation();
   const next=assignBinding(assigned,item.action,ev.code);
   if(next){
    assigned=next;api.setOption('bindings',next);
    note.textContent=item.label+' · '+keyLabel(ev.code);
   }else note.textContent='Клавиша занята или недоступна. Выбери действие ещё раз.';
   refresh();
  });
 }
 refresh();
 k.button('Вернуть стандартные клавиши',()=>{
  assigned={};api.setOption('bindings',{});refresh();
  note.textContent='Стандартные клавиши восстановлены.';
 },k.e('div','actions',undefined,b),'secondary');
}
