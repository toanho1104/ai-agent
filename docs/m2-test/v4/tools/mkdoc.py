#!/usr/bin/env python3
"""mkdoc.py : rebuilds section 1a of KET-QUA-M2-V4.md (the A/B table, Vietnamese labels) from logs/table-final.md. Prints the table."""
ROOT = "/home/user/bench2/m2v4"
table = open(f"{ROOT}/logs/table-final.md").read().split("\nunit|")[0].rstrip()
VI = {
 "sessions / requests": "Số phiên / số yêu cầu",
 "**quality**": "**Chất lượng**",
 "DECISION CELL hard-name helper, 2nd/3rd request: reused": "**Ô quyết định: hàm tên khó ở yêu cầu thứ 2/3, dùng lại đúng**",
 "  2nd request": "— yêu cầu thứ 2", "  3rd request": "— yêu cầu thứ 3",
 "  the answer name was in a lookup result of THAT request": "— tên hàm đúng có trong kết quả tra của chính yêu cầu đó",
 "  reused when the name was in the result": "— dùng lại khi tên có trong kết quả",
 "  reused when the name was NOT in the result": "— dùng lại khi tên KHÔNG có trong kết quả",
 "  agent typed the answer name into its query": "— agent tự gõ tên hàm đúng vào câu tra (nhớ từ lần in trước)",
 "reuse, 1st request (easy names)": "Dùng lại, yêu cầu thứ 1 (tên dễ)", "reuse, all": "Dùng lại, mọi yêu cầu",
 "new architecture violation (arch requests)": "Vi phạm kiến trúc mới (yêu cầu kiến trúc)",
 "new architecture violation (any code request)": "Vi phạm kiến trúc mới (mọi yêu cầu viết code)",
 "hidden tests pass (modify requests)": "Test ẩn qua (yêu cầu sửa hàm dùng chung)",
 "tsc + existing tests pass (code requests)": "`tsc` + test có sẵn qua",
 "looked up before writing (code requests)": "Gọi lệnh tra trước khi viết code",
 "idle lookups (text/style-only requests)": "Gọi thừa (phiên sửa chữ / sửa kiểu)",
 "**tokens**": "**Token**", "lookups per request": "Số lần gọi lệnh tra mỗi yêu cầu",
 "lookup result tokens per call: 1st request / 2nd / 3rd": "Token kết quả tra mỗi lần gọi: yêu cầu 1 / 2 / 3",
 "lookup result tokens per call": "Token kết quả tra mỗi lần gọi",
 "lookup result tokens per request: 1st / 2nd / 3rd": "Token kết quả tra mỗi yêu cầu: yêu cầu 1 / 2 / 3",
 "lookup result tokens per request": "Token kết quả tra mỗi yêu cầu",
 "lookup result tokens per 3-request session": "Token kết quả tra mỗi phiên 3 yêu cầu",
 "full name list printed, times per session": "Danh sách tên đầy đủ in mấy lần mỗi phiên",
 "only-new-names block printed, times per session": "Khối 'chỉ tên chưa in' in mấy lần mỗi phiên",
 "placement rules printed in full, times per session": "Luật đặt file in đủ mấy lần mỗi phiên",
 "fixed load: tokens of the first API call (min per first task)": "Nạp cố định: token của lần gọi API đầu tiên (theo nhiệm vụ mở đầu)",
 "input tokens per request incl. cache": "Token đầu vào mỗi yêu cầu (gồm cache)",
 "input tokens per 3-request session incl. cache": "Token đầu vào mỗi phiên 3 yêu cầu (gồm cache)",
 "output tokens per request": "Token đầu ra mỗi yêu cầu", "API calls per request": "Lần gọi API mỗi yêu cầu",
 "USD per request: 1st / 2nd / 3rd": "USD mỗi yêu cầu: yêu cầu 1 / 2 / 3", "USD per request": "USD mỗi yêu cầu", "USD per 3-request session": "USD mỗi phiên 3 yêu cầu",
 "**time**": "**Thời gian**", "seconds per request (agent's own duration)": "Giây mỗi yêu cầu (trung bình)",
 "seconds per request: 1st / 2nd / 3rd": "Giây mỗi yêu cầu: yêu cầu 1 / 2 / 3", "seconds per request, median": "Giây mỗi yêu cầu (trung vị)",
 "seconds per 3-request session": "Giây mỗi phiên 3 yêu cầu", "ms per lookup run": "ms mỗi lần lệnh tra chạy",
}
for k, v in VI.items(): table = table.replace("| " + k + " |", "| " + v + " |")
for a in ("bucketBy", "clip", "kebab", "partition", "tally"): table = table.replace(f"|   {a} |", f"| — `{a}` |")
for a, b in (("(word lookups only)", "(chỉ lần tra theo từ)"), ("A (no hook)", "A (không hook)"), ("B (print once)", "B (in một lần)"), ("(pos ", "(vị trí ")): table = table.replace(a, b)
print(table)
