# Focus Guard — 機能設計書

最終更新: 2026-04-01 (rev.2)

---

## 1. システム構成概要

```
┌─────────────────────────────────────────────────────┐
│                  Chrome Extension                    │
│                                                      │
│  ┌──────────────┐        ┌─────────────────────┐    │
│  │  background  │◄──────►│  @extension/storage │    │
│  │ (service     │        │  - extensionSettings│    │
│  │  worker)     │        │  - siteList         │    │
│  └──────┬───────┘        │  - scheduleSettings │    │
│         │ chrome.tabs    └─────────────────────┘    │
│         │ onUpdated                                  │
│         ▼                                            │
│  ┌──────────────┐        ┌─────────────────────┐    │
│  │  content-ui  │        │       popup         │    │
│  │ (warning     │        │  (global ON/OFF)    │    │
│  │  dialog)     │        └─────────────────────┘    │
│  └──────────────┘                                    │
│                          ┌─────────────────────┐    │
│                          │       options        │    │
│                          │  (site list,         │    │
│                          │   schedule,          │    │
│                          │   dialog setting)    │    │
│                          └─────────────────────┘    │
└─────────────────────────────────────────────────────┘
```

---

## 2. ストレージ設計

`@extension/storage` を使用し、以下の3つのストレージを定義する。

### 2-1. extensionSettings（全体設定）

**キー:** `focus-guard-extension-settings`

```typescript
type ExtensionSettings = {
  enabled: boolean;           // 全体ON/OFF
  showWarningDialog: boolean; // 警告ダイアログON/OFF（OFFなら即強制クローズ）
};

const defaultExtensionSettings: ExtensionSettings = {
  enabled: true,
  showWarningDialog: true,
};
```

### 2-2. siteList（ブロック対象サイトリスト）

**キー:** `focus-guard-site-list`

```typescript
type MatchType = 'exact' | 'partial' | 'prefix' | 'suffix';

type Site = {
  id: string;           // UUID
  url_pattern: string;  // マッチ対象の文字列（例: "youtube.com"）
  enabled: boolean;     // サイト別ON/OFF
  matchType: MatchType; // マッチ方式（デフォルト: 'partial'）
};

type SiteList = Site[];

// プリセットは定数として別管理。SiteListのデフォルト値として使用する。
const PRESET_SITES: SiteList = [
  { id: '1', url_pattern: 'youtube.com',   enabled: true, matchType: 'partial' },
  { id: '2', url_pattern: 'twitter.com',   enabled: true, matchType: 'partial' },
  { id: '3', url_pattern: 'x.com',         enabled: true, matchType: 'partial' },
  { id: '4', url_pattern: 'instagram.com', enabled: true, matchType: 'partial' },
  { id: '5', url_pattern: 'tiktok.com',    enabled: true, matchType: 'partial' },
  { id: '6', url_pattern: 'facebook.com',  enabled: true, matchType: 'partial' },
  { id: '7', url_pattern: 'reddit.com',    enabled: true, matchType: 'partial' },
  { id: '8', url_pattern: 'nicovideo.jp',  enabled: true, matchType: 'partial' },
];
```

### 2-3. scheduleSettings（スケジュール設定）

**キー:** `focus-guard-schedule-settings`

```typescript
type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=日曜〜6=土曜

type ScheduleEntry = {
  id: string;
  enabled: boolean;
  days: DayOfWeek[];   // 有効にする曜日
  startTime: string;   // "HH:MM" 形式
  endTime: string;     // "HH:MM" 形式
};

type ScheduleSettings = {
  useSchedule: boolean;       // スケジュール機能のON/OFF
  entries: ScheduleEntry[];
};

const defaultScheduleSettings: ScheduleSettings = {
  useSchedule: false,
  entries: [],
};
```

---

## 3. モジュール別設計

### 3-1. background（`chrome-extension/src/background/index.ts`）

#### 役割
- URLアクセスの監視とブロック判定
- タブのクローズ処理
- content-ui へのメッセージ送信

#### 処理フロー

```
chrome.tabs.onUpdated（status === 'loading'）
  │
  ├─ extensionSettings.enabled === false → 何もしない
  │
  ├─ scheduleSettings.useSchedule === true
  │    └─ 現在時刻がスケジュール外 → 何もしない
  │
  ├─ アクセスURLのhostnameを抽出
  │
  ├─ siteList に一致するサイトが存在するか確認
  │    └─ 存在しない or enabled === false → 何もしない
  │
  └─ ブロック対象
       ├─ showWarningDialog === true
       │    └─ content-ui へ SHOW_WARNING_DIALOG メッセージ送信
       └─ showWarningDialog === false
            └─ chrome.tabs.remove(tabId) でタブを即クローズ
```

#### chrome.runtime.onMessage ハンドラ

