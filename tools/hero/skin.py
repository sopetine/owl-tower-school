# Лицо: своя развёртка (развёрнутый цилиндр) и роспись по расстояниям
from person import *; from PIL import Image, ImageDraw, ImageFilter
SZ=1024
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
class Skin:
    def __init__(s,p):
        s.p=p; V=p.V; s.fv=sorted({a for q in HF for a,_ in q}); P=V[s.fv]; s.zc=float((P[:,2].min()+P[:,2].max())/2)*.2+p.J[BI['head']][2]*.8; s.y0,s.y1=float(P[:,1].min()),float(P[:,1].max())
    def uv(s,P):
        P=np.atleast_2d(P); th=np.arctan2(P[:,0],P[:,2]-s.zc); a=np.abs(th)/(np.pi/2); return np.c_[.5+np.sign(th)*np.where(a<1,.4*a,.4+.1*(a-1)),1-(P[:,1]-s.y0)/(s.y1-s.y0)]
    def paint(s):
        c=s.p.c; V=s.p.V; rng=np.random.default_rng(c.get('seed',1)); im=np.ones((SZ,SZ,3))*hexc(c['skin']); yy,xx=np.mgrid[0:SZ,0:SZ]; U=(xx+.5)/SZ; Y=s.y1-(yy+.5)/SZ*(s.y1-s.y0); a=np.abs(U-.5); TH=np.sign(U-.5)*np.where(a<.4,a/.4,1+(a-.4)/.1)*np.pi/2; r=.19*s.p.c['big']*s.p.k/1.6
        rad=float(np.linalg.norm((s.p.eye['l']-[0,0,s.zc])[[0,2]])); A=TH*rad; E=s.p.eye['l']; Mo=s.p.mouth; h=E[1]-Mo[1]
        def th(x,y,z=None): # точка лица (x, y) → дуга, высота
            Q=V[s.fv]; Q=Q[Q[:,2]>s.zc]; k=np.argmin((Q[:,0]-x)**2+(Q[:,1]-y)**2); return np.arctan2(x,Q[k,2]-s.zc)*rad,y
        def blob(x,y,sx,sy,col,al,both=True):
            nonlocal im
            for q in ((1,-1) if both else (1,)):
                u,v=th(x,y); m=al*np.exp(-(((A-q*u)/sx)**2+((Y-v)/sy)**2)); im=im*(1-m[...,None])+hexc(col)*m[...,None]
        for _ in range(5):
            f=rng.normal(size=(9,9,1)); g=np.array(Image.fromarray(((f[...,0]*.5+.5).clip(0,1)*255).astype('u1')).resize((SZ,SZ),Image.BICUBIC),float)/255-.5; im*=1+g[...,None]*np.array([.012,.02,.02])
        blob(E[0]*1.45,E[1]-h*.52,h*.62,h*.48,c['blush'][0],c['blush'][1]); blob(0,E[1]-h*.55,h*.2,h*.17,c['blush'][0],c['blush'][1]*.55,False); blob(0,Mo[1]-h*.55,h*.35,h*.2,c['blush'][0],c['blush'][1]*.3,False)
        blob(E[0],E[1]+h*.05,h*.46,h*.28,'#b9797a',.16); blob(E[0]*.62,E[1]-h*.02,h*.14,h*.2,'#a8676a',.16)
        ear=ss(1.15,1.5,np.abs(TH))*ss(2.1,1.8,np.abs(TH)); im=im*(1-.22*ear[...,None])+hexc(c['blush'][0])*.22*ear[...,None]
        K=3; big=Image.new('RGBA',(SZ*K,SZ*K),(0,0,0,0)); 
        def layer(): return Image.new('L',(SZ*K,SZ*K),0)
        def put(L,col,al,blur):
            nonlocal im
            m=np.array(L.filter(ImageFilter.GaussianBlur(blur*K)).resize((SZ,SZ),Image.LANCZOS),float)/255*al; im=im*(1-m[...,None])+hexc(col)*m[...,None]
        px=lambda P:[tuple(q) for q in s.uv(P)*SZ*K]
        # губы: кольца вокруг щели рта
        rg=rings(loops[0],8); s.ring=rg; mc=Mo; 
        def ring(k,src=rg,cen=mc):
            I=[v for v,q in src.items() if q==k]; Q=V[I]; o=np.argsort(np.arctan2(Q[:,1]-cen[1],Q[:,0]-cen[0])); return Q[o]
        o=ring(c['lipring']); L=layer(); d=ImageDraw.Draw(L); d.polygon(px(o),fill=255); put(L,c['lip'],c.get('lipa',.55),4.5); up=o.copy(); up[:,1]=np.maximum(up[:,1],mc[1]); L=layer(); d=ImageDraw.Draw(L); d.polygon(px(up),fill=255); put(L,c['lipdark'],.2,4)
        L=layer(); d=ImageDraw.Draw(L); low=ring(2); lo=low[low[:,1]<mc[1]]; q=lo.mean(0); u=np.array(px(q)[0]); d.ellipse([u[0]-60*K,u[1]-5*K,u[0]+60*K,u[1]+9*K],fill=255); put(L,'#ffd9cf',.32,7)
        L=layer(); d=ImageDraw.Draw(L); z=ring(0); d.line(px(z)+px(z[:1]),fill=255,width=7*K); put(L,'#893f38',.38,2.3)
        if c.get('name')=='olivia':
            # Две маленькие родинки у уголка улыбки.
            blob(-.57*h,Mo[1]+.08*h,.021*h,.022*h,'#562d24',.82,False)
            blob(-.43*h,Mo[1]-.25*h,.017*h,.019*h,'#542b1e',.76,False)
        # веки: линия ресниц и складка
        for n,L0 in enumerate(loops[2:4]):
            cen=V[L0].mean(0); r2=rings(L0,11); z=ring(2,r2,cen); upm=z[:,1]>cen[1]-.001
            L=layer(); d=ImageDraw.Draw(L); w=z[upm]; w=w[np.argsort(w[:,0])]; d.line(px(w),fill=255,width=int(c['liner']*K)); put(L,'#482f25',.62,2.1); L=layer(); d=ImageDraw.Draw(L); w=z[~upm]; w=w[np.argsort(w[:,0])]; d.line(px(w),fill=255,width=3*K); put(L,'#915e4d',.35,2.2)
            cr=ring(9,r2,cen); cr=cr[cr[:,1]>cen[1]+.006]; cr=cr[np.argsort(cr[:,0])]; L=layer(); d=ImageDraw.Draw(L); d.line(px(cr[1:-1]),fill=255,width=4*K); put(L,'#9a5c50',.34,3.2)
        # брови: короткие волоски вдоль дуги
        B=c['brow']; pts=np.array(B['pts'])
        for q in (1,-1):
            t=np.linspace(0,1,60); xs=np.interp(t,np.linspace(0,1,len(pts)),pts[:,0])*E[0]; ys=E[1]+np.interp(t,np.linspace(0,1,len(pts)),pts[:,1])*h; C=np.array([[*th(x,y)] for x,y in zip(xs,ys)]); C=np.c_[np.convolve(np.pad(C[:,0],4,'edge'),np.ones(9)/9,'valid'),np.convolve(np.pad(C[:,1],4,'edge'),np.ones(9)/9,'valid')]
            def tx(a,y): u=np.abs(a/rad)/(np.pi/2); return ((.5+np.sign(a)*np.where(u<1,.4*u,.4+.1*(u-1)))*SZ*K,(s.y1-y)/(s.y1-s.y0)*SZ*K)
            L=layer(); d=ImageDraw.Draw(L); w=h*B['w']
            for i in range(59): f=i/59; ww=w*(.75+.5*np.sin(min(1,f*1.7)*np.pi*.62))*(1-f**3*.8); a,b=C[i],C[i+1]; d.line([tx(q*a[0],a[1]),tx(q*b[0],b[1])],fill=255,width=max(1,int(ww/(s.y1-s.y0)*SZ*K*1.5)))
            put(L,B['c'],B['a']*.5,4.5); L=layer(); d=ImageDraw.Draw(L)
            for _ in range(B['n']):
                f=rng.random()**.9; i=min(58,int(f*59)); a,b=C[i],C[i+1]; t2=(b-a)/np.linalg.norm(b-a); ww=w*(.8+.5*np.sin(min(1,f*1.7)*np.pi*.62))*(1-f**3*.8); o=(rng.random()-.55)*ww*1.5; st=a+np.array([-t2[1],t2[0]])*o; an=(1-f)*.95-.2+rng.normal()*.12; an=an if o<ww*.2 else an*.5-.15; di=np.array([t2[0]*np.cos(an)-t2[1]*np.sin(an),t2[1]*np.cos(an)+t2[0]*np.sin(an)]); en=st+di*h*rng.uniform(.09,.17)*(1-f*.3); d.line([tx(q*st[0],st[1]),tx(q*en[0],en[1])],fill=int(rng.uniform(120,255)),width=int(rng.uniform(.9,1.8)*K*.7))
            put(L,B['c'],B['a'],.7)
        L=layer(); d=ImageDraw.Draw(L)
        for _ in range(c.get('freckles',0)):
            x=rng.normal()*E[0]*1.05; y=E[1]-h*(.36+abs(rng.normal())*.13)-abs(x)*.12; a,b=th(x,y); u,v=(.5+np.sign(a)*.4*abs(a/rad)/(np.pi/2))*SZ*K,(s.y1-b)/(s.y1-s.y0)*SZ*K; z=rng.uniform(1.4,2.9)*K; d.ellipse([u-z,v-z*.9,u+z,v+z*.9],fill=int(rng.uniform(110,230)))
        put(L,'#a8643f',.5,.9); im+=rng.normal(size=(SZ,SZ,1))*.006; return Image.fromarray((im.clip(0,1)*255).astype('u1'))
