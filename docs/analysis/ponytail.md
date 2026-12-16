# Phân tích ponytail (DietrichGebert/ponytail) cho toolkit ai-agent

Nguồn: shallow clone commit `c018488` (2026-12-14), plugin version 5.4.0 (`.claude-plugin/plugin.json:3`), npm `@dietrichgebert/ponytail@5.4.0`.
Mọi số token trong tài liệu này là **ước lượng bytes/4** (đo bằng `wc -c`), không phải tokenizer thật; tiếng Anh thường ra ít token hơn con số này một chút.
Đường dẫn `repo:` = bản clone ponytail; `wt:` = worktree này (`/home/user/wt/ponytail`).

---

## Tóm tắt

1. Lõi của ponytail chỉ là **một prompt ~715 token** (`skills/ponytail/SKILL.md`): "thang 6 bậc" chọn giải pháp nhỏ nhất + danh sách "never cut" + luật test + ghi chú rủi ro cuối câu trả lời + quy ước comment `shortcut:`. Phần còn lại (15+ adapter, band, statusline, board) là vỏ bọc.
2. Chi phí ngữ cảnh rất rẻ: Claude Code nhận ~0.7k token lúc SessionStart (+ ~0.5k codebase map nếu repo có code, + ~0.46k mô tả skill), **0 token mỗi lượt** (UserPromptSubmit chỉ lên tiếng khi gõ `/ponytail …`), +~0.76k cho mỗi subagent. Các lệnh review/audit/task-to-pr chỉ tốn khi gọi (1.3k–2.1k).
3. Benchmark của tác giả khá công phu (claude -p headless, 39 task × 5 run × 3 arm, hidden checks có good/bad ref + selftest — tôi chạy selftest: pass hết), nhưng **do chính tác giả thiết kế, chạy, chấm (LLM judge cùng hãng), không công bố dữ liệu thô**, Bash bị tắt, chỉ một model. Con số -53% code / -26% cost là claim, chưa kiểm chứng độc lập trong phiên này.
4. Giá trị cao nhất cho bài toán của ta: (a) ghi chú cuối câu "Not checked / Risk" — chống "đoán bừa mà nói chắc"; (b) never-cut + luật test — giữ an toàn khi ép code ngắn; (c) cơ chế tiêm lại ruleset sau compact và vào subagent. Ponytail **không** giải bài toán "agent quét cả repo" (map regex 2000 ký tự, yếu trên repo lớn) — để graphify lo.
5. Đề xuất: lấy ngay bản rule rút gọn (~110–290 token, đã soạn ở cuối) + hook SessionStart(compact)/SubagentStart tự viết; để sau: review skill (viết gọn lại), debt (thành script), method benchmark; bỏ: levels, band, statusline, task-to-pr, gain/help, adapter đa agent.

---

## Cài đặt & chạy thử

### Cách cài thật cho Claude Code
`repo:INSTALL.md:7-15`: `/plugin marketplace add DietrichGebert/ponytail` rồi `/plugin install ponytail@ponytail`. Plugin nằm ở `~/.claude/plugins/cache/ponytail/ponytail/<version>/`, **không thêm file nào vào project**. Manifest `repo:.claude-plugin/plugin.json` khai báo:
- `hooks`: `hooks/claude-codex-hooks.json` (SessionStart / SubagentStart / UserPromptSubmit, chạy node qua `CLAUDE_PLUGIN_ROOT`) và `hooks/claude-band.json` (module UI `band/register.tsx`).
- `userConfig`: ledger CSV, webhook URL/token, sendNames (cho band).
- Skills tự phát hiện từ `skills/` (7 skill). Thư mục `commands/*.toml` là định dạng Gemini/Qwen — **Claude Code không dùng**; ở Claude Code các lệnh `/ponytail-review`… chính là skill.

### Bản tương đương cấp project (đã cài vào branch này)
| File trong `wt:` | Nguồn | Ghi chú |
|---|---|---|
| `.claude/skills/{ponytail,ponytail-review,ponytail-audit,ponytail-debt,ponytail-gain,ponytail-help,ponytail-task-to-pr}/SKILL.md` | `repo:skills/*/SKILL.md` | nguyên văn |
| `.claude/hooks/ponytail-{activate,subagent,mode-tracker,instructions,config,runtime,map}.js`, `ponytail-statusline.sh` | `repo:hooks/` | nguyên văn; `ponytail-instructions.js` đọc `__dirname/../skills/ponytail/SKILL.md` nên đặt hooks ở `.claude/hooks/` là trỏ đúng `.claude/skills/ponytail/SKILL.md` |
| `.claude/hooks/PONYTAIL-LICENSE` | `repo:LICENSE` | MIT |
| `.claude/settings.json` | tự viết theo `repo:hooks/claude-codex-hooks.json` | thay `CLAUDE_PLUGIN_ROOT` bằng `$CLAUDE_PROJECT_DIR/.claude/hooks/...` |

