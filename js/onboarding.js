/* STAR READING v1.10 — a private, skippable first mini-lesson. */
(function (root) {
  'use strict';
  var KEY = 'star-reading-onboarding-v1';
  var SC = root.StarChart;
  var GOALS = [
    {id:'english', label:'英語を学び直したい', route:'lesson', title:'やさしい英語レッスン', desc:'英単語と文型を、星を題材に少しずつ学びます。', cta:'最初のレッスンへ'},
    {id:'astrology', label:'西洋占星術を学びたい', route:'challenge', title:'10天体マスター', desc:'8日分のコースで、各天体の意味と自分の星座配置を学びます。', cta:'星読み英語コースへ'},
    {id:'self', label:'自分自身をもっと知りたい', route:'profile', title:'MY PROFILE — 自己鑑定', desc:'出生情報から自分の星を読み、日本語と英語で自己理解を深めます。', cta:'自己鑑定へ'},
    {id:'professional', label:'英語で占いができるようになりたい', route:'curriculum', title:'占星術英語カリキュラム', desc:'全36レッスンで、天体・ハウス・アスペクトなどの英語表現を学びます。', cta:'学習カリキュラムへ'}
  ];
  var DEFAULT = {id:null, route:'challenge', title:'MY STARS, MY STORY', desc:'8日分のコースで、自分の10天体を英語で語れるように学びましょう。', cta:'星読み英語コースへ'};
  var SYMBOLS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function goalFor(id) { return GOALS.find(function(g){return g.id===id;}) || DEFAULT; }
  function read() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY));
      if (r && ['complete','skipped','existing'].includes(r.status)) return {status:r.status, goal:goalFor(r.goal).id};
    } catch (_) {}
    return null;
  }
  function save(status, goal) {
    try { localStorage.setItem(KEY, JSON.stringify({status:status,goal:goalFor(goal).id})); } catch (_) {}
  }
  function clear() { try { localStorage.removeItem(KEY); } catch (_) {} }
  function shouldAuto(hasExistingState) {
    if (read()) return false;
    if (hasExistingState) { save('existing', null); return false; }
    return true;
  }
  function todayJst() { return new Date(Date.now()+9*3600000).toISOString().slice(0,10); }
  // No guessed cusp date: compare both ends of the Japanese calendar day.
  // Birth dates are transient and are never written to storage or analytics.
  function dateCandidates(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date<'1900-01-01' || date>todayJst()) return null;
    var midnight = Date.parse(date+'T00:00:00Z');
    if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0,10)!==date) return null;
    var begin = midnight-9*3600000, end=begin+86400000-1;
    try {
      var a=SC.signOf(root.Astronomy.SunPosition(new Date(begin)).elon).index;
      var b=SC.signOf(root.Astronomy.SunPosition(new Date(end)).elon).index;
      return a===b?[a]:[a,b];
    } catch (_) { return null; }
  }
  function start(el, ctx) {
    var mode=ctx.mode, step=1, goal=null, sign=null, sample=false;
    var previous=read();
    // Replays must never undo a previously completed introduction.
    if(mode==='replay' && previous) goal=previous.goal;
    var finished=false, closed=false, answerFeedback='', dateOpen=false;
    var dateValue='', dateMessage='';
    function remember(status) {
      var old=read();
      if (old && old.status==='complete' && status!=='complete') return;
      save(status, goal);
    }
    function event(type, route) { ctx.track(type, mode, step, route); }
    function goto(n) {
      if (closed) return;
      root.StarExtras.stop();
      step=n; answerFeedback='';
      if(n===5 && !finished) { finished=true; remember('complete'); }
      render(true);
      event('step');
      if(n===5) event('complete');
    }
    function leave(route, skip) {
      if (closed) return;
      closed=true;
      root.StarExtras.stop();
      if (skip && !finished) { remember('skipped'); event('skip'); }
      else if (finished) { remember('complete'); }
      ctx.exit(route, mode, step);
      // Remove transient sign/date from the DOM and release event closures.
      el.innerHTML='';
    }
    function selectSign(i, example) {
      if (!Number.isInteger(i) || i<0 || i>=12) return;
      sign=i; sample=example; dateValue=''; dateMessage='';
      goto(4);
    }
    function header() {
      return '<div class="ob-top"><span class="ob-step">STEP '+step+' / 5</span>'+
        '<button type="button" class="sr-text-button ob-skip" id="ob-skip">'+(finished?'ホームへ':'スキップ')+'</button></div>'+
        '<div class="ob-progress" role="progressbar" aria-label="お試しレッスンの進行" aria-valuemin="1" aria-valuemax="5" aria-valuenow="'+step+'"><span style="width:'+(step*20)+'%"></span></div>';
    }
    function title(s) { return '<h2 id="ob-heading" tabindex="-1">'+s+'</h2>'; }
    function btn(id,label,cls) { return '<button type="button" id="'+id+'" class="'+(cls||'btn ob-primary')+'">'+label+'</button>'; }
    function back() { return btn('ob-back','← 戻る','sr-text-button ob-back'); }
    function sentence() {
      return '<div class="ob-sentence"><span class="ob-label">'+(sample?'SAMPLE — 例題':'MY SUN SIGN')+'</span>'+
        '<p class="ob-english" lang="en">'+esc('My Sun is in '+SC.SIGNS_EN[sign]+'.')+'</p>'+
        '<p class="ob-translation">私の太陽は'+esc(SC.SIGNS_JA[sign])+'にあります。</p>'+
        ctx.voice('My Sun is in '+SC.SIGNS_EN[sign]+'.')+'</div>';
    }
    function render(focus) {
      var html='<section class="card ob-card" aria-labelledby="ob-heading">'+header();
      if(step===1) {
        html+='<div class="ob-welcome"><div class="ob-star" aria-hidden="true">✦</div>'+
          title('あなた自身が、<br>英語の教科書になる。')+
          '<p>自分の星を題材に、英語と占星術を楽しく学びましょう。</p>'+
          '<p class="small">まずは約1分のミニレッスン。<br>アカウント登録も出生情報も必須ではありません。</p></div>'+
          btn('ob-start','無料ではじめる')+'<p class="ob-muted small">基本機能無料・いつでもスキップできます</p>';
      } else if(step===2) {
        html+=title('何を学びたいですか？')+'<p class="small">目的に合った学習コースをご案内します。</p><div class="ob-options">'+
          GOALS.map(function(g){return '<button type="button" class="ob-choice'+(goal===g.id?' ob-selected':'')+'" data-ob-goal="'+g.id+'">'+esc(g.label)+'<span aria-hidden="true">›</span></button>';}).join('')+
          '</div>'+btn('ob-no-goal','まずは体験してみる','btn ghost ob-primary')+back();
      } else if(step===3) {
        html+=title('あなたの太陽星座は？')+
          '<p class="small">自分の太陽星座を選んでみましょう。ここでは出生図への登録は行いません。</p>'+
          (Number.isInteger(ctx.knownSign)?btn('ob-known','登録済みの太陽星座（'+esc(SC.SIGNS_JA[ctx.knownSign])+'）で学ぶ'):'')+
          '<div class="ob-signs">'+SC.SIGNS_JA.map(function(n,i){return '<button type="button" class="ob-choice ob-sign" data-ob-sign="'+i+'"><span aria-hidden="true">'+SYMBOLS[i]+'</span>'+esc(n)+'</button>';}).join('')+'</div>'+
          '<button type="button" class="sr-text-button ob-date-toggle" id="ob-date-toggle" aria-expanded="'+dateOpen+'">生年月日から調べる</button>'+
          '<div class="ob-date" '+(dateOpen?'':'hidden')+'><p class="small">日本時間の生まれ日を使用します。海外生まれや星座の境界日は、本編で出生時刻・場所を登録してください。ここでの生年月日は保存しません。</p>'+
          '<div class="field"><label for="ob-date">生年月日</label><input type="date" id="ob-date" min="1900-01-01" max="'+todayJst()+'" value="'+esc(dateValue)+'"></div>'+
          btn('ob-calculate','太陽星座を調べて体験する','btn ghost ob-primary')+
          '<p id="ob-date-message" role="status" class="small">'+esc(dateMessage)+'</p></div>'+
          btn('ob-example','わからない・例題で試す','btn ghost ob-primary')+back();
      } else if(step===4) {
        var a=sign, b=(sign+11)%12, c=(sign+1)%12;
        // Vary the correct option's position without changing the challenge.
        var options=[a,b,c]; for(var j=0;j<sign%3;j++) options.push(options.shift());
        html+=title('最初の英語レッスン')+sentence()+
          '<p class="ob-quiz"><b><span lang="en">'+esc(SC.SIGNS_EN[sign])+'</span> は何座でしょう？</b></p><div class="ob-options">'+
          options.map(function(i){return '<button type="button" class="ob-choice" data-ob-answer="'+i+'">'+esc(SC.SIGNS_JA[i])+'</button>';}).join('')+
          '</div><p id="ob-feedback" role="status" class="ob-feedback">'+esc(answerFeedback)+'</p>'+back();
      } else {
        var g=goalFor(goal);
        html+='<div class="ob-success"><div class="ob-star ob-success-star" aria-hidden="true">✓</div>'+
          title('<span lang="en">Congratulations!</span>')+
          '<p>星座を表す最初の英文を理解できました！</p></div>'+sentence()+
          '<div class="ob-recommend"><span class="ob-label">おすすめの学び方</span><h3>'+esc(g.title)+'</h3><p>'+esc(g.desc)+'</p></div>'+
          btn('ob-route',esc(g.cta))+
          '<p class="ob-muted small">お試し体験は正式なレッスン・XP・10天体の修了記録とは別です。</p>';
      }
      el.innerHTML=html+'</section>';
      function on(id,fn){var e=el.querySelector('#'+id);if(e)e.addEventListener('click',fn);}
      on('ob-skip',function(){leave('home',!finished);});
      on('ob-start',function(){goto(2);});
      on('ob-back',function(){if(step===4){dateOpen=false;dateMessage='';}goto(step-1);});
      on('ob-no-goal',function(){goal=null;goto(3);});
      el.querySelectorAll('[data-ob-goal]').forEach(function(b){b.addEventListener('click',function(){goal=b.dataset.obGoal;goto(3);});});
      el.querySelectorAll('[data-ob-sign]').forEach(function(b){b.addEventListener('click',function(){selectSign(Number(b.dataset.obSign),false);});});
      on('ob-known',function(){selectSign(ctx.knownSign,false);});
      on('ob-example',function(){selectSign(3,true);});
      on('ob-date-toggle',function(){
        dateOpen=!dateOpen;var b=el.querySelector('#ob-date-toggle'), d=el.querySelector('.ob-date');
        d.hidden=!dateOpen;b.setAttribute('aria-expanded',String(dateOpen));
        if(dateOpen)el.querySelector('#ob-date').focus();
      });
      on('ob-calculate',function(){
        dateValue=el.querySelector('#ob-date').value;
        var candidates=dateCandidates(dateValue);
        if(candidates && candidates.length===1){selectSign(candidates[0],false);return;}
        dateMessage=candidates?'この日は太陽星座の境界日です（'+candidates.map(function(i){return SC.SIGNS_JA[i];}).join('／')+'）。時刻により変わるため、わかっている星座を選ぶか、例題で体験してください。':'1900年以降の有効な生年月日を入力してください。';
        el.querySelector('#ob-date-message').textContent=dateMessage;
      });
      el.querySelectorAll('[data-ob-answer]').forEach(function(b){b.addEventListener('click',function(){
        if(Number(b.dataset.obAnswer)===sign){goto(5);return;}
        answerFeedback='もう一度！ 英文と日本語訳を見比べてみましょう。';
        el.querySelector('#ob-feedback').textContent=answerFeedback;
        b.classList.add('ob-wrong');
      });});
      on('ob-route',function(){leave(goalFor(goal).route,false);});
      if(focus){var h=el.querySelector('#ob-heading');if(h)h.focus({preventScroll:true});window.scrollTo(0,0);}
    }
    render(false);event('step');
  }
  root.StarOnboarding={shouldAuto:shouldAuto,start:start,clear:clear,dateCandidates:dateCandidates};
})(window);
