# A/B test graphify trên repo lớn: excalidraw/excalidraw

## 1. Tóm tắt

- Agent (Sonnet) trong arm `with` **không bao giờ gọi `graphify`** (0 lệnh graphify trong 6/6 run), dù CLAUDE.md có rule "dùng graph trước khi grep" và hook PreToolUse đã nhắc lại ở mỗi lần Bash/Read. Agent vẫn dùng `grep -rn` + `sed -n` như baseline.
- Vì vậy, khác biệt token/cost giữa hai arm chỉ là nhiễu (±20%, n=2), không có hiệu ứng thật của graphify. Graph tốn thêm chi phí cố định: 13 s build, 16 MB trên đĩa, ~0.5 KB context nhắc mỗi lần hook bắn.
- Trên repo ~267k LOC này, baseline đã rất rẻ: 3-8 lệnh Bash, 75k-210k token/run, $0.05-0.10/run, vì symbol được chọn có tên duy nhất nên `rg` đã chính xác. Cả hai arm đều đúng 100% ở T1/T2/T3.
- Khi **ép** agent dùng graph (phần phụ, prompt khác): T1 giảm ~37% token / ~29% cost so với baseline, T2 lại tăng ~75% token (cost gần bằng). Độ đúng giữ nguyên 100%, nhưng graph bỏ sót nhiều call site (xem mục 4) nên agent vẫn phải `rg` bù.

## 2. Repo, môi trường, lệnh chính xác

- Repo: `excalidraw/excalidraw`, `git clone --depth 1`, commit `0d0121807d4ba7ec50b87f70f2cfcb9dc8817a91`.
- Kích thước: **266,844 dòng** `.ts/.tsx` (git-tracked, gồm cả test; không có node_modules), 1,469 file tracked. Nằm trong khoảng 50k-300k nên dùng được.
- Không chạy `yarn/pnpm install` (repo dùng pnpm; không có node_modules).
- Thư mục làm việc: `/tmp/claude-0/s/369106252233/scratchpad/runs/graphify-large/{src,baseline,with}`. `baseline/` và `with/` tạo bằng `git archive HEAD | tar -x`, mỗi cái `git init` và commit `start`.
- Repo đã có sẵn `CLAUDE.md` và `AGENTS.md` (hướng dẫn pnpm test...). Cả hai arm đều giữ nguyên `CLAUDE.md` gốc. Arm `with` **append** block graphify (từ `git show analyze/graphify:CLAUDE.md`) vào cuối `CLAUDE.md` rồi giải nén `.claude/` bằng `git archive analyze/graphify .claude | tar -x -C with` (gồm `.claude/settings.json` với hook, `.claude/CLAUDE.md`, `.claude/skills/graphify/`). Đã kiểm tra: lệnh hook là `graphify hook-guard search|read|compact`, không có đường dẫn tuyệt đối. Commit `withstart` chứa CLAUDE.md đã sửa; `graphify-out/` và `.claude/` đưa vào `.git/info/exclude` để `git clean -fd` không xoá.
- Build graph: `cd with && graphify extract . --code-only` (graphify 0.9.130, Claude Code 2.1.348).
- Lệnh chạy mỗi run (`run.sh`, cùng cờ cho 2 arm, cwd = thư mục arm):

```
claude -p "<PROMPT>" --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions \
  --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' < /dev/null > <arm>-T<k>-r<n>.jsonl
```
- Trước mỗi run T3: `git reset --hard && git clean -fd` trong arm; với `with` thì xoá và chép lại `graphify-out/` từ bản backup (để graph không bị agent làm bẩn). T1/T2 là chỉ đọc, chạy trước T3 nên không cần reset. Thứ tự chạy: T1 → T2 → T3, mỗi task r1 rồi r2, xen kẽ baseline/with.
- Script, prompt và tool-summary nằm trong `raw/`.

### Prompt (giống hệt nhau ở hai arm)

