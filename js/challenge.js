/* v1.9: MY STARS, MY STORY — local, self-paced after the dated event. */
(function(){
 'use strict';
 var START='2026-12-13', END='2026-12-20';
 var DAYS=[
  {date:'12/13（日）',en:'Sunday',title:'太陽',symbol:'☉',ps:['Sun']},
  {date:'12/14（月）',en:'Monday',title:'月',symbol:'☽',ps:['Moon']},
  {date:'12/15（火）',en:'Tuesday',title:'火星',symbol:'♂',ps:['Mars']},
  {date:'12/16（水）',en:'Wednesday',title:'水星',symbol:'☿',ps:['Mercury']},
  {date:'12/17（木）',en:'Thursday',title:'木星',symbol:'♃',ps:['Jupiter']},
  {date:'12/18（金）',en:'Friday',title:'金星',symbol:'♀',ps:['Venus']},
  {date:'12/19（土）',en:'Saturday',title:'土星',symbol:'♄',ps:['Saturn']},
  {date:'12/20（日）',en:'Final Sunday',title:'天王星・海王星・冥王星',symbol:'♅ ♆ ♇',ps:['Uranus','Neptune','Pluto']}
 ];
 var SIGNS=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
 var JA=['牡羊座','牡牛座','双子座','蟹座','獅子座','乙女座','天秤座','蠍座','射手座','山羊座','水瓶座','魚座'];
 // Each pair is a possible self-description, not an assertion about the person.
 var P={
 Sun:{ja:'太陽',symbol:'☉',theme:'IDENTITY',meaning:'自分らしさ・人生の方向性',definition:'The Sun represents identity and purpose.',defja:'太陽は自分らしさと人生の方向性を象徴します。',word:'identity — 自分らしさ / purpose — 目的',frame:'I want to ',jframe:'私は、',jend:'ことを目指したい。',actions:[['lead with courage','勇気を持って先導する'],['build something lasting','長く残るものを築く'],['share ideas with others','考えを人と分かち合う'],['care for people I love','大切な人を守り育てる'],['express myself creatively','創造的に自己表現する'],['improve the world around me','身の回りをよりよくする'],['create harmony with others','人と調和を築く'],['understand what lies beneath','物事の奥にあるものを理解する'],['explore new possibilities','新しい可能性を探る'],['work toward a long-term goal','長期的な目標に向かって努力する'],['bring new ideas to the world','世界に新しい考えを届ける'],['live with imagination and compassion','想像力と思いやりを持って生きる']]},
 Moon:{ja:'月',symbol:'☽',theme:'EMOTIONS',meaning:'感情・安心感',definition:'The Moon represents feelings and emotional needs.',defja:'月は感情と心の欲求を象徴します。',word:'feeling — 感情 / feel safe — 安心する',frame:'I feel at ease when I ',jframe:'私は、',jend:'と安心する。',actions:[['move freely','自由に動く'],['enjoy familiar comforts','慣れ親しんだ心地よさを味わう'],['talk with someone I trust','信頼する人と話す'],['spend time with loved ones','大切な人と過ごす'],['feel appreciated','認めてもらう'],['organize my surroundings','身の回りを整える'],['share peaceful moments with others','人と穏やかな時間を過ごす'],['have a deep and honest conversation','深く率直に語り合う'],['have room to explore','自由に探究できる余地がある'],['have a clear plan','明確な計画がある'],['have space to be myself','自分らしくいられる空間がある'],['rest in a quiet place','静かな場所で休む']]},
 Mars:{ja:'火星',symbol:'♂',theme:'ACTION',meaning:'行動・意志・勇気',definition:'Mars represents action and drive.',defja:'火星は行動と意欲を象徴します。',word:'action — 行動 / drive — 意欲',frame:'I can take action by ',jframe:'私は、',jend:'ことで行動を起こせる。',actions:[['taking the first step','最初の一歩を踏み出す'],['working steadily','着実に取り組む'],['asking questions and sharing ideas','質問し考えを共有する'],['protecting what matters to me','大切なものを守る'],['acting with confidence','自信を持って行動する'],['solving one problem at a time','問題を一つずつ解決する'],['working together with others','人と協力する'],['focusing on what matters most','最も重要なものに集中する'],['taking on a new challenge','新しい挑戦に取り組む'],['following a clear plan','明確な計画に従う'],['trying a different approach','異なる方法を試す'],['following my inspiration','ひらめきに従う']]},
 Mercury:{ja:'水星',symbol:'☿',theme:'MIND',meaning:'思考・学習・コミュニケーション',definition:'Mercury represents thinking and communication.',defja:'水星は思考とコミュニケーションを象徴します。',word:'thinking — 思考 / communication — 伝達',frame:'I enjoy ',jframe:'私は、',jend:'ことを楽しむ。',actions:[['speaking directly','率直に話す'],['thinking things through slowly','ゆっくり考え抜く'],['learning and exchanging ideas','学び考えを交換する'],['talking about feelings and memories','感情や思い出を語る'],['telling stories with enthusiasm','熱意を持って物語を語る'],['looking closely at details','細部をよく見る'],['considering different points of view','異なる視点を考慮する'],['asking deeper questions','より深い問いを立てる'],['exploring big ideas','大きな考えを探究する'],['organizing my thoughts','考えを整理する'],['questioning familiar assumptions','当たり前の前提を問い直す'],['thinking in images and stories','イメージや物語で考える']]},
 Jupiter:{ja:'木星',symbol:'♃',theme:'GROWTH',meaning:'成長・可能性・学び',definition:'Jupiter represents growth and opportunity.',defja:'木星は成長と機会を象徴します。',word:'growth — 成長 / opportunity — 機会',frame:'I can grow by ',jframe:'私は、',jend:'ことで成長できる。',actions:[['being brave enough to begin','勇気を持って始める'],['building on what I value','大切にするものを土台にする'],['staying curious','好奇心を持ち続ける'],['giving and receiving care','思いやりを与え受け取る'],['sharing my creativity','創造性を人と分かち合う'],['developing useful skills','役立つ技術を育てる'],['learning through relationships','人間関係から学ぶ'],['facing deep questions','深い問いと向き合う'],['exploring new cultures and ideas','新しい文化や考えを探る'],['working toward meaningful goals','意味のある目標に取り組む'],['learning with a community','仲間と学ぶ'],['practicing compassion','思いやりを実践する']]},
 Venus:{ja:'金星',symbol:'♀',theme:'LOVE',meaning:'愛・美・喜び',definition:'Venus represents love, beauty and pleasure.',defja:'金星は愛、美、喜びを象徴します。',word:'beauty — 美 / pleasure — 喜び',frame:'I find joy in ',jframe:'私は、',jend:'ことに喜びを感じる。',actions:[['new experiences','新しい体験をする'],['beauty and simple pleasures','美や素朴な楽しみを味わう'],['good conversations','楽しく会話する'],['warm and caring relationships','温かい関係を育む'],['art and creative expression','芸術や創造的な表現を楽しむ'],['small acts of care','小さな気遣いをする'],['beauty and mutual respect','美と互いへの敬意を大切にする'],['deep and honest connections','深く率直なつながりを持つ'],['freedom and adventure','自由と冒険を楽しむ'],['trust built over time','時間をかけて信頼を築く'],['friendship and individuality','友情と個性を尊重する'],['music and imagination','音楽や想像の世界を楽しむ']]},
 Saturn:{ja:'土星',symbol:'♄',theme:'MASTERY',meaning:'責任・限界・修養',definition:'Saturn represents responsibility and discipline.',defja:'土星は責任と自己鍛錬を象徴します。',word:'responsibility — 責任 / discipline — 自己鍛錬',frame:'I am learning to ',jframe:'私は、',jend:'ことを学んでいる。',actions:[['act with patience and courage','忍耐と勇気を持って行動する'],['build a stable foundation','安定した土台を築く'],['communicate clearly','明確に伝える'],['care for myself and others','自分と他人を大切にする'],['express myself with confidence','自信を持って自己表現する'],['balance care and perfection','丁寧さと完璧を求める気持ちのバランスを取る'],['build fair relationships','公平な関係を築く'],['trust others while keeping boundaries','境界を守りながら人を信頼する'],['test my beliefs with experience','経験を通して信念を確かめる'],['take responsibility step by step','一歩ずつ責任を引き受ける'],['balance independence and community','自立と共同体のバランスを取る'],['give my dreams a practical form','夢を現実的な形にする']]},
 Uranus:{ja:'天王星',symbol:'♅',theme:'CHANGE',meaning:'変化・独立・革新',definition:'Uranus represents change and innovation.',defja:'天王星は変化と革新を象徴します。',word:'change — 変化 / innovation — 革新',frame:'I can explore new ways to ',jframe:'私は、',jend:'新しい方法を探究できる。',actions:[['take the lead','先導する'],['use resources','資源を活用する'],['communicate','伝え合う'],['care for people','人をケアする'],['create and express ideas','創造し表現する'],['work and solve problems','働き問題を解く'],['relate to others','人と関係を築く'],['deal with deep change','深い変化と向き合う'],['learn and explore','学び探究する'],['build social structures','社会の仕組みを築く'],['connect communities','共同体を結びつける'],['use imagination','想像力を活用する']]},
 Neptune:{ja:'海王星',symbol:'♆',theme:'IMAGINATION',meaning:'夢・想像力・理想',definition:'Neptune represents dreams and imagination.',defja:'海王星は夢と想像力を象徴します。',word:'dream — 夢 / imagination — 想像力',frame:'I can use my imagination to ',jframe:'私は想像力を使って、',jend:'ことができる。',actions:[['envision a new beginning','新しい始まりを思い描く'],['imagine a more beautiful world','より美しい世界を思い描く'],['tell new stories','新しい物語を語る'],['imagine a safe home','安心できる居場所を思い描く'],['create inspiring art','心を動かす芸術を作る'],['imagine kinder ways to help','より優しく助ける方法を思い描く'],['imagine peaceful relationships','穏やかな関係を思い描く'],['explore hidden emotions','隠れた感情を探究する'],['imagine a wider world','より広い世界を思い描く'],['give ideals a concrete form','理想を具体的な形にする'],['imagine a better future for all','皆にとってよりよい未来を思い描く'],['express compassion','思いやりを表現する']]},
 Pluto:{ja:'冥王星',symbol:'♇',theme:'TRANSFORMATION',meaning:'変容・再生・深い変化',definition:'Pluto represents deep transformation.',defja:'冥王星は深い変容を象徴します。',word:'transformation — 変容 / renew — 再生する',frame:'I can reflect on how to transform ',jframe:'私は、',jend:'を変えていく方法を考えられる。',actions:[['the way I act','行動のあり方'],['my relationship with resources','資源との関係'],['the way I think','考え方'],['the patterns I inherit','受け継いだパターン'],['the way I express myself','自己表現のあり方'],['my everyday habits','日々の習慣'],['the way I relate to others','人との関わり方'],['my relationship with change','変化との関係'],['my beliefs and worldview','信念と世界観'],['the structures I rely on','頼りにしている仕組み'],['the communities I belong to','所属する共同体'],['my relationship with my inner world','内面世界との関係']]}
 };
 var PLANETS=DAYS.reduce(function(a,d){return a.concat(d.ps);},[]);
 function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
 function jst(now){return new Date((now||new Date()).getTime()+9*3600000).toISOString().slice(0,10);}
 function available(now){return Math.max(0,Math.min(8,Math.floor((Date.parse(jst(now)+'T00:00:00Z')-Date.parse(START+'T00:00:00Z'))/86400000)+1));}
 function dayFor(p){return DAYS.findIndex(function(d){return d.ps.includes(p);});}
 function validDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;}
 function normalize(raw){var out={done:{}};if(raw&&raw.done&&typeof raw.done==='object')PLANETS.forEach(function(p){var r=raw.done[p];if(r&&validDate(r.date)&&typeof r.include==='boolean')out.done[p]={date:r.date,include:r.include};});return out;}
 function validate(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw)||!raw.done||typeof raw.done!=='object'||Array.isArray(raw.done))return false;return Object.keys(raw.done).every(function(k){var r=raw.done[k];return PLANETS.includes(k)&&r&&validDate(r.date)&&typeof r.include==='boolean';});}
 function count(state){return PLANETS.filter(function(p){return !!state.done[p];}).length;}
 function doneDay(state,i){return DAYS[i].ps.every(function(p){return !!state.done[p];});}
 function next(state,now){var n=available(now);for(var i=0;i<n;i++)if(!doneDay(state,i))return i;return n?Math.min(n-1,7):0;}
 function placement(chart,p,unknown){
   var sign=chart&&chart.planets&&chart.planets[p]&&chart.planets[p].sign;
   var i=sign?SIGNS.indexOf(sign.en):-1;if(i<0)return null;
   var x=P[p],act=x.actions[i];
   return {index:i,sign:SIGNS[i],jaSign:JA[i],en:'My '+p+(unknown?' may be in ':' is in ')+SIGNS[i]+'.',ja:'私の'+x.ja+'は'+JA[i]+(unknown?'かもしれません（正午の参考配置）。':'にあります。'),reflection:x.frame+act[0]+'.',reflectionJa:x.jframe+act[1]+x.jend};
 }
 function homeHtml(state,now){
   var n=available(now), i=next(state,now), total=count(state), current=jst(now), active=current>=START&&current<=END;
   var text=total===10?'10天体の英文ストーリーを見る':n===0?'12月13日からスタート':n>0&&DAYS.slice(0,n).every(function(d,j){return doneDay(state,j);})&&n<8?'本日の課題は修了！ 次回を予習・復習':'DAY '+(i+1)+' · '+DAYS[i].title;
   return '<section class="card sr-challenge-hero"><p class="card-label">✦ '+(active?'SPECIAL EVENT · 12/13–20':'SPECIAL COURSE')+'</p>'+
     '<h2>MY STARS, MY STORY</h2><p>七曜の七惑星と、最後の3天体。8日間で自分のネイタルチャートを英語で語ろう。</p>'+
     '<div class="sr-challenge-progress"><span>'+total+' / 10 天体</span><span>'+esc(text)+'</span></div>'+
     '<div class="progress-line"><div style="width:'+total*10+'%"></div></div>'+
     '<button type="button" class="btn sr-next-start" id="home-challenge">'+(total===10?'完成したMY STORYへ':total?'チャレンジを続ける':'無料チャレンジを始める')+'</button></section>';
 }
 function render(el,ctx){
   var state=ctx.state, n=available(), selected=Math.max(0,Math.min(7,ctx.day)), day=DAYS[selected], chart=ctx.chart, unknown=ctx.unknown, total=count(state);
   var html='<h2 class="view-title">MY STARS, MY STORY</h2><p class="small">2026.12.13（日）〜12.20（日）・日本時間。終了後も無料で受講できます。</p>'+
    '<p class="lead">七曜に対応する七惑星と、トランスサタニアン3天体を学び、自分の10天体の星座配置を英語で説明する特別コースです。</p>'+
    '<div class="sr-challenge-progress"><b>'+total+' / 10 天体</b><span>'+DAYS.filter(function(d,i){return doneDay(state,i);}).length+' / 8 日分修了</span></div><div class="progress-line"><div style="width:'+total*10+'%"></div></div>'+
    '<div class="sr-challenge-days" role="group" aria-label="チャレンジの日程">'+DAYS.map(function(d,i){return '<button type="button" data-ch-day="'+i+'" class="'+(i===selected?'active ':'')+(doneDay(state,i)?'done':'')+'"'+(i>=n?' disabled':'')+' aria-pressed="'+(i===selected)+'"><span>'+d.symbol+'</span><small>'+d.date+'</small><small>'+esc(d.title)+'</small><small>'+(doneDay(state,i)?'✓ 修了':i>=n?'公開前':'DAY '+(i+1))+'</small></button>';}).join('')+'</div>';
   if(!chart)html+='<div class="notice">自分の星で学ぶには本人の出生情報が必要です。登録前も惑星の説明は読めます。<div class="btn-row"><button type="button" class="btn" id="ch-setup">出生情報を入力する</button></div></div>';
   else if(unknown)html+='<div class="notice">出生時刻不明：現地正午の参考配置を使います。星座の境界では異なる可能性があるため、英文も may be in とします。</div>';
   if(selected>=n)html+='<div class="card"><h3>公開をお待ちください</h3><p>各課題は日本時間の当日0時から利用できます。</p></div>';
   else{
     html+='<div class="card sr-challenge-day-head"><p class="card-label">DAY '+(selected+1)+' · '+day.en+'</p><h2>'+day.symbol+' '+esc(day.title)+'</h2>'+
       '<p>'+(selected===7?'最終日：天王星・海王星・冥王星をまとめて学びます。外惑星の星座は世代で共有される傾向が強く、個人の性格を決めるものではありません。':'今日の天体を知り、配置を読み、2問の理解度チェックに挑戦しましょう。')+'</p></div>';
     day.ps.forEach(function(p){
       var x=P[p], line=placement(chart,p,unknown), done=state.done[p], voice=ctx.voice;
       html+='<section class="card sr-challenge-planet" data-ch-planet="'+p+'"><p class="card-label">'+x.symbol+' '+p.toUpperCase()+' · '+x.theme+(done?' · ✓ 修了':'')+'</p>'+
        '<h3>'+x.ja+' — '+x.meaning+'</h3><p lang="en" class="sr-ch-en">'+esc(x.definition)+voice(x.definition)+'</p><p class="small">'+x.defja+'</p><p class="small">'+x.word+'</p>';
       if(line){
        html+='<div class="sr-ch-sentence"><p class="card-label">YOUR PLACEMENT</p><p lang="en" class="sr-ch-en">'+esc(line.en)+voice(line.en)+'</p><p>'+esc(line.ja)+'</p><p class="small">'+line.sign+' — '+line.jaSign+'</p>'+
          '<p class="card-label">YOUR REFLECTION — 自己紹介の例</p><p lang="en" class="sr-ch-en">'+esc(line.reflection)+voice(line.reflection)+'</p><p>'+esc(line.reflectionJa)+'</p><p class="small">占星術に着想を得た表現例です。自分に合うと感じる場合だけ最終カードに含めましょう。</p></div>';
        if(done)html+='<label class="sr-ch-check"><input type="checkbox" data-ch-include="'+p+'"'+(done.include?' checked':'')+'> この自己紹介例を最終カードに含める</label><p class="small">✓ 修了済み。何度でも読み直せます。</p>';
        else{
         var meanings=[x.meaning,P[PLANETS[(PLANETS.indexOf(p)+3)%10]].meaning,P[PLANETS[(PLANETS.indexOf(p)+6)%10]].meaning], signs=[line.index,(line.index+5)%12,(line.index+8)%12], shift=(line.index+PLANETS.indexOf(p))%3;
         meanings=meanings.slice(shift).concat(meanings.slice(0,shift));signs=signs.slice(shift).concat(signs.slice(0,shift));
         html+='<div class="sr-ch-quiz"><p><b>Q1.</b> '+p+' が占星術で象徴するものは？</p><div class="options">'+meanings.map(function(m){return '<button type="button" class="option" data-ch-q="meaning" data-correct="'+(m===x.meaning?'1':'0')+'">'+esc(m)+'</button>';}).join('')+'</div><p><b>Q2.</b> '+(unknown?'正午の参考配置で':'あなたの出生図で')+'、'+x.ja+'は何座？（英語で選択）</p><div class="options">'+signs.map(function(s){return '<button type="button" class="option" data-ch-q="sign" data-correct="'+(s===line.index?'1':'0')+'">'+SIGNS[s]+'</button>';}).join('')+'</div>'+
          '<p class="small" data-ch-feedback role="status">2問に正解すると修了できます。</p><label class="sr-ch-check"><input type="checkbox" data-ch-choice> この自己紹介例が自分に合うので、最終カードに含める</label><button type="button" class="btn" data-ch-finish="'+p+'" disabled>この天体を修了する</button></div>';
        }
       }
       html+='</section>';
     });
     if(doneDay(state,selected)){
       html+='<div class="card sr-challenge-day-head"><p class="card-label">DAY '+(selected+1)+' COMPLETE!</p><h3>おめでとうございます！</h3>'+
       (selected<7?'<p>次回：'+DAYS[selected+1].date+' '+DAYS[selected+1].title+'</p><button class="btn" type="button" id="ch-next"'+(selected+1>=n?' disabled':'')+'>'+(selected+1>=n?'次の公開日をお楽しみに':'次の課題へ')+'</button>':'<p>10天体すべての修了を目指しましょう。</p>')+'</div>';
     }
   }
   if(total===10&&chart){
     var lines=PLANETS.map(function(p){var l=placement(chart,p,unknown);return l?l.en+(state.done[p].include?' '+l.reflection:''):'';}).filter(Boolean);
     if(lines.length===10){
       var story=lines.join('\n')+'\nThese are my stars. My future is mine to create.';
       html+='<section class="card sr-ch-story" id="ch-story"><p class="card-label">✦ CHALLENGE COMPLETE · 10 / 10</p><h2>MY STARS, MY STORY</h2><p>あなたの10天体の英文自己紹介が完成しました！</p>'+
        '<div lang="en" class="sr-ch-story-text">'+lines.map(function(l){return '<p>'+esc(l)+'</p>';}).join('')+'<p>These are my stars. My future is mine to create.</p></div>'+
        (unknown?'<p class="small">出生時刻不明のため正午の参考配置です。</p>':'')+
        '<div class="sr-actions">'+ctx.voice(story)+ctx.share({kind:'story',title:'MY STARS, MY STORY'+(unknown?' · Birth time unknown':''),en:story},'修了カードを作成・シェア')+'</div><p class="small">カードに氏名・出生日時・出生地は含めません。シェアは任意です。</p></section>';
     }
   }
   html+='<button type="button" class="btn ghost" id="ch-home">HOMEへ</button>';
   el.innerHTML=html;
   function bind(id,fn){var b=el.querySelector('#'+id);if(b)b.addEventListener('click',fn);}
   bind('ch-home',ctx.home);bind('ch-setup',ctx.setup);
   bind('ch-next',function(){ctx.select(selected+1);});
   el.querySelectorAll('[data-ch-day]').forEach(function(b){b.addEventListener('click',function(){var d=Number(b.getAttribute('data-ch-day'));if(d<available())ctx.select(d);});});
   el.querySelectorAll('[data-ch-planet]').forEach(function(card){
     var result={meaning:false,sign:false}, btn=card.querySelector('[data-ch-finish]'), fb=card.querySelector('[data-ch-feedback]');
     card.querySelectorAll('[data-ch-q]').forEach(function(b){b.addEventListener('click',function(){
       var q=b.getAttribute('data-ch-q'), correct=b.getAttribute('data-correct')==='1';result[q]=correct;
       card.querySelectorAll('[data-ch-q="'+q+'"]').forEach(function(x){x.classList.remove('selected');x.setAttribute('aria-pressed','false');});
       b.classList.add('selected');b.setAttribute('aria-pressed','true');
       btn.disabled=!(result.meaning&&result.sign);
       fb.textContent=btn.disabled?(correct?'正解！ もう一問も確認しましょう。':'もう一度、上の英文と解説を読んでみましょう。'):'2問正解！ 修了ボタンを押してください。';
     });});
     if(btn)btn.addEventListener('click',function(){
       if(!result.meaning||!result.sign)return;
       ctx.finish(btn.getAttribute('data-ch-finish'),card.querySelector('[data-ch-choice]').checked);
     });
     var check=card.querySelector('[data-ch-include]');if(check)check.addEventListener('change',function(){ctx.include(check.getAttribute('data-ch-include'),check.checked);});
   });
 }
 window.StarChallenge={DAYS:DAYS,PLANETS:PLANETS,P:P,normalize:normalize,validate:validate,available:available,next:next,count:count,doneDay:doneDay,dayFor:dayFor,jst:jst,placement:placement,homeHtml:homeHtml,render:render};
})();