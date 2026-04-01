# Focus Guard — リポジトリ構造定義書

最終更新: 2026-04-01

---

## 1. 全体構成

```
chrome-extension-boilerplate-react-vite/   # ルート（Turborepo モノレポ）
├── chrome-extension/                       # コア: manifest・background・Vite プラグイン
├── pages/                                  # 各UIページ（独立ワークスペース）
├── packages/                               # 共有パッケージ
├── tests/e2e/                              # E2E テスト
├── bash-scripts/                           # ユーティリティスクリプト
├── PRD.md                                  # プロダクト要求仕様書
├── functional-design.md                    # 機能設計書
├── repository-structure.md                 # 本ファイル
├── CLAUDE.md                               # Claude Code ガイダンス
├── turbo.json                              # Turborepo 設定
├── pnpm-workspace.yaml                     # pnpm ワークスペース定義
├── package.json                            # ルートパッケージ
└── tsconfig.json                           # ルート TypeScript 設定
```

---

## 2. `chrome-extension/`

拡張機能のコア。manifest 生成・background スクリプト・Vite プラグインを管理する。

```
chrome-extension/
├── manifest.ts                             # TypeScript で書かれた manifest 定義（ビルド時に manifest.json へ変換）
├── vite.config.mts                         # background スクリプト専用 Vite 設定
├── package.json
├── tsconfig.json
├── public/
│   ├── icon-128.png
│   ├── icon-34.png
│   └── content.css                         # コンテントスクリプト用グローバル CSS
├── src/
│   └── background/
│       └── index.ts                        # ★ バックグラウンド service worker（URL監視・ブロック判定）
└── utils/
    └── plugins/                            # カスタム Vite プラグイン
```

### Focus Guard での変更対象

| ファイル | 変更内容 |
|---|---|
| `manifest.ts` | `tabs` パーミッション確認、不要な content_scripts エントリ削除 |
| `src/background/index.ts` | URL監視・ブロック判定・タブクローズ処理を全面実装 |

---

## 3. `pages/`

各 UI ページが独立した pnpm ワークスペース。すべて `@extension/vite-config` の `withPageConfig()` を使用する。

```
pages/
├── popup/                                  # ★ ブラウザツールバーのポップアップ
│   ├── src/
│   │   ├── index.tsx                       # エントリポイント
│   │   ├── index.css
│   │   ├── Popup.tsx                       # ★ 全体ON/OFFトグルを実装
│   │   └── Popup.css
│   ├── index.html
│   ├── vite.config.mts
│   ├── tailwind.config.ts
│   └── package.json
│
├── options/                                # ★ 詳細設定ページ
│   ├── src/
│   │   ├── index.tsx                       # エントリポイント
│   │   ├── index.css
│   │   ├── Options.tsx                     # ★ サイトリスト・スケジュール・ダイアログ設定UIを実装
│   │   └── Options.css
│   ├── index.html
│   ├── vite.config.mts
│   ├── tailwind.config.ts
│   └── package.json
│
├── content-ui/                             # ★ コンテントスクリプト（React UI）
│   ├── src/
│   │   └── matches/
│   │       └── all/                        # ★ 全URLに適用
│   │           ├── index.tsx               # Shadow DOM マウントエントリポイント
│   │           ├── index.css
│   │           └── App.tsx                 # ★ 警告ダイアログコンポーネントを実装
│   ├── build.mts
│   ├── tailwind.config.ts
│   └── package.json
│
├── content/                                # コンテントスクリプト（非React・IIFE）
│   ├── src/matches/
│   ├── build.mts
│   └── package.json
│
├── content-runtime/                        # 実行時インジェクション用コンテントスクリプト
│   ├── src/
│   ├── build.mts
│   └── package.json
│
├── new-tab/                                # 新規タブページ（Focus Guard では未使用）
├── side-panel/                             # サイドパネル（Focus Guard では未使用）
├── devtools/                               # DevTools ページ（Focus Guard では未使用）
└── devtools-panel/                         # DevTools パネル（Focus Guard では未使用）
```

---

## 4. `packages/`

ワークスペース間で共有される内部パッケージ。すべて `@extension/*` エイリアスでインポートする。

