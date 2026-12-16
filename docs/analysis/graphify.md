# Phân tích graphify (Graphify-Labs/graphify) — context layer

Nguồn: shallow clone commit `27692dd` (2026-12-13), bản PyPI `graphifyy 0.9.130`. Mọi số đo dưới đây do tôi tự chạy trong sandbox (Linux, 4 worker) trừ khi ghi rõ "tác giả claim". Token ước lượng = bytes/4.

## Tóm tắt

1. graphify dựng **code graph tất định bằng tree-sitter** (không LLM) cho ~40 ngôn ngữ, lưu `graphify-out/graph.json`, rồi cho agent tra cứu bằng CLI/MCP thay vì grep/đọc file. Phần doc/paper/ảnh mới cần LLM (semantic pass).
2. Thứ đáng tiền nhất là **lệnh tra cứu "terse"** (`def/callers/callees/chain/importers/tests/outline`): trả về vài dòng `file:line` (13–450 token), nhanh (~0.15 s), `callers` còn tự đối chiếu với `rg`. Đo trên chính repo graphify: `callers` khớp 100% call site thật ở các mẫu tôi kiểm tra.
3. Cơ chế "ép agent dùng graph" = một block ~430 token trong CLAUDE.md + PreToolUse hook trên Grep/Bash/Read/Glob tiêm gợi ý ~220 token, **có ngân sách** (tối đa 5 lần/agent/phiên, im lặng nếu vừa query). Đây là pattern rẻ và đáng chép.
4. Chỗ đắt/yếu: `SKILL.md` 52 KB (~13k token) khi gọi `/graphify`; MCP server 13 tool ~2.3k token schema luôn-bật; `query` dạng keyword+BFS trả ~1.7k token với chất lượng seed lẫn lộn; GRAPH_REPORT ~11.7k token mà không có LLM thì tên community chỉ là "Community N"/tên hub. Gói cài nặng 207 MB (Python + ~40 grammar).
5. Đề xuất: **lấy ngay** ý tưởng terse lookup + hook nudge có ngân sách + rule ngắn trong CLAUDE.md, ban đầu **dùng graphify làm dependency** (CLI, `--code-only`), bọc bằng skill/hook của mình; **bỏ** skill 52 KB, MCP mặc định, semantic LLM pass, các exporter/HTML; cân nhắc tự viết bản tối giản sau khi đã đo hiệu quả.

## Cài đặt & chạy thử

### Cài CLI (cô lập)

```bash
S=/tmp/.../scratchpad/gfy
export UV_TOOL_DIR=$S/tools UV_TOOL_BIN_DIR=$S/bin HOME=$S/fakehome   # HOME giả để bắt mọi ghi global
uv tool install graphifyy            # ~2 s (đã có cache), sinh 2 binary: graphify, graphify-mcp
uv tool install --force "graphifyy[mcp]"   # MCP server cần extra [mcp], không có sẵn
graphify --version                   # graphify 0.9.130
du -sh $S/tools/graphifyy            # 207M (networkx, numpy, rapidfuzz, tree-sitter + ~40 grammar)
```

### Cài tích hợp Claude Code ở **project scope**

`graphify install --help` có `--project` (và `--strict`). Lệnh dùng:

```bash
cd /home/user/wt/graphify
HOME=$S/fakehome graphify install --project --platform claude
```

Kết quả (đã commit trong branch này để thấy nó thêm gì):

| File | Bytes | Nội dung |
|---|---|---|
| `CLAUDE.md` (root) | 1 704 | Block `## graphify` — luật "dùng graph trước grep" (giống hệt `graphify/always_on/claude-md.md`) |
| `.claude/CLAUDE.md` | 226 | Đăng ký skill `/graphify` |
| `.claude/settings.json` | 706 | PreToolUse `Bash|Grep` → `graphify hook-guard search`; `Read|Glob` → `graphify hook-guard read`; SessionStart `compact` → `graphify hook-guard compact` (timeout 10 s) |
| `.claude/skills/graphify/SKILL.md` | 52 253 | Skill runbook đầy đủ |
| `.claude/skills/graphify/references/*.md` | 51 640 (8 file) | query, update, extraction-spec, exports, hooks, … (progressive disclosure) |