Khác biệt so với cài plugin thật:
- Không có **band** (module `claude-code` mod API, chỉ chạy khi load dạng plugin, cần Claude Code ≥ 2.1.290 — `repo:README.md:138`), không có `userConfig`, không có `ponytail-band-import.js` (86 KB).
- Tên lệnh: plugin cho `/ponytail` (Claude Code không namespace) — bản project cũng là `/ponytail`, giống nhau.
- Không thêm `CLAUDE.md`/`AGENTS.md`: plugin Claude Code cũng không thêm; ruleset đến qua hook SessionStart. `AGENTS.md` (2.7 KB, `repo:AGENTS.md`) chỉ dành cho agent không có hook (Codex fallback, Cursor, Gemini, Qoder…). Thêm nó vào Claude Code sẽ **nạp trùng** ruleset.
- Hook vẫn ghi state **ngoài repo**: `$CLAUDE_CONFIG_DIR/.ponytail-active`, `…/ponytail-modes/<sha256(projectDir)>`, `.ponytail-statusline-nudged`, bản copy `ponytail-statusline.sh` (`repo:hooks/ponytail-activate.js:53-58,113-131`; `repo:hooks/ponytail-runtime.js:54-71`).

### Chạy thử hook (không cần Claude Code)
Chạy với `CLAUDE_CONFIG_DIR`/`XDG_CONFIG_HOME` trỏ vào scratchpad, `CLAUDE_PROJECT_DIR=wt:`. Kết quả:

| Payload | Kết quả stdout | bytes | ~token |
|---|---|--:|--:|
| SessionStart `{"source":"startup"}` lần đầu | `PONYTAIL MODE ACTIVE — level: full` + thân SKILL.md (bỏ frontmatter, chỉ giữ dòng bảng của level hiện tại) + **"STATUSLINE SETUP NEEDED … Proactively offer to set this up"** | 3300 | 825 |
| SessionStart lần sau (đã nudge) | ruleset | 2861 | 715 |
| SessionStart, default lite / ultra | ruleset, chỉ khác 2 dòng (header + 1 dòng bảng) | 2916 / 2930 | 729 / 732 |
| SessionStart `{"source":"compact"}` sau khi "stop ponytail" | rỗng (giữ trạng thái off) | 0 | 0 |
| UserPromptSubmit `"add a login form"` | rỗng | 0 | 0 |
| UserPromptSubmit `"/ponytail ultra"` | `PONYTAIL MODE CHANGED — level: ultra` | 38 | 9 |
| UserPromptSubmit `"/ponytail"` (đang bật) | `PONYTAIL MODE ACTIVE — level: ultra` | 37 | 9 |
| UserPromptSubmit `"stop ponytail"` | `PONYTAIL MODE OFF` | 17 | 4 |
| SubagentStart (mode bật) | JSON `hookSpecificOutput.additionalContext` = ruleset | 3057 | 764 |
| SubagentStart (mode off) | rỗng | 0 | 0 |

Worktree này không có mã nguồn nên codebase map rỗng. Chạy `ponytail-map.js` trên các repo tham chiếu khác: luôn ~1.6–2.1 KB (~400–530 token, trần `PONYTAIL_MAP_CHARS=2000`), 144–197 ms trên repo 4.8k–5.9k file; repo lớn bị cắt ("160 more folders not listed" trên claude-mem, "30 more" trên gstack).

Test của repo: `node --test tests/hooks.test.js tests/map.test.js tests/activation-map.test.js tests/commands.test.js` → 12/12 pass. Benchmark `python3 run.py --selftest` (không gọi API) → "all instruments valid" (36 cặp good/bad ref + aggregate + plugin_dir + tree_kill).

**Chưa chạy**: một phiên Claude Code thật (`claude -p`) có hook — để không tốn API của người dùng và không ghi vào `~/.claude`. Vì vậy chưa xác minh: model có gọi lại skill `ponytail` (nạp trùng ~875 token) khi ruleset đã có sẵn hay không; hành vi thật của câu trả lời.

---

## Cơ chế chi tiết