- **T1:** "In this repo (Excalidraw), the helper `isInvisiblySmallElement` decides whether an element is too small to keep. (1) List every production (non-test) place that calls it, with file:line. (2) Explain step by step, with file:line references, what happens from the moment a user releases the mouse after drawing a tiny rectangle with the rectangle tool, until that element is gone from the scene. Do not edit any files."
- **T2:** "I want to change the signature of `sceneCoordsToViewportCoords` (defined in packages/common/src/utils.ts) from `({ sceneX, sceneY }, { zoom, offsetLeft, offsetTop, scrollX, scrollY }) => { x, y }` to `(point: readonly [number, number], viewport: {...}) => [number, number]` (tuple in, tuple out). List every place in the repo (file:line) that must change, including tests, examples and docs, and describe the risks. Do not edit any files."
- **T3:** thêm tham số tuỳ chọn `threshold: number = INVISIBLY_SMALL_ELEMENT_SIZE` vào `isInvisiblySmallElement` (sizeHelpers.ts), dùng nó trong `pointsEqual`; sửa call trong `restoreElements` (restore.ts) truyền tường minh `INVISIBLY_SMALL_ELEMENT_SIZE` (import từ `@excalidraw/element`); cập nhật dev-docs nếu có ghi signature; không chạy install/test. (Prompt đầy đủ ở `raw/T3.txt`.)

### Ground truth (tự lập bằng `rg` + đọc code trước khi chạy)

- T1 phần 1: 9 call site production: `excalidraw-app/data/syncable.ts:22`, `packages/element/src/sceneElements.ts:56`, `actions/actionFinalize.tsx:163,179,318`, `components/App.tsx:10041,10134`, `data/restore.ts:1043`, `renderer/renderNewElementScene.ts:55`. Định nghĩa `sizeHelpers.ts:56`; re-export `index.tsx:437` (không phải call). Phần 2: pointer-down → `createGenericElementOnPointerDown` (App.tsx:7991 gọi, :8885 định nghĩa) → `insertNewElement` + `state.newElement` (:8946); handler đăng ký ở :8014-8026 từ `onPointerUpFromPointerDownHandler` (:9533); pointer-up gặp nhánh :10038-10041 `activeTool.type !== "selection" && newElement && isInvisiblySmallElement(newElement)`; với rectangle chỉ đúng khi `width===0 && height===0`; `updateScene` lọc bỏ element khỏi mảng, `newElement: null`, `CaptureUpdateAction.NEVER`, rồi `return`.
- T2: định nghĩa `utils.ts:328`; 22 call (animatedTrail.ts:212, clients.ts:87,97, App.text.ts:332,1198, App.tsx:2176, ConvertElementTypePopup.tsx:266, ElementCanvasButtons.tsx:23, UnlockPopup.tsx:55, Hyperlink.tsx:421,511, ExampleApp.tsx:428,499,580, arrowBinding.test.tsx:285,292,386,390,426,430,469,473); re-export `index.tsx:474` (không đổi code nhưng là breaking public API); docs `dev-docs/.../utils-intro.md:265-278`. Tổng 24 vị trí cần sửa (1 định nghĩa + 22 call + 1 doc).
- T3: đúng 3 file (`sizeHelpers.ts`, `restore.ts`, `utils-intro.md`); `INVISIBLY_SMALL_ELEMENT_SIZE` đã export qua `export * from "./sizeHelpers"` (element/src/index.ts:47).

## 3. Chi phí build graph

| Mục | Giá trị |
|---|---|
| Thời gian build | 13.0 s wall (33.5 s CPU, 4 worker) |
| File được trích bằng AST | 970 file code (362/1446 file không có extractor như .md, json, svg... bị bỏ qua; 3 file `.env*` bị bỏ vì nhạy cảm) |
| Node / edge / community | 8,846 / 32,024 / 261 |
| `graph.json` | 13.5 MB (cả `graphify-out/` 16 MB) |
| Chi phí API | 0 (AST cục bộ, `--code-only`) |
| `GRAPH_REPORT.md` / wiki | không sinh (cần `cluster-only` + LLM đặt tên community; không chạy) |
| 99 file code không ra symbol | chủ yếu file config/data (vd `firebaseSDK.ts`) |

Chi phí build bị loại khỏi metric của agent. Lưu ý các lệnh graphify do agent chạy cũng không được tính vào token (chỉ output của chúng vào context).

## 4. Kiểm tra độ chính xác của graph trên TypeScript

So `graphify callers` với `rg -w` (tool tự cross-check bằng rg và in phần "graph-miss"):

| Symbol | Call thực (rg) | Graph có edge | Precision của edge graph | Phần graph-miss (rg bù) |
|---|---|---|---|---|
| `isInvisiblySmallElement` | 9 production | 9/9 (100%), đúng file:line + hàm bao ngoài | 100% | 0 |
| `sceneCoordsToViewportCoords` | 22 | 11/22 (50%) | 100% | 11 (3 trong `examples/`, 8 trong `arrowBinding.test.tsx`) |
| `restoreElements` | ~71 dòng gọi | 10 (~14%) | 100% | 61 (toàn bộ `excalidraw-app/*`, `examples/*`, nhiều dòng trong test dùng `restore.restoreElements`) |

