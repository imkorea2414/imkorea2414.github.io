import pdfplumber,sys,re,json,os
u=sys.argv[1]; full=len(sys.argv)>2
cache=f'/tmp/ipgall/tab/{u}.json'
if os.path.exists(cache): P=json.load(open(cache))
else:
    P=[]
    with pdfplumber.open(f'/tmp/ipgall/pdf/{u}.pdf') as pdf:
        for i,p in enumerate(pdf.pages):
            txt=(p.extract_text() or '')
            P.append({'h':[l for l in txt.split('\n') if re.search(r'교과|종합|전형',l)][:4],'t':p.extract_tables()})
    os.makedirs('/tmp/ipgall/tab',exist_ok=True); json.dump(P,open(cache,'w'),ensure_ascii=False)
for i,p in enumerate(P):
    print(f'## p{i+1}', ' / '.join(h[:50] for h in p['h']))
    for j,t in enumerate(p['t']):
        rows=[r for r in t if r and any(c and re.search(r'\d',c) for c in r)]
        print(f'  t{j} rows={len(t)} cols={len(t[0]) if t else 0}')
        for r in (t if full else t[:2]+rows[:1]): print('   ',[ (c or '').replace('\n',' ')[:14] for c in r])
