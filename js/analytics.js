/* STAR READING v1.7 — opt-in, data-minimized GA4. No birth/profile data. */
(function(){
  'use strict';
  var ID='G-VZVR4TT4LT', KEY='star-reading-analytics-consent-v1', DISABLE='ga-disable-'+ID;
  var APP='https://9renazusa.github.io/star-reading/', allowed=location.origin==='https://9renazusa.github.io' && /^\/star-reading\/(?:index\.html)?$/.test(location.pathname);
  var views=['home','curriculum','lesson','today','practice','more','chart','profile','words','setup','backup','challenge','onboarding'];
  var current='home', choice=null, loading=false, ready=false, configured=false, measured=false;
  var onboardingContext=null;
  window[DISABLE]=true;
  function read(){try{var v=localStorage.getItem(KEY);return v==='yes'||v==='no'?v:null;}catch(e){return null;}}
  function store(v){try{localStorage.setItem(KEY,v);}catch(e){}}
  choice=read();
  function el(id){return document.getElementById(id);}
  function ui(){
    var panel=el('sr-analytics-consent'), toggle=el('sr-analytics-settings'), msg=el('sr-analytics-state');
    if(panel)panel.hidden=!allowed||choice!==null;
    if(toggle)toggle.hidden=!allowed;
    if(msg)msg.textContent=choice==='yes'?'許可中':choice==='no'?'拒否中':'未選択（計測なし）';
  }
  // Never forward arbitrary URL strings, search queries or referrer paths.
  function landing(){
    var sources={x:'x',twitter:'x',note:'note',threads:'threads',google:'google'};
    var p=new URLSearchParams(location.search), source=p.get('utm_source'), medium=p.get('utm_medium');
    var campaigns=['launch','star_reading','founding_supporter','english_learning','astrology_knowledge','self_discovery','star_challenge'];
    var url=new URL(APP);
    if(Object.prototype.hasOwnProperty.call(sources,source)){
      url.searchParams.set('utm_source',sources[source]);
      url.searchParams.set('utm_medium',['social','referral','organic'].includes(medium)?medium:'referral');
      if(campaigns.includes(p.get('utm_campaign')))url.searchParams.set('utm_campaign',p.get('utm_campaign'));
    }
    return url.href;
  }
  function referrer(){
    try{
      var r=new URL(document.referrer);
      if(r.protocol==='https:'&&['x.com','twitter.com','t.co','note.com','www.note.com','threads.net','www.threads.net','threads.com','www.threads.com','www.google.com','www.google.co.jp'].includes(r.hostname))return r.origin+'/';
    }catch(e){}
    return '';
  }
  function call(){window.dataLayer.push(arguments);}
  function canSend(){return allowed&&choice==='yes'&&ready&&configured&&navigator.onLine!==false&&!window[DISABLE];}
  function send(name,params){
    if(!canSend())return;
    try{call('event',name,Object.assign({send_to:ID},params));}catch(e){}
  }
  function firstView(){
    if(measured||!canSend())return;
    measured=true;
    send('page_view',{page_location:landing(),page_referrer:referrer(),page_title:'STAR READING'});
    send('sr_screen_view',{sr_screen:current});
    // On a late opt-in, measure only the step currently on screen. Do not backfill.
    if(current==='onboarding'&&onboardingContext) emitOnboardingStep(onboardingContext);
  }
  function start(){
    if(!allowed||choice!=='yes'||navigator.onLine===false||loading)return;
    window[DISABLE]=false;
    if(ready){
      if(!configured){configure();}
      else {call('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});firstView();}
      return;
    }
    loading=true;
    window.dataLayer=window.dataLayer||[];
    window.gtag=call;
    call('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    var script=document.createElement('script');
    script.async=true;script.referrerPolicy='no-referrer';
    script.src='https://www.googletagmanager.com/gtag/js?id='+ID;
    script.onload=function(){loading=false;ready=true;if(choice==='yes')configure();};
    script.onerror=function(){loading=false;script.remove();};
    document.head.appendChild(script);
  }
  function configure(){
    if(choice!=='yes'||!ready||configured)return;
    window[DISABLE]=false;
    call('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    call('js',new Date());
    var settings={send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_prefix:'srreading',cookie_path:'/star-reading/',cookie_domain:'none',cookie_flags:'SameSite=Lax;Secure',
      cookie_expires:7776000,cookie_update:false,page_location:landing(),page_referrer:referrer(),page_title:'STAR READING'};
    call('set',settings);call('config',ID,settings);
    configured=true;firstView();
  }
  function clearCookies(){
    try{document.cookie.split(';').forEach(function(c){
      var k=c.split('=')[0].trim();
      if(/^_?srreading_(?:ga|gid|gat)(?:_|$)/.test(k)){
        document.cookie=k+'=; Max-Age=0; path=/star-reading/; Secure; SameSite=Lax';
      }
    });}catch(e){}
  }
  function select(v,persist){
    if(!allowed)return;
    if(v!=='yes'&&v!=='no')v=null;
    var changed=choice!==v;
    choice=v;
    if(persist)store(v);
    if(v==='yes')start();
    else{
      window[DISABLE]=true;measured=false;
      if(configured&&changed)call('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      clearCookies();
    }
    ui();
  }
  function view(v){
    if(!views.includes(v))return;
    var changed=v!==current;current=v;
    if(v!=='onboarding')onboardingContext=null;
    if(canSend()&&changed)send('sr_screen_view',{sr_screen:v});
  }
  function lesson(event,unit,order){
    if(!['lesson_start','lesson_complete','exercise_start'].includes(event)||!Number.isInteger(unit)||unit<1||unit>12||!Number.isInteger(order)||order<1||order>3)return;
    send(event,{sr_unit:String(unit),sr_lesson:'U'+unit+'L'+order});
  }
  function practice(event,mode){
    if(!['practice_start','practice_complete'].includes(event)||!['review','listening'].includes(mode))return;
    send(event,{sr_mode:mode});
  }
  function share(event,kind,action){
    if(!['share_open','share_action'].includes(event)||!['stars','today','progress','story'].includes(kind))return;
    var p={sr_share_kind:kind};
    if(event==='share_action'){
      if(!['native','save','copy','x'].includes(action))return;
      p.sr_share_action=action;
    }
    send(event,p);
  }
  function bind(id,fn){var b=el(id);if(b)b.addEventListener('click',fn);}
  bind('sr-analytics-yes',function(){select('yes',true);});
  bind('sr-analytics-no',function(){select('no',true);});
  bind('sr-analytics-settings',function(){var p=el('sr-analytics-consent');if(p){p.hidden=false;p.scrollIntoView({block:'nearest'});var b=el('sr-analytics-yes');if(b)b.focus();}});
  document.addEventListener('click',function(e){
    var t=e.target;
    if(!t||!t.closest)return;
    var a=t.closest('a[data-sr-support]');
    if(a){
      var placement=a.getAttribute('data-sr-support');
      if(['more','footer'].includes(placement))send('support_click',{sr_link_position:placement});
      return;
    }
    a=t.closest('a[data-sr-feedback]');
    if(a){
      var place=a.getAttribute('data-sr-feedback');
      if(['more','footer'].includes(place))send('feedback_click',{sr_link_position:place});
      return;
    }
    if(t.closest('a[data-sr-mond]'))send('mond_click',{});
  });
  window.addEventListener('storage',function(e){if(e.key===KEY||e.key===null)select(read(),false);});
  window.addEventListener('online',function(){if(choice==='yes'){start();firstView();}});
  function challenge(event,day){
    if(event==='challenge_open'||event==='challenge_complete'){send(event,{});return;}
    if(['challenge_planet_complete','challenge_day_complete'].includes(event)&&Number.isInteger(day)&&day>=1&&day<=8)send(event,{sr_challenge_day:String(day)});
  }
  function emitOnboardingStep(p){
    if(p.sr_onboarding_step==='1')send('onboarding_start',p);
    send('onboarding_step_view',p);
  }
  function onboarding(type,mode,step,route){
    if(!['first','replay'].includes(mode)||!Number.isInteger(step)||step<1||step>5)return;
    var p={sr_onboarding_mode:mode,sr_onboarding_step:String(step)};
    if(type==='step'){
      onboardingContext=p;
      emitOnboardingStep(p);
    }else if(type==='complete'&&step===5){send('onboarding_complete',p);}
    else if(type==='skip'&&step<5){send('onboarding_skip',p);}
    else if(type==='route'&&['home','lesson','challenge','profile','curriculum'].includes(route)){
      p.sr_onboarding_route=route;send('onboarding_route',p);
    }
  }
  window.StarAnalytics={onboarding:onboarding,view:view,lesson:lesson,practice:practice,share:share,challenge:challenge,today:function(){send('today_complete',{});}};
  ui();if(choice==='yes')start();else clearCookies();
})();