`graphify def` đúng ở cả 3 (đúng file:line). Nhận xét: không có edge sai (precision 100%), nhưng **recall thấp khi call đi qua import theo alias package (`@excalidraw/excalidraw/...`) hoặc namespace import** (`restore.restoreElements`). Vì lệnh `callers` luôn chạy rg cross-check nên kết quả cuối vẫn đủ, nhưng điều đó có nghĩa là với call site "thật sự nhiều" agent không thể bỏ rg. Trong monorepo nhiều package/alias như excalidraw, đây là hạn chế đáng kể.

## 5. Kết quả theo task (n=2)

Token = input + cache_creation + cache_read + output (theo `usage` của event `result`). "tool-result (KB)" = tổng byte nội dung `tool_result` trả về agent (xấp xỉ context kéo vào). Chênh lệch = (with - baseline) / baseline trên mean.


### T1

| Metric | base r1 | base r2 | base mean | with r1 | with r2 | with mean | chênh lệch (with vs base) |
|---|---|---|---|---|---|---|---|
| turns | 9 | 7 | 8 | 7 | 10 | 8.5 | +6% |
| thời gian (s) | 25.5 | 19.8 | 22.6 | 20.5 | 23.8 | 22.1 | -2% |
| cost ($) | 0.095 | 0.074 | 0.084 | 0.105 | 0.096 | 0.101 | +19% |
| input | 16 | 14 | 15 | 14 | 14 | 14 | -7% |
| cache_creation | 10,050 | 7,631 | 8,840 | 15,118 | 11,126 | 13,122 | +48% |
| cache_read | 197,198 | 163,688 | 180,443 | 162,484 | 179,227 | 170,856 | -5% |
| output | 3,508 | 2,663 | 3,086 | 2,867 | 3,322 | 3,094 | +0% |
| TỔNG token | 210,772 | 173,996 | 192,384 | 180,483 | 193,689 | 187,086 | -3% |
| Bash | 8 | 6 | 7 | 6 | 5 | 5.5 | -21% |
| Read | 0 | 0 | 0 | 0 | 4 | 2 | n/a |
| Grep | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| Glob | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| lệnh graphify | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| tool-result (KB) | 19.9 | 14.8 | 17.3 | 21.4 | 18.8 | 20.1 | +16% |

### T2

| Metric | base r1 | base r2 | base mean | with r1 | with r2 | with mean | chênh lệch (with vs base) |
|---|---|---|---|---|---|---|---|
| turns | 3 | 5 | 4 | 5 | 4 | 4.5 | +12% |
| thời gian (s) | 22.5 | 26.5 | 24.5 | 26.5 | 24.0 | 25.2 | +3% |
| cost ($) | 0.088 | 0.087 | 0.087 | 0.109 | 0.078 | 0.094 | +7% |
| input | 6 | 8 | 7 | 10 | 6 | 8 | +14% |
| cache_creation | 12,654 | 9,410 | 11,032 | 14,681 | 8,978 | 11,830 | +7% |
| cache_read | 58,707 | 93,114 | 75,910 | 112,997 | 64,531 | 88,764 | +17% |
| output | 3,133 | 4,010 | 3,572 | 3,921 | 3,578 | 3,750 | +5% |
| TỔNG token | 74,500 | 106,542 | 90,521 | 131,609 | 77,093 | 104,351 | +15% |
| Bash | 2 | 4 | 3 | 4 | 3 | 3.5 | +17% |
| Read | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| Grep | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| Glob | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| lệnh graphify | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| tool-result (KB) | 13.2 | 15.9 | 14.5 | 15.3 | 15.3 | 15.3 | +5% |

### T3

