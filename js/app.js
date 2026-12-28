/*
 * STAR READING — Web v1 app
 * Static SPA: home / birth-data setup / chart / today's line / lesson player.
 * All personal data stays in localStorage. Nothing is sent anywhere.
 */
(function () {
  'use strict';

  var SC = window.StarChart;
  var Core = window.StarCore;
  var LS_KEY = 'star-reading-v1';

  var PLANET_ORDER = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  var PLANET_JA = {
    Sun: '太陽', Moon: '月', Mercury: '水星', Venus: '金星', Mars: '火星',
    Jupiter: '木星', Saturn: '土星', Uranus: '天王星', Neptune: '海王星', Pluto: '冥王星'
  };
  var FUTURE_UNITS = [
    { no: 4, name: 'More Planets', ja: '残りの惑星', theme: '木星から冥王星まで' },
    { no: 5, name: 'Houses', ja: 'ハウス', theme: '生活の場面と、ASC・MC' },
    { no: 6, name: 'Aspects', ja: 'アスペクト', theme: '星と星、人と人の関係' },
    { no: 7, name: 'Elements', ja: '元素と区分', theme: '火・地・風・水で性格を表す' },
    { no: 8, name: 'Transits', ja: 'トランジット', theme: '時間の言葉と Today\u2019s Line 入門' },
    { no: 9, name: 'Feelings', ja: '感情と心', theme: 'Co-Star 頻出の心の語彙' },
    { no: 10, name: 'Life', ja: '仕事と日常', theme: 'カテゴリ別の運勢を読む' },
    { no: 11, name: 'Reading', ja: '長文読解', theme: 'Co-Star の長い文に挑む' },
    { no: 12, name: 'Graduation', ja: '卒業', theme: '自分の言葉で読む・書く' }
  ];

  /* ---------------- state ---------------- */
  /*
   * State shape (localStorage key 'star-reading-v1'):
   *   { profiles: [{ id, name, relation, birth|null }], viewProfileId,
   *     xp, completed, lineDate, profileLang }
   * Exactly one profile has relation 'self' (id 'self'): lessons, XP
   * and Today's Line are anchored to it. Core.normalizeState migrates
   * the legacy single-birth format ({ birth: {...} }) on load, so an
   * existing user's data carries over untouched.
   */

  var Learning = window.StarLearning;
  var Challenge = window.StarChallenge;
  var Onboarding = window.StarOnboarding;
  var challengeDay = null, setupForChallenge = false;
  function normalizeWithLearning(raw) {
    var s = Core.normalizeState(raw);
    s.learning = Learning.normalize(raw && raw.learning, s.lineDate);
    s.challenge = Challenge.normalize(raw && raw.challenge);
    if (Learning.dateKey(s.lineDate)) s.lineDate = Learning.dateKey(s.lineDate).split('-').map(Number).join('-');
    return s;
  }
  function defaultState() {
    return normalizeWithLearning(null);
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && typeof s === 'object') return normalizeWithLearning(s);
      }
    } catch (e) { /* fall through */ }
    return defaultState();
  }
  // Saving a state previously means this is not a new learner. Do not interrupt an update.
  var hasExistingState = false;
  try { var previous = JSON.parse(localStorage.getItem(LS_KEY)); hasExistingState = !!previous && typeof previous === 'object' && !Array.isArray(previous); } catch (_) {}
  var state = loadState();
  function saveState() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function selfProfile() {
    return state.profiles.filter(function (p) { return p.relation === 'self'; })[0] || state.profiles[0];
  }
  function selfBirth() {
    var p = selfProfile();
    return p ? p.birth : null;
  }
  function profileById(id) {
    return state.profiles.filter(function (p) { return p.id === id; })[0] || null;
  }
  function viewProfile() {
    return profileById(state.viewProfileId) || selfProfile();
  }
  function profileDisplayName(p) {
    return (p.name && p.name.trim()) || Core.relationLabel(p.relation);
  }

  var unitsData = [];    // data/unitN.json for every unit file that exists (unit.order 順)
  var todaysData = null; // data/todays-line.json
  var glossaryData = null; // data/glossary.json
  var readingsCore = null; // data/readings-core.json
  var profileData = null;  // data/readings-profile.json
  var chartById = {};    // profile id -> StarChart.computeChart result
  var currentView = 'home';
  var setupTargetId = 'self'; // profile the setup form edits ('new' = a fresh profile)

  function chartForProfile(p) {
    if (!p || !p.birth) return null;
    if (!chartById[p.id]) {
      var d = Core.birthToUtcDate(p.birth);
      chartById[p.id] = SC.computeChart(d, Number(p.birth.lat), Number(p.birth.lon));
    }
    return chartById[p.id];
  }
  function selfChart() {
    return chartForProfile(selfProfile());
  }

  /* ---------------- helpers ---------------- */

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  // v1.1: presentation-only helpers. No changes to saved state.
  function voice(s) { return window.StarExtras.voiceButton(s); }
  function shareCard(data, label) { return window.StarExtras.shareButton(data, label); }
  function progressShare() {
    var ms = mastered();
    return { kind: 'progress', words: ms.words.length, total: Core.TOTAL_GENERAL_WORDS, xp: state.xp };
  }
  function fmtDeg(d) {
    var deg = Math.floor(d);
    var min = Math.floor((d - deg) * 60 + 1e-9);
    if (min === 60) { deg += 1; min = 0; }
    return deg + '°' + (min < 10 ? '0' : '') + min + '′';
  }
  function todayStr() {
    var n = new Date();
    return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate();
  }
  function mastered() {
    if (!unitsData.length) return { words: [], terms: [] };
    return Core.masteredSets(unitsData, state.completed);
  }

  /* ---------------- navigation ---------------- */

  var VIEWS = ['home', 'setup', 'chart', 'profile', 'today', 'words', 'lesson', 'curriculum', 'practice', 'backup', 'more', 'challenge', 'onboarding'];
  var unitRequestsLeft = 12;
  var setupForLesson = false, setupForProfile = false;
  function showView(name) {
    // A quiz in progress is not saved until completion. Avoid accidental loss.
    if (currentView === 'lesson' && name !== 'lesson' && session && session.phase === 'quiz') {
      if (!window.confirm('このレッスンの途中経過は保存されません。移動しますか？')) return;
      session = null;
    } else if (currentView === 'lesson' && name !== 'lesson') session = null;
    if (name !== 'setup') { setupForLesson = false; setupForChallenge = false; setupForProfile = false; }
    window.StarExtras.stop();
    currentView = name;
    document.body.classList.toggle('sr-onboarding', name === 'onboarding');
    $('main-nav').hidden = name === 'onboarding';
    $('status-bar').hidden = name === 'onboarding';
    window.StarAnalytics.view(name);
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    var nav = $('main-nav').querySelectorAll('button');
    nav.forEach(function (b) {
      var tab = name === 'challenge' ? 'home' : name === 'lesson' ? 'curriculum' :
        (['chart','profile','words','setup','backup'].indexOf(name) !== -1 ? 'more' : name);
      var active = b.getAttribute('data-view') === tab;
      b.classList.toggle('active', active);
      if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (name === 'home') renderHome();
    if (name === 'challenge') renderChallenge();
    if (name === 'curriculum') renderCurriculum();
    if (name === 'more') renderMore();
    if (name === 'setup') renderSetup();
    if (name === 'chart') renderChart();
    if (name === 'profile') renderProfile();
    if (name === 'today') renderToday();
    if (name === 'words') renderWords();
    if (name === 'practice') renderPractice();
    if (name === 'backup') renderBackup();
    renderStatus();
    window.scrollTo(0, 0);
  }
  function beginOnboarding(mode) {
    var knownSign = null;
    // The selected sign stays within the demo; analytics receives only step/route categories.
    try {
      var birth = selfBirth(), ch = birth && !birth.timeUnknown && selfChart();
      if (ch) knownSign = ch.planets.Sun.sign.index;
    } catch (_) {}
    showView('onboarding');
    Onboarding.start($('view-onboarding'), {
      mode: mode, knownSign: knownSign, voice: voice,
      track: function(type, m, step, route) { window.StarAnalytics.onboarding(type,m,step,route); },
      exit: function(route, m, step) {
        // The lesson JSON might still be loading; the curriculum remains usable.
        var next = route === 'lesson' ? catalog().next : null;
        if (route === 'lesson' && !next) route = 'curriculum';
        window.StarAnalytics.onboarding('route',m,step,route);
        if (route === 'lesson') startLesson(next.lesson,next.unit.order);
        else if (route === 'challenge') {
          challengeDay=null; showView('challenge'); window.StarAnalytics.challenge('challenge_open');
        } else if (route === 'profile') {
          state.viewProfileId='self'; showView('profile');
        } else showView(route);
      }
    });
  }
  function renderStatus() {
    var ms = mastered();
    $('status-bar').innerHTML =
      '<span><span class="sr-status-mark" aria-hidden="true">✦</span> XP <b>' + state.xp + '</b></span>' +
      '<span>WORDS <b>' + ms.words.length + '</b> / ' + Core.TOTAL_GENERAL_WORDS + '</span>';
  }

  /* ---------------- profile switcher (chart / profile views) ---------------- */

  function profileSwitcherHtml(activeId) {
    if (state.profiles.length <= 1) return '';
    return '<div class="profile-switch" role="group" aria-label="表示するプロフィール">' +
      state.profiles.map(function (p) {
        return '<button type="button" data-profile="' + esc(p.id) + '"' +
          (p.id === activeId ? ' class="active"' : '') + '>' +
          esc(profileDisplayName(p)) + '（' + esc(Core.relationLabel(p.relation)) + '）</button>';
      }).join('') + '</div>';
  }
  function bindProfileSwitcher(el) {
    el.querySelectorAll('[data-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.viewProfileId = btn.getAttribute('data-profile');
        saveState();
        if (currentView === 'chart') renderChart();
        else if (currentView === 'profile') renderProfile();
      });
    });
  }
  function profileHeadlineHtml(p) {
    return '<p class="small profile-who"><b>' + esc(profileDisplayName(p)) + '</b>（' +
      esc(Core.relationLabel(p.relation)) + '）</p>';
  }

  /* ---------------- home ---------------- */

  // The sequence is authoritative; do not unlock later units if an earlier
  // file has not loaded. Completed lessons remain replayable.
  function lessonCatalog(units, completed) {
    var rows = [], next = null, previousDone = true, expectedUnit = 1;
    units.slice().sort(function(a,b){return a.unit.order-b.unit.order;}).forEach(function(ud) {
      var contiguous = ud.unit.order === expectedUnit;
      if (contiguous) expectedUnit++;
      else previousDone = false;
      ud.lessons.forEach(function(l) {
        var done = !!completed[l.id], unlocked = contiguous && previousDone;
        var row = {lesson:l, unit:ud.unit, done:done, unlocked:unlocked || done};
        rows.push(row);
        if (!next && !done && unlocked) next = row;
        previousDone = contiguous && done;
      });
    });
    return {rows:rows,next:next,done:rows.filter(function(r){return r.done;}).length,
      allDone:expectedUnit === 13 && rows.length === 36 && rows.every(function(r){return r.done;})};
  }
  function catalog() { return lessonCatalog(unitsData, state.completed); }
  function nextLessonHtml() {
    var c = catalog(), n = c.next, html = '<div class="card sr-next-lesson"><p class="card-label">✦ YOUR NEXT LESSON</p>';
    if (n) {
      html += '<h2 class="sr-next-title">' + (c.done ? '今日も、星を学ぼう。' : 'さあ、星を学ぼう。') + '</h2>' +
        '<p class="sr-next-meta">UNIT ' + n.unit.order + ' · LESSON ' + n.lesson.order + '</p>' +
        '<h3 class="sr-next-name">' + esc(n.lesson.title_ja) + '</h3>' +
        '<p class="small sr-next-sub">' + esc(n.lesson.title_en) + '</p>' +
        '<button type="button" class="btn sr-next-start" id="sr-start-next">▶ ' + (c.done ? '学習を続ける' : 'レッスンを始める') + '</button>';
      if (!selfBirth()) html += '<button type="button" class="sr-text-button" id="sr-setup-start">出生情報を登録してから始める</button>' +
        '<p class="small sr-next-hint">登録は任意です。自分の星を教材にしたい方は出生情報を入力してください。</p>';
    } else if (c.allDone) {
      html += '<h2 class="sr-next-title">全36レッスン修了！</h2><p>覚えた英語を復習しましょう。</p>' +
        '<button type="button" class="btn sr-next-start" id="sr-next-practice">復習・リスニングへ</button>';
    } else {
      html += '<h2 class="sr-next-title">' + (unitRequestsLeft ? '教材を読み込み中…' : '教材を読み込めませんでした') + '</h2>' +
        '<p class="small">' + (unitRequestsLeft ? '準備ができるとレッスンを開始できます。' : '通信状態を確認し、画面を再読み込みしてください。') + '</p>';
    }
    return html + '<button type="button" class="sr-text-button" id="sr-show-curriculum">全36レッスンを見る →</button></div>';
  }
  function openNextLesson() {
    var next = catalog().next;
    if (next) startLesson(next.lesson,next.unit.order);
    else showView('curriculum');
  }
  function bindNextLesson() {
    var b = $('sr-start-next'); if(b) b.addEventListener('click',openNextLesson);
    b = $('sr-show-curriculum'); if(b) b.addEventListener('click',function(){showView('curriculum');});
    b = $('sr-next-practice'); if(b) b.addEventListener('click',function(){showView('practice');});
    b = $('sr-setup-start'); if(b) b.addEventListener('click',function(){
      setupTargetId='self'; setupForLesson=true; showView('setup');
    });
  }
  function renderCurriculum() {
    var el=$('view-curriculum'), c=catalog();
    var html='<h2 class="view-title">LESSON — レッスン一覧</h2>' +
      '<p class="small">全36レッスン ／ 修了 '+c.done+' / 36</p>' +
      '<div class="progress-line"><div style="width:'+Math.min(100,c.done/36*100)+'%"></div></div>';
    if (c.next) html+='<p class="small">次のレッスン：'+esc(c.next.lesson.title_ja)+'</p>';
    if (unitRequestsLeft) html+='<p class="small">教材を読み込み中…</p>';
    else if(unitsData.length!==12) html+='<div class="notice">一部の教材を読み込めませんでした。通信状態を確認して再読み込みしてください。</div>';
    unitsData.forEach(function(ud) {
      var u=ud.unit;
      html+='<div class="unit"><div class="unit-head"><div class="unit-no">UNIT '+u.order+'</div>'+
        '<div class="unit-name">'+esc(u.title_en)+' — '+esc(u.title_ja)+'</div>'+
        '<div class="unit-theme">'+esc(u.theme_ja)+'</div></div>';
      c.rows.filter(function(r){return r.unit.order===u.order;}).forEach(function(r) {
        var l=r.lesson, isNext=c.next && c.next.lesson.id===l.id;
        html+='<button type="button" class="lesson-row'+(isNext?' sr-current-lesson':'')+'" data-lesson="'+esc(l.id)+'"'+(r.unlocked?'':' disabled')+'>'+
          '<span class="no">'+u.order+'.'+l.order+'</span><span class="ttl">'+esc(l.title_ja)+
          '<span class="en">'+esc(l.title_en)+' ／ 新しい語 '+l.newWords.length+' ＋ 用語 '+l.newTerms.length+'</span></span>'+
          '<span class="st">'+(r.done?'✓ 復習':r.unlocked?'START →':'LOCKED')+'</span></button>';
      });
      html+='</div>';
    });
    el.innerHTML=html;
    el.querySelectorAll('[data-lesson]').forEach(function(btn){
      btn.addEventListener('click',function(){
        var row=catalog().rows.find(function(r){return r.lesson.id===btn.getAttribute('data-lesson');});
        if(row && row.unlocked) startLesson(row.lesson,row.unit.order);
      });
    });
  }
  function renderMore() {
    var el=$('view-more');
    var items=[
      ['challenge','✧','星読み英語チャレンジ','MY STARS, MY STORY — 8日間・10天体'],
      ['profile','☉','自己鑑定','MY PROFILE — 日本語と英語で自分を読む'],
      ['chart','✧','ホロスコープ','CHART — 星の配置を確認する'],
      ['words','Aa','単語・用語集','WORDS — 覚えた語と占星術用語'],
      ['setup','＋','出生情報・プロフィール','BIRTH DATA — 自分や大切な人の登録'],
      ['backup','⇄','学習データ管理','DATA — バックアップと復元'],
      ['onboarding','✦','初めての方へ・お試しレッスン','約1分の体験をもう一度']
    ];
    el.innerHTML='<h2 class="view-title">MORE — その他の機能</h2><div class="sr-more-list">'+items.map(function(x){
      return '<button type="button" class="sr-more-item" data-more="'+x[0]+'"><span class="sr-more-icon" aria-hidden="true">'+x[1]+'</span>'+
        '<span class="sr-more-copy"><b>'+x[2]+'</b><span class="small">'+x[3]+'</span></span><span aria-hidden="true">›</span></button>';
    }).join('')+'</div>'+
      '<section class="card sr-support-card" aria-labelledby="sr-support-title">'+
      '<div class="sr-support-mark" aria-hidden="true">✧</div><p class="card-label">FOUNDING SUPPORTER 2026</p>'+
      '<h3 id="sr-support-title">このアプリを応援する</h3>'+
      '<p>STAR READINGは無料で利用できます。今後の開発を応援してくださる方へ、noteに創設サポーターの記事をご用意しました。</p>'+
      '<a class="btn sr-support-link" data-sr-support="more" href="https://note.com/9ren_azusa/n/n6ae0c56e6c1a" target="_blank" rel="noopener noreferrer">創設サポーターになる（500円・note） ↗</a>'+
      '<p class="small">応援は任意です。購入しなくても学習機能は変わりません。</p></section>'+
      '<section class="card sr-feedback-card" aria-labelledby="sr-feedback-title"><p class="card-label">FEEDBACK</p>'+
      '<h3 id="sr-feedback-title">ご意見・ご要望・不具合報告</h3>'+
      '<p>操作に迷ったところ、教材の難易度、追加してほしい機能など、お気軽にお聞かせください。</p>'+
      '<a class="btn ghost sr-feedback-link" data-sr-feedback="more" href="https://mond.how/9ren_azusa" target="_blank" rel="noopener noreferrer">mondで意見を送る ↗</a>'+
      '<p class="small">非公開の質問をご利用ください。端末・ブラウザ・アプリのバージョンと、困った操作を添えていただけると助かります。出生情報などの個人情報は不要です。</p></section>';
    el.querySelectorAll('[data-more]').forEach(function(b){b.addEventListener('click',function(){var target=b.getAttribute('data-more');if(target==='onboarding')beginOnboarding('replay');else showView(target);});});
  }

  var dailyTipTimer;
  function refreshDailyTip() {
    clearTimeout(dailyTipTimer);
    var card = $('home-daily-tip');
    if (!card || currentView !== 'home' || !window.StarDailyTip) return;
    var now = new Date();
    try {
      var tip = window.StarDailyTip.get(now);
      if (card.getAttribute('data-date') !== tip.date) {
        card.innerHTML =
          '<h2 id="home-daily-tip-title">今日の占星術的ワンポイントアドバイス</h2>' +
          '<p class="sr-daily-tip-text">' + esc(tip.text) + '</p>' +
          '<p class="sr-daily-tip-meta"><time datetime="' + esc(tip.date) + '">' +
          esc(tip.label) + '</time> · 月は' + esc(tip.moon) + '（日本時間の正午）</p>';
        card.setAttribute('data-date', tip.date);
        card.hidden = false;
      }
    } catch (_) {
      // A missing ephemeris should not prevent the rest of Home from loading.
      card.hidden = true;
    }
    dailyTipTimer = setTimeout(refreshDailyTip, window.StarDailyTip.nextDayDelay(now) + 50);
  }

  function renderHome() {
    var el = $('view-home');
    var ms = mastered();
    var html = '<section class="card sr-daily-tip" id="home-daily-tip" aria-labelledby="home-daily-tip-title" hidden></section>' +
      Challenge.homeHtml(state.challenge) + nextLessonHtml();

    html += '<div class="card"><p class="card-label">YOUR PROGRESS</p>' +
      '<div class="big-number">' + ms.words.length + ' <small>/ 1,500 WORDS MASTERED</small></div>' +
      '<div class="progress-line"><div style="width:' + (ms.words.length / Core.TOTAL_GENERAL_WORDS * 100).toFixed(1) + '%"></div></div>' +
      '<p class="small">専門用語 ' + ms.terms.length + ' 語 ／ XP ' + state.xp + '</p>' +
      '<p class="sr-rank">' + esc(window.StarExtras.rank(ms.words.length)) + '</p>' +
      (unitsData.length === 12 ? shareCard(progressShare(), '学習成果をシェア') : '') + '</div>';

    html += Learning.dashboard(state.learning, todayStr(), !!selfBirth(), Object.keys(state.completed).some(function(k){return state.completed[k];}));
    if (selfBirth() && selfChart()) {
      var moonToday = SC.signOf(SC.planetLongitudes(new Date()).Moon);
      html += '<div class="card"><p class="card-label">TODAY\u2019S LINE</p>' +
        '<p class="lead">今日の月は ' + esc(moonToday.en) + '（' + esc(moonToday.ja) + '）。' +
        'あなたのチャートと重ねて読む、今日の一文です。</p>' +
        '<div class="btn-row"><button class="btn" id="home-today">今日の一文を読む</button></div></div>';

      html += '<div class="card"><p class="card-label">MY PROFILE READING</p>' +
        '<p class="lead">あなたの出生チャートから作る基本鑑定です。日本語と英語で読めて、' +
        '自己紹介にも使えるサマリーが付いています。英語版をスラスラ読めるようになるのが、ひとつのゴールです。</p>' +
        '<div class="btn-row"><button class="btn" id="home-profile">わたしの基本鑑定を読む</button></div></div>';

      html += '<div class="card"><p class="card-label">PEOPLE</p>' +
        '<p class="lead">家族や友人、恋人の出生データも登録できます。その人のチャートと基本鑑定も、' +
        'CHART と PROFILE で切り替えて読めます（学習の進捗は、あなたのチャートが土台のままです）。</p>' +
        '<div class="btn-row"><button class="btn" id="home-people">プロフィールを追加・切り替え</button></div></div>';
    }

    el.innerHTML = html;
    refreshDailyTip();
    Learning.bindDashboard(el, function(v){ showView(v); });
    bindNextLesson();
    $('home-challenge').addEventListener('click',function(){challengeDay=null;showView('challenge');window.StarAnalytics.challenge('challenge_open');});
    var bt = $('home-today'); if (bt) bt.addEventListener('click', function () { showView('today'); });
    var bp = $('home-profile'); if (bp) bp.addEventListener('click', function () { showView('profile'); });
    var bpp = $('home-people'); if (bpp) bpp.addEventListener('click', function () { showView('setup'); });
  }

  /* ---------------- setup: profile management ---------------- */

  function newProfileId() {
    var base = 'p' + Date.now().toString(36);
    var id = base;
    var n = 1;
    while (profileById(id)) { id = base + (n++); }
    return id;
  }

  function birthSummary(b) {
    if (!b) return '出生データ未入力';
    return esc(b.date) + (b.timeUnknown ? '（時刻不明）' : ' ' + esc(b.time)) +
      (b.placeName ? ' ／ ' + esc(b.placeName) : '');
  }

  function renderSetup() {
    var el = $('view-setup');
    // The form edits setupTargetId ('new' = a fresh profile). Fall back
    // to the self profile if the target no longer exists.
    var target = setupTargetId === 'new' ? null : profileById(setupTargetId);
    if (setupTargetId !== 'new' && !target) {
      target = selfProfile();
      setupTargetId = target.id;
    }
    var isNew = setupTargetId === 'new';
    var isSelf = !isNew && target.relation === 'self';
    var b = (target && target.birth) ||
      { date: '', time: '', timeUnknown: false, placeName: '', lat: 35.61, lon: 140.11, utcOffset: 9 };
    var cityOptions = Core.CITIES.map(function (c) {
      return '<option value="' + esc(Core.cityLabel(c)) + '"></option>';
    }).join('');

    var html = '<h2 class="view-title">Birth Data — プロフィール</h2>' +
      '<p class="lead">生まれた日・時刻・場所から出生チャートを計算します。家族や友人、恋人のデータも登録できて、' +
      'その人のチャートと基本鑑定も読めます。データはこのブラウザの中にだけ保存されます。</p>';

    html += '<h3 class="block-title">PROFILES — 登録済みプロフィール</h3><div class="profile-list">';
    state.profiles.forEach(function (p) {
      html += '<div class="profile-row">' +
        '<div class="p-info"><b>' + esc(profileDisplayName(p)) + '</b>' +
        '<span class="small">関係：' + esc(Core.relationLabel(p.relation)) + ' ／ ' + birthSummary(p.birth) + '</span></div>' +
        '<div class="p-actions">' +
        '<button type="button" class="mini-btn" data-edit-profile="' + esc(p.id) + '">編集</button>' +
        (p.birth ? '<button type="button" class="mini-btn" data-view-profile="' + esc(p.id) + '">チャート</button>' : '') +
        (p.relation !== 'self'
          ? '<button type="button" class="mini-btn danger" data-del-profile="' + esc(p.id) + '">削除</button>'
          : '<span class="small">削除できません</span>') +
        '</div></div>';
    });
    html += '</div>' +
      '<div class="btn-row"><button type="button" class="btn ghost" id="add-profile">＋ 新しい人を追加</button></div>';

    html += '<h3 class="block-title">' + (isNew ? 'NEW PROFILE — 新しい人' :
      'EDIT — ' + esc(profileDisplayName(target)) + '（' + esc(Core.relationLabel(target.relation)) + '）') + '</h3>';

    var relationOptions = Core.RELATIONS.filter(function (r) { return r.key !== 'self'; })
      .map(function (r) {
        return '<option value="' + r.key + '"' +
          (!isNew && target.relation === r.key ? ' selected' : '') + '>' + r.ja + '</option>';
      }).join('');
    html += '<form id="birth-form">' +
      '<div class="field"><label for="f-name">表示名</label>' +
      '<input type="text" id="f-name" value="' + esc(isNew ? '' : target.name) + '" placeholder="例：わたし、母、Aさん"></div>' +
      '<div class="field"><label for="f-relation">関係</label>' +
      (isSelf
        ? '<select id="f-relation" disabled><option value="self" selected>自分</option></select>' +
          '<p class="small">「自分」のプロフィールは常に1つだけです。学習の進捗・XP・Today\u2019s Line はこのチャートが土台になります。</p>'
        : '<select id="f-relation">' + relationOptions + '</select>') +
      '</div>' +
      '<div class="field"><label for="f-date">生年月日</label>' +
      '<input type="date" id="f-date" required value="' + esc(b.date) + '"></div>' +
      '<div class="field"><label for="f-time">出生時刻</label>' +
      '<input type="time" id="f-time" value="' + esc(b.time || '') + '"' + (b.timeUnknown ? ' disabled' : '') + '></div>' +
      '<label class="check"><input type="checkbox" id="f-unknown"' + (b.timeUnknown ? ' checked' : '') + '> 出生時刻がわからない（制限モード）</label>' +
      '<p class="small">時刻がわからない場合は正午で計算し、天体の星座配置のみを表示します。ハウスとASC/MCは時刻に依存するため表示しません。</p>' +
      '<div class="field"><label for="f-city">出生地を検索（都市名を入力すると緯度・経度・時差が入ります）</label>' +
      '<input type="text" id="f-city" list="city-list" autocomplete="off" placeholder="例：大阪、Osaka、鹿児島">' +
      '<datalist id="city-list">' + cityOptions + '</datalist></div>' +
      '<p class="small">プリセットは全都道府県庁所在地＋政令指定都市と、主な海外都市です。リストにない場所（海外の都市も含みます）は、下の緯度・経度・UTC時差を直接入力すれば、そのまま計算に使えます。</p>' +
      '<div class="field"><label for="f-place">出生地の名前（表示用）</label>' +
      '<input type="text" id="f-place" value="' + esc(b.placeName || '') + '" placeholder="例：千葉"></div>' +
      '<div class="field-row">' +
      '<div class="field"><label for="f-lat">緯度（北緯＋／南緯−）</label><input type="number" id="f-lat" step="0.0001" min="-90" max="90" value="' + esc(b.lat) + '"></div>' +
      '<div class="field"><label for="f-lon">経度（東経＋／西経−）</label><input type="number" id="f-lon" step="0.0001" min="-180" max="180" value="' + esc(b.lon) + '"></div>' +
      '<div class="field"><label for="f-tz">UTC時差（日本は9）</label><input type="number" id="f-tz" step="0.5" min="-14" max="14" value="' + esc(b.utcOffset) + '"></div>' +
      '</div>' +
      '<div class="btn-row"><button type="submit" class="btn">' + (setupForChallenge && isSelf ? '保存してチャレンジへ' : setupForLesson && isSelf ? '保存してレッスンへ' : setupForProfile ? '保存して基本鑑定へ' : '保存してチャートを見る') + '</button></div>' +
      '</form>';

    if (selfBirth() || Challenge.count(state.challenge)) {
      html += '<h3 class="block-title">データの削除</h3>' +
        '<div class="btn-row"><button type="button" class="btn ghost" id="del-birth">自分の出生データだけ削除</button>' +
        '<button type="button" class="btn ghost" id="del-all">全プロフィールと学習記録をすべて削除</button></div>';
    }

    el.innerHTML = html;

    el.querySelectorAll('[data-edit-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setupTargetId = btn.getAttribute('data-edit-profile');
        renderSetup();
        window.scrollTo(0, 0);
      });
    });
    el.querySelectorAll('[data-view-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.viewProfileId = btn.getAttribute('data-view-profile');
        saveState();
        showView('chart');
      });
    });
    el.querySelectorAll('[data-del-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = profileById(btn.getAttribute('data-del-profile'));
        if (!p || p.relation === 'self') return; // the self profile can never be deleted
        if (!confirm('「' + profileDisplayName(p) + '」のプロフィールを削除しますか？')) return;
        state.profiles = state.profiles.filter(function (x) { return x.id !== p.id; });
        delete chartById[p.id];
        if (state.viewProfileId === p.id) state.viewProfileId = 'self';
        if (setupTargetId === p.id) setupTargetId = 'self';
        saveState();
        renderSetup();
      });
    });
    $('add-profile').addEventListener('click', function () {
      setupTargetId = 'new';
      renderSetup();
      window.scrollTo(0, 0);
    });

    function applyCity() {
      var c = Core.findCity($('f-city').value);
      if (!c) return;
      $('f-lat').value = c.lat; $('f-lon').value = c.lon; $('f-tz').value = c.utcOffset;
      if (!$('f-place').value) $('f-place').value = c.name_ja;
    }
    $('f-city').addEventListener('change', applyCity);
    $('f-city').addEventListener('input', applyCity);
    $('f-unknown').addEventListener('change', function () { $('f-time').disabled = this.checked; });
    $('birth-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var unknown = $('f-unknown').checked;
      var birth = {
        date: $('f-date').value,
        time: unknown ? '' : $('f-time').value,
        timeUnknown: unknown,
        placeName: $('f-place').value.trim(),
        lat: parseFloat($('f-lat').value),
        lon: parseFloat($('f-lon').value),
        utcOffset: parseFloat($('f-tz').value)
      };
      if (!birth.date || isNaN(birth.utcOffset)) {
        alert('生年月日と時差を入力してください。');
        return;
      }
      var latLonError = Core.validateLatLon(birth.lat, birth.lon);
      if (latLonError) {
        alert(latLonError);
        return;
      }
      if (!unknown && !birth.time) {
        alert('出生時刻を入力するか、「出生時刻がわからない」にチェックしてください。');
        return;
      }
      var name = $('f-name').value.trim();
      var profile;
      if (setupTargetId === 'new') {
        profile = {
          id: newProfileId(),
          name: name,
          relation: $('f-relation').value,
          birth: birth
        };
        state.profiles.push(profile);
      } else {
        profile = profileById(setupTargetId) || selfProfile();
        profile.name = name;
        if (profile.relation !== 'self') profile.relation = $('f-relation').value;
        profile.birth = birth;
      }
      delete chartById[profile.id];
      state.viewProfileId = profile.id;
      setupTargetId = profile.id;
      saveState();
      if (setupForChallenge && profile.relation === 'self') { setupForChallenge = false; showView('challenge'); }
      else if (setupForLesson && profile.relation === 'self') { setupForLesson = false; openNextLesson(); }
      else if (setupForProfile) { setupForProfile = false; showView('profile'); }
      else showView('chart');
    });
    var db = $('del-birth');
    if (db) db.addEventListener('click', function () {
      if (!confirm('自分の出生データを削除しますか？（他のプロフィールと学習記録は残ります）')) return;
      var sp = selfProfile();
      sp.birth = null;
      delete chartById[sp.id];
      if (state.viewProfileId === sp.id) state.viewProfileId = 'self';
      saveState(); showView('home');
    });
    var da = $('del-all');
    if (da) da.addEventListener('click', function () {
      if (!confirm('全プロフィールの出生データと学習記録をすべて削除しますか？')) return;
      state = defaultState(); chartById = {}; setupTargetId = 'self'; Onboarding.clear(); saveState(); showView('home');
    });
  }

  /* ---------------- chart ---------------- */

  function renderChart() {
    var el = $('view-chart');
    var p = viewProfile();
    var ch = chartForProfile(p);
    if (!p || !p.birth || !ch) {
      el.innerHTML = '<h2 class="view-title">Your Chart</h2>' +
        profileSwitcherHtml(p ? p.id : 'self') +
        '<div class="notice">まだ出生情報がありません。<div class="btn-row">' +
        '<button class="btn" id="chart-setup">出生情報を入力する</button></div></div>';
      bindProfileSwitcher(el);
      $('chart-setup').addEventListener('click', function () {
        setupTargetId = p ? p.id : 'self';
        showView('setup');
      });
      return;
    }
    var b = p.birth;
    var limited = !!b.timeUnknown;
    var html = '<h2 class="view-title">Your Chart</h2>' +
      profileSwitcherHtml(p.id) + profileHeadlineHtml(p);
    html += '<p class="small">' + esc(b.date) + (limited ? '（時刻不明）' : ' ' + esc(b.time)) +
      (b.placeName ? ' ／ ' + esc(b.placeName) : '') + ' ／ 緯度 ' + b.lat + ' 経度 ' + b.lon + '</p>';
    if (limited) {
      html += '<div class="notice limited"><b>制限モード</b>：出生時刻が不明なため、正午で計算しています。' +
        '天体の星座配置は表示できますが、時刻で決まるハウスとASC/MCは表示していません。</div>';
    }

    html += '<div class="placement-hero">';
    ['Sun', 'Moon'].forEach(function (name) {
      var p = ch.planets[name];
      html += '<div class="hero-line"><div class="pname">' + name.toUpperCase() + ' — ' + PLANET_JA[name] + '</div>' +
        '<div class="pval"><b>' + esc(p.sign.en) + '</b> ' + fmtDeg(p.sign.degreeInSign) +
        ' <span class="small">' + esc(p.sign.ja) + '</span></div></div>';
    });
    if (!limited) {
      html += '<div class="hero-line"><div class="pname">ASCENDANT — 上昇宮</div>' +
        '<div class="pval"><b>' + esc(ch.asc.sign.en) + '</b> ' + fmtDeg(ch.asc.sign.degreeInSign) +
        ' <span class="small">' + esc(ch.asc.sign.ja) + '</span></div></div>';
    }
    html += '</div>';
    if (p.id === selfProfile().id) {
      html += '<div class="btn-row">' + shareCard({
        kind: 'stars', en: 'Sun in ' + ch.planets.Sun.sign.en + '\nMoon in ' + ch.planets.Moon.sign.en +
          (!limited ? '\nAscendant in ' + ch.asc.sign.en : ''),
        ja: '太陽：' + ch.planets.Sun.sign.ja + ' ／ 月：' + ch.planets.Moon.sign.ja +
          (!limited ? ' ／ ASC：' + ch.asc.sign.ja : '（出生時刻不明・月は正午で計算）')
      }, 'MY STARSをシェア') + '</div>';
    }

    html += '<h3 class="block-title">すべての天体</h3><table class="data"><tr><th>PLANET</th><th>SIGN</th><th style="text-align:right">DEGREE</th></tr>';
    PLANET_ORDER.forEach(function (name) {
      var p = ch.planets[name];
      html += '<tr><td>' + name + '（' + PLANET_JA[name] + '）</td><td>' + esc(p.sign.en) + '（' + esc(p.sign.ja) + '）</td>' +
        '<td class="deg">' + fmtDeg(p.sign.degreeInSign) + '</td></tr>';
    });
    html += '</table>';

    html += '<h3 class="block-title">英語で言ってみる</h3>';
    PLANET_ORDER.forEach(function (name) {
      var p = ch.planets[name];
      var en = 'My ' + name + ' is in ' + p.sign.en + '.';
      html += '<div class="myline">' + esc(en) + voice(en) + '<span>私の' + PLANET_JA[name] + 'は' + esc(p.sign.ja) + 'にある</span></div>';
    });

    if (!limited) {
      html += '<h3 class="block-title">ハウス（Placidus）</h3>';
      html += '<p class="small">MC（天頂）は ' + esc(ch.mc.sign.en) + '（' + esc(ch.mc.sign.ja) + '）' + fmtDeg(ch.mc.sign.degreeInSign) + ' です。</p>';
      html += '<table class="data"><tr><th>HOUSE</th><th>SIGN</th><th style="text-align:right">DEGREE</th></tr>';
      ch.cusps.forEach(function (c, i) {
        html += '<tr><td>House ' + (i + 1) + '</td><td>' + esc(c.sign.en) + '（' + esc(c.sign.ja) + '）</td>' +
          '<td class="deg">' + fmtDeg(c.sign.degreeInSign) + '</td></tr>';
      });
      html += '</table>';
    }

    html += '<div class="btn-row"><button class="btn" id="chart-profile">基本鑑定を読む →</button></div>';
    el.innerHTML = html;
    bindProfileSwitcher(el);
    $('chart-profile').addEventListener('click', function () { showView('profile'); });
  }

  /* ---------------- profile reading （基本鑑定） ---------------- */

  var PROFILE_LABELS = {
    sun: { en: 'CORE SELF', ja: '核となる自分' },
    moon: { en: 'INNER SELF', ja: '素の自分・安心の仕方' },
    asc: { en: 'FIRST IMPRESSION', ja: '第一印象・見せ方' },
    mercury: { en: 'MIND & WORDS', ja: '考え方・伝え方' },
    venus: { en: 'LOVE & LIKES', ja: '好きの傾向' },
    mars: { en: 'ACTION', ja: '行動の仕方' }
  };

  function renderProfile() {
    var el = $('view-profile');
    var p = viewProfile();
    var pChart = chartForProfile(p);
    if (!p || !p.birth || !pChart) {
      el.innerHTML = '<h2 class="view-title">My Profile Reading</h2>' +
        profileSwitcherHtml(p ? p.id : 'self') +
        '<div class="notice">出生情報を入力すると、基本鑑定が作られます。<div class="btn-row">' +
        '<button class="btn" id="profile-setup">出生情報を入力する</button></div></div>';
      bindProfileSwitcher(el);
      $('profile-setup').addEventListener('click', function () {
        setupTargetId = p ? p.id : 'self';
        setupForProfile = true;
        showView('setup');
      });
      return;
    }
    if (!readingsCore || !profileData) {
      el.innerHTML = '<h2 class="view-title">My Profile Reading</h2>' +
        '<div class="error-box">鑑定文データ（data/readings-core.json / data/readings-profile.json）を読み込めませんでした。' +
        'ファイルを直接開いている場合は、ローカルサーバー経由で開いてください（例：<code>python3 -m http.server</code>）。</div>';
      return;
    }
    var limited = !!p.birth.timeUnknown;
    var profile = Core.buildProfileReading(pChart, readingsCore, profileData, limited);
    if (!profile) {
      el.innerHTML = '<h2 class="view-title">My Profile Reading</h2>' +
        '<div class="error-box">鑑定文を組み立てられませんでした。データファイルの内容を確認してください。</div>';
      return;
    }
    var lang = state.profileLang === 'en' ? 'en' : 'ja';

    var html = '<h2 class="view-title">My Profile Reading — わたしの基本鑑定</h2>' +
      profileSwitcherHtml(p.id) + profileHeadlineHtml(p);
    html += '<div class="lang-toggle" role="group" aria-label="Language">' +
      '<button type="button" id="lang-ja" class="' + (lang === 'ja' ? 'active' : '') + '">日本語</button>' +
      '<button type="button" id="lang-en" class="' + (lang === 'en' ? 'active' : '') + '">ENGLISH</button></div>';

    if (limited) {
      html += '<div class="notice limited"><b>制限モード</b>：出生時刻が不明なため、ASC（アセンダント）とハウスに依存する文は表示していません。' +
        '太陽・月・水星・金星・火星の文は、時刻がなくても読めます。</div>';
    }

    html += '<div class="card sr-reading-hero"><p class="card-label">MY STARS — 星の配置</p>' +
      ['Sun', 'Moon'].map(function (planet) {
        var sign = pChart.planets[planet].sign;
        var en = 'My ' + planet + ' is in ' + sign.en + '.';
        return '<div class="sr-star-placement"><span class="sr-planet-mark" aria-hidden="true">' + (planet === 'Sun' ? '☉' : '☾') + '</span>' +
          '<div class="sr-placement-copy"><div lang="en">' + esc(en) + '</div><div class="small">' +
          PLANET_JA[planet] + '：' + esc(sign.ja) + '</div></div>' + voice(en) + '</div>';
      }).join('') + '</div>';
    html += '<div class="card sr-reading-card"><p class="card-label">PROFILE — プロフィール一文</p>' +
      '<div class="profile-line">' + esc(lang === 'en' ? profile.profileLine.en : profile.profileLine.ja) + '</div>' +
      '<p class="small">' + esc(lang === 'en' ? profile.profileLine.ja : profile.profileLine.en) + '</p>' +
      voice(profile.profileLine.en) +
      (p.id === selfProfile().id ? shareCard({kind:'stars', title:'PROFILE', en:profile.profileLine.en, ja:profile.profileLine.ja}, '鑑定文をシェア') : '') + '</div>';

    profile.sections.forEach(function (s) {
      var label = PROFILE_LABELS[s.key] || { en: '', ja: '' };
      var main = lang === 'en' ? s.en : s.ja;
      var sub = lang === 'en' ? s.ja : s.en;
      html += '<div class="profile-block"><p class="p-label"><span class="sr-section-star" aria-hidden="true">✧</span> ' +
        esc(s.planet.toUpperCase()) + ' IN ' + esc(s.signEn.toUpperCase()) + ' — ' + esc(label.en) + '／' + esc(label.ja) + '</p>' +
        '<div class="p-main" lang="' + lang + '">' + esc(main) + '</div>' +
        '<div class="p-sub" lang="' + (lang === 'en' ? 'ja' : 'en') + '">' + esc(sub) + '</div>' + voice(s.en) +
        (p.id === selfProfile().id ? shareCard({kind:'stars', title:s.planet.toUpperCase() + ' IN ' + s.signEn.toUpperCase(),
          en:s.en, ja:s.ja}, 'この星をシェア') : '') + '</div>';
    });

    html += '<h3 class="block-title">自己紹介サマリー — PROFILE SUMMARY</h3>' +
      '<div class="card"><div class="' + (lang === 'en' ? 'today-en' : 'profile-summary-ja') + '">' +
      esc(lang === 'en' ? profile.summary.en : profile.summary.ja) + '</div>' +
      '<div class="today-ja">' + esc(lang === 'en' ? profile.summary.ja : profile.summary.en) + '</div>' + voice(profile.summary.en) + '</div>';

    if (profile.overall) {
      html += '<h3 class="block-title">全体のまとめ — THE WHOLE PICTURE</h3>' +
        '<div class="card"><div class="' + (lang === 'en' ? 'today-en' : 'profile-summary-ja') + '">' +
        esc(lang === 'en' ? profile.overall.en : profile.overall.ja) + '</div>' +
        '<div class="today-ja">' + esc(lang === 'en' ? profile.overall.ja : profile.overall.en) + '</div>' + voice(profile.overall.en) + '</div>';
    }

    html += '<p class="small">※ 傾向を読むための文章です。未来や性格を断定するものではありません。英語版は、学習の進度に合わせてスラスラ読めるようになることを目指す文章です。</p>';

    el.innerHTML = html;
    bindProfileSwitcher(el);
    $('lang-ja').addEventListener('click', function () {
      if (state.profileLang !== 'ja') { state.profileLang = 'ja'; saveState(); renderProfile(); }
    });
    $('lang-en').addEventListener('click', function () {
      if (state.profileLang !== 'en') { state.profileLang = 'en'; saveState(); renderProfile(); }
    });
  }

  /* ---------------- today's line ---------------- */

  function renderToday() {
    var el = $('view-today');
    var myChart = selfChart();
    if (!selfBirth() || !myChart) {
      el.innerHTML = '<h2 class="view-title">Today\u2019s Line</h2>' +
        '<div class="notice">出生情報を入力すると、今日の月とあなたのチャートから一文が作られます。<div class="btn-row">' +
        '<button class="btn" id="today-setup">出生情報を入力する</button></div></div>';
      $('today-setup').addEventListener('click', function () { setupTargetId = 'self'; showView('setup'); });
      return;
    }
    var now = new Date();
    var longs = SC.planetLongitudes(now);
    var moonToday = SC.signOf(longs.Moon);
    var natalMoon = myChart.planets.Moon.sign;
    // Data-driven line (data/todays-line.json): the template is chosen
    // from today's Moon / Sun signs against the learner's natal signs,
    // gated by the level of the highest completed unit. Falls back to
    // the original built-in line when the data is unavailable.
    var line = null;
    if (todaysData) {
      var ctx = {
        transitMoonIndex: moonToday.index,
        seasonSunIndex: SC.signOf(longs.Sun).index,
        natal: {
          Sun: myChart.planets.Sun.sign.index,
          Moon: natalMoon.index,
          Mercury: myChart.planets.Mercury.sign.index,
          Venus: myChart.planets.Venus.sign.index,
          Mars: myChart.planets.Mars.sign.index
        },
        limited: !!selfBirth().timeUnknown,
        level: Core.levelForProgress(unitsData, state.completed)
      };
      line = Core.buildTodaysLineFromData(todaysData, ctx, Math.floor(now.getTime() / 86400000));
    }
    if (!line) {
      line = Core.buildTodaysLine(SC.SIGNS_EN, SC.SIGNS_JA, moonToday.index, natalMoon.index, now.getDate());
    }
    var doneToday = state.lineDate === todayStr();

    var html = '<h2 class="view-title">Today\u2019s Line</h2>';
    html += '<p class="small">' + now.getFullYear() + '/' + (now.getMonth() + 1) + '/' + now.getDate() +
      ' — 今日の月は ' + esc(moonToday.ja) + '（' + esc(moonToday.en) + '）にあります。</p>';
    html += '<div class="card sr-today-hero"><p class="card-label">TODAY\u2019S LINE</p>' +
      '<div class="sr-moon-medallion" aria-hidden="true">☾</div><div class="today-en" lang="en">' +
      line.lines_en.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('') + '</div>' +
      '<div class="today-ja">' + esc(line.ja_summary) + '</div>' + voice(line.lines_en.join(' ')) +
      shareCard({kind:'today', title:now.getFullYear() + '/' + (now.getMonth()+1) + '/' + now.getDate(),
        en:line.lines_en.join('\n'), ja:line.ja_summary}, '今日の一文をシェア') +
      '<p class="small">※ 傾向を読むための練習文です。未来を断定するものではありません。</p></div>';

    html += '<h3 class="block-title">読み取りチェック — DAILY QUIZ</h3>' +
      '<p class="prompt-ja">' + esc(line.quiz.prompt_ja) + '</p><div class="options">' +
      line.quiz.options.map(function (o, i) {
        return '<button class="option" data-opt="' + i + '">' + esc(o) + '</button>';
      }).join('') + '</div><div id="today-feedback"></div>' +
      (doneToday ? '<p class="small">今日のチェックは完了済みです（+5 XP 獲得済み）。復習として何度でも解けます。</p>' : '');

    el.innerHTML = html;
    el.querySelectorAll('[data-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        el.querySelectorAll('[data-opt]').forEach(function (x) { x.classList.remove('selected'); });
        btn.classList.add('selected');
        var i = Number(btn.getAttribute('data-opt'));
        var correct = i === line.quiz.answerIndex;
        var fb = $('today-feedback');
        if (correct) {
          var gain = 0;
          if (state.lineDate !== todayStr()) {
            gain = 5; state.xp += 5; state.lineDate = todayStr(); Learning.record(state.learning, 'today', todayStr()); saveState(); renderStatus(); window.StarAnalytics.today();
          }
          fb.innerHTML = '<div class="feedback"><div class="verdict">CORRECT' + (gain ? ' +' + gain + ' XP' : '') + '</div>' +
            esc(line.quiz.explanation_ja) + '</div>';
        } else {
          fb.innerHTML = '<div class="feedback bad"><div class="verdict">NOT YET</div>' +
            'もう一度、文をゆっくり読んでみてください。</div>';
        }
      });
    });
  }

  /* ---------------- glossary （用語集 / Words） ---------------- */

  var GLOSSARY_CATS = [
    { key: 'planet', en: 'PLANETS', ja: '天体' },
    { key: 'sign', en: 'SIGNS', ja: '星座' },
    { key: 'point', en: 'POINTS', ja: '感受点' },
    { key: 'concept', en: 'CONCEPTS', ja: '基本概念' },
    { key: 'aspect', en: 'ASPECTS', ja: 'アスペクト' },
    { key: 'element', en: 'ELEMENTS', ja: '元素' },
    { key: 'mode', en: 'MODES', ja: '三区分' },
    { key: 'transit', en: 'TRANSITS', ja: 'トランジット' }
  ];

  function renderWords() {
    var el = $('view-words');
    if (!glossaryData) {
      el.innerHTML = '<h2 class="view-title">Words — 用語集</h2>' +
        '<div class="error-box">用語集データ（data/glossary.json）を読み込めませんでした。' +
        'ファイルを直接開いている場合は、ローカルサーバー経由で開いてください（例：<code>python3 -m http.server</code>）。</div>';
      return;
    }
    var html = '<h2 class="view-title">Words — 用語集</h2>' +
      '<p class="lead">占星術の専門用語は、一般語1,500語とは別のレイヤーとして数えます。' +
      'レッスンで出てきた用語も、ここでまとめて確認できます。</p>';
    GLOSSARY_CATS.forEach(function (cat) {
      var entries = glossaryData.entries.filter(function (e) { return e.category === cat.key; });
      if (!entries.length) return;
      html += '<h3 class="block-title">' + cat.en + ' — ' + cat.ja + '</h3><table class="word-table">' +
        entries.map(function (e) {
          return '<tr><td>' + esc(e.en) + voice(e.en) + '</td><td>' + esc(e.ja) + '</td></tr>';
        }).join('') + '</table>';
    });
    el.innerHTML = html;
  }

  /* ---------------- lesson player ---------------- */

  var session = null;

  function startLesson(lesson, unitOrder) {
    session = {
      lesson: lesson,
      unitOrder: unitOrder || 1,
      phase: 'intro',
      queue: lesson.exercises.map(function (_, i) { return i; }),
      attempts: {},
      optionOrders: {},
      xp: 0,
      doneCount: 0,
      selected: null,
      answerTiles: [],
      poolTiles: null
    };
    showView('lesson');
    window.StarAnalytics.lesson('lesson_start',session.unitOrder,lesson.order);
    renderLesson();
  }

  function currentExercise() {
    return session.lesson.exercises[session.queue[0]];
  }

  function renderLesson() {
    window.StarExtras.stop();
    var el = $('view-lesson');
    var lesson = session.lesson;
    if (session.phase === 'intro') {
      var html = '<p class="small">UNIT ' + session.unitOrder + ' — LESSON ' + lesson.order + '</p>' +
        '<h2 class="view-title" style="font-size:20px; letter-spacing:0.08em; text-transform:none">' + esc(lesson.title_ja) + '</h2>' +
        '<p class="lead">' + esc(lesson.theme_ja) + '</p>' +
        '<p class="small">文型：' + esc(lesson.pattern) + ' ／ 目標：' + esc(lesson.canDo_ja) + '</p>';
      html += '<div class="btn-row sr-lesson-intro-actions"><button class="btn" id="lesson-start-top">演習をはじめる（' + lesson.exercises.length + '問）</button></div>' +
        '<h3 class="block-title">新しい専門用語</h3><table class="word-table">' +
        lesson.newTerms.map(function (t) {
          return '<tr><td>' + esc(t.en) + voice(t.en) + '</td><td>' + esc(t.ja) + '<br><span class="small">' + esc(t.note_ja || '') + '</span></td></tr>';
        }).join('') + '</table>';
      html += '<h3 class="block-title">新しい語（' + lesson.newWords.length + '語）</h3><table class="word-table">' +
        lesson.newWords.map(function (w) {
          return '<tr><td>' + esc(w.en) + voice(w.en) + '</td><td>' + esc(w.ja) + '</td></tr>';
        }).join('') + '</table>';
      html += '<h3 class="block-title">例文</h3>' +
        lesson.sentences.map(function (s) {
          return '<div class="sentence"><div class="en">' + esc(s.en) + voice(s.en) + '</div><div class="ja">' + esc(s.ja) + '</div></div>';
        }).join('');
      html += '<div class="btn-row"><button class="btn" id="lesson-start">演習をはじめる（' + lesson.exercises.length + '問）</button>' +
        '<button class="btn ghost" id="lesson-back">もどる</button></div>';
      el.innerHTML = html;
      function beginQuiz() { session.phase = 'quiz'; window.StarAnalytics.lesson('exercise_start',session.unitOrder,lesson.order); renderLesson(); window.scrollTo(0,0); }
      $('lesson-start').addEventListener('click', beginQuiz);
      $('lesson-start-top').addEventListener('click', beginQuiz);
      $('lesson-back').addEventListener('click', function () { session = null; showView('curriculum'); });
      return;
    }
    if (session.phase === 'complete') { renderLessonComplete(el); return; }
    renderExercise(el);
  }

  function renderExercise(el) {
    var lesson = session.lesson;
    var ex = currentExercise();
    var pct = Math.round(session.doneCount / lesson.exercises.length * 100);
    var html = '<div class="quiz-progress"><div style="width:' + pct + '%"></div></div>' +
      '<p class="prompt-ja">' + esc(lesson.title_en) + ' — ' + session.doneCount + ' / ' + lesson.exercises.length + ' 問</p>' +
      '<p class="prompt-ja">' + esc(ex.prompt_ja) + '</p>' +
      (ex.promptJa ? '<p class="prompt-ja prompt-target">日本語の文：' + esc(ex.promptJa) + '</p>' : '');

    if (ex.type === 'multiple_choice' || ex.type === 'fill_blank') {
      var q = ex.question_en || ex.sentence_en;
      var exerciseIndex = session.queue[0];
      var order = session.optionOrders[exerciseIndex];
      if (!order) {
        order = ex.options.map(function (_, i) { return i; });
        for (var pos = order.length - 1; pos > 0; pos--) {
          var swap = Math.floor(Math.random() * (pos + 1));
          var index = order[pos]; order[pos] = order[swap]; order[swap] = index;
        }
        session.optionOrders[exerciseIndex] = order;
      }
      html += '<p class="question-en">' + esc(q) + voice(String(q || '').replace(/_{2,}/g, ' blank ')) + '</p><div class="options">' +
        order.map(function (i) {
          return '<button class="option" data-opt="' + i + '">' + esc(ex.options[i]) + '</button>';
        }).join('') + '</div>';
    } else if (ex.type === 'reorder') {
      if (!session.poolTiles) {
        session.poolTiles = ex.tiles.map(function (t, i) { return { id: i, text: t }; });
        // shuffle pool
        for (var i = session.poolTiles.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = session.poolTiles[i]; session.poolTiles[i] = session.poolTiles[j]; session.poolTiles[j] = tmp;
        }
        session.answerTiles = [];
      }
      html += '<div class="tiles-answer" id="tiles-answer"></div><div class="tiles-pool" id="tiles-pool"></div>' +
        '<p class="small">タイルをタップして文を組み立ててください。答えのタイルをタップすると戻せます。</p>';
    }

    html += '<div id="quiz-action"><div class="btn-row">' +
      '<button class="btn" id="btn-check">CHECK</button>' +
      '<button class="btn ghost" id="btn-quit">やめる</button></div></div>' +
      '<div id="quiz-feedback"></div>';
    el.innerHTML = html;

    if (ex.type === 'multiple_choice' || ex.type === 'fill_blank') {
      el.querySelectorAll('[data-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          el.querySelectorAll('[data-opt]').forEach(function (x) { x.classList.remove('selected'); });
          btn.classList.add('selected');
          session.selected = Number(btn.getAttribute('data-opt'));
        });
      });
    } else if (ex.type === 'reorder') {
      renderTiles();
    }
    $('btn-check').addEventListener('click', judge);
    $('btn-quit').addEventListener('click', function () { showView('curriculum'); });
  }

  function renderTiles() {
    var ex = currentExercise();
    var ans = $('tiles-answer');
    var pool = $('tiles-pool');
    ans.innerHTML = session.answerTiles.map(function (id) {
      var t = ex.tiles[id];
      return '<button class="tile" data-ans="' + id + '">' + esc(t) + '</button>';
    }).join('') || '<span class="small">ここに文が組み上がります</span>';
    pool.innerHTML = session.poolTiles.filter(function (t) {
      return session.answerTiles.indexOf(t.id) === -1;
    }).map(function (t) {
      return '<button class="tile" data-pool="' + t.id + '">' + esc(t.text) + '</button>';
    }).join('');
    ans.querySelectorAll('[data-ans]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.getAttribute('data-ans'));
        session.answerTiles = session.answerTiles.filter(function (x) { return x !== id; });
        renderTiles();
      });
    });
    pool.querySelectorAll('[data-pool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        session.answerTiles.push(Number(btn.getAttribute('data-pool')));
        renderTiles();
      });
    });
  }

  function correctAnswerText(ex) {
    if (ex.type === 'reorder') return ex.answer_en;
    return ex.options[ex.answerIndex];
  }

  function judge() {
    var ex = currentExercise();
    var idx = session.queue[0];
    var correct;
    if (ex.type === 'reorder') {
      if (session.answerTiles.length !== ex.tiles.length) {
        $('quiz-feedback').innerHTML = '<div class="feedback bad"><div class="verdict">NOT YET</div>タイルを全部使って文を完成させてください。</div>';
        return;
      }
      var texts = session.answerTiles.map(function (id) { return ex.tiles[id]; });
      correct = Core.checkReorder(texts, ex.answer_en);
    } else {
      if (session.selected === null) {
        $('quiz-feedback').innerHTML = '<div class="feedback bad"><div class="verdict">NOT YET</div>まず選択肢を選んでください。</div>';
        return;
      }
      correct = session.selected === ex.answerIndex;
    }
    session.attempts[idx] = (session.attempts[idx] || 0) + 1;
    var fb = $('quiz-feedback');
    var act = $('quiz-action');

    if (correct) {
      var gain = session.attempts[idx] === 1 ? 10 : (session.attempts[idx] === 2 ? 5 : 0);
      session.xp += gain;
      session.doneCount++;
      fb.innerHTML = '<div class="feedback"><div class="verdict">CORRECT' + (gain ? ' +' + gain + ' XP' : '') + '</div>' + esc(ex.explanation_ja) + '</div>';
      act.innerHTML = '<div class="btn-row"><button class="btn" id="btn-next">NEXT →</button></div>';
      $('btn-next').addEventListener('click', function () { advance(false); });
    } else if (session.attempts[idx] >= 3) {
      session.doneCount++;
      fb.innerHTML = '<div class="feedback bad"><div class="verdict">ANSWER</div>答えは「' + esc(correctAnswerText(ex)) + '」。' + esc(ex.explanation_ja) + '</div>';
      act.innerHTML = '<div class="btn-row"><button class="btn" id="btn-next">NEXT →</button></div>';
      $('btn-next').addEventListener('click', function () { advance(false); });
    } else {
      fb.innerHTML = '<div class="feedback bad"><div class="verdict">NOT YET</div>' + esc(ex.explanation_ja) + '<br>この問題は、あとでもう一度出てきます。</div>';
      act.innerHTML = '<div class="btn-row"><button class="btn" id="btn-next">NEXT →</button></div>';
      $('btn-next').addEventListener('click', function () { advance(true); });
    }
  }

  function advance(requeue) {
    var idx = session.queue.shift();
    if (requeue) session.queue.push(idx);
    session.selected = null;
    session.answerTiles = [];
    session.poolTiles = null;
    if (!session.queue.length) {
      state.xp += session.xp;
      state.completed[session.lesson.id] = true;
      Learning.record(state.learning, 'lesson', todayStr());
      saveState();
      session.phase = 'complete';
      window.StarAnalytics.lesson('lesson_complete',session.unitOrder,session.lesson.order);
    }
    renderLesson();
    renderStatus();
    window.scrollTo(0,0);
  }

  function renderLessonComplete(el) {
    var lesson = session.lesson;
    var cl = lesson.chartLine || {};
    // Unit 2+ chartLines carry {sunSign} style placeholders: fill them
    // with the learner's own placements. If they cannot be filled (no
    // birth data yet), the card is skipped rather than showing braces.
    var clEn = Core.fillChartLine(cl.template_en, selfChart());
    var clJa = Core.fillChartLine(cl.ja, selfChart());
    var html = '<p class="small">UNIT ' + session.unitOrder + ' — LESSON ' + lesson.order + '</p>' +
      '<h2 class="view-title" style="font-size:20px; letter-spacing:0.08em; text-transform:none">LESSON COMPLETE</h2>' +
      '<div class="big-number">+' + session.xp + ' <small>XP</small></div>' +
      '<p class="lead">' + esc(lesson.canDo_ja) + '</p>' +
      '<p>新しい語 ' + lesson.newWords.length + ' 語と、専門用語 ' + lesson.newTerms.length + ' 語をマスターしました。</p>';
    if (cl.template_en && clEn.indexOf('{') === -1) {
      html += '<h3 class="block-title">あなたのチャートに接続する一文</h3>' +
        '<div class="card"><div class="today-en"><p>' + esc(clEn) + '</p></div>' +
        '<div class="today-ja">' + esc(clJa || '') + '</div>' + voice(clEn) +
        (cl.note_ja ? '<p class="small">' + esc(cl.note_ja) + '</p>' : '') + '</div>';
    }
    html += '<p class="sr-rank">' + esc(window.StarExtras.rank(mastered().words.length)) + '</p>' +
      (unitsData.length === 12 ? shareCard(progressShare(), '学習成果をシェア') : '') +
      '<div class="btn-row sr-complete-actions">' +
      (catalog().next ? '<button class="btn" id="done-next">次のレッスンへ →</button>' : '') +
      '<button class="btn ghost" id="done-home">HOME へ</button>' +
      '<button class="btn ghost" id="done-list">レッスン一覧</button>' +
      (selfBirth() ? '<button class="btn ghost" id="done-chart">チャートを見る</button>' : '') + '</div>';
    el.innerHTML = html;
    $('done-home').addEventListener('click', function () { session = null; showView('home'); });
    $('done-list').addEventListener('click', function () { session = null; showView('curriculum'); });
    var dn = $('done-next'); if (dn) dn.addEventListener('click', openNextLesson);
    var dc = $('done-chart');
    if (dc) dc.addEventListener('click', function () {
      session = null;
      state.viewProfileId = 'self'; // lessons are anchored to the learner's own chart
      saveState();
      showView('chart');
    });
  }

  /* ---------------- v1.3 practice and v1.4 backup ---------------- */
  var practice = null;
  function renderPractice() {
    var el = $('view-practice');
    Learning.renderPractice(el, {
      units: unitsData, completed: state.completed, learning: state.learning,
      loaded: unitsData.length === 12, session: practice,
      setSession: function(v){ practice = v; },
      finish: function(result){
        Learning.applyPractice(state.learning, result, todayStr());
        if(practice)window.StarAnalytics.practice('practice_complete',practice.mode);
        saveState();
        renderStatus();
      },
      back: function(){ practice = null; showView('home'); }
    });
  }
  function renderChallenge() {
    if(challengeDay===null || challengeDay>=Challenge.available()) challengeDay=Challenge.next(state.challenge);
    var el=$('view-challenge'), birth=selfBirth(), chart=null;
    try{chart=selfChart();}catch(e){/* invalid or unavailable chart: offer setup */}
    Challenge.render(el,{
      state:state.challenge,day:challengeDay,chart:chart,unknown:!!(birth&&birth.timeUnknown),voice:voice,share:shareCard,
      home:function(){showView('home');},
      setup:function(){setupTargetId='self';setupForChallenge=true;setupForLesson=false;showView('setup');},
      select:function(i){if(i>=0&&i<Challenge.available()){challengeDay=i;window.StarExtras.stop();renderChallenge();window.scrollTo(0,0);}},
      finish:function(p,include){
        var i=Challenge.dayFor(p);
        if(!chart||i<0||i>=Challenge.available()||state.challenge.done[p])return;
        state.challenge.done[p]={date:Challenge.jst(),include:!!include};
        Learning.record(state.learning,'challenge',todayStr());saveState();
        window.StarAnalytics.challenge('challenge_planet_complete',i+1);
        if(Challenge.doneDay(state.challenge,i))window.StarAnalytics.challenge('challenge_day_complete',i+1);
        if(Challenge.count(state.challenge)===10)window.StarAnalytics.challenge('challenge_complete');
        window.StarExtras.stop();renderChallenge();
        var completed=Challenge.count(state.challenge)===10?el.querySelector('#ch-story'):el.querySelector('[data-ch-planet="'+p+'"]');
        if(completed)completed.scrollIntoView({block:'start'});
      },
      include:function(p,on){
        if(state.challenge.done[p]){state.challenge.done[p].include=!!on;saveState();renderChallenge();}
      }
    });
  }
  function renderBackup() {
    Learning.renderBackup($('view-backup'), {
      getState:function(){return state;},
      restore:function(raw){
        var next = normalizeWithLearning(raw);
        // Save a recovery copy first; no in-memory changes if storage fails.
        localStorage.setItem(LS_KEY + '-before-restore', JSON.stringify(state));
        localStorage.setItem(LS_KEY, JSON.stringify(next));
        state = next; chartById = {}; session = null; practice = null; challengeDay=null; setupTargetId = 'self';
        showView('home');
      },
      recovery:function(){return localStorage.getItem(LS_KEY + '-before-restore');}
    });
  }
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden && currentView === 'home') renderHome();
    // Preserve active quiz choices while the page is visible; dates are checked again on selection/completion.
  });

  // PWA update readiness: no writes to stored data here.
  // A practice session can remain resumable even after navigating to HOME.
  window.StarUpdateSafe = function () {
    return currentView === 'home' && !(practice && !practice.finished) &&
      !document.querySelector('dialog[open]');
  };

  /* ---------------- init ---------------- */

  $('main-nav').querySelectorAll('button').forEach(function (btn) {
    btn.addEventListener('click', function () { showView(btn.getAttribute('data-view')); });
  });

  if (Onboarding.shouldAuto(hasExistingState)) beginOnboarding('first');
  else showView('home');

  // Units are data-driven: try unit1..unit12 and keep whichever files
  // exist. Adding a new data/unitN.json is enough to publish that unit —
  // no code change needed; units without a file stay COMING SOON.
  var UNIT_FILE_MAX = 12;
  for (var un = 1; un <= UNIT_FILE_MAX; un++) {
    (function (name) {
      fetch('data/' + name + '.json')
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) {
          unitsData.push(data);
          unitsData.sort(function (a, b) { return a.unit.order - b.unit.order; });
        })
        .catch(function () { /* that unit stays unavailable */ })
        .then(function () {
          unitRequestsLeft--;
          if (currentView === 'home') renderHome();
          if (currentView === 'curriculum') renderCurriculum();
          renderStatus();
          if (currentView === 'today') renderToday();
          if (currentView === 'practice' && !practice) renderPractice();
          if (currentView === 'lesson' && session && session.phase === 'complete') renderLessonComplete($('view-lesson'));
        });
    })('unit' + un);
  }

  fetch('data/todays-line.json')
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) { todaysData = data; if (currentView === 'today') renderToday(); })
    .catch(function () { todaysData = null; if (currentView === 'today') renderToday(); });

  fetch('data/glossary.json')
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) { glossaryData = data; if (currentView === 'words') renderWords(); })
    .catch(function () { glossaryData = null; if (currentView === 'words') renderWords(); });

  fetch('data/readings-core.json')
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) { readingsCore = data; if (currentView === 'profile') renderProfile(); })
    .catch(function () { readingsCore = null; if (currentView === 'profile') renderProfile(); });

  fetch('data/readings-profile.json')
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) { profileData = data; if (currentView === 'profile') renderProfile(); })
    .catch(function () { profileData = null; if (currentView === 'profile') renderProfile(); });
})();
