import json,re,sys,subprocess,os
NUM=re.compile(r'^-?(?:[\d,]+(?:\.\d+)?|\.\d+)$|^[-－―]$')
def nm(c): 
    parts=[p.strip() for p in (c or '').split('\n') if p.strip()]; s=''
    for p in parts: s+=(' ' if s and (re.search(r'(전공|트랙|과정)\)?$',p) and len(p)>3 or p.startswith('(') is False and re.search(r'(학과|학부|전공)$',s)) else '')+p
    toks=s.split()
    if toks and sum(len(t)==1 for t in toks)>=len(toks)*0.6: s=''.join(toks)
    return re.sub(r'\s*\(\s*','(',re.sub(r'\s*\)',')',s))
def rowparse(r):
    cells=[(c or '').strip() for c in r]
    if cells and cells[0] in ('-','－'): cells[0]=''
    nums=[c.replace(',','').replace('－','-').replace('―','-') for c in cells if c and NUM.match(c.replace(' ',''))]
    names=[nm(c) for c in cells if c and not NUM.match(c.replace(' ',''))]
    return names,nums
def run(u,cfg):
    if not os.path.exists(f'/tmp/ipgall/tab/{u}.json'): subprocess.run(['python3','/tmp/ipgtools/dump.py',u],capture_output=True)
    P=json.load(open(f'/tmp/ipgall/tab/{u}.json')); out=[]; seen=set()
    skip=re.compile(cfg.get('skip',r'합계|소계|총계|^계$|전체|평균$|^합$'))
    for s in cfg['sec']:
        if 'a' in s:
            sys.path.insert(0,'/tmp/ipgtools'); import ex
            for r in ex.parse(f'/tmp/ipgall/txt/{u}.txt',s['a'],s['b'],s['m'],s['k'],minn=s.get('minn')):
                p=r.split('|'); p[1]=cfg.get('fix',{}).get(p[1],p[1])
                if p[1]=='DROP' or (p[0],p[1]) in seen: continue
                seen.add((p[0],p[1])); out.append('|'.join(p))
            continue
        m=s.get('m',{}); need=s.get('minn') or (max(m.values())+1 if m else 0); last=None
        for pi in range(s['p'][0]-1,s['p'][1]):
            for t in P[pi]['t']:
                for r in t:
                    if 'cols' in s:
                        c=s['cols']
                        if len(r)<=max(c.values()): continue
                        cell=lambda i: (r[i] or '').strip().replace(',','')
                        name=nm(r[s['nc']]) if r[s['nc']] else ''
                        if not name or not cell(c[s.get('req','q')]) or not NUM.match(cell(c[s.get('req','q')])): continue
                        if skip.search(name): continue
                        name=cfg.get('fix',{}).get(name,name)
                        g=lambda k: (cell(c[k])+('%' if k in s.get('pct',[]) and cell(c[k]) else '')) if k in c else ''
                        key=(s['k'],name)
                        if key in seen or name=='DROP': continue
                        seen.add(key); out.append('|'.join([s['k'],name]+[g(k) for k in ['q','ap','rate','fill','avg','p50','p70']]+([g('low')] if 'low' in c else [])))
                        continue
                    names,nums=rowparse(r)
                    if len(nums)<need or len(nums)>s.get('maxn',99): continue
                    names=[n for n in names if not re.fullmatch(cfg.get('college',r'.*대학|.{0,3}계열?|인문|자연|예체능|.*캠퍼스'),n.replace(' ',''))] or names
                    if s.get('nameidx') is not None: names=names[s['nameidx']:s['nameidx']+1]
                    name=' '.join(names).strip() or last
                    if not name or skip.search(name): continue
                    toks=name.split(); name=''
                    for t in toks: name+=(' ' if name and re.search(r'(전공|트랙|과정|모듈)\)?$',t) and len(t)>2 else '')+t
                    name=re.sub(r'^[\u2460-\u2473\s*※]+|\s*(변경없음|\(?신설\)?|\(?변경\)?)$|\d+\)$','',name).strip()
                    name=cfg.get('fix',{}).get(name,name)
                    if name=='DROP': continue
                    g=lambda k: nums[m[k]] if k in m and m[k]<len(nums) else ''
                    row=[s['k'],name,g('q'),g('ap'),g('rate'),g('fill'),g('avg'),g('p50'),g('p70')]+([g('low')] if 'low' in m else [])
                    key=(s['k'],name)
                    if key in seen: continue
                    seen.add(key); out.append('|'.join(row))
    return out
if __name__=='__main__':
    u=sys.argv[1]; cfg=json.load(open(f'/tmp/ipgtools/cfg/{u}.json'))
    out=run(u,cfg); os.makedirs('/tmp/ipgall/out',exist_ok=True)
    open(f'/tmp/ipgall/out/{u}.txt','w').write('\n'.join(out)+'\n')
    print(len(out)); print('\n'.join(out) if len(sys.argv)>2 else ' '.join(r.split('|')[0]+':'+r.split('|')[1] for r in out))
