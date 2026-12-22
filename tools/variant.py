"""Compare rule variants in isolated temp copies, three at a time.
usage: python3 tools/variant.py SEEDS 'python on c (cards), e (encounters)' ['another' ...]"""
import json,sys,subprocess,shutil,re,tempfile,os
from concurrent.futures import ThreadPoolExecutor
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def one(code):
    d=tempfile.mkdtemp(prefix='olvar')
    try:
        for x in ('content','src','tools','package.json'):
            s=os.path.join(root,x); (shutil.copytree if os.path.isdir(s) else shutil.copy)(s,os.path.join(d,x))
        c={x['id']:x for x in json.load(open(d+'/content/cards.json'))}; e=json.load(open(d+'/content/encounters.json'))
        exec(code,{'c':c,'e':e})
        json.dump(list(c.values()),open(d+'/content/cards.json','w')); json.dump(e,open(d+'/content/encounters.json','w'))
        o=subprocess.run(['node','--no-warnings','tools/sim.ts',sys.argv[1]],cwd=d,capture_output=True,text=True,env={**os.environ,'SIM_WORKERS':'4'})
        out=['### '+code,o.stderr[:400]] if o.stderr else ['### '+code]
        for L in o.stdout.splitlines():
            if 'clear' in L: out.append('  '+L.replace('chapter clear','').replace('first-loss','lost at'))
            else:
                m=re.match(r'\s+(\w+)\s+turns (\d+).*?p90 (\d+)\)\s+steps lost (\S+)\s+rec (\S+).*howls (\S+)',L)
                if m and m[1]!='ticket': out.append('       %s t%s/%s lost%s rec%s howl%s'%m.groups())
        return '\n'.join(out)
    finally: shutil.rmtree(d)
with ThreadPoolExecutor(3) as p:
    for r in p.map(one,sys.argv[2:]): print(r)