### 1. Prompt lõi `repo:skills/ponytail/SKILL.md` (52 dòng, 3496 bytes)
- **Persona + đầu ra** (dòng 15): "lazy senior developer… solve the whole problem with the least new code. **End your reply with one or two lines: what you skipped or did not check, and any risk the user must know.**"
- **Before you write** (dòng 21): đọc task và code liên quan, liệt kê mọi nơi thay đổi phải chạm tới (callers, tests, fixtures, config, exports), kiểm tra cái gì có thể vỡ cho người dùng. "That is scope. Extra features are not."
- **Thang 6 bậc** (dòng 25-32) — lấy phương án *đầu tiên* chạy đủ: (1) có cần tồn tại không → bỏ và nêu tên trong 1 dòng; yêu cầu mơ hồ → bản nhỏ nhất; (2) đã có trong codebase → dùng như code xung quanh; (3) stdlib/platform (house component thắng native widget); (4) dependency đã cài, không thêm dep cho vài dòng; (5) một dòng dễ đọc; (6) code tối thiểu.
- **Luật phụ** (dòng 34-42): lười về giải pháp, không lười về hoàn thành (sửa cả callers/tests/fixtures bị vỡ); cấm abstraction/wrapper/option/config "for later"; giữ cấu trúc sẵn có; diff ngắn nhất *sau khi* biết hết phạm vi, one-liner khó đọc không tính là ngắn; comment chỉ "why"; **bug fix: grep mọi caller, sửa root cause một lần ở code chung** (dòng 38); code di chuyển giữ nguyên validation; cùng kích thước thì chọn bản đúng edge case.
- **Luật test** (dòng 41): logic không tầm thường (branch, loop, parser, tiền, security, script/app mới) phải để lại **một** test nhỏ hoặc self-check bằng `assert`; thay đổi tầm thường thì không.
- **`shortcut:` comment** (dòng 42): `shortcut: <the limit>, <when to upgrade>` — biến đường tắt thành nợ có ghi chép, review/audit coi đó là "quyết định, không phải finding", `/ponytail-debt` gom lại.
- **Never cut** (dòng 44): validation ở trust boundary, error handling chống mất dữ liệu, security, accessibility, calibration phần cứng, mọi thứ user yêu cầu.
- **Levels** (dòng 46-52): lite = làm đúng yêu cầu, chỉ *gợi ý* bản nhỏ hơn; full = mặc định; ultra = phản biện cả yêu cầu trước khi làm. Lọc theo level do `repo:hooks/ponytail-instructions.js:11-41` (chỉ giữ dòng bảng `| **<level>** |` khớp). **Thực tế 3 level chỉ khác nhau 1 dòng** — toàn bộ thang và luật vẫn áp dụng ở lite.

