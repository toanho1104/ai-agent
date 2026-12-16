import re,json,sys,glob,os,collections
def analyze(path):
    ev=[json.loads(l) for l in open(path) if l.strip()]
    res=[e for e in ev if e.get('type')=='result'][-1]
    u=res['usage']
    tok={k:u.get(k,0) for k in ['input_tokens','cache_creation_input_tokens','cache_read_input_tokens','output_tokens']}
    tools=collections.Counter(); uses={}
    gcmds=[];cmds=[]
    for e in ev:
        if e.get('type')=='assistant':
            for c in e['message'].get('content',[]):
                if c.get('type')=='tool_use':
                    tools[c['name']]+=1; uses[c['id']]=c
                    if c['name']=='Bash':
                        cmd=c['input'].get('command','')
                        cmds.append(cmd)
                        if re.search(r'(?<![\w/-])graphify\s',cmd): gcmds.append(cmd)
    rb=0; hook=0; hooktxt=[]
    for e in ev:
        if e.get('type')=='user':
            cont=e['message'].get('content')
            if isinstance(cont,list):
                for c in cont:
                    if c.get('type')=='tool_result':
                        x=c.get('content')
                        if isinstance(x,list): x=''.join(i.get('text','') for i in x if isinstance(i,dict))
                        rb+=len(str(x).encode())
        s=json.dumps(e)
        if e.get('type')=='system' and 'hook' in str(e.get('subtype','')) and e.get('subtype')!='hook_started':
            hooktxt.append((e.get('subtype'),str(e.get('hook_name') or e.get('hook_event')),str(e.get('output') or e.get('stdout') or '')[:300]))
    final=res.get('result','')
    return dict(file=os.path.basename(path),turns=res['num_turns'],dur_ms=res['duration_ms'],cost=res['total_cost_usd'],**tok,total=sum(tok.values()),
      Bash=tools['Bash'],Read=tools['Read'],Grep=tools['Grep'],Glob=tools['Glob'],other_tools=sum(v for k,v in tools.items() if k not in('Bash','Read','Grep','Glob')),tools=dict(tools),
      graphify_cmds=len(gcmds),graphify_examples=gcmds[:6],result_bytes=rb,hook_events=hooktxt[:5],n_hook_events=len(hooktxt),final=final,is_error=res.get('is_error'))
if __name__=='__main__':
    for p in sorted(glob.glob(sys.argv[1])):
        d=analyze(p); f=d.pop('final'); print(json.dumps({k:v for k,v in d.items() if k not in('graphify_examples','hook_events')})); 
