# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

このファイルは、このリポジトリで作業する Claude Code (claude.ai/code) へのガイダンスを提供します。

## コマンド

```bash
# 開発
pnpm dev               # Chrome（HMR有効）
pnpm dev:firefox       # Firefox（HMR有効）

# 本番ビルド
pnpm build             # Chrome
pnpm build:firefox     # Firefox
pnpm zip               # ビルド + .zip パッケージ化

# コード品質
pnpm lint              # 全ワークスペースで ESLint 実行
pnpm lint:fix          # lint の自動修正
pnpm type-check        # 全ワークスペースで TypeScript チェック
pnpm format            # Prettier フォーマット

# テスト
pnpm e2e               # E2E テスト（zip ビルドが必要）
pnpm e2e:firefox

# メンテナンス
pnpm clean:bundle      # 全 dist/ と turbo キャッシュを削除
pnpm module-manager    # 拡張機能モジュールの有効/無効を切り替える対話ツール
pnpm update-version <X.Y.Z>  # 全パッケージのバージョンを一括更新
```

## アーキテクチャ

**Turborepo** で管理された **pnpm モノレポ**構成で、React + Vite を使って Chrome/Firefox MV3 拡張機能をビルドする。

### ワークスペース構成

- **`chrome-extension/`** — コア: バックグラウンドサービスワーカー、マニフェスト生成、Vite プラグイン
- **`pages/`** — 各サブディレクトリが独立したワークスペース（popup, options, new-tab, side-panel, devtools, devtools-panel, content, content-ui, content-runtime）
- **`packages/`** — 共有コード: vite-config, tsconfig, storage, hmr, i18n, ui, shared, env, dev-utils
- **`tests/e2e/`** — パッケージ済み拡張機能に対する WebdriverIO テスト

### マニフェストは TypeScript

`chrome-extension/manifest.ts` はビルド時に `manifest.json` へコンパイルされる。パーミッションやコンテントスクリプトのパターン、ページ登録を変更する場合は、生成された JSON ではなくこのファイルを編集すること。

### コンテントスクリプト

`pages/content/src/matches/{domain}/` 以下のコンテントスクリプトは、ドメインパターンごとに個別の IIFE バンドルとしてビルドされる。新しいドメインを追加するには、`matches/` 以下にフォルダを作成し、`manifest.ts` を更新する。

### 共有 Vite 設定

すべての UI ページは `@extension/vite-config` の `withPageConfig()` を使用する。ページワークスペースで Vite を手動設定しないこと。バックグラウンドスクリプトは `chrome-extension/vite.config.mts` の独自 Vite 設定を使用する。

### 内部インポート

ワークスペース間のインポートはすべて `@extension/*` エイリアスを使用する（例: `@extension/storage`、`@extension/shared`）。TypeScript のパスマッピングで解決される。

### ビルドフロー

Turborepo はビルド前に `ready` タスク（TypeScript 事前コンパイル）を実行する。ビルドグラフは以下の通り:

```
ready → build（ワークスペースごと、並列実行）→ dist/
```

開発モードでは `--watch` が追加され、`@extension/hmr` のカスタム HMR プラグインが有効になる。HMR はモジュールをホットパッチするのではなく、拡張機能自体をリロードする。

### 環境変数

`CEB_` プレフィックスを使用（例: `CEB_DEV_LOCALE`）。CLI からの上書きは `CLI_CEB_` プレフィックス。ビルド前に `bash-scripts/set-global-env.sh` でセットされ、コード内では `process.env.CEB_*` として参照できる。新しい変数は `packages/env/` で宣言する。

### ストレージ

`chrome.storage` を直接呼び出すのではなく、型付きアクセスができる `@extension/storage` を使用すること。

### i18n

`@extension/i18n` による型安全な翻訳。全ロケールの `locales/*/messages.json` にキーを追加し、`@extension/i18n` から `t` をインポートして使用する。

### Firefox

`pnpm build:firefox` でビルド。マニフェストには AMO 対応のため `browser_specific_settings.gecko.id` が設定される。クロスブラウザ API 互換性のために `webextension-polyfill` を使用する。

### プロダクト要求仕様書
