# Phân tích superpowers (obra/superpowers): tầng quy trình

Nguồn: bản clone nông, commit `522986d` (v7.1.0, 2026-12-11). Mọi đường dẫn `skills/...`, `hooks/...` dưới đây tính từ gốc repo superpowers. Trong worktree này, cùng nội dung nằm ở `.claude/skills/...` và `.claude/hooks/...`.
Quy ước: **token ≈ bytes/4** (nội dung skill là tiếng Anh nên ước lượng này khá sát, sai số khoảng ±15%).
Phân biệt rõ hai loại thông tin: **[ĐÃ KIỂM]** là tôi tự chạy hoặc tự đo; **[TÁC GIẢ NÓI]** là số liệu hoặc tuyên bố lấy từ README, RELEASE-NOTES hay docs/specs mà tôi chưa kiểm chứng lại.

---

## Tóm tắt

1. superpowers là **một bộ skill markdown cộng với một hook SessionStart**. Hook bơm nguyên văn `using-superpowers` (khoảng 850 token) vào mọi phiên, với "luật 1%": cứ nghi là có skill liên quan thì phải gọi skill đó trước khi làm bất cứ việc gì. Chuỗi bắt buộc là brainstorming → spec → writing-plans → (worktree) → subagent-driven-development hoặc executing-plans → review → finishing.
2. Phần chống code hỏng **hiệu quả nhất trên mỗi token** lại không phải đoạn văn dài nào. Nó gồm: **plan có `Interfaces` và `Global Constraints`, mỗi bước kèm lệnh và `Expected:`**; **script cắt đúng phần việc của một task (`task-brief`)**; **script chỉ ghi task là xong khi test thật sự pass (`task-done`)**; **ledger trên đĩa để không mất tiến độ khi bị compact**; và **một lượt review bằng ngữ cảnh mới ở cuối nhánh, đưa diff qua file**.
3. Phần đắt là SDD với 1 implementer + 1 reviewer cho mỗi task, cộng vòng sửa tối đa 5 lượt. Bản thân văn bản quy trình nạp vào controller cũng đã khoảng **28–35k token** trong một lượt feature đầy đủ, và lượng này bị đọc lại ở mỗi turn. Theo số của tác giả, một run khoảng 10 task tốn khoảng 13M token (đa số là cache read) và khoảng $12.
4. Điểm yếu: ngôn ngữ ép buộc kiểu "EXTREMELY_IMPORTANT / Iron Law / delete code", các file skill sát trần 20KB, brainstorming từng hỏi quá nhiều (chính tác giả thừa nhận và sửa ở v7.1), chạy tự động dài với "Rulings, not stalls" (agent tự quyết thay người dùng). Quan trọng nhất: **nó không giải quyết bài toán quét repo lớn** (implementer vẫn tự đi khám code).
5. Khuyến nghị: lấy **xương sống script và định dạng artefact** (plan schema, task-brief, task-done, ledger, review-package, hợp đồng báo cáo ngắn) rồi **tự viết lại phần prompt ngắn gọn** (TDD, verification, debugging, mỗi phần khoảng 200–400 token). Bỏ bootstrap 1%, visual companion, writing-skills và diagnosing. Dùng quy trình 3 cỡ: nhỏ / feature / feature lớn. Chỉ cỡ lớn mới dùng reviewer cho từng task.

---

## Cài đặt & chạy thử

### Cách cài thật và cách tôi tái lập

- **Cài thật trên Claude Code** là cài plugin: `/plugin install superpowers@claude-plugins-official` (README). Plugin khai báo hook trong `hooks/hooks.json`, chạy `"${CLAUDE_PLUGIN_ROOT}/hooks/run-hook.cmd" session-start` với matcher `startup|clear|compact`. Bản hiện tại **không còn `commands/` hay `agents/`**: lệnh `/brainstorm`, `/write-plan`, `/execute-plan` đã bị gỡ (RELEASE-NOTES:569), và `agents/code-reviewer.md` đã gộp vào `skills/requesting-code-review/code-reviewer.md` (RELEASE-NOTES:612). Toàn bộ sản phẩm chỉ còn **15 skill + 1 hook**.
- **Bản tương đương ở cấp project (nhánh này):**
  - `.claude/skills/<15 skill>/` copy nguyên `skills/`, gồm 85 file, khoảng 477 KB (script, prompt template và file tham chiếu đi kèm)
  - `.claude/hooks/session-start`, `.claude/hooks/run-hook.cmd` copy nguyên
  - `.claude/settings.json` đăng ký SessionStart:
    `CLAUDE_PLUGIN_ROOT="$CLAUDE_PROJECT_DIR/.claude" "$CLAUDE_PROJECT_DIR/.claude/hooks/run-hook.cmd" session-start`
  - `.claude/SUPERPOWERS-LICENSE` (MIT)

### Khác biệt giữa plugin và cài ở cấp project

| Vấn đề | Plugin | Project-level (nhánh này) |
|---|---|---|
| Tên skill | Có namespace `superpowers:brainstorming` | Chỉ là `brainstorming`. Các skill gọi nhau bằng `superpowers:xxx` (ví dụ `brainstorming/SKILL.md:36`, `:320`). Agent vẫn đoán đúng được, nhưng đây là chỗ lệch tên. Tôi chưa kiểm handoff giữa các skill ở chế độ này |
| Biến `CLAUDE_PLUGIN_ROOT` | Harness tự đặt | **Phải tự đặt** trong lệnh hook. Thiếu biến này, script rơi vào nhánh "unknown platform" và in `{"additionalContext": ...}` ở cấp top-level (`hooks/session-start:137-150`). Claude Code đọc `hookSpecificOutput.additionalContext`, nên nhiều khả năng sẽ bỏ qua phần ngữ cảnh. Tôi đã chạy kiểm: không có biến thì ra đúng dạng top-level |
| Cập nhật | `/plugin update` | Phải copy lại thủ công |
| Đường dẫn PLUGIN_ROOT | `hooks/..` = gốc plugin | `.claude/hooks/..` = `.claude`, vừa đúng với `.claude/skills/using-superpowers/SKILL.md` (`hooks/session-start:16-21,36`) nên không cần sửa script |

### Chạy thử [ĐÃ KIỂM]

