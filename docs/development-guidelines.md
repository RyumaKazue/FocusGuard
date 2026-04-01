# Focus Guard — 開発ガイドライン

最終更新: 2026-04-01

---

## 1. 開発環境セットアップ

```bash
# 依存関係インストール
pnpm install

# 開発サーバー起動（Chrome）
pnpm dev

# 開発サーバー起動（Firefox）
pnpm dev:firefox
```

起動後、Chrome の拡張機能管理ページ（`chrome://extensions`）で `dist/` フォルダを読み込む。

---

## 2. ビルド・検証コマンド

```bash
pnpm build          # Chrome 向け本番ビルド
pnpm build:firefox  # Firefox 向け本番ビルド
pnpm zip            # ビルド + .zip パッケージ化
pnpm lint           # ESLint（全ワークスペース）
pnpm lint:fix       # ESLint 自動修正
pnpm type-check     # TypeScript 型チェック（全ワークスペース）
pnpm format         # Prettier フォーマット
pnpm e2e            # E2E テスト（zip ビルドが必要）
```

実装後は必ず `pnpm type-check` と `pnpm lint` を通すこと。

---

## 3. ストレージの使い方

`chrome.storage` を直接呼び出さず、必ず `@extension/storage` の `createStorage()` を使う。

### 新しいストレージを追加する手順

**Step 1.** `packages/storage/lib/impl/` に実装ファイルを追加する。

```typescript
// packages/storage/lib/impl/blockSettingsStorage.ts
import { createStorage, StorageEnum } from '../base/index.js';

type BlockSettings = {
  enabled: boolean;
  showWarningDialog: boolean;
};

const storage = createStorage<BlockSettings>(
  'focus-guard-block-settings',
  { enabled: true, showWarningDialog: true },
  { storageEnum: StorageEnum.Local, liveUpdate: true },
);

export const blockSettingsStorage = storage;
```

**Step 2.** `packages/storage/lib/impl/index.ts` に export を追加する。

```typescript
export * from './example-theme-storage.js';
export * from './blockSettingsStorage.js'; // 追加
```

**Step 3.** 使用側でインポートする。

```typescript
import { blockSettingsStorage } from '@extension/storage';

const settings = await blockSettingsStorage.get();
await blockSettingsStorage.set(prev => ({ ...prev, enabled: false }));
```

### ストレージキー一覧

| キー | ファイル | 用途 |
|---|---|---|
| `focus-guard-block-settings` | `blockSettingsStorage.ts` | 全体ON/OFF・ダイアログ設定 |
| `focus-guard-site-list` | `siteListStorage.ts` | ブロック対象サイトリスト |
| `focus-guard-schedule-settings` | `scheduleSettingsStorage.ts` | スケジュール設定 |

### `liveUpdate` の使い分け

| 値 | 用途 |
|---|---|
| `true` | UI コンポーネントがストレージ変更をリアルタイムで反映する場合 |
| `false`（デフォルト） | background スクリプトなど、変更通知が不要な場合 |

---

## 4. background スクリプトの実装規則

### `chrome.tabs.onUpdated` の使い方

```typescript
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // status === 'loading' のタイミングで判定する（'complete' では遅い）
  if (changeInfo.status !== 'loading') return;
  if (!tab.url) return;

  // ブロック判定・処理
});
```

### タブのクローズ

```typescript
// background からタブをクローズする
await chrome.tabs.remove(tabId);
```

### content-ui へのメッセージ送信

```typescript
// background → content-ui
await chrome.tabs.sendMessage(tabId, { type: 'SHOW_WARNING_DIALOG' });
```

### メッセージ受信（background）

```typescript
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CLOSE_TAB' && sender.tab?.id) {
    chrome.tabs.remove(sender.tab.id);
  }
});
```

---

## 5. content-ui の実装規則

### Shadow DOM について

`pages/content-ui` は Shadow DOM 内に React アプリをマウントする。
ページの CSS と干渉しないため、スタイルは `index.css` に記述し、グローバルスタイルは使用しない。

### background からのメッセージ受信

```typescript
// pages/content-ui/src/matches/all/App.tsx
import { useEffect, useState } from 'react';

export default function App() {
  const [showDialog, setShowDialog] = useState(false);

  useEffect(() => {
    const listener = (message: { type: string }) => {
      if (message.type === 'SHOW_WARNING_DIALOG') {
        setShowDialog(true);
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  // ...
}
```

### background へのメッセージ送信

```typescript
// ページを閉じるボタンの処理
const handleClose = () => {
  chrome.runtime.sendMessage({ type: 'CLOSE_TAB' });
};
```

---

## 6. i18n（国際化）の使い方

### 文言を追加する手順

**Step 1.** `packages/i18n/locales/en/messages.json` と `packages/i18n/locales/ko/messages.json` の両方にキーを追加する。

```json
// packages/i18n/locales/en/messages.json
{
  "warningDialogTitle": {
    "message": "Focus Mode Active"
  },
  "warningDialogMessage": {
    "message": "This site is blocked during focus time."
  },
  "warningDialogCloseButton": {
    "message": "Close this tab"
  }
}
```

**Step 2.** コンポーネントで `t()` を使う。

```typescript
import { t } from '@extension/i18n';

<p>{t('warningDialogTitle')}</p>
```

---

## 7. UI コンポーネントの規則

- スタイルは **Tailwind CSS** を使う。独自 CSS は最小限に留める。
- 共有コンポーネント（`ToggleButton` 等）は `@extension/ui` からインポートする。
- popup / options は `withPageConfig()` ベースの Vite 設定を使うため、個別に Vite を設定しない。

---

## 8. manifest の変更規則

パーミッションやコンテントスクリプトのパターンは `chrome-extension/manifest.ts` を編集する。
生成された `dist/manifest.json` は直接編集しない。

### Focus Guard で使用するパーミッション

```typescript
permissions: ['storage', 'tabs'],
```

- `storage`: `@extension/storage` で `chrome.storage.local` を使うために必要
- `tabs`: `chrome.tabs.onUpdated` と `chrome.tabs.remove` に必要

---

## 9. コーディング規約

- TypeScript の `any` は使用しない。型が不明な場合は `unknown` を使い、型ガードで絞り込む。
- 非同期処理は `async/await` を使う（`Promise.then()` チェーンは避ける）。
- ワークスペース間のインポートは必ず `@extension/*` エイリアスを使う（相対パスによる越境インポート禁止）。
- `chrome.storage` を直接呼び出さず、必ず `@extension/storage` を経由する。

---

## 10. ドキュメント構成

```
docs/
├── product-requirements.md    # プロダクト要求仕様書
├── functional-design.md       # 機能設計書
├── repository-structure.md    # リポジトリ構造定義書
└── development-guidelines.md  # 本ファイル: 開発ガイドライン
```