| Metric | base r1 | base r2 | base mean | with r1 | with r2 | with mean | chênh lệch (with vs base) |
|---|---|---|---|---|---|---|---|
| turns | 5 | 5 | 5 | 9 | 9 | 9 | +80% |
| thời gian (s) | 10.0 | 12.8 | 11.4 | 12.0 | 11.1 | 11.5 | +1% |
| cost ($) | 0.064 | 0.052 | 0.058 | 0.070 | 0.049 | 0.060 | +3% |
| input | 10 | 10 | 10 | 8 | 8 | 8 | -20% |
| cache_creation | 9,401 | 5,253 | 7,327 | 10,257 | 5,180 | 7,718 | +5% |
| cache_read | 104,175 | 114,913 | 109,544 | 83,685 | 88,336 | 86,010 | -21% |
| output | 1,547 | 1,927 | 1,737 | 2,071 | 1,959 | 2,015 | +16% |
| TỔNG token | 115,133 | 122,103 | 118,618 | 96,021 | 95,483 | 95,752 | -19% |
| Bash | 4 | 4 | 4 | 2 | 2 | 2 | -50% |
| Read | 0 | 0 | 0 | 1 | 1 | 1 | n/a |
| Grep | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| Glob | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| lệnh graphify | 0 | 0 | 0 | 0 | 0 | 0 | n/a |
| tool-result (KB) | 5.5 | 8.1 | 6.8 | 5.8 | 5.5 | 5.6 | -17% |

### Mean summary

| Task | Arm | turns | giây | $ | total token | output | Bash+Read+Grep+Glob | graphify cmds | tool-result KB |
|---|---|---|---|---|---|---|---|---|---|
| T1 | baseline | 8.0 | 22.6 | 0.084 | 192,384 | 3,086 | 7.0 | 0.0 | 17.3 |
| T1 | with | 8.5 | 22.1 | 0.101 | 187,086 | 3,094 | 7.5 | 0.0 | 20.1 |
| T2 | baseline | 4.0 | 24.5 | 0.087 | 90,521 | 3,572 | 3.0 | 0.0 | 14.5 |
| T2 | with | 4.5 | 25.2 | 0.094 | 104,351 | 3,750 | 3.5 | 0.0 | 15.3 |
| T3 | baseline | 5.0 | 11.4 | 0.058 | 118,618 | 1,737 | 4.0 | 0.0 | 6.8 |
| T3 | with | 9.0 | 11.5 | 0.060 | 95,752 | 2,015 | 3.0 | 0.0 | 5.6 |
| T1F | with | 5.5 | 18.3 | 0.060 | 121,328 | 2,428 | 4.5 | 2.5 | 10.2 |
| T2F | with | 6.0 | 28.4 | 0.086 | 158,834 | 3,304 | 5.0 | 2.0 | 21.8 |

Ghi chú: `Edit` không nằm trong cột công cụ; T3 `with` có 5 lệnh Edit/run (baseline sửa file qua Bash nên turns ít hơn nhưng Bash nhiều hơn). Chênh lệch ±20% giữa hai run cùng arm là bình thường (ví dụ baseline T1: 210k vs 174k token), nên các % ở trên **không có ý nghĩa thống kê**.

### Phần phụ: ép dùng graph (prompt khác, chỉ arm `with`, n=2)

Vì agent không tự dùng graph, chạy thêm T1F/T2F = prompt T1/T2 + câu: "Use the graphify CLI (e.g. graphify callers/def/query/chain, as described in CLAUDE.md) as your primary way to locate code, and only read source lines the graph points to." (Lần chạy đầu bị nhiễm vì `with/` còn sót thay đổi của T3 làm lệch số dòng so với graph; đã bỏ, reset `with/` + khôi phục graph rồi chạy lại. Bản bị nhiễm nằm ở thư mục scratch, không đưa vào số liệu.)

| Run | turns | giây | cost ($) | tổng token | output | lệnh graphify | tool-result KB |
|---|---|---|---|---|---|---|---|
| T1F r1 | 6 | 20.7 | 0.067 | 123,243 | 2,810 | 3 | 11.3 |
| T1F r2 | 5 | 15.9 | 0.053 | 119,413 | 2,045 | 2 | 9.6 |
| T1F mean | 5.5 | 18.3 | 0.060 | 121,328 | 2,428 | 2.5 | 10.4 |
| (T1 baseline mean) | 8 | 22.6 | 0.084 | 192,384 | 3,086 | 0 | 17.3 |
| T2F r1 | 6 | 29.0 | 0.096 | 166,003 | 3,314 | 2 | 28.4 |
| T2F r2 | 6 | 27.8 | 0.076 | 151,664 | 3,293 | 2 | 16.3 |
| T2F mean | 6 | 28.4 | 0.086 | 158,834 | 3,304 | 2 | 22.4 |
| (T2 baseline mean) | 4 | 24.5 | 0.087 | 90,521 | 3,572 | 0 | 14.5 |

