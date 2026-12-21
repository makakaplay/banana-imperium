import catalog from './i18n-catalog.js';
import core from './i18n-ui-strings.js';

export const LOCALE_KEY='banana.imperium.locale';
export const DEFAULT_LOCALE='en';
export const LANGUAGES=Object.freeze({
 en:'English',ru:'Русский',es:'Español',fr:'Français',ar:'العربية','zh-Hans':'简体中文'
});
const has=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
export function normalizeLocale(value) {
 const locale=String(value??'').trim();
 if(has(LANGUAGES,locale))return locale;
 const base=locale.toLowerCase().split(/[-_]/)[0];
 return base==='zh'?'zh-Hans':has(LANGUAGES,base)?base:DEFAULT_LOCALE;
}
// Preserve authored text when imported outside the browser entry point.
let locale='ru';
const tables=new Map();
let generated=null,loadingCatalog=null;
// A saved Russian startup never fetches the generated text. UI labels come
// from the small reviewed dictionary; build the larger dictionary once on
// demand. Expose a promise so 3D signs and initial tutorial render together.
export function prepareCatalog(){
 if(locale==='ru'||generated)return Promise.resolve(false);
 if(loadingCatalog)return loadingCatalog;
 const locales=['en','es','fr','ar','zh-Hans'];
 loadingCatalog=import('./i18n-catalog-generated.js').then(({default:rows})=>{
  generated=Object.fromEntries(locales.map((lang,i)=>[lang,Object.fromEntries(rows
   .filter(row=>typeof row[i+1]==='string'&&row[i+1])
   .map(row=>[row[0],row[i+1]]))]));
  tables.clear();
  return true;
 }).catch(()=>false).finally(()=>{loadingCatalog=null;});
 return loadingCatalog;
}
const normalize=s=>s.trim().replace(/\s+/gu,' ').normalize('NFC');
const placeholder=/\{(\d+)\}/g;
// A linear matcher avoids ambiguous regex backtracking on long UI messages.
// Adjacent fields (without a separator) must be translated with explicit tr().
function bindTemplate(source,literals,fields){
 if(!source.startsWith(literals[0])||!source.endsWith(literals.at(-1)))return null;
 const bound=new Map();
 let pos=literals[0].length;
 for(let i=0;i<fields.length;i++){
  const next=literals[i+1];
  const end=i===fields.length-1?source.length-next.length:source.indexOf(next,pos+1);
  if(end<=pos)return null;
  const capture=source.slice(pos,end),key=fields[i][1];
  if(bound.has(key)&&bound.get(key)!==capture)return null;
  bound.set(key,capture);pos=end+next.length;
 }
 return bound;
}
function tableFor(lang){
 if(!tables.has(lang)){
  const exact=new Map(),folded=new Map(),templates=new Map();
  for(const [source,target] of Object.entries({...generated?.[lang],...catalog[lang],...core[lang]})){
   if(typeof target!=='string'||!target)continue;
   const key=normalize(source);
   exact.set(key,target);
   if(!folded.has(key.toLocaleLowerCase('ru')))folded.set(key.toLocaleLowerCase('ru'),target);
   const fields=[...key.matchAll(placeholder)];
   if(!fields.length)continue;
   // Bucket by start word, so the HUD doesn't linearly scan the full catalog.
   const first=/^[^\s{]+/.exec(key)?.[0]??'';
   const buckets=templates.get(first)??[];
   const literals=key.split(placeholder).filter((_,i)=>!(i%2));
   if(literals.slice(1,-1).some(x=>!x.trim()))continue;
   buckets.push({literals,fields,target,weight:key.replace(placeholder,'').length});
   templates.set(first,buckets);
  }
  for(const rows of templates.values())rows.sort((a,b)=>b.weight-a.weight);
  tables.set(lang,{exact,folded,templates});
 }
 return tables.get(lang);
}
export function getLocale(){return locale;}
export function localeTag(){return locale==='ru'?'ru-RU':locale;}
export function readLocale(storage){
 try{return normalizeLocale(storage?.getItem(LOCALE_KEY));}catch{return DEFAULT_LOCALE;}
}
export function setLocale(next,storage){
 locale=normalizeLocale(next);
 try{storage?.setItem(LOCALE_KEY,locale);}catch{}
 return locale;
}
export function t(value,lang=locale){
 if(typeof value!=='string'||lang==='ru'||!value.trim()) return value;
 const {exact,folded,templates}=tableFor(lang),source=normalize(value);
 let out=exact.get(source);
 if(out===undefined&&/[А-Яа-яЁё]/u.test(source)){
  const lower=source.toLocaleLowerCase('ru');
  const match=folded.get(lower);
  if(match!==undefined)out=source===source.toLocaleUpperCase('ru')?match.toLocaleUpperCase(lang):match;
 }
 if(out===undefined&&/[А-Яа-яЁё]/u.test(source)){
  const first=/^\S+/u.exec(source)?.[0]??'';
  const pool=templates.has('')?[...(templates.get(first)??[]),...templates.get('')]:templates.get(first)??[];
  for(const {literals,fields,target} of pool){
   const substitutions=bindTemplate(source,literals,fields);
   if(!substitutions)continue;
   out=target.replace(placeholder,(field,n)=>substitutions.get(n)??field);
   break;
  }
 }
 if(out===undefined){
  // Display components often build a line from independently authored
  // labels (category · date · cost). Keep separators and do not regex-replace
  // substrings inside a word or inside a custom label.
  const shortcut=/^(.+?) \(((?:(?:Left|Right)?(?:Alt|Ctrl|Shift)|Escape|Esc|[A-Z0-9]))\)$/u.exec(source);
  if(shortcut){
   const label=t(shortcut[1],lang);
   if(label!==shortcut[1])return label+' ('+shortcut[2]+')';
  }
  if(value.includes(' · ')){
   const parts=value.split(' · ');
   if(parts.length>1&&parts.length<12)return parts.map(x=>t(x,lang)).join(' · ');
  }
  return generated&&lang!=='en'?t(value,'en'):value;
 }
 return (value.match(/^\s*/u)?.[0]??'')+out+(value.match(/\s*$/u)?.[0]??'');
}
export function tr(source,...values) {
 const s=t(source);
 return s.replace(placeholder,(token,i)=>values[i]===undefined?token:String(values[i]));
}
const attributes=['title','aria-label','alt','placeholder'];
const skip='script,style,textarea,input,[contenteditable=true],[data-no-i18n]';
export function mountLocalization(root,{storage,languageSelect}={}){
 const texts=new WeakMap(),attrs=new WeakMap();
 const page=root.ownerDocument;
 const applyText=node=>{
  const family=node.parentElement;
  if(!family||family.closest(skip))return;
  const previous=texts.get(node),raw=previous&&previous.translated===node.data?previous.raw:node.data;
  const translated=t(raw);
  if(previous||translated!==raw||/(?:\p{L})/u.test(raw))texts.set(node,{raw,translated});
  if(translated===node.data)return;
  // Option.value defaults to its text; translation must not change game input.
  if(family.tagName==='OPTION'&&!family.hasAttribute('value'))family.value=raw.trim().replace(/\s+/gu,' ');
  node.data=translated;
 };
 const applyAttr=(node,name)=>{
  if(node.closest('[data-no-i18n],[contenteditable=true],script,style'))return;
  const memo=attrs.get(node)??new Map(),previous=memo.get(name),current=node.getAttribute(name);
  if(current===null){memo.delete(name);return;}
  const raw=previous&&previous.translated===current?previous.raw:current;
  const translated=t(raw);
  memo.set(name,{raw,translated});attrs.set(node,memo);
  if(translated!==current)node.setAttribute(name,translated);
 };
 function applyNode(node){
  if(node.nodeType===3){applyText(node);return;}
  if(node.nodeType!==1||node.matches(skip)&&!node.matches('input,textarea'))return;
  for(const name of attributes)if(node.hasAttribute(name))applyAttr(node,name);
  if(node.matches('input,textarea'))return;
  for(const child of node.childNodes)applyNode(child);
 }
 const originalTitle=page.title;
 function paint() {
  const language=getLocale();
  page.documentElement.lang=language;
  page.documentElement.dir=language==='ar'?'rtl':'ltr';
  page.title=t(originalTitle);
  if(languageSelect)languageSelect.value=language;
  applyNode(root);
 }
 let connected=true,request=0;
 function load(){
  const stamp=++request;
  prepareCatalog().then(ready=>{
   if(ready&&connected&&stamp===request)paint();
  });
 }
 setLocale(readLocale(storage));
 paint();load();
 const listener=()=>{setLocale(languageSelect.value,storage);paint();load();};
 languageSelect?.addEventListener('change',listener);
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='characterData'){if(root.contains(record.target))applyText(record.target);}
   else if(record.type==='attributes'){if(root.contains(record.target))applyAttr(record.target,record.attributeName);}
   else for(const n of record.addedNodes)if(root.contains(n))applyNode(n);
  }
 });
 observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attributes});
 return ()=>{connected=false;observer.disconnect();languageSelect?.removeEventListener('change',listener);};
}
