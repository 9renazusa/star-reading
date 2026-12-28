/* Deterministic offline tests: node --test tests/onboarding.test.cjs */
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
const file = p => fs.readFileSync(path.join(root,p),'utf8');
const SC = require('../js/chart.js');
const Astronomy = require('../vendor/astronomy-engine.js');
const KEY = 'star-reading-onboarding-v1';
const CONSENT = 'star-reading-analytics-consent-v1';

function storage(seed={}) {
  const data = new Map(Object.entries(seed));
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),data};
}
// Small DOM double: parse rendered IDs/attributes and dispatch actual click callbacks.
// Does not substitute for a browser layout test.
function node(attrs={}) {
  const listeners = {};
  return {attrs,dataset:Object.fromEntries(Object.entries(attrs).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),v])),
    value:attrs.value??'', hidden:'hidden' in attrs, textContent:'',
    classList:{add(){}},focus(){},scrollIntoView(){},
    setAttribute(k,v){attrs[k]=v;},getAttribute(k){return attrs[k];},
    addEventListener(name,fn){listeners[name]=fn;},click(){assert.ok(listeners.click,'missing click handler');listeners.click();}};
}
function container() {
  let html='', nodes=[];
  const el={
    get innerHTML(){return html;},
    set innerHTML(s){
      html=s;nodes=[];
      for(const m of s.matchAll(/<(button|input|p|h2|div)\b([^>]*)>/g)){
        const attrs={};for(const a of m[2].matchAll(/([\w-]+)="([^"]*)"/g))attrs[a[1]]=a[2];
        if(/\bhidden\b/.test(m[2]))attrs.hidden='';
        nodes.push(node(attrs));
      }
    },
    querySelector(s){
      if(s[0]==='#')return nodes.find(n=>n.attrs.id===s.slice(1))??null;
      if(s[0]==='.')return nodes.find(n=>n.attrs.class?.split(' ').includes(s.slice(1)))??null;
      const m=s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
      return m?nodes.find(n=>m[1] in n.attrs&&(m[2]===undefined||n.attrs[m[1]]===m[2]))??null:null;
    },
    querySelectorAll(s){const key=s.slice(1,-1);return nodes.filter(n=>key in n.attrs);},
    click(s){const n=el.querySelector(s);assert.ok(n,'missing '+s);n.click();},
  };return el;
}
function demo(seed={}) {
  const localStorage=storage(seed);
  const ctx={localStorage,StarChart:SC,Astronomy,Date,StarExtras:{stop(){}},scrollTo(){}};ctx.window=ctx;
  vm.runInNewContext(file('js/onboarding.js'),ctx);
  const el=container(),events=[],routes=[];
  const start=(mode='first',knownSign=null)=>ctx.StarOnboarding.start(el,{mode,knownSign,voice:s=>'<button type="button" data-voice="'+s+'">音声</button>',track:(...x)=>events.push(x),exit:(...x)=>routes.push(x)});
  return {el,events,routes,start,localStorage,api:ctx.StarOnboarding};
}