```
packages/
├── storage/                                # ★ chrome.storage の型付きラッパー
│   ├── lib/
│   │   ├── base/
│   │   │   ├── base.ts                     # createStorage() 実装
│   │   │   ├── enums.ts                    # StorageEnum（Local / Session / Sync）
│   │   │   ├── types.ts                    # ストレージ型定義
│   │   │   └── index.ts
│   │   ├── impl/
│   │   │   ├── example-theme-storage.ts    # サンプル（参照用）
│   │   │   ├── blockSettingsStorage.ts     # ★ 新規追加: 全体設定ストレージ
│   │   │   ├── siteListStorage.ts          # ★ 新規追加: サイトリストストレージ
│   │   │   ├── scheduleSettingsStorage.ts  # ★ 新規追加: スケジュールストレージ
│   │   │   └── index.ts                    # ★ 上記3つを追加export
│   │   ├── index.ts
│   │   └── types.ts
│   ├── index.mts
│   └── package.json
│
├── i18n/                                   # ★ 型安全な国際化
│   ├── lib/
│   │   ├── i18n.ts                         # t() 関数実装
│   │   └── types.ts
│   ├── locales/
│   │   ├── en/
│   │   │   └── messages.json              # ★ 警告ダイアログ文言を追加
│   │   └── ko/
│   │       └── messages.json              # ★ 警告ダイアログ文言を追加
│   ├── index.mts
│   └── package.json
│
├── ui/                                     # 共有UIコンポーネント（ToggleButton等）
│   ├── lib/
│   ├── global.css
│   ├── index.ts
│   └── package.json
│
├── shared/                                 # 共有型・定数（ManifestType等）
│   ├── lib/
│   ├── const.ts
│   ├── index.mts
│   └── package.json
│
├── vite-config/                            # 共有 Vite 設定（withPageConfig()）
│   ├── lib/
│   ├── index.mts
│   └── package.json
│
├── env/                                    # 環境変数定義（CEB_プレフィックス）
│   ├── lib/
│   ├── index.mts
│   └── package.json
│
├── hmr/                                    # カスタム HMR プラグイン
│   ├── lib/
│   ├── index.mts
│   └── package.json
│
├── tailwindcss-config/                     # 共有 Tailwind CSS 設定
│   ├── tailwind.config.ts
│   └── package.json
│
├── tsconfig/                               # 共有 TypeScript 設定
│   ├── base.json
│   ├── app.json
│   ├── module.json
│   └── package.json
│
├── dev-utils/                              # 開発ユーティリティ
├── module-manager/                         # 拡張機能モジュール有効/無効ツール
└── zipper/                                 # ビルド成果物を.zipに圧縮
```

---

## 5. `tests/e2e/`

パッケージ済み拡張機能に対する WebdriverIO テスト。`pnpm zip` 実行後に使用可能。

```
tests/e2e/
├── specs/                                  # テストスペックファイル
├── helpers/                               # テストヘルパー
├── utils/                                 # ユーティリティ
├── config/                                # WebdriverIO 設定
├── package.json
└── tsconfig.json
```

---

## 6. Focus Guard 実装ファイル一覧（★マーク）

Phase順に整理した実装対象ファイル。

### Phase 1: ブロック検知 + ダイアログ表示

| ファイル | 役割 |
|---|---|
| `chrome-extension/src/background/index.ts` | URL監視・ブロック判定・タブクローズ |
| `pages/content-ui/src/matches/all/App.tsx` | 警告ダイアログUI |
| `packages/storage/lib/impl/blockSettingsStorage.ts` | 新規: 全体設定ストレージ |
| `packages/storage/lib/impl/siteListStorage.ts` | 新規: サイトリストストレージ |
| `packages/storage/lib/impl/index.ts` | 上記ストレージをexport追加 |
| `packages/i18n/locales/en/messages.json` | 警告文言追加 |
| `packages/i18n/locales/ko/messages.json` | 警告文言追加 |

### Phase 2: ON/OFF 制御

| ファイル | 役割 |
|---|---|
| `pages/popup/src/Popup.tsx` | 全体ON/OFFトグル |

### Phase 3: サイトリスト管理

| ファイル | 役割 |
|---|---|
| `pages/options/src/Options.tsx` | サイトリスト・ダイアログ設定UI |

### Phase 4: スケジュール機能

| ファイル | 役割 |
|---|---|
| `packages/storage/lib/impl/scheduleSettingsStorage.ts` | 新規: スケジュールストレージ |
| `pages/options/src/Options.tsx` | スケジュール設定UI追加 |
| `chrome-extension/src/background/index.ts` | スケジュール判定ロジック追加 |

---

## 7. インポートエイリアス対応表

| エイリアス | 実体 |
|---|---|
| `@extension/storage` | `packages/storage` |
| `@extension/i18n` | `packages/i18n` |
| `@extension/ui` | `packages/ui` |
| `@extension/shared` | `packages/shared` |
| `@extension/vite-config` | `packages/vite-config` |
| `@extension/env` | `packages/env` |
| `@extension/hmr` | `packages/hmr` |
