/* STAR READING — v1.2–1.4 local learning tools. */
(function(){
  'use strict';
  var KINDS=['lesson','today','practice','challenge'];
  function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function obj(v){return v && typeof v==='object' && !Array.isArray(v);}
  function int(v,max){return Number.isSafeInteger(v)&&v>=0&&v<=max;}
  function dateKey(s){
    if(typeof s!=='string'||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(s))return null;
    var a=s.split('-').map(Number), d=new Date(Date.UTC(a[0],a[1]-1,a[2]));
    if(d.getUTCFullYear()!==a[0]||d.getUTCMonth()+1!==a[1]||d.getUTCDate()!==a[2])return null;
    return a[0]+'-'+String(a[1]).padStart(2,'0')+'-'+String(a[2]).padStart(2,'0');
  }
  function offset(s,n){var k=dateKey(s);if(!k)return null;var d=new Date(k+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
  function normalize(raw,lineDate){
    var out={days:{},items:{}};
    if(obj(raw)&&obj(raw.days))Object.keys(raw.days).forEach(function(k){
      var d=dateKey(k), row=raw.days[k];if(!d||!obj(row))return;
      var dest=out.days[d]||(out.days[d]={});
      KINDS.forEach(function(kind){if(row[kind]===true)dest[kind]=true;});
      if(!Object.keys(dest).length)delete out.days[d];
    });
    if(obj(raw)&&obj(raw.items))Object.keys(raw.items).slice(0,20000).forEach(function(k){
      var v=raw.items[k];if(!/^(w|t|s):.{1,500}$/s.test(k)||!obj(v)||!int(v.right,1000000)||!int(v.wrong,1000000))return;
      out.items[k]={right:v.right,wrong:v.wrong,last:dateKey(v.last)};
    });
    // Old versions stored only the last completed daily check, never invent other history.
    var legacy=dateKey(lineDate);
    if(legacy){if(!out.days[legacy])out.days[legacy]={};out.days[legacy].today=true;}
    return out;
  }
  function record(l,kind,today){var k=dateKey(today);if(!k||KINDS.indexOf(kind)<0)return;if(!l.days[k])l.days[k]={};l.days[k][kind]=true;}
  function streak(l,today){
    var d=dateKey(today), n=0;
    if(!l.days[d])d=offset(d,-1);
    while(d&&l.days[d]){n++;d=offset(d,-1);}
    return n;
  }
  function dashboard(l,today,hasBirth,hasCompleted){
    var k=dateKey(today), d=l.days[k]||{}, missions=[
      ['lesson','レッスンを1つ修了','curriculum','レッスン一覧へ',true],
      ['today','Today’s Lineの問題に正解','today',hasBirth?'今日の星を読む':'出生情報を入力',hasBirth],
      ['practice','復習またはリスニングを1セット','practice','復習・リスニング',hasCompleted]];
    var done=missions.filter(function(m){return d[m[0]];}).length;
    var html='<div class="card sr-daily"><p class="card-label">DAILY MISSIONS</p><div class="sr-streak">🔥 <b>'+streak(l,k)+'</b> 日連続学習</div>'+
      '<p class="small">今日のミッション '+done+' / 3 ・ '+esc(k)+'</p><div class="progress-line"><div style="width:'+done/3*100+'%"></div></div>'+
      '<div class="sr-week">'+Array.from({length:7},function(_,i){var day=offset(k,i-6);return '<span class="'+(l.days[day]?'done':'')+'" title="'+day+'">'+Number(day.slice(-2))+'<br>'+(l.days[day]?'✓':'・')+'</span>';}).join('')+'</div>';
    missions.forEach(function(m){html+='<div class="sr-mission"><span>'+(d[m[0]]?'✓':'○')+' '+esc(m[1])+'</span>'+(!d[m[0]]?'<button class="sr-share" type="button" data-sr-nav="'+(m[0]==='today'&&!hasBirth?'setup':m[2])+'">'+esc(m[3])+'</button>':'')+'</div>';});
    html+='<p class="small">修了・正解した日だけ記録します。過去の記録がない日はさかのぼって加算しません。</p><div class="sr-actions"><button class="sr-share" data-sr-nav="practice">復習・リスニング</button><button class="sr-share" data-sr-nav="backup">学習データの管理</button></div></div>';
    return html;
  }
  function bindDashboard(el,go){el.querySelectorAll('[data-sr-nav]').forEach(function(b){b.addEventListener('click',function(){var v=b.getAttribute('data-sr-nav');go(v);});});}
  function shuffle(a,random){var b=a.slice();for(var i=b.length-1;i>0;i--){var j=Math.floor(random()*(i+1));var t=b[i];b[i]=b[j];b[j]=t;}return b;}
  function pool(units,completed,mode){
    var seen=new Set(), all=[];
    function add(prefix,v){if(!v||typeof v.en!=='string'||typeof v.ja!=='string'||!v.en.trim()||!v.ja.trim())return;var key=prefix+':'+v.en;if(seen.has(key))return;seen.add(key);all.push({key:key,en:v.en,ja:v.ja,kind:prefix});}
    units.forEach(function(u){(u.lessons||[]).forEach(function(l){if(!completed[l.id])return;
      if(mode==='listening'){(l.sentences||[]).forEach(function(v){add('s',v);});}
      else{(l.newWords||[]).forEach(function(v){add('w',v);});(l.newTerms||[]).forEach(function(v){add('t',v);});}
    });});return all;
  }
  function makePractice(units,completed,learning,mode,random){
    random=random||Math.random;var all=pool(units,completed,mode);
    if(mode==='listening'&&all.length<3)all=pool(units,completed,'review');
    if(new Set(all.map(function(v){return v.ja;})).size<3)return null;
    var sorted=shuffle(all,random).sort(function(a,b){function weight(v){var s=learning.items[v.key];return s?Math.max(-10,Math.min(20,s.wrong*2-s.right)):1;}return weight(b)-weight(a)||String((learning.items[a.key]||{}).last||'').localeCompare(String((learning.items[b.key]||{}).last||''));});
    var qs=sorted.slice(0,Math.min(5,sorted.length)).map(function(v){
      var others=[], seen=new Set([v.ja]);
      shuffle(all.filter(function(x){return x.kind===v.kind;}),random).concat(shuffle(all,random)).some(function(x){if(!seen.has(x.ja)){seen.add(x.ja);others.push(x.ja);}return others.length===2;});
      return {key:v.key,en:v.en,ja:v.ja,options:shuffle([v.ja].concat(others),random)};
    });
    return {mode:mode,questions:qs,index:0,answers:[],finished:false};
  }
  function applyPractice(l,result,today){
    if(!result||!result.length)return;
    result.forEach(function(a){var x=l.items[a.key]||(l.items[a.key]={right:0,wrong:0,last:null});if(a.correct)x.right=Math.min(1000000,x.right+1);else x.wrong=Math.min(1000000,x.wrong+1);x.last=dateKey(today);});
    record(l,'practice',today);
  }
  function renderPractice(el,ctx){
    var s=ctx.session;
    function again(){renderPractice(el,ctx);}
    function set(v){ctx.session=v;ctx.setSession(v);again();}
    function bind(id,fn){var b=el.querySelector('#'+id);if(b)b.addEventListener('click',fn);}
    function start(mode){var x=makePractice(ctx.units,ctx.completed,ctx.learning,mode);if(x){set(x);window.StarAnalytics.practice('practice_start',mode);}}
    if(!s){
      var count=pool(ctx.units,ctx.completed,'review').length;
      var available=!!(window.speechSynthesis&&window.SpeechSynthesisUtterance);
      el.innerHTML='<h2 class="view-title">Practice — 復習・リスニング</h2><div class="card"><p class="card-label">REVIEW</p><p>修了済みレッスンの単語・専門用語から最大5問。間違えた問題を優先します。</p><p class="small">復習対象 '+count+' 語・用語</p><button id="sr-review" class="btn" '+(!ctx.loaded||count<3?'disabled':'')+'>単語復習をはじめる</button></div>'+
      '<div class="card"><p class="card-label">LISTENING</p><p>英文を表示せず、音声を聞いて日本語の意味を選びます。通常・低速を画面上部で切り替えられます。</p><button id="sr-listen" class="btn" '+(!ctx.loaded||count<3||!available?'disabled':'')+'>リスニングをはじめる</button>'+(!available?'<p class="small">この端末は音声読み上げ非対応です。</p>':'')+'</div>'+
      (!ctx.loaded?'<p class="small">教材を読み込み中です。</p>':count<3?'<p class="notice">まずHOMEのレッスンを1つ修了してください。</p>':'')+'<button id="sr-back" class="btn ghost">HOMEへ</button>';
      bind('sr-review',function(){start('review');});bind('sr-listen',function(){start('listening');});bind('sr-back',ctx.back);return;
    }
    if(s.finished){
      el.innerHTML='<h2 class="view-title">PRACTICE COMPLETE</h2><div class="card"><div class="big-number">'+s.answers.filter(function(x){return x.correct;}).length+' / '+s.questions.length+'</div><p>復習完了！ 今日の学習として記録しました。</p><p class="small">復習によるXPや習得語数の重複加算はありません。</p></div><button id="sr-again" class="btn">もう一度</button> <button id="sr-back" class="btn ghost">HOMEへ</button>';
      bind('sr-again',function(){set(null);});bind('sr-back',ctx.back);return;
    }
    var q=s.questions[s.index], listening=s.mode==='listening', answer=s.answers[s.index];
    el.innerHTML='<h2 class="view-title">'+(listening?'LISTENING':'REVIEW')+' — '+(s.index+1)+' / '+s.questions.length+'</h2>'+
      '<div class="card"><p class="lead">'+(listening?'音声を聞いて意味を選びましょう。':esc(q.en))+'</p>'+window.StarExtras.voiceButton(q.en)+
      (listening&&!answer?'<details><summary>音声が聞けない場合：英文を見る</summary><p>'+esc(q.en)+'</p></details>':'')+'</div>'+
      '<div class="options">'+q.options.map(function(v,i){return '<button type="button" class="option" data-answer="'+i+'" '+(answer?'disabled':'')+'>'+esc(v)+'</button>';}).join('')+'</div>'+
      (answer?'<div class="feedback '+(answer.correct?'':'bad')+'"><div class="verdict">'+(answer.correct?'CORRECT':'ANSWER')+'</div>'+esc(q.en)+' — '+esc(q.ja)+'</div><button id="sr-next" class="btn">NEXT →</button>':'')+
      '<button id="sr-quit" class="btn ghost">中断する</button>';
    el.querySelectorAll('[data-answer]').forEach(function(b){b.addEventListener('click',function(){if(s.answers[s.index])return;s.answers.push({key:q.key,correct:q.options[Number(b.getAttribute('data-answer'))]===q.ja});window.StarExtras.stop();again();});});
    bind('sr-next',function(){if(s.finished)return;window.StarExtras.stop();s.index++;if(s.index===s.questions.length){s.finished=true;ctx.finish(s.answers);}again();});
    bind('sr-quit',function(){window.StarExtras.stop();set(null);});
  }
  function validateState(raw){
    if(!obj(raw)||!int(raw.xp,1000000000)||!obj(raw.completed)||!Array.isArray(raw.profiles)||raw.profiles.length<1||raw.profiles.length>500)throw Error('学習データの形式が正しくありません。');
    if(Object.keys(raw.completed).some(function(k){return !/^lesson(?:[1-9]|1[0-2])_[1-9]\d*$/.test(k)||typeof raw.completed[k]!=='boolean';}))throw Error('レッスン記録が不正です。');
    var ids=new Set(),selfCount=0;
    raw.profiles.forEach(function(p){
      if(!obj(p)||typeof p.id!=='string'||!p.id||p.id.length>120||(p.id in Object.prototype || p.id==='prototype')||ids.has(p.id)||typeof p.name!=='string'||p.name.length>1000||typeof p.relation!=='string' || !window.StarCore.RELATIONS.some(function(r){return r.key===p.relation;}))throw Error('プロフィールの形式が不正です。');
      ids.add(p.id);if(p.relation==='self'){selfCount++;if(p.id!=='self')throw Error('本人プロフィールが不正です。');}
      if(p.birth!==null){var b=p.birth;if(!obj(b)||!dateKey(b.date)||(!b.timeUnknown&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(b.time))||typeof b.lat!=='number'||typeof b.lon!=='number'||typeof b.utcOffset!=='number'||!Number.isFinite(b.lat)||!Number.isFinite(b.lon)||!Number.isFinite(b.utcOffset)||Math.abs(b.lat)>90||Math.abs(b.lon)>180||Math.abs(b.utcOffset)>14)throw Error('出生データの形式が不正です。');}
    });
    if(selfCount!==1||!ids.has(raw.viewProfileId)||!['ja','en'].includes(raw.profileLang)||(raw.lineDate!=null&&!dateKey(raw.lineDate)))throw Error('プロフィールまたは日付の形式が不正です。');
    if(raw.learning!==undefined){
      if(!obj(raw.learning)||!obj(raw.learning.days)||!obj(raw.learning.items))throw Error('学習履歴の形式が不正です。');
      if(Object.keys(raw.learning.items).length>20000)throw Error('学習履歴が大きすぎます。');
      Object.keys(raw.learning.days).forEach(function(k){var r=raw.learning.days[k];if(!dateKey(k)||!obj(r)||Object.keys(r).some(function(x){return KINDS.indexOf(x)<0||r[x]!==true;}))throw Error('学習日付が不正です。');});
      Object.keys(raw.learning.items).forEach(function(k){var r=raw.learning.items[k];if(!/^(w|t|s):.{1,500}$/s.test(k)||!obj(r)||!int(r.right,1000000)||!int(r.wrong,1000000)||(r.last!==null&&!dateKey(r.last)))throw Error('復習履歴が不正です。');});
    }
    if(raw.challenge!==undefined&&!window.StarChallenge.validate(raw.challenge))throw Error('チャレンジの記録が不正です。');
    return raw;
  }
  function parseBackup(text){if(typeof text!=='string'||text.length>5000000)throw Error('ファイルが大きすぎます。');var j=JSON.parse(text);if(!obj(j)||j.format!=='STAR_READING_BACKUP'||j.version!==1)throw Error('STAR READINGのバックアップファイルを選んでください。');return validateState(j.state);}
  function renderBackup(el,ctx){
    el.innerHTML='<h2 class="view-title">Data — バックアップ・復元</h2><div class="notice">ファイルには出生日時・出生地・登録した人の名前・学習履歴が含まれます。SNSに投稿せず、ご自身で安全に保管してください。</div>'+
      '<div class="card"><h3>バックアップ</h3><p>現在の全データをJSONファイルに保存します。別の端末やSafariからPWAへの移行にも利用できます。</p><button id="sr-export" class="btn">バックアップを保存</button> <button id="sr-export-share" class="sr-share" hidden>ファイルを共有／ファイルに保存</button></div>'+
      '<div class="card"><h3>復元</h3><p>ファイルの内容で現在のデータ全体を置き換えます。合算はしません。</p><label for="sr-import">バックアップファイルを選択</label><input type="file" id="sr-import" accept=".json,application/json"><div id="sr-restore-preview"></div></div>'+
      '<div class="card"><h3>復元を取り消す</h3><p>直前の復元前データが端末に残っている場合に利用できます。</p><button id="sr-undo" class="sr-share">直前の復元前データを確認</button></div><p id="sr-data-status" role="status" class="small"></p>';
    var st=el.querySelector('#sr-data-status'), preview=el.querySelector('#sr-restore-preview');
    function status(t){st.textContent=t;}
    function filename(){return 'star-reading-backup-'+new Date().toISOString().slice(0,10)+'.json';}
    function backup(){return JSON.stringify({format:'STAR_READING_BACKUP',version:1,exportedAt:new Date().toISOString(),state:ctx.getState()},null,2);}
    el.querySelector('#sr-export').addEventListener('click',function(){
      try{var blob=new Blob([backup()],{type:'application/json'}), url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename();document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},60000);status('保存先を確認してください。');}catch(e){status('保存できませんでした。');}
    });
    var share=el.querySelector('#sr-export-share');
    try{share.hidden=!(navigator.share&&navigator.canShare&&window.File&&navigator.canShare({files:[new File(['{}'],'backup.json',{type:'application/json'})]}));}catch(e){}
    share.addEventListener('click',function(){try{var f=new File([backup()],filename(),{type:'application/json'});navigator.share({files:[f]}).catch(function(e){if(e.name!=='AbortError')status('共有できませんでした。通常の保存をお試しください。');});}catch(e){status('共有できませんでした。');}});
    var generation=0;
    function show(raw){
      var l=normalize(raw.learning,raw.lineDate);preview.innerHTML='<div class="notice"><b>復元するデータ</b><p>プロフィール '+raw.profiles.length+' 件 ／ XP '+raw.xp+' ／ 修了レッスン '+Object.keys(raw.completed).filter(function(k){return raw.completed[k];}).length+' 件 ／ 学習記録 '+Object.keys(l.days).length+' 日</p><button id="sr-confirm-restore" class="btn">この内容で復元する</button> <button id="sr-cancel-restore" class="sr-share">キャンセル</button></div>';
      preview.querySelector('#sr-confirm-restore').addEventListener('click',function(){if(!window.confirm('現在の学習データと出生データを置き換えます。復元しますか？'))return;try{ctx.restore(raw);window.alert('復元しました。');}catch(e){status('復元処理でエラーが発生しました。保存容量を確認し、必要に応じて再起動して現在のデータを確認してください。');}});
      preview.querySelector('#sr-cancel-restore').addEventListener('click',function(){generation++;preview.innerHTML='';el.querySelector('#sr-import').value='';});
    }
    el.querySelector('#sr-import').addEventListener('change',function(e){var f=e.target.files[0],g=++generation;preview.innerHTML='';status('');if(!f)return;if(f.size>5000000){status('ファイルが大きすぎます。');return;}var reader=new FileReader();reader.onload=function(){if(g!==generation)return;try{show(parseBackup(String(reader.result)));}catch(err){status('復元できません：'+err.message);}};reader.onerror=function(){if(g===generation)status('ファイルを読み込めませんでした。');};reader.readAsText(f);});
    el.querySelector('#sr-undo').addEventListener('click',function(){generation++;preview.innerHTML='';try{var text=ctx.recovery();if(!text){status('復元前のデータはありません。');return;}show(validateState(JSON.parse(text)));status('復元前データの内容を確認してください。');}catch(e){status('復元前データを読み込めませんでした。');}});
  }
  window.StarLearning={normalize:normalize,record:record,streak:streak,dashboard:dashboard,bindDashboard:bindDashboard,renderPractice:renderPractice,applyPractice:applyPractice,renderBackup:renderBackup,makePractice:makePractice,parseBackup:parseBackup,validateState:validateState,dateKey:dateKey};
})();
