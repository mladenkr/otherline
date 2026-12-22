"""Local, non-generative cutout for art painted on flat magenta. usage: cutout.py IN OUT [--check DIR]
alpha comes from how much key colour is in each pixel; edge pixels are unmixed so no pink stays behind. Plum and violet survive because the
threshold sits well above them. No erosion and no added outline."""
import sys, numpy as np
from PIL import Image, ImageFilter
def blur(x,r=3):
    for ax in (0,1):
        p=np.pad(x,[(r+1,r) if i==ax else (0,0) for i in range(2)],mode='edge').cumsum(ax,dtype=np.float64); n=x.shape[ax]; k=2*r+1
        x=((np.take(p,range(k,k+n),ax)-np.take(p,range(0,n),ax))/k).astype(np.float32)
    return x
def cut(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32); h,w,_=a.shape
    b=np.concatenate([a[:12].reshape(-1,3),a[:,:12].reshape(-1,3),a[:,-12:].reshape(-1,3)]); K=np.median(b,0)
    m=np.minimum(a[...,0],a[...,2])-a[...,1]; kk=min(K[0],K[2])-K[1]
    if kk<120: raise SystemExit(f'background is not magenta enough: {K}')
    r=m/kk; al=1-np.clip((r-.34)/(.86-.34),0,1)
    # partial alpha is only believable next to real background; inside the figure it is paint
    bg=Image.fromarray(((r>.8)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)); near=np.asarray(bg)>0; al=np.where(near,al,1.0)
    F=np.where(al[...,None]>.02,(a-(1-al[...,None])*K)/np.maximum(al[...,None],.02),0)
    # contaminated rim: pull hue from solid neighbours a few pixels inside
    solid=(al>.995)&~(np.asarray(Image.fromarray(((al<.5)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)))>0)
    s=solid.astype(np.float32); num=F*s[...,None]; den=s.copy()
    for _ in range(3):
        num=np.stack([blur(num[...,c]) for c in range(3)],-1); den=blur(den)
    inn=num/np.maximum(den,1e-4)[...,None]; rim=near&(al>.02)&(den>1e-3)
    exc=(np.minimum(F[...,0],F[...,2])-F[...,1])-(np.minimum(inn[...,0],inn[...,2])-inn[...,1]); fix=np.where(rim,np.clip(exc,0,None),0)
    F[...,0]-=fix; F[...,2]-=fix
    return Image.fromarray(np.dstack([np.clip(F,0,255),al*255]).round().astype(np.uint8),'RGBA')
def premul_resize(im,size):
    a=np.asarray(im).astype(np.float32); A=a[...,3:]/255; p=[np.asarray(Image.fromarray(c).resize(size,Image.LANCZOS)) for c in np.moveaxis(np.dstack([a[...,:3]*A,a[...,3]]),-1,0)]
    al=np.clip(p[3],0,255); rgb=np.stack(p[:3],-1)/np.maximum(al/255,1e-3)[...,None]; return Image.fromarray(np.dstack([np.clip(rgb,0,255),al]).round().astype(np.uint8),'RGBA')
def check(im,path,bg=None):
    w,h=im.size; ims=[Image.new('RGB',im.size,c) for c in ('black','white','magenta')]
    if bg: ims.append(Image.open(bg).convert('RGB').resize(im.size))
    o=Image.new('RGB',(w*len(ims),h))
    for i,b in enumerate(ims): b.paste(im,(0,0),im); o.paste(b,(w*i,0))
    o.save(path)
if __name__=='__main__':
    im=cut(Image.open(sys.argv[1])); im.save(sys.argv[2])
    if '--check' in sys.argv: check(im,sys.argv[sys.argv.index('--check')+1])