Ghi global duy nhất quan sát được: file lock `~/.cache/graphify/skill-locks/*.lock` (trong HOME giả). Không ghi `~/.claude`. Lưu ý: không có `--project` thì skill vào `~/.claude/skills/graphify/` và đăng ký vào `~/.claude/CLAUDE.md` (`install.py:543-553`). Tôi **không** chạy `graphify hook install` (git hook post-commit/checkout/merge/rewrite, `hooks.py`) vì worktree dùng chung `.git` với repo khác.

Lưu ý thực tế: hook trong `.claude/settings.json` gọi `graphify` trên PATH; nếu không cài CLI thì hook fail-open (không chặn gì).

### Build graph trên chính package `graphify/` (114 file .py + 136 file .md)

```bash
cp -r refs/graphify/graphify corpus/
graphify extract corpus --code-only        # AST-only, không LLM
graphify cluster-only corpus --no-label    # sinh GRAPH_REPORT.md, không gọi LLM đặt tên
```

| Đo | Giá trị |
|---|---|
| Build AST lạnh (114 file, ~75k LOC) | **10.7 s** wall (19 s CPU, 4 worker) |
| cluster-only + report + html | 1.2 s |
| `graphify update .` không đổi gì | 2.5 s |
| `update .` sau khi thêm 1 hàm vào 1 file | 2.4 s, hàm mới tra được ngay (`def zz_new_helper` → `file_slice.py:393`) |
| Node / edge / community | 5 311 / 13 450 / 205 |
| Edge confidence | 98% EXTRACTED (13 190), 2% INFERRED (260, avg 0.86), 0 AMBIGUOUS |
| Relation chủ yếu | calls 5 665, contains 2 905, rationale_for 1 886, imports 1 223, references 955 |
| Node type | code 3 359, rationale 1 882 (docstring/comment), concept 70 |
| `graph.json` | 5.8 MB (không commit) |
| `.graphify_analysis.json` / partition cache / manifest | 274 KB / 228 KB / 24 KB |
| `GRAPH_REPORT.md` | 46.9 KB ≈ **11.7k token** |
| `graph.html` | 321 KB (>5000 node nên chỉ vẽ dạng aggregated theo community) |

Quan sát: sau 1 lần `update` (thêm 1 hàm) số community đổi 205 → 184 và nhãn đổi từ "Community N" sang tên hub — ID/nhãn community **không ổn định** giữa các lần build, nên đừng dựa vào số community trong prompt/memory.

### Mẫu output (đầy đủ trong `analysis/samples/`)

| Lệnh | Bytes | ~Token | Thời gian | Nhận xét |
|---|---|---|---|---|
| `def deduplicate_entities` | 50 | 13 | 0.13 s | `graphify/dedup.py:1134  def deduplicate_entities(` — đúng |
| `callers deduplicate_entities` | 42 | 11 | 0.16 s | `graphify/build.py:2732 build()` + `rg agrees` — đúng (rg xác nhận 1 call site) |
| `callers build_from_json` | ~700 | ~175 | | 4 caller thật, đủ; nhưng phần "graph-miss" của rg liệt kê 6 dòng **comment/docstring** (nhiễu) |
| `callers MinHashLSH.insert` | ~600 | ~150 | | Caller đúng; rg cross-check bắt nhầm `sys.argv.insert`, `list.insert` (nhiễu do chỉ match tên) |
| `callees deduplicate_entities` | 1 800 | 450 | 0.14 s | 43 dòng file:line, chính xác |
| `chain main extract` | 279 | 70 | 0.14 s | Đường gọi 3 hop có snippet dòng code |
| `importers graphify/cache.py` | 225 | 56 | 0.15 s | |
| `outline graphify/file_slice.py` | 585 | 146 | 0.15 s | Thay cho việc đọc file 391 dòng |
| `path watch extract` | 157 | 40 | 0.42 s | |
| `explain deduplicate_entities` | 1 759 | 440 | 0.38 s | 20/37 kết nối + nhóm theo file |
| `affected deduplicate_entities` | 789 | 200 | 0.42 s | Blast radius ngược 2 hop |
| `god-nodes` | 349 | 87 | 0.30 s | Top hub là helper `_read_text()` (382 edge) — "god node" trên code thực tế hay là utility, ít giá trị kiến trúc |
| `query "..."` (mặc định budget 2000) | 6 669 | ~1 670 | 0.47 s | Seed lẫn lộn: hỏi về incremental update thì seed gồm `.update()` của MinHash và một docstring Mermaid |
| `query ... --budget 500` | 2 216 | ~550 | 0.43 s | Bị cắt, 15/503 node |
| `query "where are PreToolUse hooks written to settings.json" --budget 400` | ~1 900 | ~480 | | Tìm đúng `_claude_pretooluse_hooks()` và docstring "Add graphify PreToolUse hook to .claude/settings.json" (install.py L2433) |
| `benchmark` | 568 | | | "175x fewer tokens" — xem phần Hạn chế: so với việc nhồi **toàn bộ** corpus, không phải với grep |