test('new learner, all four personalized destinations, all 12 correct sign translations, no fake XP',()=>{
  const choices={english:'lesson',astrology:'challenge',self:'profile',professional:'curriculum'};
  for(const [goal,route] of Object.entries(choices))for(let i=0;i<12;i++){
    const d=demo();assert.equal(d.api.shouldAuto(false),true);d.start();
    d.el.click('#ob-start');d.el.click('[data-ob-goal="'+goal+'"]');d.el.click('[data-ob-sign="'+i+'"]');
    assert.match(d.el.innerHTML,new RegExp('My Sun is in '+SC.SIGNS_EN[i]));
    d.el.click('[data-ob-answer="'+((i+1)%12)+'"]');assert.match(d.el.querySelector('#ob-feedback').textContent,/もう一度/);assert.equal(d.localStorage.getItem(KEY),null);
    d.el.click('[data-ob-answer="'+i+'"]');assert.match(d.el.innerHTML,/Congratulations/);assert.deepEqual(JSON.parse(d.localStorage.getItem(KEY)),{status:'complete',goal});
    assert.deepEqual(d.events.filter(e=>e[0]==='step').map(e=>e[2]),[1,2,3,4,5]);assert.equal(d.events.filter(e=>e[0]==='complete').length,1);
    d.el.click('#ob-route');assert.deepEqual(d.routes,[[route,'first',5]]);assert.equal(d.localStorage.getItem('star-reading-v1'),null);assert.equal(d.api.shouldAuto(false),false);
  }
});
test('skip at every unfinished step, replay, skip does not overwrite completed status',()=>{
  for(let step=1;step<=4;step++){
    const d=demo();d.start();if(step>1)d.el.click('#ob-start');if(step>2)d.el.click('#ob-no-goal');if(step>3)d.el.click('#ob-example');
    d.el.click('#ob-skip');assert.deepEqual(d.routes,[['home','first',step]]);assert.equal(JSON.parse(d.localStorage.getItem(KEY)).status,'skipped');assert.equal(d.api.shouldAuto(false),false);
  }
  const d=demo({[KEY]:JSON.stringify({status:'complete',goal:'english'})});
  d.start('replay',3);d.el.click('#ob-start');d.el.click('#ob-no-goal');d.el.click('#ob-known');assert.match(d.el.innerHTML,/Cancer/);
  d.el.click('#ob-back');d.el.click('#ob-example');assert.match(d.el.innerHTML,/SAMPLE/);d.el.click('#ob-skip');
  assert.equal(JSON.parse(d.localStorage.getItem(KEY)).status,'complete');assert.deepEqual(d.routes,[['home','replay',4]]);
});
test('existing state stays byte-identical; existing learner bypasses onboarding',()=>{
  const data=JSON.stringify({xp:135,profiles:[{birth:{date:'1982-06-23'}}],challenge:{done:{Sun:{date:'2026-12-13',include:true}}}});
  const d=demo({'star-reading-v1':data});assert.equal(d.api.shouldAuto(true),false);
  assert.equal(d.localStorage.getItem('star-reading-v1'),data);assert.equal(JSON.parse(d.localStorage.getItem(KEY)).status,'existing');
  d.start('replay',3);d.el.click('#ob-start');d.el.click('[data-ob-goal="professional"]');d.el.click('#ob-known');d.el.click('[data-ob-answer="3"]');d.el.click('#ob-route');
  assert.equal(d.localStorage.getItem('star-reading-v1'),data);
});
test('date-only calculation is local, boundary dates not guessed, invalid dates rejected',()=>{
  const d=demo();assert.deepEqual(Array.from(d.api.dateCandidates('1982-06-23')),[3]);
  for(const invalid of ['1900-02-30','2026-02-29','1899-01-01','bad','9999-01-01'])assert.equal(d.api.dateCandidates(invalid),null);
  const cusp=['2026-03-19','2026-03-20','2026-03-21'].find(x=>d.api.dateCandidates(x)?.length===2);assert.ok(cusp);
  d.start();d.el.click('#ob-start');d.el.click('#ob-no-goal');d.el.click('#ob-date-toggle');
  d.el.querySelector('#ob-date').value=cusp;d.el.click('#ob-calculate');assert.match(d.el.querySelector('#ob-date-message').textContent,/境界日/);
  d.el.querySelector('#ob-date').value='1982-06-23';d.el.click('#ob-calculate');assert.match(d.el.innerHTML,/Cancer/);d.el.click('[data-ob-answer="3"]');
  assert.ok(!JSON.stringify([...d.localStorage.data]).includes('1982-06-23'));
  assert.ok(!JSON.stringify(d.events).includes('Cancer'));assert.ok(!JSON.stringify(d.events).includes('1982-06-23'));
});
function analytics(seed,origin='https://9renazusa.github.io'){
  const localStorage=storage(seed),els=new Map(),scripts=[];
  for(const id of ['sr-analytics-consent','sr-analytics-settings','sr-analytics-state','sr-analytics-yes','sr-analytics-no'])els.set(id,node());
  const document={getElementById:id=>els.get(id),cookie:'',referrer:'https://threads.net/private/name',createElement:()=>({remove(){}}),head:{appendChild(s){scripts.push(s);}},addEventListener(){}};
  const ctx={localStorage,document,navigator:{onLine:true},location:{origin,pathname:'/star-reading/',search:'?utm_source=threads&utm_medium=social&utm_campaign=english_learning&birth=1970-01-01'},URL,URLSearchParams,addEventListener(){}};ctx.window=ctx;
  vm.runInNewContext(file('js/analytics.js'),ctx);
  function events(){return (ctx.dataLayer||[]).filter(x=>x[0]==='event').map(x=>[x[1],JSON.parse(JSON.stringify(x[2]))]);}
  return {api:ctx.StarAnalytics,els,scripts,events};
}
test('consent gate, late consent no backfill, allowlisted UTM and strict payload',()=>{
  const a=analytics({});a.api.view('onboarding');a.api.onboarding('step','first',1);assert.equal(a.scripts.length,0);assert.equal(a.events().length,0);
  a.api.onboarding('step','first',2);a.els.get('sr-analytics-yes').click();assert.equal(a.scripts.length,1);a.scripts[0].onload();
  let names=a.events().map(x=>x[0]);assert.ok(!names.includes('onboarding_start'));assert.ok(names.includes('onboarding_step_view'));
  a.api.onboarding('step','first',3);a.api.onboarding('step','first',4);a.api.onboarding('step','first',5);a.api.onboarding('complete','first',5);
  a.api.onboarding('route','first',5,'lesson');const before=a.events().length;
  a.api.onboarding('route','first',5,'private');a.api.onboarding('step','bad',3);a.api.onboarding('complete','first',4);assert.equal(a.events().length,before);
  const pv=a.events().find(e=>e[0]==='page_view')[1];assert.match(pv.page_location,/utm_campaign=english_learning/);assert.ok(!pv.page_location.includes('birth'));assert.equal(pv.page_referrer,'https://threads.net/');
  for(const [name,params] of a.events().filter(e=>e[0].startsWith('onboarding_')))assert.ok(Object.keys(params).every(k=>['send_to','sr_onboarding_mode','sr_onboarding_step','sr_onboarding_route'].includes(k)),name);
  a.els.get('sr-analytics-no').click();const n=a.events().length;a.api.onboarding('skip','first',2);assert.equal(a.events().length,n);
});
test('pre-consent, opted out, and local origin do not start network; prior opt-in measures step one',()=>{
  for(const [seed,origin] of [[{[CONSENT]:'no'},undefined],[{[CONSENT]:'yes'},'http://localhost:8000']]){
    const a=analytics(seed,origin);a.api.view('onboarding');a.api.onboarding('step','first',1);assert.equal(a.scripts.length,0);assert.equal(a.events().length,0);
  }
  const a=analytics({[CONSENT]:'yes'});a.api.view('onboarding');a.api.onboarding('step','first',1);a.scripts[0].onload();assert.equal(a.events().filter(e=>e[0]==='onboarding_start').length,1);
  a.api.onboarding('skip','first',1);a.api.onboarding('route','first',1,'home');assert.ok(a.events().some(e=>e[0]==='onboarding_skip'));
});
test('version, script order and full cache assets exist',()=>{
  const index=file('index.html'),sw=file('sw.js');assert.match(index,/v1\.10/);assert.match(sw,/VERSION = 'v1\.10'/);assert.ok(index.indexOf('js/onboarding.js')<index.indexOf('js/app.js'));
  for(const p of ['js/onboarding.js','css/onboarding.css']){assert.ok(index.includes(p));assert.ok(sw.includes(p));assert.ok(fs.existsSync(path.join(root,p)));}
});
