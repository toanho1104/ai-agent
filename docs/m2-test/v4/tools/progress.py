#!/usr/bin/env python3
"""progress.py "<đang ở vòng nào>" "<việc kế tiếp>" [ghi chú...] : rewrites the status header and the auto table of KET-QUA-M2-V3.md (used between rounds; the final write-up replaces it)."""
import glob, json, subprocess, sys
R = "/home/user/bench2/m2v4"; spent = sum(json.load(open(p))["usd"] for p in glob.glob(f"{R}/logs/spend-*.json"))
core = subprocess.run(["python3", f"{R}/tools/report.py", "--split", "dev", "--md", "--units", "SA,SB,H2,H3,M3,M2,AB,AD"], capture_output=True, text=True).stdout
notes = "\n".join(f"- {x}" for x in sys.argv[3:])
try: old = open(f"{R}/logs/progress-notes.md").read()
except Exception: old = ""
open(f"{R}/logs/progress-notes.md", "w").write(old + ("\n" if old and notes else "") + notes)
open(f"{R}/KET-QUA-M2-V3.md", "w").write(f"""# Kết quả M2 đợt 3: tối ưu lệnh tra cứu qua 6 vòng đo

## 0. Đang ở đâu

- **Bắt đầu: 19:08:53 UTC 26/12/2026. Hạn chót: 00:08 UTC 27/12/2026.** Trần tiền: 20 USD (để dành khoảng 4 USD cho bộ kiểm vòng cuối).
- **Đang ở: {sys.argv[1]}** Đã chi {spent:.2f} USD.
- **Việc kế tiếp: {sys.argv[2]}**
- Lệnh để tiếp tục: `cd /home/user/bench2/m2v4 && python3 tools/go.py -j 4 --ledger rN RN:SB:1 RN:SA:1 RN:SB:2 RN:SA:2 RN:H2:1 RN:H2:2 RN:H3:1 RN:H3:2 RN:M3:1 RN:M2:1 RN:AB:1 RN:AD:1 > logs/rN.out` (thay N; bản đã dựng sẵn ở `plugin-r1..r6/`, mỗi bản chồng lên bản trước). Bảng: `python3 tools/report.py --split dev --md --units SA,SB,H2,H3,M3,M2,AB,AD`. Thử miễn phí ngoài phiên: `python3 tools/replay.py plugin-rN`, `python3 tools/sessreplay.py plugin-rN`, `python3 tools/usescover.py runs/_replay-plugin-rN`.
- Bộ kiểm (chỉ vòng 0 và vòng cuối): đơn vị `TA TB X2` và các nhiệm vụ `split=test` trong `tasks/tasks.json`.
- Tổng chi = cộng `logs/spend-*.json` (`spend-r0-fix.json` là khoản trừ: sổ vòng 0 cộng nhầm số luỹ kế của phiên `--resume`).
- Chỉ một bộ chạy mỗi lúc (khoá `logs/runner.lock`), tối đa 4 lượt song song.

## Bảng tạm, bộ dev, bộ đo chung (tự sinh; bản viết đầy đủ sẽ thay phần này)

{core}

## Ghi chú từng vòng (tạm)

{old}{chr(10) if old and notes else ''}{notes}
""")
