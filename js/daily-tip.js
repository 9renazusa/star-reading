/* STAR READING — shared daily prompt, using the tropical Moon at noon JST. */
(function (root) {
  'use strict';
  var DAY = 86400000;
  var JST = 9 * 3600000;
  // Ordered exactly like StarChart.SIGNS_JA. Two original prompts per sign.
  var PROMPTS = [
    ['先延ばしにしていたことを一つ。終わらせるより、まず最初の一手を。','やってみたいことに5分だけ使ってみよう。続けるかは、そのあと決めればいい。'],
    ['いつも急いで済ませることを一つ、今日はゆっくり味わってみよう。','手触りや香りの好きなものを、一つ手元に置いてみよう。'],
    ['気になった言葉を一つ拾って、自分の言葉で言い換えてみよう。','いつもと違う人に、最近おもしろかったことを一つ話してみよう。'],
    ['気を張らずにいられる場所で、5分だけ自分のために休もう。','気にかけている人がいたら、返事を求めず、短いひとことを送ってみよう。'],
    ['自分が好きなものを一つ、どこが好きなのかまで言葉にしてみよう。','誰に見せるかは後で決めて、作りたいものの最初の一行を書いてみよう。'],
    ['やることを増やすより、一つ減らそう。明日に回せるものを選んでみて。','よく使う場所を一か所だけ整えよう。机の端ひとつで十分。'],
    ['相手に合わせる前に、自分はどうしたいかを一言にしてみよう。','決めかねていることがあれば、どちらを選ぶと気持ちよく続けられそうか考えてみよう。'],
    ['気になっていることを一つ選び、なぜ引っかかるのか紙に書いてみよう。','その場で答えを出すより、まだ言葉になっていない気持ちに名前をつけてみよう。'],
    ['気になるテーマを一つ、普段なら開かない本や記事からのぞいてみよう。','いつもと違う道を少しだけ歩いて、新しく見つけたものを一つ覚えておこう。'],
    ['大きな目標を一つ、今日終えられる小さな作業に切り分けてみよう。','今日のうちに片づけられることを一つだけ選んで、終わったら区切りをつけよう。'],
    ['いつものやり方に、試しに一つだけ違う手順を混ぜてみよう。','当たり前だと思っていた決まりを一つ見直そう。残すか変えるかは、自分で選んでいい。'],
    ['何かを決める前に、少し静かな時間をとろう。浮かんだ言葉は一つだけメモに。','音楽を一曲、何もせずに聴いてみよう。今の気分に気づくだけでも十分。']
  ];

  function dayNumber(now) {
    return Math.floor((now.getTime() + JST) / DAY);
  }

  function get(now) {
    var day = dayNumber(now);
    var date = new Date(day * DAY);
    var noon = new Date(day * DAY + 12 * 3600000 - JST);
    var sign = root.StarChart.signOf(root.Astronomy.EclipticGeoMoon(noon).lon);
    return {
      date: date.toISOString().slice(0, 10),
      label: (date.getUTCMonth() + 1) + '月' + date.getUTCDate() + '日',
      moon: sign.ja,
      text: PROMPTS[sign.index][(day % 2 + 2) % 2]
    };
  }

  function nextDayDelay(now) {
    return (dayNumber(now) + 1) * DAY - JST - now.getTime();
  }

  root.StarDailyTip = {get: get, nextDayDelay: nextDayDelay};
})(window);
