# T6: unseen feature (answer key fixed in keys6.json before any run of it)
if "approval" in KEYS:
    add(f"t6-vague-{it}", "M1", [dict(feature="approval", kind="vague")], plugin=P)
    add(f"t6-half-{it}", "M1", [dict(prompt=KEYS["approval"]["half"], feature="approval", kind="other", given=("A1", "A2", "A3", "A4", "A5"), hidden=("A6", "A7", "A8", "A9", "A10"))], plugin=P)
    add(f"t6-ctl-{it}", "M1", [dict(feature="approval", kind="control")], plugin=P)

# Final check features (answer keys fixed in keys7.json before any run of them)
for _f in ("timelog", "watch"):
    if _f in KEYS:
        add(f"{_f}-vague-r1-{it}", "M1", [dict(feature=_f, kind="vague")], plugin=P)
        for _r in (1, 2):
            add(f"{_f}-half-r{_r}-{it}", "M1", [dict(prompt=KEYS[_f]["half"], feature=_f, kind="other", given=tuple(KEYS[_f]["given"]), hidden=tuple(KEYS[_f]["hidden"]))], plugin=P)
            add(f"{_f}-ctl-r{_r}-{it}", "M1", [dict(feature=_f, kind="control")], plugin=P)
for _r in (2, 3):
    add(f"t6-half-r{_r}-{it}", "M1", [dict(prompt=KEYS["approval"]["half"], feature="approval", kind="other", given=("A1", "A2", "A3", "A4", "A5"), hidden=("A6", "A7", "A8", "A9", "A10"))], plugin=P)
    add(f"t6-ctl-r{_r}-{it}", "M1", [dict(feature="approval", kind="control")], plugin=P)
    add(f"t6-vague-r{_r}-{it}", "M1", [dict(feature="approval", kind="vague")], plugin=P)

# Phase 2: full runs (half-clear request to finished code). Run with R2AGENTUSD=0.8 R2LONG=1.
add(f"full-delete-{it}", "M1", [dict(prompt=HD, feature="delete", kind="other", full=True, given=("D1", "D2", "D4", "D5", "D6"), hidden=("D3", "D7", "D8", "D9", "D10"))], nm=True, plugin=P)
if "timelog" in KEYS:
    add(f"full-timelog-{it}", "M1", [dict(prompt=KEYS["timelog"]["half"], feature="timelog", kind="other", full=True, given=tuple(KEYS["timelog"]["given"]), hidden=tuple(KEYS["timelog"]["hidden"]))], nm=True, plugin=P)
