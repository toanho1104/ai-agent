"""Usage: python3 -I metrics.py <ARM_DIR> <LOG_DIR>  -> prints JSON metrics.
Tokens are summed from every transcript of the arm's project dir (main session + subagents),
deduplicated by message id; cost from the result events of the runner's run-*.jsonl."""
import glob, json, os, re, sys, collections
arm, logdir = os.path.realpath(sys.argv[1]), sys.argv[2]
proj = os.path.expanduser('~/.claude/projects/' + re.sub(r'[^A-Za-z0-9]', '-', arm))
seen = {}; tools = collections.Counter(); per_model = collections.Counter(); files = 0; sub_files = 0
for f in glob.glob(proj + '/**/*.jsonl', recursive=True):
    files += 1; sub_files += '/subagents/' in f
    for line in open(f, errors='replace'):
        try: e = json.loads(line)
        except Exception: continue
        m = e.get('message') or {}
        if e.get('type') != 'assistant' or not isinstance(m, dict): continue
        mid = m.get('id') or e.get('uuid')
        for c in m.get('content') or []:
            if isinstance(c, dict) and c.get('type') == 'tool_use' and (mid, c.get('id')) not in seen:
                seen[(mid, c.get('id'))] = None; tools[c.get('name')] += 1
        u = m.get('usage')
        if u and mid not in seen:
            seen[mid] = u; per_model[m.get('model')] += 1
tot = collections.Counter()
for k, u in seen.items():
    if isinstance(u, dict):
        for f in ('input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens'):
            tot[f] += u.get(f) or 0
cost = 0.0; turns = 0; dur = 0; runs = 0; model_usage = {}
for f in sorted(glob.glob(os.path.join(logdir, 'run-*.jsonl'))):
    for line in open(f, errors='replace'):
        try: e = json.loads(line)
        except Exception: continue
        if e.get('type') == 'result':
            runs += 1; cost += e.get('total_cost_usd') or 0; turns += e.get('num_turns') or 0; dur += e.get('duration_ms') or 0
            for mname, mu in (e.get('modelUsage') or {}).items():
                d = model_usage.setdefault(mname, collections.Counter())
                for kk in ('inputTokens', 'outputTokens', 'cacheReadInputTokens', 'cacheCreationInputTokens', 'costUSD'):
                    d[kk] += mu.get(kk) or 0
print(json.dumps({
    'transcripts': files, 'subagent_transcripts': sub_files, 'api_messages': len([1 for v in seen.values() if isinstance(v, dict)]),
    'tokens': dict(tot, total=sum(tot.values())), 'tool_calls': dict(tools.most_common()), 'messages_per_model': dict(per_model),
    'result_events': runs, 'cost_usd': round(cost, 4), 'num_turns': turns, 'duration_min': round(dur / 60000, 1),
    'modelUsage_from_results': {k: dict(v) for k, v in model_usage.items()},
}, indent=2))