def eyetex(c,n=256):
    y,x=np.mgrid[0:n,0:n]; x=(x+.5)/n*2-1; y=(y+.5)/n*2-1; r=np.hypot(x,y); an=np.arctan2(y,x); rng=np.random.default_rng(4); im=np.ones((n,n,3))*hexc('#e5ded9'); im*=1-.3*ss(.5,1,r)[...,None]*np.array([.5,1,1]); I=c['irisr']; q=np.clip(r/I,0,1); f=np.zeros_like(r)
    for k in range(60): f+=np.maximum(0,np.cos(an*1+rng.uniform(0,6.28)))**rng.integers(200,900)*rng.uniform(.3,1)
    ir=hexc(c['iris'][0])*(1-ss(.35,.95,q))[...,None]+hexc(c['iris'][1])*ss(.35,.95,q)[...,None]; ir=ir*(1+.5*(f.clip(0,1)*ss(.3,.6,q)*(1-ss(.8,1,q)))[...,None]); ir=ir+hexc(c['iris'][2])*(.24*np.exp(-((q-.5)/.16)**2))[...,None]; ir*=(1-.62*ss(.82,1,q))[...,None]; ir*=(1+.35*ss(-.1,.5,y/I)*ss(1,.5,q))[...,None]
    m=ss(I+.02,I-.02,r)[...,None]; im=im*(1-m)+ir*m; p=ss(I*.49+.015,I*.49-.015,r)[...,None]; im=im*(1-p)+np.array([.03,.025,.035])*p; sh=(1-.5*ss(-.12,-.62,y))[...,None]; im*=sh
    for (a,b,w,al) in ((-.15,-.17,.068,.96),(.14,.13,.029,.4)): g=al*np.exp(-(((x-a)/w)**2+((y-b)/w)**2)); im=im*(1-g[...,None])+g[...,None]
    return Image.fromarray((im.clip(0,1)*255).astype('u1'))
