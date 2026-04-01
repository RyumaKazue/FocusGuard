# Focus Guard — ユビキタス言語定義

最終更新: 2026-04-01 (rev.2)

このドキュメントで定義した用語を、コード・ドキュメント・会話のすべてで統一して使用すること。

---

## ドメイン用語

### 集中モード (Focus Mode)
拡張機能が有効状態にあり、ブロック対象サイトへのアクセスを遮断している状態。
`blockSettings.enabled === true` かつスケジュール条件を満たしている状態を指す。

### ブロック (Block)
対象サイトへのアクセスを遮断する行為。タブのクローズで実現する。
「制限」「フィルタ」とは呼ばない。

### ブロック対象サイト (Blocked Site)
ブロックの対象となるウェブサイト。`url_pattern` と `matchType` の組み合わせで識別する。
「禁止サイト」「制限サイト」とは呼ばない。

### プリセットサイト (Preset Site)
拡張機能があらかじめ用意するブロック対象サイト。コード内の `PRESET_SITES` 定数として管理する。
ユーザーのサイトリストの初期値として使用される。

### カスタムサイト (Custom Site)
ユーザーが独自に追加したブロック対象サイト。追加・削除ともに可能。

### URLパターン (URL Pattern)
ブロック判定に使用するマッチ対象の文字列。`Site.url_pattern` に保持する。
フルURL（`https://...`）に対して `matchType` の方式でマッチングする。

### マッチタイプ (Match Type)
URLパターンとURLの比較方式。`Site.matchType` に保持する。
- `exact`: 完全一致
- `partial`: 部分一致（デフォルト）
- `prefix`: 前方一致
- `suffix`: 後方一致

### 警告ダイアログ (Warning Dialog)
ブロック対象サイトを開いた際に表示されるオーバーレイUI。
「ページを閉じる」ボタンを持ち、ユーザーに意識的な操作を促す。
`blockSettings.showWarningDialog === true` のときに表示される。

### 強制クローズ (Force Close)
警告ダイアログを表示せず、即座にタブを閉じるブロック動作。
`blockSettings.showWarningDialog === false` のときに実行される。

### スケジュール (Schedule)
集中モードを自動でON/OFFする時間帯・曜日の設定。
1件の設定を「スケジュールエントリ」と呼ぶ。

### スケジュールエントリ (Schedule Entry)
スケジュールの1件分の設定。曜日・開始時刻・終了時刻・有効フラグで構成される。

---

## 設定・状態用語

### 全体ON/OFF (Global Enabled)
拡張機能全体のブロック動作を有効・無効にするフラグ。
`extensionSettings.enabled` に対応する。popupから操作する。

### サイト別ON/OFF (Per-site Enabled)
特定のブロック対象サイトに対してブロックを有効・無効にするフラグ。
`Site.enabled` に対応する。全体ONの状態でも個別にOFFにできる。

### ダイアログ設定 (Dialog Setting)
警告ダイアログを表示するか（ON）、強制クローズするか（OFF）を切り替える設定。
`extensionSettings.showWarningDialog` に対応する。optionsから操作する。

---

## コンポーネント用語

### background
URLアクセスを監視し、ブロック判定とタブクローズを担うService Worker。
`chrome-extension/src/background/index.ts` に相当する。

### content-ui
ブロック対象サイト上に警告ダイアログをオーバーレイ表示するコンテントスクリプト。
Shadow DOM内にReactアプリをマウントする。
`pages/content-ui/` に相当する。

### popup
ツールバーアイコンをクリックして開くUI。全体ON/OFFのみを担う。
`pages/popup/` に相当する。

### options
詳細設定ページ。サイトリスト管理・スケジュール設定・ダイアログ設定を担う。
`pages/options/` に相当する。

---

## データモデル用語

### ExtensionSettings
全体ON/OFFとダイアログ設定を保持するストレージデータ。
キー: `focus-guard-extension-settings`

### SiteList
ブロック対象サイトの一覧を保持するストレージデータ。
キー: `focus-guard-site-list`

### ScheduleSettings
スケジュール機能のON/OFFとスケジュールエントリ一覧を保持するストレージデータ。
キー: `focus-guard-schedule-settings`

### PRESET_SITES
コード内に定数として定義されたプリセットサイト一覧。SiteListの初期値として使用する。
ストレージには保存せず、ソースコードで管理する。

---

## メッセージ用語

### SHOW_WARNING_DIALOG
backgroundがcontent-uiに警告ダイアログの表示を指示するメッセージ。

### CLOSE_TAB
content-uiがbackgroundにタブのクローズを依頼するメッセージ。