1. **Chạy hook trực tiếp** với payload SessionStart mẫu: exit 0, in JSON `hookSpecificOutput.additionalContext` dài **3417 bytes (khoảng 854 token)**. Nội dung là `<EXTREMELY_IMPORTANT>You have superpowers. …` + **toàn văn** `using-superpowers/SKILL.md` (kể cả frontmatter) + `</EXTREMELY_IMPORTANT>` (`hooks/session-start:110`). Output lưu ở `analysis/session-start-output.json`.
2. **Bộ test gốc của repo**: `tests/hooks/test-session-start.sh` PASSED (bao gồm "starts no child processes"), `tests/skill-size/test-skill-size.sh` PASS (mọi SKILL.md < 20000 bytes), `tests/claude-code/test-executing-plans-scripts.sh` PASS.
3. **Chạy Claude Code headless (`claude -p`) trong worktree này**, mỗi trường hợp n=1, nên chỉ mang tính minh hoạ:
   - Sự kiện `hook_started`/`hook_response` SessionStart xuất hiện, nghĩa là **cài ở cấp project hoạt động**. Danh sách skill có đủ 15 skill.
   - Prompt "Let's add a tiny CLI todo app": agent **gọi `Skill(brainstorming)` ngay ở turn đầu**, đọc repo, rồi trả lời theo đúng khuôn của skill: nhắc lại yêu cầu, nêu điều đã tìm thấy, đoán mục đích bằng câu "I think…", hỏi **1 câu**, kèm "If I were designing this myself…", và không viết code. Tốn 6 turn, cache_create 24.7k, cache_read 118k, output 1.2k.
   - Đối chứng: cùng prompt nhưng chạy trong thư mục không có superpowers. Agent **lao vào viết code luôn** (tự chọn Python, không hỏi). cache_create 18.4k. Chênh lệch khoảng **6k token ngữ cảnh**, khớp với số đo: hook 0.85k + mô tả skill khoảng 0.7k + brainstorming 4.4k.
   - Prompt sửa một chữ trong README: **không gọi skill nào**, đi thẳng tới Edit. Khớp với `brainstorming/SKILL.md:22-23` ("Everything that matters is in the request… Do it"). Nghĩa là v7.1 không còn ép brainstorm cho thay đổi tí hon, ít nhất trong lần thử này.
4. **Chạy các script của plan trên một repo đồ chơi** (plan 2 task):
   - `sdd-workspace` tạo `.superpowers/sdd/<plan-basename>/` với `.gitignore` chứa `*`, nên `git status` vẫn sạch.
   - `task-start` / `task-brief` sinh brief gồm **header của plan (Goal, Global Constraints, Review Focus) + đúng một task**. Với task cuối, brief dừng trước heading cấp plan tiếp theo và có cảnh báo trên stderr.
   - `task-done … -- <test cmd>`: test pass thì ghi `Task 1: complete (commits a..b, tests: … → exit 0 — 1 passed …)` vào `progress.md`. **Test fail (exit 1) thì không ghi gì** và trả về rc=1. Đây là cổng chặn cứng, không phụ thuộc vào việc model có tự giác hay không.
   - `review-package` sinh một file gồm commit log + stat + `git diff -U10` (785 bytes cho task mẫu).

---

## Cơ chế chi tiết

### 1. Bootstrap: `using-superpowers` làm gì để skill tự kích hoạt

- **Đường bơm vào**: `hooks/hooks.json` → `run-hook.cmd` (file polyglot chạy được cả cmd lẫn sh) → `hooks/session-start` đọc `skills/using-superpowers/SKILL.md` bằng builtin `read` (không fork tiến trình con) rồi bọc trong `<EXTREMELY_IMPORTANT>` (`hooks/session-start:36-60,110`). Hook chạy lại ở `startup|clear|compact`, nên **sau mỗi lần compact quy tắc được bơm lại**.
- **Nội dung** (`skills/using-superpowers/SKILL.md`):
  - `:6-8` `<SUBAGENT-STOP>`: subagent được giao việc cụ thể thì bỏ qua skill này, tránh để subagent tự brainstorm.
  - `:10-16` luật 1%: "If you think there is even a 1% chance a skill might apply… you ABSOLUTELY MUST invoke the skill."
  - `:20` gọi skill **trước mọi phản hồi**, kể cả trước câu hỏi làm rõ và trước khi khám code.
  - `:22` trước khi vào plan mode thì phải brainstorm.
  - `:24` phải thông báo "Using [skill] to [purpose]"; skill có checklist thì tạo một todo cho mỗi mục.
  - `:26-31` ưu tiên process skill (brainstorming, debugging) trước implementation skill.
  - `:33-50` bảng "Red Flags": 12 lối nghĩ tắt bị chặn sẵn ("This is just a simple question", "Let me explore the codebase first"…).
  - `:63-65` CLAUDE.md và chỉ thị trực tiếp của người dùng thắng skill.
- **Cơ chế thật**: Claude Code luôn đưa `name + description` của mọi skill vào danh sách (khoảng 740 token cho 15 skill). Hook bổ sung **luật bắt buộc phải tra danh sách đó**. Description được viết theo kiểu điều kiện kích hoạt ("Use when…", "You MUST use this before any creative work…"), không phải mô tả tính năng. Repo có cả bộ test hành vi kích hoạt bằng prompt thật (`tests/explicit-skill-requests/`, `tests/claude-code/`).

### 2. Các skill trong quy trình

