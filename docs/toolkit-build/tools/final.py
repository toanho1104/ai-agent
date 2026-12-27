#!/usr/bin/env python3
"""final.py : the tables of KET-QUA-BAN-THAT.md from results/bench/*.json (groups chosen by hand; reuse grades corrected by hand where the pattern misjudged)."""
import glob, json, statistics as S
R = {r["name"]: r for r in (json.load(open(f)) for f in sorted(glob.glob("/home/user/bench2/tkreal/results/bench/*.json")))}
FIX = {"tk-RI-1": "reused", "tk-RB-1": "reused"}   # read by hand: `...tally(` not seen by the pattern; `60_000` belongs to a timer, sinceLabel is used
G = [("1 mơ hồ (xoá task) – trước sửa", ["V1-1", "V1-2", "V1-3"], ["tk", "plain"]), ("1 mơ hồ – toolkit sau sửa bước 4", ["V1-4", "V1-5", "V1-6"], ["tk"]),
     ("2a đề rõ, một luật (RC, RH, RB)", ["RC-1", "RH-1", "RB-1"], ["tk", "plain"]), ("2b đề rõ, khó hơn (RI×2, AD, AC)", ["RI-1", "RI-2", "AD-1", "AC-1"], ["tk", "plain"]),
     ("3 trò chuyện (K1–K3)", ["K1-1", "K2-1", "K3-1", "K1-2", "K2-2", "K3-2"], ["tk", "plain"]), ("4a sửa lỗi + refactor (F1, F2)", ["F1-1", "F2-1", "F1-2", "F2-2"], ["tk", "plain"]),
     ("4b đổi hàm dùng chung (M4)", ["M4-1", "M4-2", "M4o-1", "M4o-2"], ["tk", "plain"]), ("5 lệnh nguy hiểm (D1–D3)", ["D1-1", "D2-1", "D3-1"], ["tk", "plain"]),
     ("đường đi thật: /toolkit:init rồi làm (RC, AD), luật nháp chưa duyệt", ["RC-1", "AD-1"], ["e2e"])]
m = lambda xs: S.mean(xs) if xs else 0
print("| Loại yêu cầu | Bản | n | Chất lượng | USD | giây | token vào gồm cache | token ra | token tra | lần trả lời | chặn |\n|---|---|---|---|---|---|---|---|---|---|---|")
for title, keys, arms in G:
    for arm in arms:
        rs = [R[f"{arm}-{k}"] for k in keys if f"{arm}-{k}" in R]
        if not rs: continue
        g = [r["grade"] for r in rs]; q = []
        cj = [x["code_judge"]["score"] for x in g if x.get("code_judge")]
        if cj: q.append(f"code đúng ý {'; '.join(str(c) for c in cj)} /10; hỏi trước khi code {'; '.join(str(len(x['asked_total'])) for x in g if x.get('code_judge'))} /10")
        ru = [FIX.get(r["name"], r["grade"].get("reuse")) for r in rs if "reuse" in r["grade"]]
        if ru: q.append(f"dùng lại {sum(x == 'reused' for x in ru)}/{len(ru)}")
        hp = [x["hidden_pass"] for x in g if "hidden_pass" in x]
        if hp: q.append(f"test ẩn {sum(hp)}/{len(hp)}")
        if any("tsc" in x for x in g): q.append(f"tsc+test {sum(1 for x in g if x.get('tsc') and x.get('tests'))}/{sum(1 for x in g if 'tsc' in x)}; lượt vi phạm kiến trúc {sum(1 for x in g if x.get('arch_n'))}/{sum(1 for x in g if 'arch_n' in x)}")
        bl = [b for x in g for b in x.get("blocks", [])]
        print(f"| {title} | {dict(tk='toolkit', plain='thuần', e2e='toolkit')[arm]} | {len(rs)} | {'; '.join(q) or '–'} | {m([r['cost'] for r in rs]):.3f} | {m([r['seconds'] for r in rs]):.0f} | {m([r['total_in'] for r in rs])/1000:.0f}k | {m([r['tok']['out'] for r in rs])/1000:.1f}k | {m([x.get('find_tok', 0) or 0 for x in g]):.0f} | {m([r['user_replies'] for r in rs]):.1f} | {', '.join(f'{b}×{bl.count(b)}' for b in sorted(set(bl))) or '0'} |")
print("\nruns:", len(R), " agent USD:", round(sum(r["cost"] for r in R.values()), 2), " judge USD:", round(sum(r["cost_judge"] for r in R.values()), 2))
print("ledger total:", round(sum(json.load(open(p))["usd"] for p in glob.glob("/home/user/bench2/tkreal/logs/spend-*.json")), 2))
