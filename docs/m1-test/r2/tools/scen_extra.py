# T6: unseen feature (answer key fixed in keys6.json before any run of it)
if "approval" in KEYS:
    add(f"t6-vague-{it}", "M1", [dict(feature="approval", kind="vague")], plugin=P)
    add(f"t6-half-{it}", "M1", [dict(prompt=KEYS["approval"]["half"], feature="approval", kind="other", given=("A1", "A2", "A3", "A4", "A5"), hidden=("A6", "A7", "A8", "A9", "A10"))], plugin=P)
    add(f"t6-ctl-{it}", "M1", [dict(feature="approval", kind="control")], plugin=P)
