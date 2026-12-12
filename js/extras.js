/* STAR READING v1.1 — optional speech + local PNG sharing. */
(function () {
  'use strict';
  var APP_URL = 'https://9renazusa.github.io/star-reading/';
  var synth = window.speechSynthesis;
  var available = !!(synth && window.SpeechSynthesisUtterance);
  var speed = 1, token = 0, active = null, utterance = null;
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function rank(n) {
    return n >= 1500 ? 'Star Master' : n >= 750 ? 'Celestial Scholar' :
      n >= 300 ? 'Mercury Reader' : n >= 100 ? 'Moon Apprentice' : 'Star Seeker';
  }
  function voiceButton(text) {
    if (!available || !String(text || '').trim()) return '';
    return ' <button type="button" class="sr-voice" data-sr-say="' + esc(text) +
      '" aria-label="英文を読み上げる" aria-pressed="false" title="英文を読み上げる"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg></button>';
  }
  function shareButton(data,label) {
    return ' <button type="button" class="sr-share" data-sr-share="' + esc(JSON.stringify(data)) +
      '">' + esc(label || 'シェア') + ' ↗</button>';
  }
  function message(t) { var el = document.getElementById('sr-audio-status'); if (el) el.textContent = t; }
  function resetActive() {
    if (active) active.setAttribute('aria-pressed','false');
    active = null; utterance = null;
  }
  function stop() {
    token++; resetActive();
    if (available) synth.cancel();
    message('');
  }
  function chunks(text) {
    var words = String(text).replace(/\s+/g,' ').trim().split(' '), result=[], part='';
    words.forEach(function (w) {
      if (part && part.length + w.length > 160) { result.push(part); part=''; }
      part += (part ? ' ' : '') + w;
    });
    if (part) result.push(part);
    return result;
  }
  function speak(text,button) {
    if (!available) return;
    if (active === button) { stop(); return; }
    stop();
    var voices=synth.getVoices().filter(function (v) { return /^en(?:[-_]|$)/i.test(v.lang); });
    var local=voices.filter(function(v){return v.localService;});
    // Prefer local English voices; if unavailable, use the platform English voice.
    var candidates=local.length ? local : voices;
    var voice=candidates.find(function(v){return /^en[-_]US$/i.test(v.lang);}) || candidates[0];
    var id=token, queue=chunks(text), i=0;
    active=button; active.setAttribute('aria-pressed','true');
    message('再生中…（もう一度押すと停止）');
    function next() {
      if (id!==token) return;
      if (i>=queue.length) { resetActive(); message(''); return; }
      var u=new SpeechSynthesisUtterance(queue[i++]);
      utterance=u; u.lang=voice ? voice.lang : 'en-US'; if (voice) u.voice=voice;
      u.rate=speed; u.pitch=1;
      u.onend=next;
      u.onerror=function(){if(id===token){resetActive();message('再生できませんでした。端末の英語音声・音量を確認してください。');}};
      try { synth.speak(u); } catch(e){resetActive(); message('この端末では読み上げできませんでした。');}
    }
    next();
  }
  function add(tag,parent,text,cls) {
    var el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!==undefined)el.textContent=text;
    if(parent)parent.appendChild(el);
    return el;
  }
  function button(parent,text,action) {
    var el=add('button',parent,text,'sr-share');el.type='button';el.addEventListener('click',action);return el;
  }
  function wrap(ctx,text,width) {
    var lines=[];
    String(text||'').split('\n').forEach(function(paragraph){
      var line='';
      // Preserve English words; allow Japanese to wrap at character boundaries.
      var parts=paragraph.match(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]|[^\s\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+|\s+/g)||[];
      parts.forEach(function(part){
        if(line && ctx.measureText(line+part).width>width){
          lines.push(line.trimEnd());line='';
        }
        if(ctx.measureText(part).width>width){
          Array.from(part).forEach(function(c){if(line && ctx.measureText(line+c).width>width){lines.push(line);line='';}line+=c;});
        }else if(line || part.trim()){line+=part;}
      });
      lines.push(line.trim());
    });
    return lines;
  }
  function font(ctx,size,serif){ctx.font=(serif?'':'500 ')+size+'px '+(serif?'Georgia, serif':'"Hiragino Sans", "Noto Sans JP", sans-serif');}
  function centered(ctx,text,x,y,size,color,serif){
    font(ctx,size,serif);ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);
  }
  function makeCard(data) {
    var canvas=document.createElement('canvas'), W=1080, margin=100;
    canvas.width=W; canvas.height=1080;
    var ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
    var progress=data.kind==='progress', today=data.kind==='today';
    var en=String(data.en||''), ja=String(data.ja||''), title=String(data.title||'');
    var count=Math.max(0,Number(data.words)||0), total=Math.max(1,Number(data.total)||1500);
    font(ctx,52,true);var enLines=wrap(ctx,en,W-margin*2);
    font(ctx,35,false);var jaLines=wrap(ctx,ja,W-margin*2);
    font(ctx,32,false);var titleLines=title?wrap(ctx,title,W-margin*2):[];
    var H=progress?1080:Math.max(1080,540+titleLines.length*47+enLines.length*72+jaLines.length*53);
    canvas.height=H;ctx=canvas.getContext('2d');
    var g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0b1220');g.addColorStop(1,today?'#1b2b47':progress?'#152a35':'#20263d');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    for(var i=0;i<100;i++){ctx.globalAlpha=.22+(i%5)*.08;ctx.fillStyle='#eadbb2';ctx.beginPath();ctx.arc(35+i*137%(W-70),35+i*199%(H-70),i%9===0?3:1.4,0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1;ctx.strokeStyle='#bba06a';ctx.lineWidth=2;ctx.strokeRect(38,38,W-76,H-76);
    ctx.lineWidth=1;ctx.strokeRect(49,49,W-98,H-98);
    centered(ctx,'S T A R   R E A D I N G',W/2,92,29,'#d9c18e');
    centered(ctx,progress?'MY LEARNING JOURNEY':today?"TODAY’S LINE":data.kind==='story'?'CHALLENGE COMPLETE':'MY STARS',W/2,155,36,'#e8dbba');
    if(progress){
      var cx=W/2,cy=435,r=200;
      ctx.lineWidth=22;ctx.strokeStyle='#505461';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
      if(count>0){ctx.strokeStyle='#dfc28a';ctx.lineCap='round';ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.min(1,count/total)*Math.PI*2);ctx.stroke();ctx.lineCap='butt';}
      centered(ctx,count.toLocaleString('en-US'),cx,cy-25,110,'#fff9ef',true);
      centered(ctx,'/ '+total.toLocaleString('en-US')+' WORDS',cx,cy+65,32,'#d8cdb5');
      centered(ctx,rank(count),cx,720,54,'#dfc28a',true);
      centered(ctx,'XP '+Math.max(0,Number(data.xp)||0).toLocaleString('en-US'),cx,795,35,'#fff9ef');
    }else{
      ctx.strokeStyle='#d9bd83';ctx.lineWidth=2;ctx.beginPath();ctx.arc(W/2,225,31,0,Math.PI*2);ctx.stroke();
      centered(ctx,today?'☾':'✧',W/2,225,45,'#e6ca8f',true);
      var y=295;
      titleLines.forEach(function(t){centered(ctx,t,W/2,y,32,'#d9c18e');y+=47;});
      y+=12;
      enLines.forEach(function(t){centered(ctx,t,W/2,y,52,'#fff9ef',true);y+=72;});
      y+=23;
      jaLines.forEach(function(t){centered(ctx,t,W/2,y,35,'#e1d9ed');y+=53;});
    }
    ctx.strokeStyle='#bba06a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(130,H-166);ctx.lineTo(W-130,H-166);ctx.stroke();
    centered(ctx,'英語で読む、自分の星。',W/2,H-121,32,'#e5d2a6');
    centered(ctx,'9renazusa.github.io/star-reading/',W/2,H-72,25,'#d2c8dd');
    return canvas;
  }
  function postText(d){
    var first=d.kind==='progress'?'占星術で英語を学習中！\n'+d.words+' / '+d.total+' WORDS — '+rank(d.words)+'\nXP '+d.xp:
      (d.kind==='today'?'今日の星の言葉':'私の星を英語で読む')+'\n'+(d.en||'')+'\n'+(d.ja||'');
    return first+'\n\n英語で読む、自分の星。\n'+APP_URL+'\n#STARREADING #占星術 #英語学習';
  }
  var overlay=null;
  function openCard(data,trigger){
    if(overlay)return;
    if(!data || ['stars','today','progress','story'].indexOf(data.kind)<0)return;
    var canvas, png, file;
    try {
      canvas=makeCard(data);png=canvas.toDataURL('image/png');
      if(window.File){var bytes=atob(png.split(',')[1]), arr=new Uint8Array(bytes.length);for(var i=0;i<bytes.length;i++)arr[i]=bytes.charCodeAt(i);file=new File([arr],'star-reading-'+data.kind+'.png',{type:'image/png'});}
    }catch(e){window.alert('画像を作成できませんでした。');return;}
    window.StarAnalytics.share('share_open',data.kind);
    var post=postText(data);
    var dialog=add('dialog',document.body,undefined,'sr-dialog');overlay=dialog;
    dialog.setAttribute('aria-label','シェアカードのプレビュー');
    var header=add('div',dialog,undefined,'sr-dialog-head');add('strong',header,'シェアカード');
    function close(){if(typeof dialog.close==='function'&&dialog.open)dialog.close();else cleanup();}
    function cleanup(){if(overlay!==dialog)return;overlay=null;dialog.remove();if(trigger&&trigger.isConnected)trigger.focus();}
    button(header,'閉じる',close);
    dialog.addEventListener('close',cleanup);dialog.addEventListener('cancel',function(e){e.preventDefault();close();});
    var img=add('img',dialog,undefined,'sr-preview');img.src=png;img.alt='投稿用シェアカード';
    add('p',dialog,'画像を確認してから共有してください。出生日時・出生地・氏名は画像に含めません。','small');
    var actions=add('div',dialog,undefined,'sr-actions');
    var status=add('p',dialog,'','small');status.setAttribute('role','status');
    var ta=add('textarea',dialog,undefined,'sr-post');ta.value=post;ta.readOnly=true;ta.rows=5;ta.setAttribute('aria-label','投稿文');
    var canFile=false, canBoth=false;
    try{
      canFile=!!(file&&navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}));
      canBoth=canFile&&navigator.canShare({files:[file],text:post});
    }catch(e){}
    if(canFile)button(actions,'画像を共有',function(){
      // File is prepared before the tap: preserve the browser user activation.
      window.StarAnalytics.share('share_action',data.kind,'native');
      navigator.share(canBoth?{files:[file],text:post}:{files:[file]}).catch(function(e){
        if(e.name!=='AbortError')status.textContent='共有できませんでした。画像保存と投稿文コピーをお試しください。';
      });
    });
    else if(navigator.share)button(actions,'投稿文を共有',function(){
      window.StarAnalytics.share('share_action',data.kind,'native');
      navigator.share({text:post}).catch(function(e){if(e.name!=='AbortError')status.textContent='投稿文コピーをお試しください。';});
    });
    var save=add('a',actions,'画像保存','sr-share');save.href=png;save.download='star-reading-'+data.kind+'.png';
    save.addEventListener('click',function(){window.StarAnalytics.share('share_action',data.kind,'save');status.textContent='保存できない場合は、プレビュー画像を長押しして写真に保存してください。';});
    button(actions,'投稿文をコピー',function(){
      window.StarAnalytics.share('share_action',data.kind,'copy');
      function fallback(){ta.focus();ta.select();ta.setSelectionRange(0,ta.value.length);try{if(document.execCommand('copy')){status.textContent='コピーしました。';return;}}catch(e){}status.textContent='選択した文章を長押ししてコピーしてください。';}
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(post).then(function(){status.textContent='コピーしました。';},fallback);}else fallback();
    });
    var x=add('a',actions,'X投稿画面','sr-share');
    // Keep the default X caption short; full bilingual text remains copyable.
    var shortPost=data.kind==='progress'?'占星術で英語を学習中！ '+data.words+' / '+data.total+' WORDS — '+rank(data.words):
      data.kind==='story'?'8日間の星読み英語チャレンジ修了！ 自分の10天体を英語で読みました。 #MyStarsMyStory':data.kind==='today'?'今日の星の言葉を英語で読みました。':'自分の星を英語で読みました。';
    x.href='https://twitter.com/intent/tweet?text='+encodeURIComponent(shortPost+'\n英語で読む、自分の星。\n'+APP_URL+'\n#STARREADING #占星術 #英語学習');x.target='_blank';x.rel='noopener noreferrer';
    x.addEventListener('click',function(){window.StarAnalytics.share('share_action',data.kind,'x');status.textContent='Xで保存済みの画像を添付してください。';});
    if(typeof dialog.showModal==='function'){dialog.showModal();}else{dialog.setAttribute('open','');dialog.classList.add('sr-dialog-fallback');}
  }
  function init(){
    var toolbar=document.getElementById('sr-audio-tools');
    if(toolbar && available){
      toolbar.hidden=false;
      var sel=document.getElementById('sr-speed');
      sel.addEventListener('change',function(){stop();speed=sel.value==='slow'?.75:1;});
      document.getElementById('sr-stop').addEventListener('click',stop);
    }
    document.addEventListener('click',function(e){
      var target=e.target.closest&&e.target.closest('[data-sr-say],[data-sr-share]');
      if(!target)return;
      if(target.hasAttribute('data-sr-say'))speak(target.getAttribute('data-sr-say'),target);
      else{try{openCard(JSON.parse(target.getAttribute('data-sr-share')),target);}catch(err){window.alert('シェアカードを開けませんでした。');}}
    });
    window.addEventListener('pagehide',stop);
  }
  window.StarExtras={voiceButton:voiceButton,shareButton:shareButton,rank:rank,stop:stop};
  init();
})();
