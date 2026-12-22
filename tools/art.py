"""private/raw/* -> public/art/*.webp. Cuts out cast and opponents, resizes, never regenerates. usage: art.py [id...]"""
import sys,os,glob,json; sys.path.insert(0,os.path.dirname(__file__)); from cutout import cut,premul_resize; from PIL import Image; from concurrent.futures import ProcessPoolExecutor
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); man={a['id']:a for a in json.load(open(R+'/content/art-manifest.json'))}
def one(f):
    i=os.path.splitext(os.path.basename(f))[0]; g=man[i]['group']; o=f'{R}/public/art/{i}.webp'; im=Image.open(f)
    if g in('cast','enemy'):
        im=cut(im); w,h=im.size; k=1500/max(w,h); premul_resize(im,(round(w*k),round(h*k))).save(o,quality=90,alpha_quality=95,method=5)
    else:
        im=im.convert('RGB')
        if i=='card_isolate': im=im.crop((0,0,round(im.height*.8*4/3),round(im.height*.8)))  # drops a stray second key at the hem
        W=800 if g=='card' else 1920; im.resize((W,round(im.height*W/im.width)),Image.LANCZOS).save(o,quality=88,method=5)
    return i,os.path.getsize(o)//1024
if __name__=='__main__':
    os.makedirs(R+'/public/art',exist_ok=True); fs=[f for f in sorted(glob.glob(R+'/private/raw/*')) if not sys.argv[1:] or os.path.splitext(os.path.basename(f))[0] in sys.argv[1:]]
    with ProcessPoolExecutor(5) as p: print(' '.join(f'{a}:{b}K' for a,b in p.map(one,fs)))