### 2. Giữ "luôn bật" bằng hook (`repo:hooks/claude-codex-hooks.json`)
- **SessionStart** (matcher `startup|resume|clear|compact`) → `ponytail-activate.js`: ghi flag mode (dòng 53-58), in ruleset theo level (61), nối codebase map với timeout 3 s (66-71), nudge statusline đúng một lần (73-164). Khi `source=compact` thì đọc lại mode đang chạy thay vì reset (176-194) → **ruleset được tiêm lại sau khi compact**, đây là điểm quan trọng để luật không "rơi" khỏi context dài.
- **SubagentStart** → `ponytail-subagent.js`: SessionStart không tới subagent, nên tiêm lại ruleset dạng JSON `hookSpecificOutput` (`repo:hooks/ponytail-runtime.js:157-161`); có thể giới hạn bằng regex `PONYTAIL_SUBAGENT_MATCHER` (dòng 10-35 của file subagent).
- **UserPromptSubmit** → `ponytail-mode-tracker.js`: chỉ phản ứng với `/ponytail …`, `stop ponytail`, `normal mode` (match nguyên câu, `repo:hooks/ponytail-config.js:82-85`); với prompt thường in rỗng. Riêng Qoder (không có SessionStart) thì tiêm ruleset **mỗi lượt** (dòng 180-199).
- State theo project: `ponytail-modes/<sha256(CLAUDE_PROJECT_DIR)>` (`repo:hooks/ponytail-runtime.js:46-71`). Mọi hook "fail open", timeout 1 s để không treo phiên (nhiều bản sửa lỗi Windows #443/#790).
- **Codebase map** `repo:hooks/ponytail-map.js`: `git ls-files` + regex mỗi ngôn ngữ lấy tên top-level def/class/export, một dòng mỗi thư mục, ưu tiên thư mục tên util/lib/service/component…, trần 2000 ký tự. Phục vụ bậc 2 "đã có trong codebase". Tự nhận là "regex, not a parser" (dòng 9-10).

### 3. Chuyển mode
`/ponytail lite|full|ultra|off`, `/ponytail default <mode>` (ghi `~/.config/ponytail/config.json`), `stop ponytail`/`normal mode`. Trên Claude Code, `/ponytail ultra` vừa chạy hook (in 1 dòng xác nhận) vừa **nạp skill `ponytail`** (toàn bộ SKILL.md ~875 token) — tức là mỗi lần đổi level tốn thêm một bản ruleset trong context. Biến môi trường `PONYTAIL_DEFAULT_MODE`, `PONYTAIL_MAP=0`, `PONYTAIL_MAP_CHARS`.

### 4. Các lệnh on-demand
- `/ponytail-review` (`repo:skills/ponytail-review/SKILL.md`, 5.3 KB): đọc diff *và* code liên quan (callers, callee, tests, README để đoán tải), tìm theo thứ tự bug → risk → scale → thiếu test → speed → lean. Luật chất lượng: **"Every finding needs a concrete case… No case, no finding"** (dòng 61-62), re-read để xác nhận, `shortcut:` không phải finding, không style taste. Output: "What this change does", nhóm Must/Should/Nice, mỗi finding 4 ý (What/Problem/Fix/If we skip it), "Verdict", "Lean: -N lines", **"Not checked:"**. Không sửa code. Bản rút gọn cho Gemini (`repo:commands/ponytail-review.toml`, 2.2 KB) cho thấy nội dung nén được ~60%.
- `/ponytail-audit` (5.4 KB): như review nhưng cho cả repo; "Big repo: go deep where a mistake costs the most… Say which parts you did not read" (dòng 27-28); tối đa 20 finding.
- `/ponytail-debt` (1.8 KB): `git grep` các comment `shortcut:`/`ponytail:` → sổ nợ, gắn tag `no-trigger` cho comment không có điều kiện nâng cấp.
- `/ponytail-task-to-pr` (8.3 KB, `disable-model-invocation: true`): worktree → branch → code → `gh pr create` → tối đa 10 vòng review, mỗi vòng **một agent mới không thấy hội thoại** chạy ponytail-review, post inline comment, rồi agent chính phân loại Real issue / False positive / Intended, sửa, trả lời, resolve. Có danh sách "decisions" để reviewer không lặp lại finding đã bác.
- `/ponytail-gain`, `/ponytail-help`: thẻ hiển thị số benchmark / bảng lệnh (marketing + tham chiếu).

### 5. "Band" (theo dõi chi phí) — `repo:hooks/band/*`, `repo:README.md:132-146`
Module UI cho Claude Code (mod API `claude-code`, `register.tsx`): hiện trên prompt chi phí task, token, thời gian agent, tỉ lệ reuse vs code mới (đếm definition), test pass sau thay đổi cuối; nút đổi level/chạy review. Ghi CSV `~/.config/ponytail/band/<project>.csv`, board HTML local, tùy chọn webhook. `/ponytail band import` đọc transcript cũ. **Không vào context model** (chỉ các dòng xác nhận ~20–40 token khi bật/tắt). Code lớn (band-import 86 KB, ledger có lock đa tiến trình).

### 6. Benchmark harness (`repo:benchmarks/`)
- **Single-shot cũ** (promptfoo, `promptfooconfig*.yaml`, 5 task, 10 run): baseline là model trần trả lời kèm văn xuôi → tác giả tự thừa nhận số -80–94% bị thổi phồng (`repo:benchmarks/README.md`, mục "Read this number honestly"; issue #126).
- **Agentic** (`repo:benchmarks/agentic/run.py`): mỗi ô = một phiên `claude -p` headless trong thư mục tạm, `--setting-sources project,local --strict-mcp-config --disallowedTools Bash --permission-mode bypassPermissions` (dòng 319-323), plugin nạp bằng `--plugin-dir` (dòng 365-366), mọi arm cùng `--append-system-prompt NO_RUN` (dòng 75-77: "chỉ viết code, không chạy"). Arms: baseline, ponytail, ponytail2, caveman, yagni, yagni-oneliner, brief, concise (dòng 33-42).
- **Task** (`tasks.py`, 45 task định nghĩa; bản 2026-10-07 dùng 39): 12 ticket trên full-stack-fastapi-template @ `cd83fc1` (đo `git diff`), 18 task "surgical" có **hidden check** chạy code thật với input đối kháng (path traversal, SQL injection, HMAC, rate-limit theo client, CSV hỏng, reuse helper sẵn có, sửa shared function, rename lan tới fixture…), 9 task mở "build me / show me". Mỗi hidden check có ref `good` và `bad` (bad = đúng happy path, sai đúng chỗ cần đo) và `--selftest` bắt buộc trước khi tốn API.
- **Thống kê** (`repo:benchmarks/results/2026-10-07-agentic.md:32-34`): median 5 run mỗi task, chia cho baseline, geometric mean qua các task, bootstrap 95% CI, sign test.
- **Chấm phụ**: completeness judge LLM 0–3 cho task không có check (`complete.py`, rubric dòng 41-52, selftest complete > stub), judge so sánh câu trả lời mù thứ tự (`answer.py`), mutation test chèn bug vào code agent viết để đo test có bắt được không.

---

## Chi phí ngữ cảnh

Ước lượng bytes/4. "Always-on" = trả mỗi phiên dù không dùng; "per turn" = mỗi lượt người dùng.

| Thành phần | Khi nào vào context | bytes | ~token | Loại |
|---|---|--:|--:|---|
| Ruleset SessionStart (full) | đầu phiên, sau `/clear`, `resume`, **mỗi lần compact** | 2861 | 715 | always-on |
| Ruleset lite / ultra | như trên | 2916 / 2930 | 729 / 732 | always-on |
| Codebase map | cùng SessionStart, nếu repo có code | 0–2100 | 0–530 | always-on |
| Nudge statusline | chỉ phiên đầu tiên (hoặc khi path statusline hỏng) | 439 | 110 | một lần |
| Danh sách skill (name+description của 6 skill model-invocable; task-to-pr bị ẩn) | system prompt mọi phiên | ~1840 | ~460 | always-on |
| **Tổng always-on (Claude Code, full, repo có code)** | | | **~1.2–1.7k** | |
| UserPromptSubmit, prompt thường | mỗi lượt | 0 | 0 | per turn |
| UserPromptSubmit `/ponytail <level>` / stop | khi gõ | 17–38 | 4–9 | on-demand |
| …kèm nạp skill `ponytail` khi gõ `/ponytail …` | khi gõ | 3496 | ~875 | on-demand |
| SubagentStart | **mỗi subagent** | 3057 | 764 | per subagent |
| `/ponytail-review` | khi gọi | 5314 | ~1330 | on-demand |
| `/ponytail-audit` | khi gọi | 5417 | ~1350 | on-demand |
| `/ponytail-task-to-pr` | khi gọi (+ mỗi vòng review agent nạp review skill ~1.3k) | 8334 | ~2080 | on-demand |
| `/ponytail-debt` | khi gọi | 1769 | ~440 | on-demand |
| `/ponytail-gain` / `/ponytail-help` | khi gọi | 2164 / 3361 | ~540 / ~840 | on-demand |
| Qoder/Pi/Kimi (host không có SessionStart) | **mỗi lượt** | ~2900 | ~725 | per turn (không áp dụng Claude Code) |
| Band, statusline, board | không vào context | – | 0 | UI |

Nhận xét:
- Chi phí lõi nhỏ và phần lớn được prompt cache; tác giả cũng ghi nhận trên model OpenAI có reasoning thì ruleset + suy nghĩ thêm làm **tăng** chi phí 26–39% (`repo:benchmarks/results/2026-06-17-cost-verification.md:12-16`).
- Chỗ tốn "ẩn": mỗi subagent +764 token; phiên dài compact nhiều lần thì mỗi lần +715; đổi level nạp lại cả skill. Map tốn ~500 token nhưng trên repo lớn chỉ liệt kê vài chục thư mục chọn gần như theo tên.

---

## Benchmark: phương pháp & độ tin cậy

### Claim của tác giả (chưa kiểm chứng lại trong phiên này)
`repo:README.md:37-43`, `repo:benchmarks/results/2026-10-07-agentic.md:38-57`: so với không skill, Ponytail 5 cho **-53% dòng code [-63..-41], -45% output token, -26% cost [-36..-16], -41% thời gian**, rẻ hơn ở 30/38 task; hidden checks 87/90 vs 86/90; "test where the logic needs one" 98% vs 68%; mutation bắt được 66% vs 46% (nhưng *khi có test* thì no-skill bắt tốt hơn: 77% vs 69%). Chi phí trung bình/phiên $0.200 → $0.142.

### Điều tôi đã kiểm chứng
- Harness tồn tại, chạy được: `--selftest` pass toàn bộ 36 cặp good/bad ref → các hidden check thật sự phân biệt được bản đúng/bản "lười sai chỗ".
- Cách cô lập arm (`--setting-sources project,local`, `--plugin-dir`, tắt CLAUDE.md và auto-memory) là hợp lý; tác giả công khai lỗi nhiễm chéo trước đó (`2026-06-18-agentic.md`, mục "A contamination bug").
- Bảng per-task (dòng 133-173) nhất quán với headline: lợi lớn đến từ task frontend "over-build" (datepicker 335→10 dòng, wizard 311→90, command 319→131) và "build me an app"; task backend/surgical gần như không đổi (cache 11/11/11, reuse-money 9/9/9).

### Điểm làm giảm độ tin cậy
| Vấn đề | Chi tiết |
|---|---|
| Ai làm | Tác giả tự thiết kế task, tự chạy, tự viết judge; không có preregistration. |
| Dữ liệu thô | `benchmarks/agentic/runs/` bị `.gitignore` → không thể `--rescore` hay kiểm lại; chỉ có bảng tóm tắt. |
| Mẫu | 5 run/ô, 39 task, **một model** (Opus 5.5, default effort), một CLI version. CI tính trên median-per-task nên ổn với 39 task, nhưng biến thiên frontend lớn (tác giả tự nói 300–570 dòng cho một build). |
| Chọn task | `tasks.py` có 45 task, bản công bố dùng 39 (bỏ vibe-adventure, jsonconf, logparse, rename, restapi, scraper) — không giải thích. |
| "Dạy theo đề" | Nhiều hidden check đo đúng luật trong SKILL.md (reuse-slug/reuse-money ↔ bậc 2; trace-* ↔ "grep every caller"; scope-rename ↔ "finish callers/fixtures"); luật được tinh chỉnh bằng chính các probe này (`2026-06-22-issue-245-217-comprehension.md`). Kết quả an toàn ngang nhau (no-skill cũng 86/90) nên ít nhất không có cáo buộc ngược. |
| Điều kiện phi thực tế | **Bash bị tắt** cho mọi arm: agent không được chạy test/debug. Ở đời thực, agent chạy test → lượt và chi phí khác. Một benchmark độc lập (Cursor SDK) thấy ponytail **tăng** tool call/chi phí ở task lớn ép hoàn thành (`repo:benchmarks/README.md`, mục Independent benchmarks; issue #121). |
| Judge | LLM cùng hãng (completeness: Opus; so sánh reply: Sonnet; mặc định trong code `judge.py:26` là model cũ hơn) — có selftest nhưng không có người chấm. So reply: ponytail **không thắng** no-skill (82:106, p=0.09). |
| Đối chứng prompt ngắn | Arm "Follow YAGNI…" chỉ chạy ở đợt 2026-06 (Haiku 4.5, n=4): yagni-oneliner giảm cost -21% gần bằng ponytail -20% trên task feature, nhưng rớt 1 guard an toàn (95% vs 100%) và giảm code ít hơn (-33% vs -54%). Đợt headline Opus không có arm này → **chưa biết** một rule 100 token đạt bao nhiêu phần của -26%. |
| Không chuyển giao | Llama 3.2 local: ponytail viết *nhiều* code hơn (137 vs 109 dòng); OpenAI reasoning model: đắt hơn 26–39%. |

Kết luận: số liệu đáng tin ở mức "định hướng": trên model Claude mạnh, ruleset giảm rõ rệt việc over-build ở task mở/frontend mà không làm giảm điểm an toàn trên bộ kiểm thử của tác giả. Con số chính xác (-26% cost) không nên trích như sự thật cho toolkit của ta.

---

## Điểm ăn tiền

1. **Ghi chú cuối câu trả lời "đã bỏ qua / chưa kiểm tra / rủi ro"** (SKILL.md:15; review/audit có "Not checked:"). Rẻ (~40 token), đánh thẳng vào vấn đề (2) của ta: buộc agent nói ra chỗ nó *không biết* thay vì đoán rồi khẳng định. Judge của tác giả cũng nêu đây là lý do Ponytail 5 thắng v4.13.
2. **Never-cut list + luật test**: là "phanh" cho mọi chỉ thị "viết ít". Dữ liệu 2026-06 cho thấy prompt "YAGNI + one-liner" không có phanh thì rớt guard. Đây là phần đáng giữ nguyên nhất.
3. **Thang chọn giải pháp, bậc 2 "đã có trong repo"** + "bug fix: grep mọi caller, sửa root cause ở code chung": giảm code trùng lặp, giảm fix sai chỗ — hai nguồn hay gây "code hỏng" khi context thiếu.
4. **Tiêm lại khi compact + tiêm vào subagent**: hai kỹ thuật nhỏ nhưng là lý do luật "luôn bật" thật sự; nhiều toolkit chỉ dựa vào CLAUDE.md nên subagent không nhận được.
5. **Quy ước `shortcut: <limit>, <when to upgrade>`** + `/ponytail-debt`: đường tắt có chủ đích trở thành nợ grep được; reviewer biết đâu là quyết định.
6. **Review "No case, no finding"** + format 4 ý + "Not checked": chống review ảo (một dạng hallucination).
7. **Phương pháp benchmark**: good/bad ref + selftest trước khi tốn API, `claude -p` cô lập arm, đo trên `git diff`, mutation test — có thể tái dùng để đo toolkit của ta.
8. Chi phí always-on thấp (~0.7k lõi), 0 token mỗi lượt trên Claude Code.

## Hạn chế

- **Không giải bài toán quét repo lớn.** "Before you write" và "grep every caller" thậm chí khuyến khích đọc *thêm*. Codebase map là regex, trần 2000 ký tự, sắp theo tên thư mục; trên repo 5k file bỏ 160 thư mục. Graphify (context layer) mới là lời giải.
- **Levels gần như vô nghĩa** về nội dung (khác 1 dòng), nhưng kéo theo flag file, hash theo project, xử lý Windows, 15 adapter host… — phần lớn độ phức tạp của repo là vỏ bọc.
- Đổi level nạp lại toàn bộ skill; mỗi subagent +764 token (có `PONYTAIL_SUBAGENT_MATCHER` nhưng mặc định tiêm tất cả).
- Hook SessionStart lần đầu **yêu cầu agent chủ động đề nghị sửa `~/.claude/settings.json`** (statusline nudge) — hành vi ngoài phạm vi task, không phù hợp toolkit của ta.
- Band: webhook gửi dữ liệu task ra ngoài (mặc định tắt), đọc transcript cũ, phụ thuộc mod API riêng của Claude Code — nặng và không liên quan mục tiêu.
- Trên model yếu/khác hãng hiệu quả không chuyển giao (xem bảng benchmark). Persona "lazy" có thể làm agent cắt phần xử lý lỗi thông thường: benchmark độc lập KuldeepB19 ghi "trims everyday bad-input handling on 5/24 tasks" (`repo:benchmarks/README.md`, bảng Independent benchmarks).
- Benchmark tắt Bash: chưa có bằng chứng về hành vi khi agent được chạy test thật — trùng đúng kịch bản ta quan tâm.

---

## Đề xuất áp dụng

| Phần | Lấy khi nào | Lý do | Công sức | Dùng lại hay tự viết |
|---|---|---|---|---|
| Rule rút gọn (thang + never-cut + test + shortcut + ghi chú rủi ro) | **Ngay** | Lõi giá trị, ~110–290 token always-on | Thấp (0.5 ngày, kèm thử A/B nhỏ) | Tự viết lại gọn (nội dung MIT, ý tưởng lấy từ SKILL.md) |
| Dòng cuối "Not checked · Risk" | **Ngay** (nằm trong rule) | Chống đoán bừa; rẻ nhất | Rất thấp | Tự viết |
| Hook SessionStart có matcher `compact` để tiêm lại rule | **Ngay** | Rule sống sót qua compact | Thấp (1 script ~20 dòng) | Tự viết (tham khảo `ponytail-activate.js:176-194`) |
| Hook SubagentStart tiêm rule (JSON `hookSpecificOutput`) | **Ngay** | Subagent không nhận SessionStart/CLAUDE.md của phiên cha | Thấp | Tự viết (tham khảo `ponytail-subagent.js`, `ponytail-runtime.js:157-161`); tiêm bản rút gọn, có thể lọc theo `agent_type` |
| Quy ước `shortcut:` | Ngay (trong rule) | Nợ kỹ thuật grep được | 0 | Dùng lại quy ước |
| `/debt` | Sau | Hữu ích nhưng chỉ là `git grep` | Rất thấp | Tự viết thành **script** (0 token) thay vì skill |
| Review skill (concrete case, 4 ý, Not checked, Verdict) | Sau, khi có workflow layer | Giá trị cao, on-demand; nhưng superpowers cũng có review — chọn một | Trung bình | Tự viết bản nén (~500 token, như `commands/ponytail-review.toml`), lấy các luật "No case, no finding", "re-read to confirm", "shortcut is a decision" |
| Audit skill | Sau / tùy chọn | Trùng review ở quy mô repo; nên dựa trên graphify để không quét cả repo | Trung bình | Tự viết, ghép với context layer |
| Phương pháp benchmark (`claude -p`, `--plugin-dir`, good/bad ref + selftest, mutation) | Sau (khi có bản toolkit chạy được) | Cần để chứng minh toolkit giảm token/không tăng lỗi; nhớ **bật Bash** để sát thực tế | Trung bình–cao, tốn API | Dùng lại một phần code `benchmarks/agentic` (MIT) và task an toàn; thêm arm "rule rút gọn" |
| Codebase map | Bỏ (hoặc fallback khi chưa có graphify) | Graphify làm tốt hơn; regex 2000 ký tự yếu trên repo lớn | Thấp | Nếu cần, dùng lại `ponytail-map.js` nguyên văn |
| Levels lite/full/ultra, `/ponytail default` | Bỏ | Khác nhau 1 dòng; chỉ cần công tắc bật/tắt | – | – |
| Task-to-PR | Bỏ (workflow layer = superpowers) | Ý tưởng "reviewer mới mỗi vòng + danh sách decisions" đáng ghi nhận cho superpowers-layer | – | – |
| Band, board, statusline, nudge, webhook | Bỏ | Không vào context, nặng, có rủi ro dữ liệu; nếu cần đo chi phí dùng công cụ đọc transcript (vd. ccusage) | – | – |
| `/gain`, `/help` | Bỏ | Marketing | – | – |
| Adapter 15 host (`.cursor`, `.qoder`, `.kiro`, opencode, pi…) | Bỏ ở giai đoạn đầu | Ngoài phạm vi; chỉ tham khảo `docs/agent-portability.md` nếu sau này hỗ trợ đa agent | – | – |

---

## Bản rule rút gọn đề xuất

### Bản A — đầy đủ (~290 token theo bytes/4, thực tế khoảng ~250)
Dùng làm nội dung tiêm qua SessionStart/SubagentStart (hoặc một khối trong CLAUDE.md nếu không dùng hook):

```markdown
## Lean change (always on)
- Scope first: read the task and the code it touches; list every caller, test, fixture and config the change must reach. Bug fix: grep all callers of the function, fix the root cause once in the shared code.
- Take the first option that fully works: (1) not needed → skip it, name it in one line; (2) already in this repo → reuse it the way nearby code does; (3) stdlib/platform; (4) an installed dependency (never add one for a few lines); (5) the minimum new code that a reader gets at a glance.
- No unrequested abstraction, option, config, wrapper or "for later" code. Keep the repo's structure. Lazy about the solution, never about finishing the change.
- Never cut: validation at trust boundaries, error handling that prevents data loss, security, accessibility, anything the user asked for. Moved code keeps its checks.
- New non-trivial logic (branch, loop, parser, money, security) leaves one small test or assert.
- A deliberate limit gets a comment `shortcut: <limit>, <when to upgrade>`.
- End each reply with one line: `Not checked: … · Risk: …` (write "none" if none). Never claim something works that you did not run or read.
```

### Bản B — tối thiểu (~110 token)
Cho subagent hoặc khi ngân sách rất chặt:

```text
Lean: scope first (every caller/test/config the change touches; bug → fix root cause in shared code). Prefer: skip it > reuse repo code > stdlib > installed dep > minimal new code. No unrequested abstraction/options/deps. Never cut validation, data-loss handling, security, accessibility, or anything asked. Non-trivial logic → one small test. Known limit → `shortcut: <limit>, <upgrade when>`. End reply: `Not checked: … · Risk: …`.
```

Câu cuối của bản A ("Never claim something works that you did not run or read") là phần **ta thêm**, không có trong ponytail, nhắm thẳng vấn đề hallucination.

### Mất gì so với bản gốc (~715 token)
- Persona "lazy senior developer / the best code is the code never written" — chưa rõ persona đóng góp bao nhiêu vào hiệu quả; tác giả không đo tách riêng.
- Bậc "một dòng" và lưu ý "one-liner phải đọc được ngay" (chỉ còn gộp vào bậc 5), "house component beats a native widget", "keep values in the form the platform gives you".
- "Yêu cầu mơ hồ → bản nhỏ nhất làm được việc chính", "between options of equal size, take the one correct on edge cases", "comment only the why", "calibration real hardware needs".
- Ba level (lite/ultra) — mất khả năng "phản biện yêu cầu" (ultra); nếu cần, thêm một câu khi user bật chế độ đó.
- Các câu giải thích ("That is scope. Extra features are not.") giúp model hiểu ý định; bỏ đi có thể làm luật bị áp dụng máy móc hơn.
- **Chưa có bằng chứng** bản rút gọn giữ được hiệu quả: dữ liệu duy nhất (2026-06, Haiku, n=4) cho thấy prompt 7 từ đạt phần lớn lợi ích chi phí nhưng mất an toàn; bản A giữ never-cut để tránh đúng lỗ hổng đó. Nên chạy một A/B nhỏ bằng harness của ponytail (arm `ponytail` vs arm `--append-system-prompt <bản A>`) trên các task an toàn + vài task `tmpl-fe-*` trước khi chốt.
