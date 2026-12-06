import re,sys,csv,io,json
s=open(sys.argv[1]).read().split('◆特別募集等以外',1)[1].split('◆連携型',1)[0]
rows=[]
for l in s.splitlines():
 m=re.search(r'([\d,]+|－)\s+\(([\d,]+)\)\s*$',l)
 if not m or '小計' in l: continue
 p=re.split(r'\s{2,}',l[:m.start()].strip())
 if len(p)<2: print(repr(l));continue
 n,c=p[-2:]
 rows.append([n,c,int(m[1].replace(',','').replace('－','0')),int(m[2].replace(',',''))])
print(len(rows),sum(r[2] for r in rows),sum(r[3] for r in rows))
assert sum(r[2] for r in rows)==37395 and sum(r[3] for r in rows)==30622
assert ['岸根','－',587,318] in rows
open('dist/data.js','w').write('const data='+json.dumps(rows,ensure_ascii=False)+';')