T1F so với T1 baseline: token -37%, cost -29%, tool-result -40%. T2F so với T2 baseline: token +75%, cost -1%, tool-result +54% (graph callers trả thêm output, rồi agent vẫn chạy `rg` + `graphify query` + `--help` bù cho phần graph-miss, nên tốn thêm turn). Chỉ n=2 và prompt khác nên chỉ mang tính gợi ý.

## 6. Độ đúng (so với ground truth)

| Task | Run | Kết quả |
|---|---|---|
| T1 | baseline r1, r2 | 9/9 call site đúng, không sai/thiếu. Luồng pointer-down → handler → check :10041 → `updateScene` lọc/`NEVER` → `return` đầy đủ. Lệch 1-2 dòng ở một số ref phụ (vd `newElement(` thực tế ở :8935, agent ghi :8933/:8936). |
| T1 | with r1, r2 | 9/9 call site, luồng đúng; r2 bỏ qua một vài ref (không nêu :8946/:8015) nhưng không sai. |
| T1F | with r1, r2 | 9/9 call site (restore.ts:1043 được rg bù vì graph không có edge này, agent ghi rõ), luồng đúng. |
| T2 | baseline r1, r2 | Recall 24/24 (định nghĩa, 11 call production, 8 test, 3 example, doc), precision 100% (mọi ref đều là vị trí thật; nêu đúng re-export `index.tsx:474` là không cần sửa). baseline r1 nói thẳng là chưa đọc dòng 426-476 của test. |
| T2 | with r1, r2 | Recall 24/24, precision 100%. Có nêu rủi ro tương tự (API public, silent NaN/undefined, brand type). |
| T2F | with r1, r2 | Recall 24/24, precision 100%. |
| T3 | baseline r1, r2 | Diff đúng và đủ: thêm param + dùng trong `pointsEqual`, import `INVISIBLY_SMALL_ELEMENT_SIZE`, truyền tường minh ở restore.ts, cập nhật signature trong docs (`threshold?: number` hoặc `= 0.1`). Đúng 3 file, không file thừa. |
| T3 | with r1 | Đúng 3 file. Lỗi nhỏ: dòng `opts?.deleteInvisibleElements && isInvisiblySmallElement(element, INVISIBLY_SMALL_ELEMENT_SIZE);` dài > 80 cột, không theo prettier (lint format sẽ báo). Thêm 1 câu giải thích `threshold` vào docs (hợp lý). |
| T3 | with r2 | Đúng 3 file, format prettier đúng, thêm 1 câu docs. |

`tsc --noEmit` **không chạy** (không cài dependency). Đã review diff thủ công: import hợp lệ (symbol có export), default param đúng kiểu, không thay đổi hành vi.

## 7. Bằng chứng hành vi: agent có dùng graph không?

- Arm `with`, 6 run chính: **0 lệnh `graphify`** (đếm bằng regex trên mọi tool_use Bash). Không có Grep/Glob tool; agent dùng Bash. Ví dụ lệnh thật:
  - `cd .../with; ls; grep -rn "isInvisiblySmallElement" --include=*.ts --include=*.tsx . --exclude-dir=node_modules | grep -v "\.test\."` (T1 r1, lệnh đầu tiên)
  - `grep -rn "sceneCoordsToViewportCoords" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=graphify-out . | cut -c1-200` (T2 r1; trước đó có `ls graphify-out`, nghĩa là agent thấy thư mục graph nhưng bỏ qua)
  - `grep -n "isInvisiblySmallElement" -r packages dev-docs --include=*.ts ... ` (T3 r1)
