# STAR READING PWA

- iPhone: Safari → 共有 → ホーム画面に追加 → Webアプリとして開く。
- Android: Chrome → アプリをインストール（またはホーム画面に追加）。
- 初回オンライン起動で教材・計算エンジンを保存します。Service Worker が有効になってから再読み込みし、機内モードで確認してください。
- 出生データと学習履歴は従来どおり localStorage。端末やブラウザをまたぐ同期はありません。iOSのホーム画面版とSafariのデータは別になる場合があります。
- キャッシュ対象のファイルを更新したら、同じコミットで sw.js の VERSION を変更してください。新規ファイルは FILES に追記。
- 新バージョンは既存画面をすべて閉じると有効になります。
- Chrome DevTools → Application → Manifest / Service Workers / Cache Storage で確認。
- キャッシュ名は STAR READING のスコープを含み、他アプリのキャッシュは削除しません。
- プッシュ通知・認証・課金はこのリリースに含まれません。

## v1.1
- 学習画面・鑑定画面に音声ボタン。ヘッダーで通常／低速を切り替え、停止可能。
- CHART と本人の PROFILE、TODAY、HOME とレッスン完了画面から PNG シェア。プレビューで確認してから共有、保存、投稿文コピー。画像添付が非対応の場合は保存してSNSで添付。
- 既存の localStorage キーと保存形式は変更していません。
- 端末の音声・共有対応に依存するため、iPhone PWA と Android / PC で実機確認してください。

## v1.4 (includes v1.2 and v1.3)
- HOME: daily missions, local-calendar streak and recent 7 days. No fabricated historical activity.
- PRACTICE: completed lessons only; vocabulary and listening, up to five questions, prioritizes mistakes; no repeated XP or vocabulary credit.
- DATA: versioned JSON export/import, validation and preview, explicit replace confirmation, one local pre-restore recovery copy. Keep backups private; no cloud sync.
- Existing storage key is unchanged. Learning history is an optional field in the same saved state.

## v1.4.1
- 起動・復帰・オンライン復帰・利用中5分間隔でService Workerの更新を確認。フッターから手動確認も可能。
- 全ファイルの事前キャッシュが完了して待機状態になった新版のみ通知。HOMEで明示的に更新を実行（未完了の復習・共有画面を除く）。
- 他の同一スコープのウィンドウが開いている場合は更新を中止し、閉じるよう案内。初回のService Worker有効化では自動再読み込みしない。
- localStorageの変更・削除は行わない。v1.4以前から最初のv1.4.1への移行だけは従来の完全終了・再起動が必要な場合があります。
- 新しいリリースでは sw.js の VERSION と index.html の表示バージョンを必ず変更すること。

## v1.5 — Celestial UI
- 仕様書: [DESIGN-v1.5.md](DESIGN-v1.5.md)
- ネイビー×ゴールドの全画面テーマ、実データのMY STARS、アイコン付き下部ナビ、シェアカード配色更新。
- 保存キー・教材・計算エンジン・学習処理・更新プロトコルは維持。新CSSはオフラインキャッシュ対象。

## v1.6 — Learning first
- HOMEの先頭に次の未修了レッスンと開始ボタン。出生登録は任意、登録から直接学習にも進める。
- LESSON専用一覧、HOME / LESSON / TODAY / PRACTICE / MORE の5メニュー。既存機能はMOREから利用できる。
- 修了後の次レッスン、演習開始ボタンの上部配置、途中離脱確認。教材未取得時は後続ユニットを誤って解放しない。
- 保存キー、XP・修了処理、占星術計算、教材、更新プロトコルは維持。

## v1.7 — Analytics (opt-in)
- [ANALYTICS.md](ANALYTICS.md) にGA4の運用設定とイベント定義を記載。
- 同意者のみGoogleタグを読み込み、固定カテゴリと教材番号を計測。出生・鑑定・保存データは送信しない。拒否・設定変更・プライバシーポリシー更新。
- 既存の学習データ、計算、採点、PWA更新を維持。計測失敗で学習を妨げない。

## v1.8 — Support & feedback
- MOREとフッターにnote創設サポーター記事と意見窓口（既存mond）を追加。応援は任意で、学習機能に差は設けない。
- 同意時のみ support_click / feedback_click を計測。リンク位置のみ送信し、購入・投稿・相談内容は計測しない。
- 保存データ、学習・鑑定機能、更新処理は変更なし。

## v1.9 — MY STARS, MY STORY
- 2026年12月13日〜20日（日本時間）の8日間。七曜順：太陽、月、火星、水星、木星、金星、土星、最終日は天王星・海王星・冥王星。各日0時公開、過去課題・終了後の学習可。
- 本人の出生図から10天体の星座英文を生成。120種類の自己紹介例、日英解説、音声、2問の確認クイズ、修了記録、10天体カード。出生時刻不明は正午参考配置と明示し may be in を用いる。外惑星は世代的なテーマとして扱う。
- 自己紹介例は本人が選択した場合のみカードに含める。固定教材であり、占星術的な解釈は性格を断定しない。通常レッスン・XP・1500語集計は変更なし。連続学習日は記録するが通常レッスン修了と混同しない。バックアップ互換性を維持し、旧バックアップにはチャレンジ記録がないため復元時は初期化。
- 実施日以降も常設。専用モードの進捗は端末内保存。GA4同意者のイベントのみ集計。

## v1.9.1 — 今日の占星術的ワンポイントアドバイス
- HOMEの先頭に全員共通の短い提案を表示。出生情報不要。日本時間の日付で切り替え、その日の正午の月のサインを既存の天体計算で取得する。
- 同じ日には同じ文。サインごとに2文あり、日付の偶奇で選ぶ。既存の個人向け TODAY'S LINE とは別機能。
- 新規API、分析イベント、保存データの変更はなし。キャッシュ済みならオフラインでも日替わり表示。

## v1.10 — 約1分のお試しレッスン
- 新規端末向けの5ステップ（導入・学習目的・太陽星座・クイズ・おすすめコース）。いつでもスキップし、MOREから再体験可能。
- 任意の星座選択、例題、または日本時間の生年月日から太陽星座を確認。境界日は候補を示し断定しない。出生情報や星座選択は体験専用で保存しない。別キーに初回体験の完了/スキップ・学習目的のみ保存する。既存の学習履歴とバックアップ形式は変更しない。
- ミニレッスンは正式な学習記録（単語、XP、連続学習、チャレンジ修了）に加算しない。既存アプリの各コースへ案内する。
- HOMEの今日の占星術的ワンポイントアドバイスは先頭のまま。GA4任意計測のみ追加し、プライバシーポリシーを更新。オフラインキャッシュに新規JS/CSSを追加。
