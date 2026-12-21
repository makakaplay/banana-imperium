import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_LOCALE,LANGUAGES,LOCALE_KEY,normalizeLocale,readLocale,setLocale,t,tr} from '../src/i18n.js';
test('first visit and unavailable or unsupported storage use the first option, English',()=>{
 assert.equal(DEFAULT_LOCALE,'en');
 assert.deepEqual(Object.keys(LANGUAGES),['en','ru','es','fr','ar','zh-Hans']);
 for(const missing of [undefined,null,'','pt-BR','__proto__'])assert.equal(normalizeLocale(missing),'en');
 assert.equal(readLocale(), 'en');
 assert.equal(readLocale({getItem(){throw new Error('Storage disabled');}}), 'en');
});
test('all six explicit choices, including Russian, survive a read',()=>{
 for(const id of Object.keys(LANGUAGES)){
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  assert.equal(setLocale(id,storage),id);
  assert.equal(data.get(LOCALE_KEY),id);
  assert.equal(readLocale(storage),id);
 }
 assert.equal(normalizeLocale('ru-RU'),'ru');
 assert.equal(normalizeLocale('zh_CN'),'zh-Hans');
 setLocale('en');
 assert.equal(t('Версия 3.0.2'),'Version 3.0.2');
 assert.equal(tr('Покупка {0}','145 den.'),'Buy for 145 den.');
 setLocale('ru');
});
