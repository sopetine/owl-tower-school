# Рисунки на одежде: коты в нитках и новогодняя вязка. Плитка повторяется без швов
import numpy as np; from PIL import Image, ImageDraw, ImageFilter
def spline(p,n=60):
    p=np.array(p,float); q=np.r_[[2*p[0]-p[1]],p,[2*p[-1]-p[-2]]]; o=[]
    for t in np.linspace(0,len(p)-1-1e-6,n): i=int(t); f=t-i; a,b,c,d=q[i:i+4]; o.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return np.array(o)
def cats(S=1024,K=2):
    rng=np.random.default_rng(6); W=S*K; im=Image.new('RGB',(W,W),(203,204,207)); d=ImageDraw.Draw(im); ink=(26,25,30); yel=(236,200,40)
    def each(f): [f(np.array([i*W,j*W])) for i in (-1,0,1) for j in (-1,0,1)]
    for _ in range(26): # нитки
        c=rng.uniform(0,W,2); r=rng.uniform(.1,.24)*W; a=rng.uniform(0,6.28)+np.cumsum(rng.uniform(.5,1.1,9)); p=spline(np.c_[np.cos(a),np.sin(a)]*(r*rng.uniform(.35,1.1,9))[:,None]+c,150); each(lambda o:d.line([tuple(q+o) for q in p],fill=(58,57,64),width=int(1.7*K)))
    def cat(x,y,s,rot,flip,pose):
        s*=K; co,si=np.cos(rot),np.sin(rot); f=-1 if flip else 1; T=lambda p: np.c_[(np.atleast_2d(p)[:,0]*f*co-np.atleast_2d(p)[:,1]*si)*s+x*W,(np.atleast_2d(p)[:,0]*f*si+np.atleast_2d(p)[:,1]*co)*s+y*W]
        def stroke(p,w,col=ink):
            q=T(spline(p,70)); r=np.interp(np.linspace(0,1,70),np.linspace(0,1,len(w)),w)*s; each(lambda o:[d.ellipse([a+o[0]-k,b+o[1]-k,a+o[0]+k,b+o[1]+k],fill=col) for (a,b),k in zip(q,r)])
        def poly(p,col): q=T(p); each(lambda o:d.polygon([tuple(z+o) for z in q],fill=col))
        if pose==0: stroke([(-50,0),(-15,-10),(25,-4),(55,6)],[17,21,20,17]); [stroke(l,[10,7,6]) for l in ([(-48,8),(-56,32),(-66,50)],[(-36,10),(-34,34),(-38,54)],[(48,10),(58,32),(52,52)],[(60,8),(76,28),(80,48)])]; stroke([(62,0),(92,-14),(104,-46),(84,-68),(68,-50),(80,-42)],[8,8,7,7,6,5]); hx,hy=-74,-26
        elif pose==1: stroke([(0,40),(0,10),(-2,-18)],[30,26,15]); stroke([(20,54),(56,58),(78,30),(66,2),(84,-18)],[9,8,7,7,5]); stroke([(-12,40),(-14,64)],[8,7]); stroke([(10,42),(12,64)],[8,7]); hx,hy=-4,-46
        else: stroke([(-56,18),(-24,-2),(16,-26),(52,-20),(66,8)],[14,19,21,19,16]); [stroke(l,[10,7,6]) for l in ([(-52,24),(-80,42),(-98,46)],[(-40,22),(-58,50),(-74,60)],[(62,14),(66,38),(54,54)],[(72,8),(88,30),(84,52)])]; stroke([(64,-14),(88,-40),(72,-74),(100,-96),(122,-78)],[8,8,7,6,5]); hx,hy=-76,0
        H=np.array([hx,hy]); poly([H+(-25,-2),H+(-30,-38),H+(-4,-20)],ink); poly([H+(25,-2),H+(30,-38),H+(4,-20)],ink); poly([H+(-22,-10),H+(-26,-30),H+(-10,-19)],yel); poly([H+(22,-10),H+(26,-30),H+(10,-19)],yel); stroke([H+(-9,0),H+(9,0)],[21,21]); stroke([H+(-2,10),H+(2,10)],[13,13])
        for g in (1,-1): poly([H+(g*5,2),H+(g*20,-9),H+(g*19,3),H+(g*10,6)],yel); poly([H+(g*11,-3),H+(g*14.5,-4),H+(g*14,4),H+(g*11.5,4)],ink)
        stroke([H+(-9,20),H+(0,24),H+(9,20)],[2.6,2.6,2.6],yel)
    for a in ((.2,.16,1.62,-.25,0,0),(.62,.1,1.5,.4,1,1),(.86,.36,1.55,.35,1,2),(.4,.46,1.6,.2,1,0),(.12,.62,1.5,-.3,0,1),(.68,.72,1.65,-.3,0,2),(.3,.86,1.55,-.1,0,2)): cat(*a)
    im=im.resize((S,S),Image.LANCZOS); a=np.array(im,float); n=np.random.default_rng(1).normal(size=(S,S)); n=np.array(Image.fromarray(((n*.2+.5).clip(0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(.8)),float)/255-.5; yy=np.arange(S)[:,None]; a*=(1+n[...,None]*.16+.02*np.sin(yy*2*np.pi/4)[...,None]); return Image.fromarray(a.clip(0,255).astype('u1'))
MAN="""....###....
...#####...
...#o#o#...
...#####...
...#rrr#...
....###....
.#########.
###########
##.##o##.##
...#####...
...##o##...
...#####...
..#######..
..###.###..
.###...###.
.###...###.""".split('\n')
CANE="""..#####..
.#######.
###...###
##.....##
##.......
##.......
##.......
##.......
##.......
##.......
##.......
##.......
##.......""".split('\n')
def starlight():
    image=Image.new('RGB',(512,512),'#f6f1e8')
    draw=ImageDraw.Draw(image)
    for x,y,r in [(90,100,50),(380,355,66),(290,195,19),(75,400,29),(445,58,17)]:
        draw.polygon([(x,y-r),(x+r*.22,y-r*.2),(x+r*.8,y),(x+r*.22,y+r*.2),
                      (x,y+r),(x-r*.22,y+r*.2),(x-r*.8,y),(x-r*.22,y-r*.2)],fill='#302738')
    rng=np.random.default_rng(17)
    for x,y,r in rng.integers([6,6,1],[506,506,6],size=(115,3)):
        draw.ellipse((x-r,y-r,x+r,y+r),fill='#473e4a')
    return image

def knit(S=1024,base='#17765a'):
    nx,ny=72,90; h=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],float)/255; G=np.tile(h(base),(ny,nx,1)); wh,red,gin=h('#eef1ee'),h('#cf2740'),h('#d8a57e')
    def dot(x,y,c): G[int(y)%ny,int(x)%nx]=c
    def flake(cx,cy,r):
        for i in range(-r,r+1):
            dot(cx+i,cy,wh); dot(cx,cy+i,wh)
            if abs(i)<=r*.68: dot(cx+i,cy+i,wh); dot(cx+i,cy-i,wh)
        for k in (int(r*.5),int(r*.8)):
            for a,b in ((1,1),(2,2) if k<r*.7 else (1,1)):
                for g in (1,-1):
                    for q in (1,-1): dot(cx+q*a,cy+g*(k+b),wh); dot(cx+g*(k+b),cy+q*a,wh)
    def art(m,cx,cy,col,flip=0):
        for y,l in enumerate(m):
            for x,ch in enumerate(l[::-1] if flip else l):
                if ch!='.': dot(cx-len(l)//2+x,cy-len(m)//2+y,col(x,y,ch))
    man=lambda x,y,c:{'#':gin,'o':wh,'r':red}[c]; cane=lambda x,y,c: red if ((x+y)//2)%2 else wh
    flake(11,12,8); art(MAN,34,16,man); art(CANE,56,14,cane); flake(24,44,9); art(MAN,60,46,man); art(CANE,5,42,cane,1); flake(47,72,8); art(MAN,12,74,man); art(CANE,30,72,cane); flake(66,74,5); flake(42,36,4)
    for x,y in ((22,28),(46,28),(68,28),(40,56),(14,58),(60,62),(34,86),(58,88),(2,26),(2,60)): dot(x,y,red); dot(x+1,y,red); dot(x,y+1,red)
    px,py=14,11; X,Y=np.meshgrid(np.arange(nx*px),np.arange(ny*py)); u=(X%px+.5)/px; e=np.abs(u-.5)*2; q=(Y/py+e*.55); cy=np.floor(q).astype(int)%ny; cx=X//px; v=q%1; col=G[cy,cx]; b=(.55+.45*np.sin(np.pi*np.clip(e*.9+.05,0,1))**.7)*(.72+.28*np.sin(np.pi*v)**.8); rng=np.random.default_rng(3); fz=rng.normal(size=b.shape)*.035
    a=col*(b*1.08+fz)[...,None]; return Image.fromarray((a.clip(0,1)*255).astype('u1')).resize((S,S),Image.LANCZOS)
def ribs(n=64):
    x=np.arange(n)/n; y=np.arange(n)[:,None]/n; b=.80+.20*np.cos(2*np.pi*x)*np.ones((n,1)); b*=1-.05*(np.sin(2*np.pi*y*8)>0)*(b<.98); return Image.fromarray((np.repeat(b[...,None],3,2).clip(0,1)*255).astype('u1'))
if __name__=='__main__': o=Image.new('RGB',(2048,1024)); o.paste(cats(),(0,0)); o.paste(knit(),(1024,0)); o.resize((1400,700),Image.LANCZOS).save('../shots/pattern.jpg',quality=88)