| メッセージ | 処理 |
|---|---|
| `CLOSE_TAB` | 指定 tabId のタブをクローズ |

### 3-2. content-ui（`pages/content-ui/src/matches/all/`）

#### 役割
- 警告ダイアログのオーバーレイ表示

#### コンポーネント構成

```
App.tsx
  └─ WarningDialog.tsx（background からメッセージ受信時に表示）
       ├─ メッセージ: "このサイトは集中モード中はブロックされています"
       └─ ボタン: 「ページを閉じる」→ CLOSE_TAB メッセージを background へ送信
```

#### メッセージ受信

```typescript
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'SHOW_WARNING_DIALOG') {
    // ダイアログを表示状態にする
  }
});
```

### 3-3. popup（`pages/popup/src/`）

#### 役割
- 全体ON/OFFの即時切り替え

#### UI構成

```
Popup.tsx
  ├─ 拡張機能名: "Focus Guard"
  ├─ トグルスイッチ: 全体ON/OFF（blockSettings.enabled）
  └─ 現在の状態表示: "集中モード中" / "停止中"
```

### 3-4. options（`pages/options/src/`）

#### 役割
- 詳細設定の管理（サイトリスト / スケジュール / ダイアログ設定）

#### UI構成

```
Options.tsx
  ├─ タブ or セクション
  │   ├─ [設定] 警告ダイアログ ON/OFF（blockSettings.showWarningDialog）
  │   ├─ [サイトリスト]
  │   │    ├─ プリセット一覧（サイト別トグル）
  │   │    ├─ ユーザー追加サイト一覧（サイト別トグル + 削除ボタン）
  │   │    └─ URL入力フォーム + 追加ボタン
  │   └─ [スケジュール]
  │        ├─ スケジュール機能ON/OFF（scheduleSettings.useSchedule）
  │        └─ スケジュール一覧（追加 / 削除 / 曜日・時間帯編集）
```

---

## 4. メッセージ仕様

background ↔ content-ui 間の通信。

| type | 送信元 | 受信先 | payload | 説明 |
|---|---|---|---|---|
| `SHOW_WARNING_DIALOG` | background | content-ui | `{ tabId: number }` | 警告ダイアログ表示を指示 |
| `CLOSE_TAB` | content-ui | background | `{ tabId: number }` | タブクローズを指示 |

---

## 5. ブロック判定ロジック詳細

```typescript
function matchesPattern(url: string, site: Site): boolean {
  switch (site.matchType) {
    case 'exact':   return url === site.url_pattern;
    case 'partial': return url.includes(site.url_pattern);
    case 'prefix':  return url.startsWith(site.url_pattern);
    case 'suffix':  return url.endsWith(site.url_pattern);
  }
}

function shouldBlock(url: string, siteList: Site[]): boolean {
  return siteList.some(site => site.enabled && matchesPattern(url, site));
}
```

- マッチ対象の文字列はフルURL（`https://www.youtube.com/watch?v=...`）に対して適用する
- `matchType` ごとのマッチ方式:
  - `exact`: URLが `url_pattern` と完全一致
  - `partial`: URLが `url_pattern` を含む（デフォルト）
  - `prefix`: URLが `url_pattern` で始まる
  - `suffix`: URLが `url_pattern` で終わる

---

## 6. スケジュール判定ロジック詳細

```typescript
function isBlockActiveBySchedule(schedule: ScheduleSettings): boolean {
  if (!schedule.useSchedule) return true; // スケジュール無効なら常にブロック有効

  const now = new Date();
  const currentDay = now.getDay() as DayOfWeek;
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return schedule.entries.some(entry =>
    entry.enabled &&
    entry.days.includes(currentDay) &&
    entry.startTime <= currentTime &&
    currentTime < entry.endTime
  );
}
```

---

## 7. ファイル変更・追加一覧

| ファイル | 対応 |
|---|---|
| `chrome-extension/manifest.ts` | `declarativeNetRequest` 削除確認、`tabs` パーミッション確認 |
| `chrome-extension/src/background/index.ts` | 全面実装 |
| `pages/content-ui/src/matches/all/App.tsx` | WarningDialog 実装 |
| `pages/popup/src/Popup.tsx` | 全体ON/OFFトグル実装 |
| `pages/options/src/Options.tsx` | 詳細設定UI実装 |
| `packages/storage/lib/impl/extensionSettingsStorage.ts` | 新規追加 |
| `packages/storage/lib/impl/siteListStorage.ts` | 新規追加 |
| `packages/storage/lib/impl/scheduleSettingsStorage.ts` | 新規追加 |
| `packages/storage/lib/impl/index.ts` | 上記3つをexport |
| `packages/i18n/locales/en/messages.json` | 警告文言追加 |
| `packages/i18n/locales/ko/messages.json` | 警告文言追加 |
