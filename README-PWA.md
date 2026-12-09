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
