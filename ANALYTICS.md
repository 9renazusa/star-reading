# STAR READING v1.8 — GA4運用ガイド

測定ID: G-VZVR4TT4LT（公開用のIDであり秘密鍵ではない）。

## 管理画面側の確認（運営者）
- 管理 → データ ストリーム → STAR READING → 拡張計測機能をOFF。独自イベントとの重複と不要な情報収集を防ぐ。
- Googleシグナル、広告向けデータ収集、ユーザー提供データ収集をOFF。Google Ads等の広告連携をしない。
- データ保持は必要最小限（探索用は必要に応じ2か月または14か月を選択）。
- Google Analyticsのリアルタイムレポートで、許可後の page_view / sr_screen_view / lesson_start 等を確認。拒否時は新規ブラウザでGoogleタグ・計測リクエストがないことをブラウザのNetworkで確認。

## 独自イベント
| event | parameters | trigger |
| --- | --- | --- |
| page_view | sanitized page_location/referrer/title | 許可後の起動（ページ読み込み） |
| sr_screen_view | sr_screen | 表示画面の変更 |
| lesson_start | sr_unit, sr_lesson | レッスン導入を開いた |
| exercise_start | sr_unit, sr_lesson | 演習開始 |
| lesson_complete | sr_unit, sr_lesson | 修了処理 |
| practice_start / practice_complete | sr_mode | 復習・リスニング開始／修了 |
| today_complete | none | その日の初回正解 |
| share_open | sr_share_kind | プレビュー生成 |
| share_action | sr_share_kind, sr_share_action | 共有・保存・コピー・X操作（成功・投稿完了ではない） |
| mond_click | none | mond鑑定リンクのクリック（購入ではない） |
| support_click | sr_link_position | note応援記事リンクのクリック（購入ではない） |
| feedback_click | sr_link_position | ご意見窓口リンクのクリック（送信完了ではない） |

管理 → カスタム定義 → カスタムディメンションを作成（範囲: イベント）。イベントパラメータ名は sr_screen, sr_unit, sr_lesson, sr_mode, sr_share_kind, sr_share_action, sr_link_position。必要なものだけ登録。レッスン開始→演習開始→修了のファネルは探索でユーザー数・イベント数を区別する。v1.8よりnote応援記事への遷移を support_click で計測。sr_link_position は more / footer のみ。購入件数・金額はnoteの売上管理で確認し、GA4のクリックを購入と混同しない。feedback_click は窓口への遷移であり、実際の意見送信ではない。

流入リンク例:
- https://9renazusa.github.io/star-reading/?utm_source=x&utm_medium=social&utm_campaign=launch
- https://9renazusa.github.io/star-reading/?utm_source=note&utm_medium=referral&utm_campaign=launch

任意のURLパラメータ・参照元パスは独自計測に渡さない。Googleタグの標準収集、同意、広告設定は上記の管理側設定も必要。計測は本番URLのみ、同意前の通信なし、拒否時もアプリ機能は利用可。端末間で同意は同期しない。学習データのキーやバックアップに同意情報を混ぜない。過去のアクセスは遡及不可。オフライン時の独自イベントは蓄積しない。ブロッカー、同意率、Cookie制限により実人数とは一致しない。

## v1.9 チャレンジ
- `sr_screen_view` の `sr_screen=challenge`、`challenge_open`（HOME入口の操作）、`challenge_planet_complete`、`challenge_day_complete`（その日程の全惑星を初修了）、`challenge_complete`（10天体初修了）。日程イベントの `sr_challenge_day` は 1–8 の固定値。出生配置や自己紹介例、回答、保存データを送信しない。`share_open` / `share_action` に `sr_share_kind=story` を追加。通常レッスンの集計から分離。

## v1.10 初回オンボーディング
- 初回だけ表示（既存の学習データがある端末は自動表示しない）。「その他」からの再体験とは区別する。
- 計測イベント: `onboarding_start`、`onboarding_step_view`、`onboarding_complete`（ミニ問題正解・結果画面到達）、`onboarding_skip`、`onboarding_route`（遷移操作）。
- イベント範囲のカスタムディメンション: `sr_onboarding_mode` (first/replay)、`sr_onboarding_step` (1–5)、`sr_onboarding_route` (home/lesson/challenge/profile/curriculum、遷移イベントのみ)。画面閲覧は `sr_screen=onboarding`。
- ファネル探索: first のみに絞り、ステップ1→2→3→4→5を比較。完了後の本編 `lesson_start` や `challenge_open`・`lesson_complete` も確認する。ステップの戻る操作は再表示として記録するので、イベント数ではなくユーザー数を用いる。
- 同意後のみ送信。同意・タグ読み込みが途中の場合はその時点の画面から計測する。未同意の過去イベントをさかのぼって計測しない。学習目的、選択星座、生年月日、英文、クイズ選択肢の回答は送信しない。
- UTM許可リストに `english_learning`、`astrology_knowledge`、`self_discovery`、`star_challenge` を追加。例: https://9renazusa.github.io/star-reading/?utm_source=threads&utm_medium=social&utm_campaign=english_learning
- GA4管理画面でカスタムディメンションを登録し、公開後リアルタイム／DebugViewで受信を確かめる（本番URLにのみ計測あり）。
