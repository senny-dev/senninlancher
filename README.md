# Workspace OS (React + TypeScript)

## 起動

    npm install
    npm run dev       # 開発サーバー
    npm run build     # 型チェック + 本番ビルド

## 構成

    src/
      App.tsx                  プロバイダーとルート
      types.ts                 共通の型
      data/catalog.ts          アプリ定義・テーマ・ウィジェット定義
      lib/                     整形・クリップボード・フック・ビュー遷移
      state/
        AppStateContext.tsx    永続化されたアプリ状態（reducer）
        UiContext.tsx          シート・全画面アプリ・トースト・戻るボタン制御
        useAppActions.ts       インストール／削除の操作
      components/              共通UI（Icon, Button, SheetHost, Toaster）
      home/                    ホーム画面・アプリグリッド・ウィジェット
      sheets/                  テーマ・追加・アプリ操作・カレンダー等のシート
      app/AppPage.tsx          全画面アプリの表示（円形クリップで展開）
      apps/                    各ミニアプリ（1アプリ1ファイル中心）
      styles/                  トークン・基本スタイル・コンポーネントCSS

## 仕様メモ

- ウィジェットは既定で非表示。ホーム右上の「ウィジェット」ボタン、または編集モードから追加します。
- 旧版（workspace_os_m3_v3）のlocalStorageデータは初回起動時に読み込みます。
- ホームの何もない場所を長押し（または右クリック）で編集モードに入ります。
- 画面ロックは、上にスワイプしてからPIN入力画面が表示されます。
- 設定は「外観・アニメーション・背景・画面ロック・ホーム・データ・情報」の項目ごとのページに分かれています。
- 初期設定は Android 風の手順（テーマ → アニメーション → ウィジェット → アプリ → PIN）です。
- カレンダー（予定は端末内に保存）とギャラリー（写真・動画を日付順・アルバム別に表示）を追加しました。
- 画像・動画ビューアは黒背景の全面表示で、操作部分は再生中に自動で隠れます。
- 2.1.0: `src/styles/v2.css` に今回の表示まわりのスタイルをまとめています。
