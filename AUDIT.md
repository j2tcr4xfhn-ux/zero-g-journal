# Zero-G Journal コード監査（2026-06-22）

対象: 現行コード全体。目的: 問題の全洗い出し＋「完全作り替え vs 改修」の判断材料。
※ STT（gemini-1.5-flash→2.5-flash＋捏造抑制プロンプト）は本監査前に修正済み。

---

## 🔴 重大（課金プロダクトにする前に必須）

### S1. API濫用・コスト無制限（最重要）
- `src/app/api/entry/route.js` の POST に**レート制限・回数上限・濫用対策が一切ない**。ログイン済みなら（または1人が連打で）Gemini呼び出しを無制限に発火できる＝**コスト爆発**。
- めんせつAIで実装した「per-UIDレート制限＋月/日上限＋App Check」が**ここには未適用**。
- 対策: per-userの日次/月次上限（Supabaseのusageテーブル＋トランザクション）、最低限の連打スロットリング。

### S2. 入力サイズ上限なし
- `text` の文字数上限なし → 巨大入力でトークン/コスト膨張。
- `audioFile` のサイズ・長さ上限なし → `buffer.toString("base64")` でメモリに全載せ。長時間音声でメモリ/コスト問題。
- 対策: text上限（例4000字）、audioサイズ上限（例10MB/数分）、超過は400。

### S3. サインアップが機能しない（バグ）
- `src/app/login/page.js`: ボタンは `type="button"` ＋ `onClick={() => login(...)}` 固定。`formAction` はコメントアウト。
- 結果: 「Sign up」へ切り替えても**常に login() しか呼ばれず、signup() が絶対に実行されない＝新規登録不可**。
- 併発: ネイティブsubmit/Enter送信/必須バリデーションが効かない（type=button＋form未送信）。
- 対策: フォームの `formAction={isLogin ? login : signup}` を正しく使う（actionsはformData版に統一）。

---

## 🟠 プライバシー・法務（このアプリのコアリスク／表示と実態の乖離）

### P1. 「データ削除権」をうたうが削除UIが無い
- プライバシーポリシー（SettingsPanel）に「ユーザーはいつでもデータを削除できる」と明記。だが**削除ボタン/機能がどこにも無い**＝書いてあるのに未実装。
- 日記＝超高機微情報。表示と実態の乖離は信義則・景表法リスク。要: アカウント＆全エントリ削除機能。

### P2. 「AI学習に使われない」の断言リスク
- ポリシーに「入力はAI学習に利用されない」と断言。Gemini APIは鍵種別（無料/有料）でデータ利用方針が異なる。**断言するなら有料API＋データ保持なし設定の担保が必要**。未担保だと虚偽表示になりうる。

### P3. "Encrypted Memory Pipeline" の誇大表現
- ログイン画面/READMEで暗号化を演出。だが**本文のアプリ層暗号化は実装なし**（Supabaseの保管時暗号化はあるが別物）。競合hinotoはAES-256を訴求。日記の機微性的に、本文暗号化の方針決定＋誇大表現の是正が必要。

### P4. 免責の射程
- 「医学的診断ではない」免責はある（良い）。だが新コンセプト「もう一人の自分／分析」を強めるほど、メンタルヘルス領域の表現リスクが増す。危機時導線（相談窓口）＋表現の法務レビューを推奨。

---

## 🟡 プロダクト・データ設計

### D1. AIフィードバック(advice)が保存されない
- route.jsは `advice` を返すが **DBに保存していない**（保存はcleaned_text/summary/ai_question/sentiment/embeddingのみ）。
- → 後から過去の「気づき」を見返せない。プロダクトの核価値の損失。要: entriesに `advice` 列追加。

### D2. 未来軸のデータモデルが無い（＝ピボット前）
- 新コンセプト「未来の自分が引き戻す」に必要な **長期目標/なりたい自分/未来ペルソナ** のテーブル・フィールドが存在しない。
- 要: `goals`（長期目標）、`persona`（合成された未来の自分）、引き戻し通知のトリガー設計。