## Cơ chế chi tiết

### Pipeline
`detect() → extract() → build() → cluster() → analyze → report.generate() → export.to_*()` (ARCHITECTURE.md đầu file). Giao tiếp bằng dict + NetworkX.

### Extraction (AST, tất định)
- `graphify/extract.py:13227` `extract(paths, root=...)` — 2 pass: (1) mỗi file trích class/function/import bằng tree-sitter (extractor theo ngôn ngữ trong `graphify/extractors/*.py`, engine chung `extractors/engine.py` với `LanguageConfig` ở `extractors/models.py`); (2) **cross-file resolution**: biến import cấp file thành edge cấp symbol (`calls`, `uses`, `inherits`…). Chạy song song bằng `ProcessPoolExecutor` (`_extract_parallel`, extract.py ~L13030).
- Nhiều resolver chuyên biệt theo ngôn ngữ: `symbol_resolution.py`, `cpp_resolution.py`, `ruby_resolution.py`, `*_dispatch.py` (Java/Kotlin/Go/C#/Swift interface dispatch), `markdown_resolution.py`… Khi cập nhật incremental, `resolution_context_nodes/edges` cho phép file đã đổi vẫn bind được tới callee ở file không đổi (docstring extract.py:13262+).
- **Confidence**: `EXTRACTED` = quan hệ hiển nhiên trong source (gọi trực tiếp, import, type-qualified); `INFERRED` = resolver phải đoán (vd. gọi method không biết kiểu receiver: `"confidence": "EXTRACTED" if type_qualified else "INFERRED"`, extract.py:6676, 7650, 8027…; lặp call-site gộp với score 0.85, extract.py:7003). `AMBIGUOUS` chỉ do LLM semantic pass sinh (`llm.py:555-562` `_EXTRACTION_SYSTEM`). Mỗi edge có `confidence_score`, `source_file`, `source_location` (Lxxx) — tức mọi câu trả lời đều trỏ về file:line.
- Docstring/comment thành node `rationale` + edge `rationale_for` (1 882 node trong lần chạy) — giúp `query` tìm theo ngôn ngữ tự nhiên mà không cần LLM.
- **Semantic pass (LLM)** cho doc/paper/ảnh/video: chia chunk theo token (`llm.py:2467` `_pack_chunks_by_tokens`, mặc định 60k token/chunk), file >20k ký tự (`llm.py:34 _FILE_CHAR_CAP`) được cắt bởi `file_slice.py` theo heading/đoạn (chỉ .md/.txt/.rst…, code không bao giờ bị cắt — `file_slice.py:1-17`). Trong skill, phần này chạy bằng **subagent song song** của chính Claude Code (SKILL.md "Part B"); headless thì `graphify extract --backend gemini|claude|openai|ollama…`. Prompt có lớp chống prompt-injection (`<untrusted_source>`).
- Dedup thực thể: `dedup.py:1134 deduplicate_entities` (exact → MinHash LSH → fuzzy, có `_llm_tiebreak`).

### Clustering
- `cluster.py:359 _partition`: Leiden qua `graspologic_native` (gọi thẳng, `cluster.py:176 _native_leiden`), rồi `graspologic`, cuối cùng fallback Louvain (`_louvain.py`, bản port tái lập đúng kết quả của networkx, `cluster.py:430-446`). Cài mặc định từ PyPI chỉ có networkx ⇒ thực tế chạy **Louvain** trừ khi cài thêm graspologic.
- Có partition cache (`.graphify_partition_cache.json`) để giữ ID ổn định, nhưng như đã đo, `update` vẫn có thể đổi số/nhãn community.
- Đặt tên community bằng LLM (`graphify label`, batch 100 community/call, README L446). Không có LLM ⇒ "Community N" hoặc tên hub.

### Report
`report.py:144 generate()` ghép: Summary + audit confidence, Community Hubs, God Nodes (`analyze.py:123`), Surprising Connections (`analyze.py:164`, ưu tiên edge INFERRED cắt ngang community), Import Cycles (`analyze.py:987`), danh sách community (cohesion + 8 node đầu), Suggested Questions (`analyze.py:715`). Report được thiết kế để agent đọc khi cần tổng quan kiến trúc — nhưng 11.7k token với repo 75k LOC.

### Cache & incremental
- `cache.py:609 file_hash`: SHA-256 (nội dung + path tương đối, có salt theo grammar fingerprint `cache.py:52` và prompt fingerprint cho semantic `cache.py:155`), fastpath theo `size+mtime_ns`. Cache AST và semantic tách riêng (`cache.py:1426 cache_dir`), nên `update` chỉ trích lại file đổi.
- `watch.py:2769 _inputs_unchanged` + manifest ⇒ bỏ qua nếu không có gì đổi; `watch.py:889 _incremental_partners` mở rộng tập file phải trích lại (importer của file bị xoá, barrel JS, shadowing Python…) — đây là phần khó nhất để tự viết đúng.
- `watch.py:2587 _check_shrink`: chặn ghi đè graph nếu số node giảm bất thường (cần `--force` sau refactor xoá code).
- `watch.py:4673 watch()` dùng watchdog, debounce 3 s; `watch.py:4517 check_update` cho cron. Git hook (`hooks.py`) chạy rebuild sau commit/checkout/merge/rewrite, tách tiến trình (`_detached_launch`, hooks.py:384).
- `affected.py:383 affected_nodes`: BFS ngược theo các relation trong `DEFAULT_AFFECTED_RELATIONS` (affected.py:14+: calls, imports, inherits, implements, `defines`…), có xử lý override/overload (affected.py:286-346) ⇒ "sửa X thì ảnh hưởng gì".

### Làm sao agent dùng graph thay vì grep
1. **Rule luôn bật** (`graphify/always_on/claude-md.md`, 1 704 B): "dùng graph trước lần grep/đọc file đầu tiên; ưu tiên `def/callers/...`; `callers` đã tự cross-check rg nên đừng grep lại; chép rule này vào prompt subagent; sau khi sửa code chạy `graphify update .`".
2. **PreToolUse hook** `graphify hook-guard` (`cli.py:1690 _run_hook_guard`): đọc JSON tool call, nếu là Grep / Bash có lệnh tìm kiếm / Read file code đã index / Bash `cat|head|sed -n` (`cli.py:1545 _bash_read_target`) và graph tồn tại ⇒ trả `additionalContext` gồm: lời nhắc + lệnh gợi ý cụ thể (`graphify query "deduplicate"` / `graphify explain "dedup.py"`) + **5 node graph đã biết khớp với pattern/file** (tức hook không chỉ nhắc mà đưa luôn câu trả lời một phần). Fail-open mọi lỗi.
3. **Ngân sách nudge** (`cli.py:1299 _nudge_allowed`): lần đầu luôn bắn; sau đó im nếu có query trong 30 phút (`last_query_stamp`, `GRAPHIFY_HOOK_STRICT_TTL`); tối đa 5 nudge/agent (`GRAPHIFY_HOOK_NUDGE_CAP`), đếm riêng cho subagent qua `agent_id`. Tôi đo: cùng session, nudge thứ 6–7 trả 0 byte. Comment trong code thừa nhận bản cũ "re-inject trên MỌI tool call — tốn hơn cả query". SessionStart `compact` reset ngân sách và nhắc lại (`cli.py:84 _COMPACT_CONTEXT`, `cli.py:1369`).
4. **Strict mode** (`install --project --strict`): **deny** lần Read/Grep thô đầu tiên nếu chưa query; graph stale (`needs_update`) thì không chặn.
5. Skill `/graphify` (52 KB) là runbook build/update/query — chỉ vào context khi gọi.

### MCP server (`serve.py`)
`serve.py:4161 serve()` (stdio) / `serve_http`. 13 tool: `query_graph, affected, get_node, get_section, get_neighbors, get_community, god_nodes, graph_stats, shortest_path, import_cycles, list_prs, get_pr_impact, triage_prs` (`serve.py:3424-3610`) + 6 resource (`graphify://report`, …). Query engine: tách term (có xử lý tiếng Trung, bỏ dấu) `serve.py:406`, IDF `serve.py:667`, trigram index `serve.py:780`, chấm điểm `serve.py:928/939`, chọn seed `serve.py:1188`, BFS/DFS `serve.py:1566/1597`, render theo token budget `serve.py:1620`. Không có embedding — là **lexical + graph expansion**. Schema `tools/list` đo được 9 253 B (~2.3k token). `claude install` **không** đăng ký MCP; phải tự thêm.

### `terse.py`
Đọc graph.json, không build, không LLM (`terse.py:1-19`). Mỗi lệnh in kiểu rg (`file:line  text`), exit code 0/3 (mơ hồ)/4 (không thấy). `callers` luôn chạy `rg '\bNAME\s*\('` trên glob đúng ngôn ngữ (`terse.py:345 _run_rg`) và báo "graph-miss" — vì chính tác giả đo được edge `calls` under-report (docstring terse.py:13-18). Đây là thiết kế trung thực: graph cho recall cấu trúc, rg vá recall văn bản.

### `file_slice.py`
Chỉ phục vụ semantic pass: cắt tài liệu dài theo heading/đoạn thành `FileSlice`, mọi slice báo cùng `source_file` để node gộp lại. Không liên quan code lookup.

## Chi phí ngữ cảnh

(bytes/4; đo trên repo graphify 5.3k node)

| Thành phần | Khi nào vào context | Bytes | ~Token | Ghi chú |
|---|---|---|---|---|
| Block `## graphify` trong `CLAUDE.md` | **Luôn bật**, mọi phiên + nên chép vào prompt subagent | 1 704 | 426 | Có thể rút còn ~150 token |
| `.claude/CLAUDE.md` đăng ký skill | Luôn bật | 226 | 57 | |
| Frontmatter skill (name+description) | Luôn bật (danh sách skill) | ~420 | ~105 | |
| PreToolUse nudge (search/read) | Khi Grep/Read/cat lần đầu… | 850–940 | 210–235 | Tối đa 5 lần/agent/phiên ⇒ trần ~1.2k token; im nếu vừa query |
| SessionStart compact | Sau mỗi lần compact | ~330 | ~80 | |
| `SKILL.md` | On-demand khi `/graphify` | 52 253 | **~13k** | Đắt; hầu hết là runbook build |
| `references/*.md` | On-demand từng file | 2–15k mỗi file (51.6k tổng) | 0.5–3.7k | |
| MCP tool schema (nếu bật MCP) | **Luôn bật** | 9 253 | ~2.3k | Không cài mặc định |
| `def` / `callers` / `tests` | On-demand | 40–700 | 10–175 | Rẻ nhất |
| `outline` / `chain` / `importers` / `path` | On-demand | 150–600 | 40–150 | |
| `callees` / `explain` / `affected` | On-demand | 0.8–1.8k | 200–450 | |
| `query` mặc định (budget 2000) | On-demand | ~6.7k | ~1.7k | Có `--budget` |
| `GRAPH_REPORT.md` | On-demand (rule bảo chỉ đọc khi cần tổng quan) | 46.9k | ~11.7k | |

So sánh: đọc trọn `dedup.py` (1 859 dòng) ≈ 70 KB ≈ 17k token; `outline`+`def`+`callers` cho cùng câu hỏi định vị ≈ 200 token.

## Điểm ăn tiền

1. **Tra cứu cấu trúc rẻ và chính xác** (đã kiểm): `def/callers/callees/chain/importers/outline` cho câu trả lời 10–450 token thay vì grep + đọc nhiều file. Trên các mẫu tôi đối chiếu bằng rg, `callers` không thiếu call site thật nào; edge 98% EXTRACTED có file:line.
2. **Hook nudge có ngân sách + đưa sẵn kết quả**: hook không chỉ "nhắc" mà kèm 5 node khớp pattern; có trần, reset khi compact, tách theo subagent, fail-open. Đây là cách thực tế để đổi hành vi agent mà không tốn context liên tục.
3. **Build không tốn LLM, nhanh, incremental**: 75k LOC ~11 s lạnh, update ~2.5 s, cache theo hash nội dung; có shrink-guard và git hook tự rebuild.
4. **Cross-check rg trong `callers`**: trung thực về giới hạn của graph — mô hình "graph trước, rg vá" đáng chép.
5. **`affected` (blast radius)**: trả lời "sửa X ảnh hưởng gì" trước khi sửa — trực tiếp giảm bug do thiếu ngữ cảnh.
6. Phủ rất nhiều ngôn ngữ (~40 grammar) và nhiều agent (Claude, Codex, Cursor, Gemini, …), project-scope install sạch.
7. Tác giả claim (chưa kiểm): ERPNext ~1M LOC, key-fact coverage 70.8% → 82.0% (n=6, ~140K token/câu); LOCOMO recall@10 0.497 (memory, không phải code); INFERRED cross-file trên FastAPI 12/12 đúng (spot-check thủ công).

## Hạn chế

- **`query` ngôn ngữ tự nhiên chất lượng trung bình**: lexical (IDF+trigram) + BFS, không embedding. Seed hay dính node không liên quan (vd. `.update()` của MinHash khi hỏi về "incremental update"); kết quả mặc định ~1.7k token và thường bị cắt ("showing 64 of 503 nodes"). Hữu ích khi câu hỏi chứa đúng tên định danh.
- **Benchmark tự thân gây hiểu lầm**: `graphify benchmark` báo "175x fewer tokens" bằng cách so với *nhồi toàn bộ corpus* (354k token) — agent thực tế không làm vậy. Số liệu code duy nhất trong BENCHMARKS.md có n=6 câu và vẫn ~140K token/câu. Phần lớn BENCHMARKS là về conversational memory (LOCOMO/LongMemEval), không phải coding.
- **rg cross-check nhiễu**: match theo tên ⇒ liệt kê comment/docstring và method trùng tên (`sys.argv.insert`) là "graph-miss"; agent có thể tưởng graph thiếu.
- **Staleness**: graph chỉ đúng sau `update`/watch/git hook. Rule bảo agent tự chạy `graphify update .` sau khi sửa — dễ bị quên; hook Read kiểm mtime theo file, search chỉ kiểm cờ `needs_update`. Community ID/nhãn đổi giữa các build.
- **God nodes / communities kém giá trị trên code thật nếu không có LLM**: hub là helper (`_read_text`, `_make_id`); tên community "Community N". Report 11.7k token chủ yếu là danh sách community.
- **Phụ thuộc nặng**: Python ≥3.10, 207 MB venv, tree-sitter pin chặt version (comment trong pyproject về ABI 14/15). Hook gọi tiến trình Python mỗi tool call (≈0.1–0.4 s, timeout 10 s).
- **Semantic pass cần LLM** (API key hoặc subagent Claude) cho doc/PDF/ảnh/video và để đặt tên community; tốn token thật, kết quả không tất định.
- **Độ phức tạp code rất cao**: `extract.py` 15.7k dòng, `watch.py` 4.9k, `serve.py` 4.4k, `cli.py` 6.7k; hàng trăm issue-number trong comment ⇒ khó fork/tự bảo trì; nên dùng như hộp đen.
- `--project` install vẫn viết block vào `CLAUDE.md` root (không chỉ `.claude/`).
- MCP: 13 tool (gồm 3 tool PR không liên quan context) ⇒ 2.3k token luôn-bật; cần extra `[mcp]`.
- Chưa kiểm: hiệu năng trên repo >1M LOC, độ chính xác cho TS/Java/Go (tôi chỉ chạy Python), Leiden (chưa cài graspologic), semantic pass, strict mode trong phiên Claude Code thật.

## Đề xuất áp dụng

| Phần | Lấy khi nào | Lý do | Công sức | Dùng lại hay tự viết |
|---|---|---|---|---|
| Terse lookup (`def/callers/callees/chain/importers/tests/outline`) làm công cụ chính của context layer | **Ngay (v0)** | Tỷ lệ giá trị/token cao nhất (10–450 token/câu, đã kiểm đúng); trực tiếp giải bài toán "scan cả repo" | 0.5 ngày để bọc | **Dùng lại** graphify CLI (`extract --code-only` + terse) làm dependency tuỳ chọn; giữ interface `file:line` của mình để sau đổi backend |
| Rule ngắn trong CLAUDE.md (+ chép vào prompt subagent) | Ngay | ~430 token luôn-bật nhưng đổi hành vi rõ; viết lại gọn ~150 token chỉ nêu terse + `affected` + "graph trước, rg vá" | 1 giờ | **Tự viết** text (đừng dùng block của họ, dài và nhắc nhiều lệnh) |
| PreToolUse hook nudge có ngân sách (cap 5/agent, im khi vừa query, reset khi compact, kèm top-N node khớp) | Ngay | Cơ chế đổi hành vi agent rẻ nhất; trần ~1.2k token/phiên | 1–2 ngày | v0: **dùng lại** `graphify hook-guard`; v1: **tự viết** hook mỏng (shell/Node) gọi backend của mình, chép đúng logic ngân sách ở `cli.py:1299` |
| `affected` (blast radius trước khi sửa) | Ngay, gắn vào workflow "trước khi edit" (layer superpowers) | Giảm bug do sửa thiếu chỗ; 200 token | 0.5 ngày | **Dùng lại** |
| Auto-refresh graph: `graphify update .` trong PostToolUse(Edit/Write) hoặc git hook | Sớm (v0.5) | Staleness là rủi ro lớn nhất; không nên dựa vào agent tự nhớ | 0.5–1 ngày | Dùng lại `update` (2.5 s); gọi ở PostToolUse có debounce, hoặc `graphify hook install` |
| `outline` thay cho Read toàn file | Ngay (nằm trong terse) | Đọc file lớn tốn 10–20k token | — | Dùng lại |
| `query` ngôn ngữ tự nhiên | Sau, có điều kiện | Chất lượng seed trung bình; chỉ dùng với `--budget 500–800` khi không biết tên symbol | — | Dùng lại nhưng cấp thấp trong rule; cân nhắc thay bằng lexical+embedding của mình sau |
| GRAPH_REPORT.md / god nodes / communities | Sau (tuỳ chọn, onboarding) | 11.7k token, giá trị thấp nếu không có LLM đặt tên | — | Dùng lại on-demand, **không** đưa vào always-on |
| MCP server | Bỏ (giai đoạn đầu) | 2.3k token schema luôn-bật, 13 tool; CLI qua Bash rẻ hơn và đủ | — | Bỏ; nếu cần MCP thì tự viết 3–4 tool (def, callers, affected, outline) |
| Skill `/graphify` 52 KB + references | Bỏ | ~13k token khi gọi; chủ yếu runbook build multi-platform | — | Tự viết skill ≤2 KB: "build: `graphify extract . --code-only`; tra: terse; sửa xong: update" |
| Semantic LLM pass (doc/PDF/ảnh/video), community labeling, wiki/Obsidian/Neo4j/HTML export, PR triage, global graph | Bỏ / để sau | Tốn LLM, không tất định, ngoài phạm vi giảm token cho coding | — | Bỏ |
| Ý tưởng "graph trước, rg vá" (cross-check) | Ngay, vào rule | Chống hallucination: graph thiếu thì rg bù, có tín hiệu rõ | — | Ý tưởng; lọc bớt comment khi tự viết |
| Tự viết engine riêng (tree-sitter + SQLite, chỉ 3–5 ngôn ngữ dự án dùng) | Sau khi đo (v2) | Bỏ dependency Python 207 MB, kiểm soát độ ổn định; nhưng incremental resolution (`watch.py:889`) rất khó làm đúng | 2–4 tuần cho bản tối giản | Chỉ làm nếu graphify gây vấn đề thực tế (cài đặt, tốc độ, ngôn ngữ) |

Thứ tự gợi ý: (1) bọc graphify `--code-only` + terse + `affected`; (2) rule ~150 token + hook nudge (dùng `hook-guard` trước); (3) PostToolUse auto-update; (4) đo trên 1–2 repo thật của user: số token/phiên và số lần grep trước/sau; (5) mới quyết định tự viết hay giữ dependency.

## Phụ lục: file trong branch này
- `CLAUDE.md`, `.claude/` — đúng những gì `graphify install --project --platform claude` sinh ra (lưu ý: mở Claude Code trong worktree này sẽ kích hoạt hook; hook fail-open khi không có graph/CLI).
- `analysis/samples/` — output thật của các lệnh ở trên (graph.json 5.8 MB không commit).
