/* STAR READING v1.4.1 — explicit, non-destructive PWA updates. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  var service = navigator.serviceWorker;
  var registration = null, watched = new WeakSet(), hiddenWorker = null;
  var checking = false, lastCheck = 0, applying = false, target = null;
  var originalController = null, timer = null, pendingReload = false;
  var banner, note, now, later, tools, check, status;
  var PERIOD = 5 * 60 * 1000;
  function safe() {
    return typeof window.StarUpdateSafe === 'function' && window.StarUpdateSafe();
  }
  function say(t) { status.textContent = t; }
  function render() {
    if (!registration) return;
    var worker = registration.waiting;
    if (pendingReload) {
      banner.hidden = false; now.disabled = !safe(); later.disabled = true;
      now.textContent = '最新版を開く';
      note.textContent = safe() ? '更新の準備ができました。最新版を開いてください。' : '学習や操作を終え、HOMEに戻ってから最新版を開いてください。';
      return;
    }
    banner.hidden = !(applying || (worker && worker !== hiddenWorker && service.controller));
    now.textContent = '最新版にアップデート';
    now.disabled = applying || !safe() || !worker;
    later.disabled = applying;
    note.textContent = applying ? '更新中です。画面を閉じずにお待ちください。' :
      safe() ? '学習履歴・出生データはそのまま更新できます。' :
      'レッスン・復習・入力などの操作を終え、HOMEに戻ってから更新できます。';
  }
  function watch(worker) {
    if (!worker || watched.has(worker)) return;
    watched.add(worker);
    worker.addEventListener('statechange', function () {
      if (worker.state === 'installed' && service.controller) {
        hiddenWorker = null; say('新版の準備ができました。');
      }
      if (worker.state === 'redundant' && worker === target && applying) fail('更新できませんでした。最新版を再確認してください。');
      render();
    });
  }
  function fail(message) {
    applying = false; target = null; clearTimeout(timer);
    say(message); render(); if (!banner.hidden) note.textContent = message;
  }
  function finish() {
    clearTimeout(timer); applying = false; target = null;
    pendingReload = true;
    if (safe()) window.location.reload();
    else { say('最新版を開く準備ができました。'); render(); }
  }
  async function checkUpdate(manual) {
    if (!registration || checking || applying || pendingReload) return;
    if (!manual && Date.now() - lastCheck < 30000) { render(); return; }
    if (manual) hiddenWorker = null;
    if (navigator.onLine === false) {
      if (manual) say('オフラインです。オンラインで再確認してください。');
      render(); return;
    }
    checking = true; lastCheck = Date.now(); check.disabled = true;
    if (manual) say('最新版を確認中…');
    try {
      await registration.update();
      watch(registration.installing);
      if (registration.waiting && service.controller) say('新版の準備ができました。');
      else if (registration.installing) say('更新ファイルを取得中…');
      else if (manual) say('現在、利用可能な更新はありません。');
    } catch (error) {
      if (manual) say('更新を確認できませんでした。通信状態を確認してください。');
    } finally {
      checking = false; check.disabled = false; render();
    }
  }
  function apply() {
    if (!safe()) { render(); return; }
    if (pendingReload) { window.location.reload(); return; }
    var worker = registration && registration.waiting;
    if (!worker || applying) { render(); return; }
    applying = true; target = worker; originalController = service.controller;
    render();
    // User-initiated activation, with a response from the waiting worker.
    var channel = new MessageChannel();
    channel.port1.onmessage = function (event) {
      var response = event.data || {};
      channel.port1.close();
      if (!applying || target !== worker) return;
      if (!response.ok) fail(response.reason === 'other-window' ?
        '別のSTAR READING画面を閉じてから、もう一度更新してください。' :
        '更新できませんでした。もう一度お試しください。');
    };
    timer = setTimeout(function () {
      channel.port1.close();
      if (!applying) return;
      if (service.controller && service.controller !== originalController) finish();
      else fail('更新が完了していません。もう一度確認してください。');
    }, 20000);
    try { worker.postMessage({type:'SR_ACTIVATE_UPDATE'}, [channel.port2]); }
    catch (error) { channel.port1.close(); fail('更新できませんでした。もう一度お試しください。'); }
  }
  async function init() {
    banner = document.getElementById('sr-update-banner');
    note = document.getElementById('sr-update-note');
    now = document.getElementById('sr-update-now');
    later = document.getElementById('sr-update-later');
    tools = document.getElementById('sr-update-tools');
    check = document.getElementById('sr-check-update');
    status = document.getElementById('sr-update-status');
    if (!banner || !note || !now || !later || !tools || !check || !status) return;
    tools.hidden = false;
    try {
      registration = await service.register('./sw.js', {scope:'./',updateViaCache:'none'});
      now.addEventListener('click', apply);
      later.addEventListener('click', function () { hiddenWorker = registration.waiting; render(); say('フッターの「最新版を確認」から更新できます。'); });
      check.addEventListener('click', function () { checkUpdate(true); });
      service.addEventListener('controllerchange', function () {
        if (applying && service.controller && service.controller !== originalController) finish();
        else if (service.controller && originalController && service.controller !== originalController) {
          pendingReload = true; render();
        } else {
          originalController = service.controller; render(); // initial installation: never reload automatically
        }
      });
      originalController = service.controller;
      registration.addEventListener('updatefound', function () { watch(registration.installing); render(); });
      watch(registration.installing); watch(registration.waiting);
      // View changes, including closing share dialogs, refresh the safe-update state.
      var observer = new MutationObserver(render);
      observer.observe(document.getElementById('view-home'), {attributes:true,attributeFilter:['hidden']});
      observer.observe(document.body, {childList:true});
      document.addEventListener('visibilitychange', function () { if (!document.hidden) checkUpdate(false); });
      window.addEventListener('focus', function () { checkUpdate(false); });
      window.addEventListener('online', function () { checkUpdate(false); });
      window.addEventListener('pageshow', function () { checkUpdate(false); });
      setInterval(function () { if (!document.hidden) checkUpdate(false); }, PERIOD);
      render(); checkUpdate(false);
    } catch (error) {
      say('この環境ではアプリの更新機能を利用できません。');
      check.disabled = true;
    }
  }
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init, {once:true});
})();
