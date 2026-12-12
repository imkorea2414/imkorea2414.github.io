import re,sys,json
NUM=re.compile(r'^(?:[\d,]+(?:\.\d+)?|-|－|―|\.\d+)$')
def clean(tokens):
    while len(tokens)>1 and re.search(r'(대학|과학원|기술원|캠퍼스)$',tokens[0]): tokens=tokens[1:]
    # drop college-like prefix tokens when the rest is spaced single chars
    while len(tokens)>1 and len(tokens[0])>1 and all(len(t)==1 for t in tokens[1:]): tokens=tokens[1:]
    if tokens and sum(len(t)==1 for t in tokens)>=len(tokens)*0.6: s=''.join(tokens)
    else: s=' '.join(tokens)
    s=re.sub(r'\s*\(\s*','(',s); s=re.sub(r'\s*\)',')',s)
    return s.strip()
def parse(path,a,b,m,kind,drop=(),minn=None,skip=r'합계|소계|총계|전체|평균$|계$'):
    L=open(path).read().split('\n'); out=[]
    need=max(v for v in m.values() if v is not None)+1
    for l in L[a-1:b]:
        toks=l.split()
        # numbers are trailing run
        i=len(toks)
        while i>0 and NUM.match(toks[i-1]): i-=1
        nums=toks[i:]; names=toks[:i]
        if len(nums)<(minn or need) or not names: continue
        names=[t for t in names if t not in drop]
        nm=clean(names)
        if not nm or re.search(skip,nm): continue
        g=lambda k: '' if m.get(k) is None or m[k]>=len(nums) else nums[m[k]].replace(',','').replace('－','-').replace('―','-')
        out.append('|'.join([kind,nm,g('q'),g('ap'),g('rate'),g('fill'),g('avg'),g('p50'),g('p70')]+([g('low')] if m.get('low') is not None else [])))
    return out