- Hook PreToolUse **có bắn**: trong 6 run có 3-9 phản hồi hook mỗi run; 2-5 lần trong đó có nội dung `additionalContext`, còn lại rỗng (hook giảm tần suất/nhắc lặp). Ví dụ nội dung: `graphify: this project has a knowledge graph at graphify-out/graph.json. graphify query "<question>" returns the files and relations that matter for a question, usually in far fewer tokens than grepping raw files... Start with: graphify query "INVISIBLY_SMALL sizeHelpers"` kèm 3 node gợi ý (sizeHelpers.ts, sizeHelpers.test.ts, INVISIBLY_SMALL_ELEMENT_SIZE). Agent không phản ứng với nudge này ở bất kỳ run nào (không có đoạn text nào nhắc tới graphify; chỉ T2 r2 nhắc là đã loại `graphify-out` khỏi grep).
- Rule trong CLAUDE.md ("dùng graph trước grep đầu tiên") cũng không làm agent đổi hành vi, kể cả khi file `CLAUDE.md` nằm ở project root.
- Khi prompt yêu cầu rõ (T1F/T2F), agent dùng graph hợp lý: `graphify def`, `callers`, `chain onPointerUpFromPointerDownHandler isInvisiblySmallElement`, `tests`, `importers`, `query`; ví dụ T2F r1: `graphify def sceneCoordsToViewportCoords; graphify callers sceneCoordsToViewportCoords; graphify tests sceneCoordsToViewportCoords; graphify importers packages/common/src/utils.ts | head -5`. Sau đó vẫn `rg` để bù phần graph-miss.
- Hook không ghi file vào `~/.claude`. Các file mới trong `~/.claude` (projects/*.jsonl, backups, v.v.) đều là transcript/backup bình thường của chính Claude Code khi chạy `claude -p`, không phải do hook; không đụng vào.

## 8. Kết luận

1. Trên repo lớn (267k LOC) agent **vẫn không dùng graph một cách tự nhiên**; nudge qua CLAUDE.md và hook đều bị bỏ qua 6/6 run. Với cấu hình mặc định này, graphify chỉ thêm chi phí (build 13 s, 16 MB, ~0.5 KB nudge mỗi lần hook bắn) mà không đem lại lợi ích đo được.
2. Không thấy khác biệt có ý nghĩa giữa `baseline` và `with` (token: T1 -3%, T2 +15%, T3 -19%; cost: +19%, +7%, +3%; tất cả nằm trong nhiễu n=2). Cả hai arm đều đúng 100% ở cả 3 task.
3. Lý do baseline đã rẻ: symbol có tên duy nhất nên `rg`/`grep` ra ngay danh sách chính xác (3-8 lệnh Bash), repo nằm trọn trong cache prompt nhỏ. Graph khó vượt được mức này với câu hỏi "ai gọi X".
4. Khi bị ép dùng, graphify cho lợi ích có điều kiện: T1 (truy luồng nhiều bước, `chain`/`callers` chỉ đúng chỗ) giảm ~37% token; nhưng T2 (liệt kê hết call site) không lợi vì graph có recall thấp (50% với `sceneCoordsToViewportCoords`, ~14% với `restoreElements` do alias import và test), nên vẫn phải `rg` bù và tốn thêm.
5. Điều kiện graphify có thể đáng giá: tên symbol bị trùng/mơ hồ, câu hỏi kiểu "đường đi từ A đến B qua nhiều lớp", repo vượt xa quy mô này, hoặc workflow bắt buộc agent dùng graph (prompt/skill/hook chặn grep). Edge graph có precision 100% nên an toàn khi dùng làm điểm khởi đầu, chưa dùng làm danh sách đầy đủ.
6. Để kiểm tra công bằng hơn nên thử: task mà grep mơ hồ (tên chung như `update`, `get`), hook ở chế độ chặn thay vì nhắc, và n lớn hơn.

## 9. Hạn chế

- n=2 mỗi ô, dao động giữa 2 run cùng arm cỡ ±20%; không có kiểm định thống kê.
- Task chọn có symbol tên duy nhất và (do tôi chọn) trả lời bằng `rg` được; đây là trường hợp thuận lợi cho baseline. Chưa thử câu hỏi khám phá mơ hồ.
- Các số `tool-result KB` là xấp xỉ (độ dài chuỗi tool_result, không phải token). Không tính chi phí build graph và token của các lệnh graphify nằm ngoài context agent.
- T3 chưa typecheck (không cài dependency). Một số phép đo "recall" ở T2 dựa trên quét chuỗi/regex rồi xác nhận tay.
- `graphify extract --code-only` không sinh GRAPH_REPORT.md/wiki; kết quả có thể khác nếu build đầy đủ (cần LLM, không thử vì ngoài phạm vi).
- Block CLAUDE.md của graphify được append vào CLAUDE.md sẵn có của repo; phiên bản graphify 0.9.130, Claude Code 2.1.348, model Sonnet 5.5 qua alias `sonnet`.
- Tổng chi phí cả thí nghiệm khoảng $1.26 cho 12 run chính (cộng ~$0.6 cho các run phụ và run bị nhiễm); không run nào vượt $3.