### D3. ベクトル検索パラメータがハードコード
- `match_threshold: 0.5` / `match_count: 3` 固定。エントリ増で精度・コスト調整不可。設定化を。

### D4. 旧embeddingモデル
- `text-embedding-004` は旧世代。新embeddingへ更新余地（次元数とDBスキーマ整合に注意＝移行コストあり）。

---

## 🟡 信頼性・UX

- R1. **fetchにタイムアウト/AbortControllerなし** → Gemini遅延時にUI無限ローディング。
- R2. **録音中のSubmit無効化が不完全**（`disabled={!text.trim() && !isRecording}`）。録音中にSubmit押下でhandleSubmitが空returnする混乱。
- R3. **音声ファイル名が常に record.webm**。iOS Safariはaudio/mp4録音。mimeは正しく付くが拡張子不整合。
- R4. **iOS/Safari互換が未検証**（MediaRecorder/getUserMedia）。実機確認必須。
- R5. **本番でも大量の console.log**（[ZG-Audio]…）。
- R6. **エラー握り潰し**（固定文言で原因を捨てる）→ デバッグ困難。

## 🟢 アーキ・保守

- A1. **page.js 449行に録音/送信/UI混在**。`useRecorder`/`useEntry` フックへ分離推奨。
- A2. **テストゼロ**。
- A3. **TypeScript未使用**。データ契約（goals/persona/entry）が増えるならTS化推奨。
- A4. **next.config 空**（CSP等セキュリティヘッダ未設定）。
- A5. **ベンダー構成の見直し余地**: STT=Gemini/OpenAI、分析=Claudeなど品質/コストで最適分離可（鍵管理は増）。

---

## ✅ 良い点（残すべき土台）
- Next.js App Router + Supabase(pgvector RAG) + auth + ダークUIが**動く形で揃っている**。
- pgvectorによる意味検索・問いかけ生成・MoodChart等、難所が実装済み。
- .env はgit追跡されていない（漏洩なし）。RLS前提の設計。

---

## 判断: 「完全作り替え」より「土台を残した戦略的改修＋拡張」を推奨
理由: 問題の大半は (a)コスト/濫用対策の欠如、(b)うたって未実装の機能、(c)サインアップのバグ、(d)未来軸のデータ不在。**いずれも土台を捨てる理由にならない**。良いUIとRAG配管を捨てる full rewrite は損。

### 推奨ロードマップ
- **Phase 0（完了）**: STT修正。
- **Phase 1（自分以外に使わせる前に必須）**: S1レート制限・S2入力上限・S3サインアップ修正・P1削除機能・P2/P3表示是正。
- **Phase 2（ピボット）**: D2未来軸（goals/persona）＋引き戻し通知＋D1 advice保存。必要ならこのタイミングでTS化・page.js分割。
- **Phase 3**: iOS実機/互換、CSP、テスト、embedding更新。

### 立ち位置（厳守）
収益最近接は**めんせつAI**。本件は🟡。今回のスコープ「自分が使える状態」は達成済み。Phase 1以降はめんせつAI公開後に着手。

---

## アーキテクチャ観点：不足と冗長（2026-06-22 追記）

上のS/P/D/R/Aがバグ・個別問題の洗い出しなのに対し、ここは**構成（層）としての不足と冗長**を整理する。

