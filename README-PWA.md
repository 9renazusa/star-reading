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
