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