### 🧩 不足している層（今は無いが、伸ばすなら要る）
1. **コスト/レート制限の層** — API濫用→Gemini課金が青天井。防御ゼロ（cf. S1）。
2. **🔔通知＋スケジューラ基盤（最重要の構造欠落）** — 新コンセプトの核「引き戻し通知」が現状の同期1API構成では作れない。push/cron/バックグラウンドジョブが皆無。
3. **AI呼び出しの耐障害性** — タイムアウト/リトライ/フォールバックなし。Gemini遅延・障害で送信ごと失敗（cf. R1）。
4. **オフライン/PWA/下書き保存** — 毎日書く習慣アプリなのに通信切れで入力消失＝リテンションの致命傷。
5. **入力バリデーション層（zod等）＋型(TS)** — formDataを生で受領、データ契約なし。goals/persona追加で壊れやすい（cf. A3, S2）。
6. **データ削除/エクスポート経路** — ポリシーでうたうのに未実装（cf. P1）。
7. **本文の暗号化層** — 日記＝超高機微。アプリ層暗号化の設計なし（cf. P3）。
8. **オブザーバビリティ** — エラー追跡(Sentry等)/分析なし。console.logのみ＝障害が見えない（cf. R5）。
9. **目標/未来ペルソナのデータモデル** — entries 1テーブルのみ。ピボットに必須（cf. D2）。

→ 構成上の一番の穴は **2（通知/ジョブ基盤）**。コンセプトの心臓部がアーキ的に置けない。

### ♻️ 冗長・過剰（削れる/直せる）
- **A. 音声時にGemini 3回呼び** — 文字起こし→埋め込み→分析。音声を分析モデルに直接渡し「書き起こし＋分析」を1回にまとめれば2回に削減（レイテンシ/コスト減）。
- **B. handleSubmit と handleAudioSubmit がほぼ重複** — text/audioでFormDataキーが違うだけ。1関数に統合可（DRY）。
- **C. Starfield の二重描画** — page.js と login/page.js で別々に重い canvas をマウント。layoutに1回置けば済む。
- **D. 演出文字列が過剰＆不整合** — "AUTONOMOUS PROTOCOL"/"BIT_LENGTH"/"ERR_SYSTEM" 等。かつバージョン表記矛盾（footer "V3.7" vs Settings "v3.6.0"）。
- **E. login/actions.js の死にコード** — `const data = {...}` を作るが login で未使用。
- **F. 本番の大量 console.log**（`[ZG-Audio]` 詳細）。
- **G. ミドルウェアの二重スキップ** — proxy.js matcher で静的除外 → session.js 内で `/_next`/`/api` を再除外。重複気味。
- **H. mediaRecorder.start(1000) の1秒チャンク** — 単一blob化するだけなのに毎秒チャンク。timesliceなしで十分。

### まとめ
- 最重要の**不足＝通知/ジョブ基盤**（これが無いと“未来の自分が引き戻す”が成立しない）。
- 最重要の**冗長＝ハンドラ重複**（コード側）。※当初「音声3回→2回」と書いたが、書き起こしを分析に統合すると**RAGの順序(書き起こし→埋め込み→過去検索→分析)が壊れる**ため統合は不採用。書き起こしは独立のまま維持が正しい。
- その他（演出文字列・死にコード・ログ）は軽い掃除レベル。

---

## Sprint B 実施ログ（2026-06-22・土台の安全化＋掃除）
オーナー指示「土台を固めてから機能追加」。コードのみ完結（Supabase変更なし）。

### 実施・完了
- ✅ **S3 サインアップ修正** — `login/page.js` を `<form>`＋`formAction={isLogin?login:signup}`＋`useFormStatus` に。`actions.js` を formData 版に統一（login/signup両対応）＝**新規登録・Enter送信・必須/最小6文字バリデーションが機能**。死にコード(未使用data)も除去。
- ✅ **S2 入力上限** — text 4000字 / audio 10MB 超過は 400。
- ✅ **S1 レート制限（第一層）** — 当日その user_id の entries 件数で判定、50/日超過は 429（新テーブル不要）。
- ✅ **R1 タイムアウト＋堅牢化** — Gemini呼び出しを `withTimeout`(60s) で包囲、JSON.parse を try/catch（失敗502）、外側catchで生error.messageの漏えい停止＋timeoutは504。
- ✅ **R5/R6 掃除＋DRY** — page.jsの `[ZG-Audio]` ログ全除去、`handleSubmit`/`handleAudioSubmit` を `postEntry()` に統合し**サーバーのエラー文言(429等)をUIに表示**。
- ✅ **D（版数不整合）** — footerの "V3.7" を除去（Settings の版数と矛盾解消）。