| Skill | Buộc agent làm gì | Artefact / handoff | Trích dẫn |
|---|---|---|---|
| **brainstorming** | Trước tiên tự đánh giá: yêu cầu đã đủ thì làm luôn; tool 1 file thì làm luôn và nói rõ default đã chọn; còn thiếu thì mở hội thoại. "Look before you ask": đọc code trước khi hỏi, không hỏi điều repo đã trả lời. Mỗi lần **chỉ hỏi 1 câu**, câu hỏi phải làm thay đổi thứ sẽ được build. Lần lượt: nêu các cách tiếp cận trong một tin nhắn riêng → chia cỡ việc → viết design doc → được duyệt → gọi writing-plans. **HARD-GATE**: chưa duyệt thì không build gì, kể cả scaffold hay cài dependency | Thay đổi vừa một tin nhắn: không có doc, bản diff đưa ra chính là design. Thay đổi nhỏ: design ngắn. Project: `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, commit theo path. Với project còn có **builder check**: một subagent mới chỉ đọc doc rồi liệt kê những câu hỏi mà nếu đoán sai sẽ hỏng plan | `SKILL.md:17-50` (phân loại), `:52-60`, `:133-146`, `:243-262` (bảng cỡ), `:264-304`, `:306-321` (HARD-GATE); `builder-check-prompt.md:6-23` |
| **writing-plans** | Viết cho "kỹ sư chưa thấy codebase và spec". Map file trước. Task là "đơn vị nhỏ nhất có chu trình test riêng và đáng một lượt review". Mỗi bước là một hành động có kết quả kiểm được (viết test → chạy thấy FAIL → code → chạy thấy PASS → commit). Header bắt buộc: Goal / Architecture / Tech Stack / **Spec path** / **Global Constraints** (giá trị chép nguyên văn từ spec) / **Review Focus** (5 lớp input mà spec ngầm định nhưng chưa có test nào phủ, mỗi lớp phải được gắn thêm test vào task sở hữu). Mỗi task có **Files** + **Interfaces (Consumes/Produces, chữ ký chính xác)**. **Không viết thân hàm**, chỉ ghi chữ ký + assertion. Tự review 5 mục: độ phủ spec, quét từng bước, nhất quán kiểu, Review Focus, tỷ lệ độ dài plan so với spec | `docs/superpowers/plans/YYYY-MM-DD-<feature>.md`. Handoff đưa người dùng chọn giữa **Subagent-driven** và **Native**, kèm đề xuất và lý do | `SKILL.md:10`, `:23-41`, `:52-90`, `:92-138`, `:140-161`, `:163-177`, `:179-204` |
| **using-git-worktrees** | Kiểm `GIT_DIR` so với `GIT_COMMON` xem đã ở trong worktree chưa. Ưu tiên công cụ worktree sẵn có của harness, sau đó mới tới `git worktree add`. **Hỏi người dùng trước khi tạo**. Cài dependency, chạy test để có baseline sạch | Báo cáo "Worktree ready… Tests passing (N)" | `SKILL.md:16-49`, `:55-60`, `:124-162` |
| **subagent-driven-development (SDD)** | Controller **không tự code**. Mỗi task: ghi BASE → `task-brief` → dispatch implementer (model phải ghi rõ) → nhận báo cáo ngắn → `review-package` → dispatch **1 task reviewer** (2 phán quyết: spec + quality) → nếu có Critical/Important hoặc spec ❌ thì vào fix loop → ghi ledger. Hết task: một lượt **final review toàn nhánh** trên model mạnh nhất, đúng một đợt sửa, một lượt re-review có giới hạn phạm vi. "Continuous execution": không dừng hỏi giữa các task. "Rulings, not stalls": tự quyết rồi ghi `Ruling: … — why — cost if wrong`. Chỉ dừng ở 4 trường hợp: thao tác không đảo ngược được, việc nhạy cảm bảo mật, side effect ra ngoài worktree, plan hỏng tới mức mọi hướng đi đều là đoán | Workspace `.superpowers/sdd/<plan>/`: `progress.md` (ledger), `task-N-brief.md`, `task-N-report.md`, `review-*.diff` | `SKILL.md:8-31`, `:101-142`, `:144-179` (chọn model), `:181-324`; `references/*.md` |
| **executing-plans (Native)** | Tự làm tuần tự từng task trong cùng phiên. **Không có reviewer cho từng task**: TDD là cổng chặn của task, ledger là trí nhớ. Có pre-flight scan theo Interfaces. **Hợp đồng hoàn thành**: mọi test mà brief nêu đều đã chạy, mọi dòng `Expected:` đã được so với output thật, mọi chỗ lệch có `Ruling`. `task-done` chạy test rồi mới ghi ledger. Cuối cùng là **một reviewer mới trên model mạnh nhất**, sửa các lỗi Critical/Important trong **một lượt**, mỗi lỗi sửa đều theo RED→GREEN, không có re-review | Dùng chung workspace và ledger với SDD, nên đổi executor giữa chừng được | `SKILL.md:6-47`, `:112-178`, `:180-249`, `:251-313` |
| **test-driven-development** | "Iron Law: NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST". Lỡ viết code trước test thì **xoá đi**. **Verify RED là bắt buộc**: test phải fail đúng lý do. GREEN tối thiểu. Phải chạy **toàn bộ suite của project**, không chỉ file test vừa viết. Kèm bảng 10 lời biện minh. Ngoại lệ (prototype, code sinh tự động, config) phải hỏi người dùng | `writing-good-tests.md` (8.3KB) khi viết hoặc sửa test | `SKILL.md:31-45`, `:113-128`, `:168-193`, `:222-254` |
| **systematic-debugging** | "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST". 4 pha: (1) đọc lỗi, tái hiện, xem thay đổi gần đây, gắn log ở ranh giới các thành phần, truy ngược luồng dữ liệu; (2) tìm ví dụ đang chạy đúng để so; (3) mỗi lần một giả thuyết, một thay đổi; (4) viết test fail rồi mới sửa. **Sau 3 lần sửa thất bại thì dừng và đặt lại câu hỏi về kiến trúc** | `root-cause-tracing.md`, `defense-in-depth.md`, `condition-based-waiting.md` | `SKILL.md:14-20`, `:44-212`, `:191-212` |
| **verification-before-completion** | "NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE". Gate 5 bước: xác định lệnh → chạy → đọc output → đối chiếu → mới được tuyên bố. Câu "should/probably" là cờ đỏ. **Không tin báo cáo "success" của agent**, phải tự xem diff trong VCS | không | `SKILL.md:14-36`, `:38-48`, `:100-104` |
| **requesting-code-review** | Dispatch reviewer với **ngữ cảnh được soạn riêng, không bao giờ đưa lịch sử phiên**. Template yêu cầu: spec là "vision document", điều spec không nói tới thì xét theo kỳ vọng của người dùng hợp lý; danh sách "Declined to judge"; review chỉ đọc; không được spawn thêm reviewer | Báo cáo Strengths / Critical / Important / Minor / Ready to merge | `SKILL.md:8-23`; `code-reviewer.md:33-61`, `:95-151` |
| **receiving-code-review** | Đọc → diễn đạt lại → kiểm chứng với code thật → đánh giá → phản hồi → sửa từng mục. Cấm câu "You're absolutely right!". Có mục chưa rõ thì **dừng toàn bộ** và hỏi trước | không | `SKILL.md:14-57`, `:67-80` |
| **finishing-a-development-branch** | Chạy full suite, fail thì dừng. Phát hiện worktree. **Không xoá file chưa commit** khi chưa hỏi (không trả lời thì giữ lại). Đưa menu đúng 3 lựa chọn (merge / PR / giữ nguyên). Dọn worktree dựa trên nguồn gốc | không | `SKILL.md:14-27`, `:29-41`, `:92-121` |
| dispatching-parallel-agents | Chạy song song cho các miền độc lập (ví dụ nhiều test file fail vì nguyên nhân khác nhau) | | `SKILL.md:16-86` |
| writing-skills / diagnosing-superpowers | Meta: viết skill theo kiểu TDD (chạy kịch bản áp lực trên subagent trước, rồi mới viết skill); phân tích transcript khi superpowers chạy sai | | không đưa vào quy trình |

### 3. Subagent nhận ngữ cảnh gì, và bị giữ lại gì

**Implementer** (`subagent-driven-development/implementer-prompt.md`, phần thân template khoảng 6.4KB, khoảng 1.6k token):
- **Được nhận**:
  - Đường dẫn brief, tức header của plan + đúng một task, do `scripts/task-brief` cắt ra (`SKILL.md:207-220`).
  - 1 dòng về vị trí của task trong dự án.
  - Các interface hoặc quyết định từ task trước mà brief không thể biết.
  - Cách controller đã giải quyết những chỗ mơ hồ.
  - Đường dẫn file báo cáo và hợp đồng báo cáo.
  - Con trỏ tới mục ledger nếu task trước đã để lại phát hiện ở vùng này.
- **Bị giữ lại có chủ đích**:
  - **Không bao giờ phải đọc cả file plan** ("Never make a subagent read the whole plan file", `SKILL.md:219-220`).
  - **Không dán tóm tắt các task trước**: tác giả kể một dispatch từng lên tới 42k ký tự, trong đó 99% là lịch sử dán vào (`SKILL.md:225-229`).
  - Không thừa hưởng lịch sử phiên (`SKILL.md:10`).
  - Giá trị chính xác chỉ được nằm trong brief, controller không chép lại.
- **Ràng buộc**: không được spawn subagent, kể cả reviewer (`implementer-prompt.md:52-62`). Hỏi trước khi bắt đầu nếu chưa rõ. Được phép nói "quá sức tôi" bằng BLOCKED / NEEDS_CONTEXT. Lặp bằng test trọng tâm, chạy full suite một lần trước khi commit. **Báo cáo đầy đủ ghi ra file** (có TDD evidence RED/GREEN), **tin trả về dưới 15 dòng**: Status / commits / một dòng tóm tắt test / concerns / đường dẫn file (`:130-155`).

**Task reviewer** (`task-reviewer-prompt.md`, khoảng 7.7KB, khoảng 1.9k token):
- **Nhận đúng 3 đường dẫn**: brief, report, review-package, cộng khối Global Constraints chép nguyên văn (`SKILL.md:276-285`).
- **Bị cấm**: chạy lại test mà implementer đã chạy, khám rộng codebase (chỉ được làm "một lần kiểm có trọng tâm cho mỗi rủi ro đã gọi tên"), sửa working tree, spawn thêm reviewer.
- **Controller bị cấm "dặn trước" reviewer** kiểu "do not flag", "at most Minor" (`SKILL.md:290-295`).
- Reviewer phải **coi báo cáo của implementer là lời khai chưa kiểm chứng**, kể cả các lý do kiểu YAGNI (`task-reviewer-prompt.md:220-227`).
- Yêu cầu nào không kiểm được từ diff thì đánh dấu ⚠️ để controller tự xử lý (`:267-269`, `references/cannot-verify.md`).

**Fix loop** (`references/fix-loop.md`):
- Minor vào thẳng ledger, không vào vòng sửa. Phát hiện mâu thuẫn với plan thì controller ra ruling.
- Vòng 1–3 **resume chính implementer cũ** (ngữ cảnh còn nguyên).
- Vòng 4–5 dùng implementer mới trên model cao hơn một bậc.
- Sau mỗi vòng là **re-review giới hạn phạm vi** (`re-review-prompt.md`): chỉ phán ADDRESSED / NOT ADDRESSED và kiểm lỗi mới trong fix diff.
- Hết 5 vòng thì "breaker": controller phân xử và ghi lý do vào ledger. **Không được bỏ phát hiện một cách im lặng.**

**Final review** (`references/final-review.md`): chạy các kiểm tra ở cuối plan → review-package toàn nhánh từ merge-base → `code-reviewer.md` trên model mạnh nhất, trỏ vào các dòng deferred/parked trong ledger → **một** fix subagent cho toàn bộ danh sách lỗi (không phải mỗi lỗi một subagent, vì "một đợt sửa sau final review từng tốn hơn tất cả các task cộng lại") → một re-review → tin nhắn cuối phải liệt kê **đầy đủ** "Rulings I made" và "Deferred minors".

**Builder check** (brainstorming): subagent chỉ nhận đường dẫn doc và vai "talented [domain]", **không được nói chuyện với tác giả**, chỉ liệt kê các câu hỏi mà đoán sai sẽ ảnh hưởng tới plan. Đây là phép thử rẻ để đo xem spec đã đủ hay chưa.

### 4. Cơ chế chống mất ngữ cảnh (compaction)
- Hook chạy lại sau `compact`, nên luật bootstrap được bơm lại.
- Ledger `progress.md` + `git log` là nguồn sự thật. Sau compaction phải tin ledger hơn trí nhớ (`SDD SKILL.md:111-132`). Theo tác giả, lỗi đắt nhất từng gặp là controller quên mất tiến độ rồi chạy lại cả loạt task đã xong.
- `fix-loop.md` phải **đọc lại trước mỗi vòng** vì nhớ trong đầu thì không sống sót qua compaction (`SKILL.md:307-310`).
- Workspace gắn với từng plan (dòng đầu ledger ghi tên plan), nên plan sau không đọc nhầm ledger của plan trước.

---

## Chi phí ngữ cảnh

### Bảng luôn nạp vs nạp khi cần (đo bằng bytes/4)

| Thành phần | Khi nào nạp | Bytes | ≈ Token |
|---|---|---:|---:|
| Hook SessionStart (toàn văn using-superpowers + vỏ bọc) | **Luôn luôn**: startup, /clear, mỗi lần compact | 3,417 | **~850** |
| name+description của 15 skill (danh sách skill của harness) | **Luôn luôn** | 2,953 | **~740** |
| **Tổng luôn nạp** | | 6,370 | **~1.6k** |
| brainstorming/SKILL.md | Khi build hoặc sửa hành vi | 17,707 | 4,426 |
| + visual-companion.md | Nếu người dùng nhận đề nghị mockup | 14,188 | 3,547 |
| + builder-check (prompt subagent) | Chỉ với project | 881 | 220 |
| writing-plans/SKILL.md | Sau khi spec được duyệt | 10,307 | 2,576 |
| using-git-worktrees/SKILL.md | Lúc bắt đầu thực thi | 8,671 | 2,167 |
| subagent-driven-development/SKILL.md | Khi chọn SDD | 19,980 | 4,995 |
| ├ references: branch-guard + preflight + final-review | Mỗi thứ 1 lần | 5,518 | 1,380 |
| ├ references/fix-loop.md | **Đọc lại mỗi vòng sửa** | 4,314 | 1,078 |
| ├ handling-reports / cannot-verify / batching / resuming | Khi gặp tình huống tương ứng | 2,772 | 690 |
| ├ implementer-prompt.md (template) | Controller đọc 1 lần; subagent nhận bản đã điền | 6,491 | 1,622 |
| ├ task-reviewer-prompt.md | Như trên | 9,175 | 2,293 |
| └ re-review-prompt.md | Mỗi vòng sửa | 4,833 | 1,208 |
| executing-plans/SKILL.md | Khi chọn Native | 19,928 | 4,982 |
| test-driven-development/SKILL.md (+ writing-good-tests.md) | Khi implement (Native: bắt buộc nạp) | 9,578 (+8,268) | 2,394 (+2,067) |
| verification-before-completion/SKILL.md | Trước khi tuyên bố xong | 3,646 | 911 |
| systematic-debugging/SKILL.md (+ root-cause-tracing.md) | Khi có bug hoặc test fail | 9,536 (+5,321) | 2,384 (+1,330) |
| requesting-code-review + code-reviewer.md | Review cuối | 8,971 | 2,242 |
| receiving-code-review/SKILL.md | Khi nhận feedback | 6,203 | 1,550 |
| finishing-a-development-branch/SKILL.md | Khi kết thúc nhánh | 11,376 | 2,844 |
| writing-skills, diagnosing-superpowers, dispatching-parallel-agents | Hiếm dùng | 29,796 | 7,449 |

Ghi chú:
- Hai skill thực thi (SDD 19,980 B và executing-plans 19,928 B) **chỉ cách trần 20,000 B của chính test `tests/skill-size/` vài chục byte**. Đây là dấu hiệu tác giả đang phải ép độ dài.
- `using-superpowers` bị tính hai lần: một lần qua hook, một lần qua description trong danh sách skill.

### Ước lượng một lượt feature đầy đủ (brainstorm → plan → SDD với N task → review)

**Văn bản quy trình nạp vào controller** (mỗi thứ nạp một lần, sau đó **nằm lại trong ngữ cảnh và bị đọc lại ở mọi turn**):

| Giai đoạn | Nạp gì | ≈ Token |
|---|---|---:|
| Luôn nạp | hook + danh sách skill | 1.6k |
| Brainstorm | brainstorming (+ builder-check) | 4.6k (+3.5k nếu dùng visual) |
| Plan | writing-plans | 2.6k |
| Chuẩn bị | using-git-worktrees | 2.2k |
| Thực thi SDD | SKILL + branch-guard + preflight + 2 template + final-review + code-reviewer + re-review | ~14.7k |
| Vòng sửa | fix-loop, đọc lại R lần | 1.1k × R |
| Kết thúc | finishing | 2.8k |
| **Tổng văn bản quy trình** | | **~28–30k** (tới khoảng 35k nếu có TDD/verification/visual nạp trong controller) |

**Artefact và lưu lượng trong controller**: spec 1–3k + plan 3–8k (cả hai đều là **output token**, loại đắt nhất, ngoài ra còn nằm lại trong ngữ cảnh), thêm mỗi task khoảng 2–3k (prompt dispatch khoảng 0.7k, báo cáo ngắn khoảng 0.3k, báo cáo reviewer 0.5–1.5k, các dòng ledger). Với N=5 thì khoảng 10–15k.

**Theo từng subagent** (chưa tính system prompt nền của harness):
- Implementer: prompt khoảng 1.5k + brief 0.5–1.5k + **phần đọc code của chính nó**, thường là phần lớn nhất. Theo tác giả: khoảng 25 turn và khoảng 13 lệnh khám phá trước khi sửa.
- Reviewer: khoảng 1.9k + brief + report khoảng 1k + diff package (khoảng 1.5–3 lần kích thước diff vì có `-U10`). 3–9 turn.
- Re-review: khoảng 0.9k + fix diff.
- Final reviewer: khoảng 1.6k + diff toàn nhánh.

**Số lần nạp cho N task** (không có vòng sửa): 1 brainstorm + 1 builder-check + 1 plan + N implementer + N reviewer + 1 final review + 1 fix wave + 1 re-review, tức **2N + 4 subagent**. Mỗi vòng sửa cộng thêm 1 resume và 1 re-review.

**Phép nhân ẩn**: ngữ cảnh của controller (khoảng 15–20k nền của harness + khoảng 30k quy trình + khoảng 15k artefact/lưu lượng, tức **60–90k**) bị đọc lại ở mỗi turn. Theo tác giả, controller chạy khoảng 150 turn cho một plan khoảng 10 task, nghĩa là **vài triệu token cache-read** chỉ riêng ở controller. Tính riêng phần văn bản quy trình đã là khoảng 30k × 150 ≈ 4.5M cache-read. Cache-read rẻ hơn input thường nhiều, nhưng không phải miễn phí.

**[TÁC GIẢ NÓI] số liệu eval** (`docs/superpowers/specs/2026-06-10-strict-cost-sdd-design.md:13-23`, `2026-06-09-sdd-task-scoped-review-dispatch-design.md:36-75`):
- Kịch bản go-fractals (khoảng 10–13 task): **44 phút / 13.4M token / $11.67**.
- Phân bổ chi phí: controller trên model đắt khoảng $6–7 (khoảng 150 turn, 46% là suy nghĩ hoặc tường thuật), implementer khoảng $5–6, reviewer khoảng $1–1.5, final review + sửa khoảng $1.
- "Số vòng sửa (2–4 mỗi run) là nguồn biến động chi phí lớn nhất, chủ yếu do plan mơ hồ."
- Lựa chọn Native (executing-plans) được quảng cáo là rẻ nhất: một ngữ cảnh + một reviewer.
- Chạy controller lồng một tầng, trên model tầm trung, được nói là tiết kiệm khoảng một nửa chi phí (RELEASE-NOTES:327).

**[ĐÃ KIỂM] chi phí lượt mở đầu**: cùng prompt "add a todo app", có superpowers thì cache_create khoảng 24.7k, không có thì khoảng 18.4k. Chênh khoảng 6k, đúng bằng tổng hook + mô tả + brainstorming. n=1.

---

## Điểm ăn tiền

Xếp theo mức đáng học cho bài toán "agent đoán mò, code hỏng, đốt token":

1. **Cổng chặn bằng script thay vì bằng văn xuôi** [ĐÃ KIỂM]. `task-done` chỉ ghi ledger khi lệnh test thoát 0 và lưu kèm log. `review-package` tạo diff ra file. `task-brief` cắt đúng phần việc của một task. Ba script này tốn khoảng 0 token prompt mà ép được hành vi một cách tất định. Đây đúng là thứ còn thiếu trong tool cũ của bạn: "kiểm độc lập" lẽ ra là một lệnh, không phải một đoạn nhắc nhở.
2. **Lược đồ plan chống bịa** (`writing-plans/SKILL.md:52-161`):
   - `Interfaces: Consumes/Produces` với chữ ký chính xác, nên implementer chỉ thấy task của mình nhưng vẫn biết tên và kiểu của các task bên cạnh. Đây là nguồn ảo giác số 1 trên dự án lớn: đoán tên hàm hoặc kiểu.
   - `Global Constraints` chép nguyên văn từ spec.
   - Mỗi bước có lệnh + `Expected:`.
   - "Plan dài hơn code là đã viết code thay vì plan", nên ghi chữ ký + assertion chứ không ghi thân hàm. Theo tác giả, cách này giảm số token viết plan xuống khoảng 1/3 (RELEASE-NOTES:274).
3. **Đóng gói ngữ cảnh cho subagent**: chỉ đưa brief, không bao giờ đưa cả plan hay lịch sử. Artefact truyền qua file, không dán vào prompt. Tin trả về dưới 15 dòng, chi tiết nằm trong file. Đây là kỹ thuật giữ cho ngữ cảnh controller nhỏ. Nó **trực tiếp giải quyết vấn đề (2) tràn ngữ cảnh** của bạn.
4. **Ledger trên đĩa + bơm lại sau compact**: khi ngữ cảnh bị nén, agent đọc ledger và `git log` thay vì "nhớ". Rẻ, khoảng vài trăm token, mà chặn được lỗi đắt nhất là làm lại hoặc bỏ sót task.
5. **Review bằng ngữ cảnh mới, chỉ đọc, đầu vào hẹp**:
   - Reviewer nhận brief + report + diff file, không có lịch sử phiên.
   - Coi báo cáo của implementer là lời khai chưa kiểm chứng.
   - Cấm controller dặn trước nên bỏ qua gì.
   - Danh sách "Declined to judge".
   - Một reviewer cuối nhánh (chế độ Native) là mức sàn rẻ nhất mà vẫn có kiểm tra độc lập.
6. **TDD có bước "thấy test fail"**. Riêng ý "test phải fail đúng lý do trước khi viết code" đã chặn được test rỗng và test đi kiểm mock, hai cách phổ biến nhất mà AI dùng để "chứng minh" code đúng. Thêm "chạy full suite, nêu tên mọi test đỏ kể cả không phải lỗi của mình".
7. **verification-before-completion**: khoảng 900 token, cấm tuyên bố "xong" khi chưa có output của lệnh, và cấm tin "agent said success". Tỷ lệ bảo vệ trên mỗi token rất cao.
8. **systematic-debugging**: 1 giả thuyết, 1 thay đổi. **3 lần sửa hỏng thì dừng và xem lại kiến trúc**. Chặn vòng "sửa mò" vốn đốt token nhiều nhất.
9. **Brainstorming v7.1 có phân cỡ**: yêu cầu đủ thì làm luôn; thay đổi vừa một tin nhắn thì chính bản diff là design; "Look before you ask"; mỗi lần 1 câu, câu hỏi phải làm thay đổi thứ được build; builder-check bằng subagent "không được hỏi tác giả" để đo độ đủ của spec.
10. **Kỷ luật chi phí có dữ liệu** [TÁC GIẢ NÓI]: mọi dispatch phải ghi rõ model ("model bỏ trống sẽ kế thừa model đắt nhất"); "Turn count beats token price" (model rẻ tốn gấp 2–3 lần số turn); gộp các task nhỏ cùng dạng vào một dispatch; final review chỉ có một fix wave. Đây là bài học vận hành quý, rút ra từ eval thật.
11. **Thái độ với rủi ro**: tự tạo nhánh khi đang ở main; không xoá file chưa commit; dừng ở 4 loại hành động nguy hiểm.

---

## Hạn chế

**Chi phí token**
- Một lượt full flow nạp khoảng 28–35k token văn bản quy trình vào controller, rồi nhân với số turn. Hai skill thực thi chạm trần 20KB. Spec và plan là output token.
- SDD tạo 2N+4 subagent. Mỗi subagent tự đọc lại code từ đầu ("re-reading the codebase from zero", `executing-plans/SKILL.md:12-14`). Đây là thiết kế cố ý "ngữ cảnh sạch", nhưng trên repo lớn nó **nhân chi phí khám phá lên N lần**.
- **Không có tầng ngữ cảnh hay chỉ mục.** Implementer khoảng 13 lệnh khám phá mỗi task [TÁC GIẢ NÓI]. Brainstorming còn dặn "keep reading until you can explain how the relevant parts work" (`brainstorming/SKILL.md:52-60`), tức là **khuyến khích đọc nhiều**. Vấn đề (1) của bạn **không được superpowers giải quyết**, cần graphify.

**Cứng nhắc và ngôn ngữ ép buộc**
- "1% chance… ABSOLUTELY MUST", `<EXTREMELY_IMPORTANT>`, "Iron Law", "Delete means delete", "Skip any step = lying". Cách viết này dễ gây gọi skill thừa và tốn token cho phần chống lách luật: các bảng "Rationalizations" và "Red Flags" có ở gần như mọi skill.
- TDD không phân biệt UI/CSS, glue code, migration. Ngoại lệ phải hỏi người dùng.
- Menu finishing "present exactly these 3 options". Worktree hỏi xin đồng ý.

**Hỏi quá nhiều** [TÁC GIẢ NÓI, đã sửa một phần]: v7.1 thừa nhận agent hỏi "why" trong 15/35 câu mở đầu, giảm xuống 6/35 sau khi sửa (RELEASE-NOTES đầu file). Chuỗi duyệt hiện vẫn là: chọn cách tiếp cận → duyệt doc → duyệt plan + chọn executor. Tức **ít nhất 3 điểm chặn chờ người dùng** cho một feature.

**Chạy tự động dài dễ trôi**
- "Continuous execution" + "Rulings, not stalls": agent tự quyết mọi mâu thuẫn và chỉ báo lại ở cuối.
- Phát hiện kẹt sau 5 vòng sửa có thể bị "park" bằng ruling.
- README tuyên bố "làm việc tự động vài giờ mà không lệch plan" [TÁC GIẢ NÓI, chưa kiểm]. Chính docs lại ghi nhận các lỗi như controller chạy lại cả loạt task sau compaction, dặn reviewer bỏ qua lỗi, implementer tự spawn reviewer. Tức là drift có thật và được vá bằng thêm văn xuôi.

**Phụ thuộc vào sự tuân thủ của model**: ngoài 4 script, mọi luật đều là prompt. Hook chỉ bơm ngữ cảnh, không chặn được hành động (không có PreToolUse hay Stop hook nào kiểm "đã chạy test chưa").

**Kém khả chuyển ở cấp project**: namespace `superpowers:` bị lệch, phải tự đặt `CLAUDE_PLUGIN_ROOT`. Repo còn mang gánh nặng hỗ trợ khoảng 15 harness (manifest, script đóng gói) không liên quan tới bạn.

**Phần không cần thiết cho bạn**: visual companion (một web server cục bộ, 14KB hướng dẫn, đã từng có lỗ hổng không xác thực, RELEASE-NOTES v6.0), writing-skills (16.7KB + 46KB tham chiếu), diagnosing-superpowers.

---

## Đề xuất áp dụng

Xếp theo **mức chống code hỏng trên mỗi token** (cao → thấp):

| # | Phần | Lấy khi nào | Lý do | Công sức | Dùng lại hay tự viết |
|---|---|---|---|---|---|
| 1 | `task-done`: chạy test, chỉ ghi "xong" khi exit 0, lưu log | **Ngay** | Cổng chặn tất định, khoảng 0 token prompt. Biến "kiểm độc lập" thành lệnh | 0.5 ngày | **Dùng lại** script (MIT, có test). Đổi đường dẫn workspace |
| 2 | Lược đồ plan: Files / **Interfaces** / Global Constraints / bước có `Expected:`, không viết thân hàm | **Ngay** | Chặn đoán tên và kiểu giữa các task. Plan ngắn thì rẻ | 0.5 ngày | **Tự viết** bản rút gọn khoảng 600–800 token (bản gốc 2.6k) |
| 3 | `task-brief`: cắt header + 1 task cho người thực thi | **Ngay** | Không ai phải đọc cả plan, giảm ngữ cảnh trực tiếp | nhỏ | **Dùng lại** script |
| 4 | Ledger `progress.md` + hook bơm lại sau compact (chỉ bơm vài dòng: "đọc ledger") | **Ngay** | Chống mất tiến độ hoặc làm lại sau khi tràn ngữ cảnh, đúng vấn đề (2) | nhỏ | Dùng lại `sdd-workspace`; **tự viết** hook gọn |
| 5 | Luật "evidence before claims" (verification) | **Ngay** | Khoảng 900 → có thể nén còn ~200 token. Chặn "should work" | nhỏ | **Tự viết** (nén) |
| 6 | TDD rút gọn: test trước, **thấy fail đúng lý do**, full suite, nêu mọi test đỏ | **Ngay** (cho logic). Bỏ qua cho UI/config | Chặn test rỗng và test đi kiểm mock | nhỏ | **Tự viết** khoảng 300 token, bỏ "delete code" và bảng biện minh |
| 7 | Một reviewer ngữ cảnh mới ở cuối nhánh, với `review-package` (diff ra file) + template reviewer (spec là vision, Declined-to-judge, chỉ đọc, không tin lời khai) | **Ngay** cho cỡ feature | Lần kiểm độc lập rẻ nhất có ý nghĩa: 1 subagent mỗi feature | 1 ngày | Dùng lại `review-package`; **tự viết** template khoảng 800 token |
| 8 | Hợp đồng báo cáo subagent (dưới 15 dòng, chi tiết ra file) + "không dán lịch sử vào dispatch" + "luôn ghi rõ model" | **Ngay** khi có subagent | Giữ ngữ cảnh controller nhỏ | nhỏ | **Tự viết** (vài dòng) |
| 9 | Debug: 1 giả thuyết / 1 thay đổi; 3 lần sửa hỏng thì dừng | Sớm | Chặn vòng sửa mò | nhỏ | **Tự viết** khoảng 250 token |
| 10 | Phân cỡ việc + "nhìn trước khi hỏi" + "mỗi lần 1 câu, câu hỏi phải đổi được kết quả" (lõi của brainstorming) | Sớm | Giảm hỏi thừa, vẫn có bước làm rõ | 1 ngày | **Tự viết** khoảng 600 token (bản gốc 4.4k). Kết hợp với graphify để "nhìn" rẻ |
| 11 | Builder-check: subagent chỉ đọc spec, liệt kê chỗ phải đoán | **Sau**, chỉ cho feature lớn | Rẻ (khoảng 220 token prompt + doc), bắt spec thiếu trước khi viết plan | nhỏ | Dùng lại prompt gần như nguyên văn |
| 12 | Pre-flight scan Interfaces (bảng Consumes/Produces trước Task 1) | Sau | Bắt mâu thuẫn plan sớm. Tác giả nói vòng sửa chủ yếu do plan mơ hồ | nhỏ | Tự viết hoặc script hoá (parse Interfaces) |
| 13 | SDD đầy đủ: implementer + reviewer cho mỗi task, fix loop 5 vòng, re-review giới hạn phạm vi | **Sau**, chỉ cho feature lớn hoặc rủi ro cao | Bảo vệ tốt nhất nhưng đắt nhất (2N+4 subagent, controller khoảng 150 turn) | 2–3 ngày | Dùng lại ý tưởng và template, **tự viết** bản ngắn. Cân nhắc chạy controller lồng trên model tầm trung |
| 14 | Kỷ luật model tier + gộp task nhỏ cùng dạng | Sau | Tiết kiệm chi phí, không tăng bảo vệ | nhỏ | Tự viết vài dòng |
| 15 | Branch guard (không commit lên main) + không xoá file chưa commit | Sau | An toàn, rẻ | nhỏ | Tự viết 2 dòng |
| — | Bootstrap "luật 1%" + `<EXTREMELY_IMPORTANT>` | **Bỏ** | Ép gọi skill thừa, khoảng 850 token luôn nạp. Thay bằng router ngắn (khoảng 150 token) hoặc hook dựa trên ý định | | |
| — | using-git-worktrees, finishing-a-development-branch (2.2k + 2.8k) | **Bỏ** (dùng worktree sẵn có của harness, 1 dòng "chạy suite trước khi báo xong") | Tốn token cho thao tác git mà model đã biết | | |
| — | visual companion, writing-skills, diagnosing-superpowers, receiving-code-review (gộp 3 dòng vào xử lý review) | **Bỏ** | Ngoài phạm vi / thừa | | |

**Nguyên tắc chung khi mượn**: lấy **script + định dạng artefact + luồng dữ liệu** (cái gì truyền cho ai, qua file nào). **Bỏ văn xuôi chống lách luật**, thay bằng **hook hoặc script chặn cứng**:
- Stop hook hoặc PreToolUse(`git commit`) kiểm ledger hoặc log test.
- Hook bơm lại sau compact chỉ vài dòng.

Bảng "Rationalizations" chiếm khoảng 20–30% dung lượng mỗi skill. Đó chính là phần mà một cổng chặn bằng script làm thay được.

---

## Quy trình tối thiểu đề xuất

Luôn nạp: **router khoảng 200–300 token** (phân cỡ việc + 5 luật lõi: evidence-before-claims, test trước khi có logic, 1 giả thuyết/1 thay đổi, đọc ledger sau compact, không commit lên main). Mọi thứ khác nạp theo cỡ việc.

| Cỡ | Nhận diện | Quy trình | Phần nạp thêm | Ước lượng overhead |
|---|---|---|---|---|
| **S (nhỏ)** | Thay đổi vừa một tin nhắn, 1–2 file, không đổi interface | (1) Nhìn qua chỉ mục/graphify, **không quét repo** → (2) đưa diff đề xuất + 1 câu "làm vậy được không?" (bỏ qua nếu yêu cầu đã rõ) → (3) có logic thì viết test fail trước → (4) sửa → (5) chạy test liên quan + suite → báo kèm output | Không có (chỉ router) | **khoảng 0.3k** + chi phí chạy test |
| **M (feature)** | Nhiều file, có interface mới, khoảng 2–6 task | (1) Làm rõ: nhìn trước, hỏi tối đa 1–2 câu có ảnh hưởng, đề xuất 2 cách + chọn 1 → **1 lần duyệt** (gộp duyệt cách làm và design ngắn) → (2) plan theo lược đồ rút gọn (Interfaces, Global Constraints, Expected) → (3) **tự thực thi inline** từng task: `task-brief` → TDD → `task-done` (cổng chặn) → ledger → (4) **1 reviewer ngữ cảnh mới** với `review-package` toàn nhánh → một lượt sửa, mỗi lỗi sửa theo RED→GREEN → báo Rulings/Deferred | clarify khoảng 0.6k + plan schema khoảng 0.8k + exec rules khoảng 0.6k + template reviewer khoảng 0.8k (trong subagent) | **khoảng 3k** prompt quy trình + 1 subagent review |
| **L (feature lớn / rủi ro)** | Nhiều subsystem, khoảng 7 task trở lên, hoặc chạm dữ liệu, bảo mật | Như M, cộng thêm: spec ghi file + **builder-check** subagent; pre-flight scan Interfaces; thực thi theo **SDD rút gọn**: implementer subagent cho mỗi task (brief + interfaces, báo cáo dưới 15 dòng), **reviewer theo từng task chỉ cho task có rủi ro hoặc có interface mà task sau dùng**, fix loop tối đa 2–3 vòng rồi chuyển lên người dùng (không tự "park"); final review trên model mạnh nhất. Có thể chia thành nhiều plan con | + khoảng 2k (SDD rút gọn) + template | khoảng 5–6k prompt quy trình trong controller + (N + số task rủi ro + 2) subagent |

Quy tắc leo cỡ: đang làm mà phạm vi phình ra thì **dừng, báo và nâng cỡ** (lấy từ `brainstorming/SKILL.md:259`). Người dùng luôn được ép cỡ.

So sánh với superpowers: cỡ M ở trên tương đương chế độ "Native" của họ, nhưng phần văn bản quy trình chỉ khoảng 3k so với khoảng 20k (brainstorming + writing-plans + executing-plans + TDD + verification). Phần bảo vệ thật nằm ở script và lược đồ artefact, và phần đó được giữ nguyên.

---

### Phụ lục: những gì chưa kiểm chứng được
- Mọi số eval của tác giả ($11.67 / 13.4M token / 44 phút; "nhanh gấp 2 lần, ít hơn 50% token" ở v6.0; 9/10 blind-judge; các tỷ lệ 21/21 → 0/21, 24/24 → 0/9; "làm tự động vài giờ không lệch plan"). Eval harness nằm ở repo riêng, không có trong bản clone.
- Chưa chạy một lượt SDD đầy đủ end-to-end bằng agent thật (tốn kém). Chỉ chạy các script bằng tay và hai lượt headless mở đầu (n=1).
- Chưa kiểm subagent trong Claude Code có nhận danh sách skill hay hook hay không. `<SUBAGENT-STOP>` cho thấy tác giả giả định là có thể nhận.
- Chưa kiểm handoff `superpowers:writing-plans` khi cài ở cấp project (tên skill không có namespace).
- Token = bytes/4, không dùng tokenizer thật.

Tệp đi kèm: `analysis/session-start-output.json` (output thật của hook) và `analysis/measure-superpowers.sh` (script đo lại toàn bộ bảng kích thước).