### 検証
- 全編集ファイル `node --check` OK。Turbopack コンパイル**エラーなし**。`/login`=200・`/api/entry`=401。
- eslint: 残5件は**すべて既存由来**（page.js:90 set-state-in-effect、283/379 no-unescaped-entities）＝今回の追加分ゼロ。`next build` を厳密に通すなら別途この既存lint債務の解消が必要。

### 今回見送り（理由つき）
- Starfield の layout 集約 → `page.js` の不透明背景で**描画が消えるリスク**・効果小のため不採用。
- 音声3→2呼び統合 → 上記RAG順序の理由で不採用。
- P1削除UI / P2「AI不学習」/ P3「暗号化」表現の是正 → **実際に暗号化するか・鍵種別など要オーナー判断**のため別パス。

### 次（未着手）
- Phase 1残: P1〜P3（法務・プライバシー表示と実装の一致）。

---

## Phase 2a 実施ログ（2026-06-22・未来軸＝“未来の自分が引き戻す”）
アプリ内版（プッシュ通知は後フェーズ）。コードは未マイグレーションでも壊れないよう防御実装。

### 実施・完了
- ✅ **マイグレーションSQL** `supabase/migrations/20260622_future_self.sql`（goalsテーブル＋RLS、entries.advice列）。冪等・要オーナー実行。
- ✅ **目標API** `/api/goal`（GET=最新目標, POST=保存・500字上限・認証必須）。
- ✅ **entry分析の拡張** — 最新の目標をプロンプトに注入し、出力に **pullback（未来の自分の引き戻し一言）** を追加。**advice をDB保存**（D1解消、advice列が無くても`insertEntry`が外して再試行）。goals未マイグレーションでも`maybeSingle`でnull化し無害。
- ✅ **UI** — SettingsPanelに「なりたい自分／長期目標」入力＋保存。page.jsに pullback 表示カード（“未来の自分からの一言”、紫グラデ）。

### 検証
- 変更ファイル lint: 新規エラー0（残6件は全て既存：page.js:91 set-state-in-effect / 287・404 no-unescaped / SettingsPanel:292 static-components）。
- Turbopack：`/api/goal`=401・`/login`=200 でコンパイル成功。home/SettingsPanelは認証必須のため実機ログインで要目視。

### 必須オーナー作業
1. Supabase Dashboard → SQL Editor で `supabase/migrations/20260622_future_self.sql` を実行。
2. アプリで Settings → 目標を保存 → 記録 → “未来の自分からの一言”が出ることを確認。

### ビルド緑化（2026-06-22）
- ✅ **本番ビルド成功**（`next build`：Compiled/ TypeScript OK / 全7ページ生成、/・/login・/api/entry・/api/goal）。
- 判明: **ESLintは `next build` をブロックしない**（Next 16）。lint債務はデプロイ非ブロック。
- 真のビルド失敗原因は `/login` の `useSearchParams` が **Suspense未包囲**（元コードからの潜在バグ）→ `<Suspense>` で包囲して解消。
- 残: lint債務（HistoryPanel:28 var-before-declared／213,215 unescaped、OnboardingOverlay:27 set-state、SettingsPanel:294 static-components 等）は**ビルド非ブロックの品質債務**として残置。気になれば後日 react-hooks新ルール対応。

### 次（未着手）
- Phase 1残: P1削除UI / P2「AI不学習」/ P3「暗号化」表現の是正（要オーナー判断）。
- Phase 3: プッシュ通知＋スケジューラ（“引き戻し”を能動化）、iOS実機、CSP、テスト、advice/pullbackの履歴表示。
