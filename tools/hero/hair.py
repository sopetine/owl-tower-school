# Волосы из изогнутых прядей: пробор, волны, чёлка. Каждая прядь = выпуклая лента
from skin import *
def unit(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def pol(az,p): return np.array([np.sin(p)*np.sin(az),np.cos(p),np.sin(p)*np.cos(az)])  # az: 0 = лицо, p: от макушки
class Skull:
    def __init__(s,p):
        V=p.V; I=np.array(sorted({a for q in face for a,_ in q})); P=V[I]; top=P[:,1].max(); E=p.eye['l']; bz=P[P[:,1]>E[1]][:,2]; s.C=np.array([0,E[1]+(top-E[1])*.16,(bz.min()+bz.max())/2]); s.h=top-s.C[1]
        d=P-s.C; r=np.linalg.norm(d,axis=1); u=d/r[:,None]; ear=(np.abs(P[:,0])>np.abs(P[P[:,1]>E[1]+.06][:,0]).max()*.93)&(P[:,1]<E[1]+.05); nose=(np.abs(P[:,0])<E[0]*.8)&(P[:,1]<E[1]+.01)&(P[:,2]>E[2]); keep=~ear&~nose&(P[:,1]>p.J[BI['neck']][1]); s.u,s.r=u[keep],r[keep]
    def R(s,d,sg=.13): d=np.atleast_2d(d); w=np.exp((d@s.u.T-1)/(sg*sg/2)); return (w@s.r)/w.sum(1)
    def at(s,d,off): d=np.atleast_2d(d); return s.C+d*(s.R(d)+off)[:,None]
class Hair:
    def __init__(s): s.P=[];s.N=[];s.U=[];s.C=[];s.T=[];s.W=[];s.D=[];s.n=0
    def add(s,P,N,U,C,T,W,D): s.D.append(D);s.P.append(P);s.N.append(N);s.U.append(U);s.C.append(C);s.T.append(np.asarray(T)+s.n);s.W.append(W);s.n+=len(P)
    def ribbon(s,X,Nm,w,col,W,rng,bulge=.27,K=3,tw=0.):
        """X: точки оси, Nm: куда смотрит выпуклая сторона, w: ширина в каждой точке"""
        n=len(X); t=unit(np.gradient(X,axis=0)); Nm=unit(Nm-(Nm*t).sum(1,keepdims=True)*t); Sd=np.cross(t,Nm); 
        if tw: a=np.linspace(0,tw,n)[:,None]; Nm,Sd=Nm*np.cos(a)+Sd*np.sin(a),Sd*np.cos(a)-Nm*np.sin(a)
        P=[];N=[];U=[];C=[]; u0=rng.random(); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1))]
        for k in range(K+1): a=(k/K-.5)*2; P.append(X+Sd*(a*w/2)[:,None]+Nm*((1-a*a)*w*bulge)[:,None]); N.append(unit(Nm+Sd*a*1.05)); U.append(np.c_[np.full(n,u0+(k/K)*.3),L*1.6]); C.append(col*(1-.3*abs(a)**2.4))
        P,N,U,C=[np.stack(q,1).reshape(-1,q[0].shape[1]) for q in (P,N,U,C)]; T=[]; m=K+1
        for i in range(n-1):
            for k in range(K): a=i*m+k; T+=[(a,a+1,a+m+1),(a,a+m+1,a+m)]
        s.add(P,N,U,C,T,np.repeat(W,m,0),np.repeat(t,m,0))
    def out(s): r=[np.concatenate(q) for q in (s.P,s.N,s.U,s.C,s.T,s.W,s.D)]; r[3]=np.clip(r[3],0,1)**2.2; return r # цвет вершин в .glb линейный
def cap(H,sk,hl,col,part=None,off=.006,na=44,npx=15):
    P=[];C=[];T=[];N=[]
    for i in range(npx+1):
        for k in range(na+1):
            az=-np.pi+k/na*2*np.pi; p=i/npx*hl(az); d=pol(az,p); P.append(sk.at(d,off*(1 if i<npx else -.6))[0]); N.append(d); c=col*(.82+.18*np.cos(i/npx*3)); C.append(c)
    for i in range(npx):
        for k in range(na): a=i*(na+1)+k; b=a+na+1; T+=[(a,b,b+1),(a,b+1,a+1)]
    P,N,C=map(np.array,(P,N,C)); H.add(P,N,np.c_[np.arange(len(P))%(na+1)/na*9,P[:,1]*2],C,T,np.tile([1.,0,0,0],(len(P),1)),unit(np.array([0,-1.,0])-N*(N@[0,-1.,0])[:,None]))
def girl(p):
    sk=Skull(p); H=Hair(); rng=np.random.default_rng(5); c=p.c; root,mid,tip,blue0,blue1=[hexc(x) for x in c['hair']]; hl=lambda a: np.interp(abs(a),[0,.55,.95,1.35,1.75,2.4,np.pi],[1.02,1.1,1.42,1.62,1.95,2.2,2.25]); cap(H,sk,hl,root*.8,off=.012)
    yn=p.J[BI['neck']][1]; ysh=yn-.09; chin=p.mouth[1]-(p.eye['l'][1]-p.mouth[1])*.55; Lz=p.V[13380:]; tight=p.V[sorted({a for q in GR['helper-tights'] for a,_ in q})]
    def body(y,front): # глубина груди и спины на высоте y
        m=np.abs(tight[:,1]-y)<.05; z=tight[m&(np.abs(tight[:,0])<.16)][:,2]; return (z.max() if front else z.min()) if len(z) else 0
    ys=np.linspace(.9,yn,16); zf=np.array([body(y,True) for y in ys]); zb=np.array([body(y,False) for y in ys])
    def strand(az0,p0,az1,off,w,length,kind,ph,bl=False,amp=1.):
        d0,d1=pol(az0,p0),pol(az1,1.62 if kind=='f' else 1.75); a=np.arccos(np.clip(d0@d1,-1,1)); n1=10; t=np.linspace(0,1,n1); D0=np.array([(np.sin((1-x)*a)*d0+np.sin(x*a)*d1)/np.sin(a) for x in t]); X=sk.at(D0,0)+D0*(off*(.35+.65*np.sin(np.minimum(1,t*1.5+.12)*np.pi/2)))[:,None]; Nm=D0.copy()
        q=X[-1].copy(); s1=np.sign(q[0]) or 1; n2=22; yend=q[1]-length; Y=np.linspace(q[1],yend,n2+1)[1:]; o=unit(np.array([q[0],0,q[2]-sk.C[2]])); path=[]; nr=[]
        for y in Y:
            f=ss(q[1],ysh+.03,y); g=ss(chin,ysh,y)
            if kind=='f': tx=s1*(c['lock'][0]+c['lock'][1]*(abs(az1)-.9)); tz=np.interp(y,ys,zf)+.03+off*.5
            else: tx=np.clip(q[0]*1.25,-.24,.24); tz=np.interp(y,ys,zb)-.035-off*.7
            x=q[0]*(1-f)+tx*f; z=q[2]*(1-f)+tz*f; path.append([x,y,z]); nr.append(unit(o*(1-g*.7)+np.array([s1*.25,0,1. if kind=='f' else -1.])*g*.9))
        X=np.r_[X,path]; Nm=np.r_[Nm,nr]
        # Чуть смещённый пробор и мягкий изгиб прядей у висков.
        X[:n1,0]+=.014*(1-t)**2+.013*np.sin(t*np.pi)*np.sin(ph)-s1*.004*(1-t)
        X[:n1,1]+=(.012*np.cos(ph)+.014)*np.sin(t*np.pi)
        for _ in range(7): X[1:-1]=X[1:-1]*.5+(X[:-2]+X[2:])*.25; Nm[1:-1]=Nm[1:-1]*.5+(Nm[:-2]+Nm[2:])*.25
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1))]; T=L/L[-1]; A=ss(.3,.95,T)*1.25*amp; wv=c['wave']; Sd=unit(np.cross(unit(np.gradient(X,axis=0)),Nm)); an=L/wv[1]*2*np.pi+ph; X=X+Sd*(np.sin(an)*wv[0]*A)[:,None]+Nm*((np.cos(an)*.75+.5)*wv[0]*A)[:,None]
        W=w*(.45+.55*ss(0,.18,T))*(1+.12*np.sin(an*1.0))*(1-.9*ss(.86,1,T)**1.5); k=rng.uniform(.86,1.12); col=np.array([np.interp(T,[0,.3,.62,1],[root[j],mid[j]*.94,mid[j],tip[j]]) for j in range(3)]).T*k; 
        if bl: b=ss(.02,.12,T)[:,None]*(1-.75*ss(.86,1,T))[:,None]; col=col*(1-b)+(blue0*(1-T[:,None])+blue1*T[:,None])*k*b
        g=ss(chin+.02,ysh-.12,X[:,1]); w4=np.zeros((len(X),4)); w4[:,0]=1-g; w4[:,(1 if s1>0 else 2) if kind=='f' else 3]=g; H.ribbon(X,Nm,W,col,w4,rng,tw=rng.normal()*.5)
    # слои: внутренний, наружный, пряди у лица
    for lay,(n,off,w) in enumerate(((22,.012,.085),(28,.03,.074),(24,.046,.064))):
        for i in range(n):
            u=(i+.5)/n*2-1; az1=np.sign(u)*(.98+abs(u)**.9*(np.pi-1.0)); f=ss(1.,2.5,abs(az1)); p0=np.interp(f,[0,1],[.95-.12*lay,.22]); az0=np.sign(u)*np.interp(f,[0,.5,1],[.05,.35,2.6]); kind='f' if abs(az1)<1.62+.1*lay else 'b'
            if f<.75: az0=np.sign(u)*(.012/np.sin(max(p0,.12))) if f<.5 else np.sign(u)*(np.pi-.35)
            strand(az0,p0,az1+rng.normal()*.03,off+rng.normal()*.004,w*rng.uniform(.85,1.2),c['long']*rng.uniform(.86,1.06)*(1 if kind=='f' else 1.04),kind,az1*2.3+lay*1.7+rng.normal()*.35)
    for s1 in (1,-1):
        for i in range(7): strand(s1*.012,1.0-.05*i+rng.normal()*.01,s1*(.86+.045*i),.028+.008*(i%3),.05*rng.uniform(.8,1.1),c['long']*rng.uniform(.9,1.04),'f',s1*2+i*.5,bl=i in (0,3))
        for i in range(3): strand(s1*.012,.97+.028*i,s1*(.61+.078*i),.022+.006*i,.007+.002*i,c['long']*rng.uniform(.55,.8),'f',i*2.,bl=i==0,amp=.7)
    return H.out()
def boy(p):
    sk=Skull(p); H=Hair(); rng=np.random.default_rng(9); c=p.c; root,mid,tip=[hexc(x) for x in c['hair'][:3]]; E=p.eye['l']; hl=lambda a: np.interp(abs(a),[0,.5,.85,1.15,1.5,1.9,2.5,np.pi],[1.08,1.12,1.2,1.55,1.6,1.95,2.12,2.15]); cap(H,sk,hl,root*.62,off=.008)
    crown=pol(2.9,.32); yb=E[1]+(E[1]-p.mouth[1])*c['fringe']; pf=[np.arccos(np.clip((yb-sk.C[1])/np.linalg.norm(sk.at(pol(a,1.25),.02)[0]-sk.C),-1,1)) for a in (0,.5)]
    end=lambda a: np.interp(abs(a),[0,.55,.8,1.05,1.3,1.6,1.95,2.5,np.pi],[pf[0],pf[1],pf[1]+.12,1.66,1.86,1.72,1.98,2.2,2.24])
    def strand(d0,d1,off,w,lift,sweep):
        a=np.arccos(np.clip(d0@d1,-1,1)); 
        if a<.05: return
        n=9; t=np.linspace(0,1,n); ax=unit(np.cross(d0,d1)); D0=np.array([(np.sin((1-x)*a)*d0+np.sin(x*a)*d1)/np.sin(a) for x in t]); D0=unit(D0+ax*(np.sin(t*np.pi)*sweep)[:,None]); X=sk.at(D0,0)+D0*(off*(.3+.7*np.sin(np.minimum(1,t*2.2+.1)*np.pi/2))+lift*np.sin(t*np.pi)*.5-.012*ss(.75,1,t))[:,None]; W=w*(.5+.5*ss(0,.25,t))*(1-.88*ss(.6,1,t)); k=rng.uniform(.84,1.14); col=np.array([np.interp(t,[0,.45,1],[root[j],mid[j],tip[j]]) for j in range(3)]).T*k; w4=np.zeros((n,4)); w4[:,0]=1; H.ribbon(X,D0,W,col,w4,rng,tw=rng.normal()*.3,bulge=.28)
    for lay,(n,p0,off,w,ln) in enumerate(((44,.95,.014,.07,1.),(46,.62,.026,.066,1.),(44,.3,.04,.062,1.),(26,.04,.05,.058,.8))):
        for i in range(n):
            az=-np.pi+(i+.5+rng.normal()*.18)/n*2*np.pi; e=end(az)+np.clip(rng.normal()*.047,-.08,.06)+.042*np.cos(az*9)*np.exp(-az**2/.45); d1=pol(az+(.08*np.cos(az*5) if abs(az)<.9 else 0),e*ln+(1-ln)*.9); b=unit(crown*(1-p0)+pol(az,max(.3,p0+.15))*p0) if p0>.1 else unit(crown+pol(az,.5)*.12); strand(b,d1,off+rng.normal()*.004,w*rng.uniform(.8,1.2),.012*lay,rng.normal()*.035+(.05 if abs(az)<1 else 0))
    for i in range(16): az=(i/15-.5)*1.5; strand(unit(crown*.55+pol(az,.7)*.6),pol(az+.1+rng.normal()*.05,end(az)+rng.uniform(-.065,.045)),.05+rng.normal()*.005,.021*rng.uniform(.6,1.35),.018,.05+rng.normal()*.05)
    for i in range(7): az=rng.uniform(-np.pi,np.pi); strand(unit(crown+pol(az,.4)*.2),unit(crown+pol(az,.9)*.9),.062,.026,.03,rng.normal()*.1)
    return H.out()
def olivia(p):
    # Косой пробор, свободные волны у лица, длинные слои за плечами.
    sk=Skull(p); hair=Hair(); rng=np.random.default_rng(p.c['seed'])
    root,mid,tip=map(hexc,p.c['hair'])
    cap(hair,sk,lambda a: np.interp(abs(a),[0,.6,1.2,2.1,np.pi],[.97,1.12,1.67,2.15,2.28]),root)
    neck=p.J[BI['neck']][1]
    for side in (-1,1):
        for layer in range(3):
            for i in range(16):
                f=(i+rng.uniform(.1,.9))/16
                front=i<6
                angle=side*(.73+f*2.45)
                # Начало на линии пробора, затем дуга через висок к уху.
                start=unit(np.array([.13,1,1.27-3.1*f]))
                end=pol(angle,1.73)
                t=np.linspace(0,1,13)
                normals=unit((1-t[:,None])*start+t[:,None]*end)
                lift=.016+.016*layer+rng.uniform(-.004,.004)
                crown=sk.at(normals,0)+normals*(lift*(.23+.77*ss(0,.45,t)))[:,None]
                crown[:,1]+=.025*np.sin(t*np.pi)
                u=np.linspace(0,1,23)[1:]
                length=rng.uniform(.48,.62)-(.15 if i==0 else 0)
                y=crown[-1,1]-u*length
                fall=ss(0,.5,u)
                targetX=side*(.11+.017*i) if front else crown[-1,0]*1.21
                targetZ=.238+.008*layer-.008*i if front else -.13-.014*layer
                x=crown[-1,0]+fall*(targetX-crown[-1,0])
                z=crown[-1,2]+fall*(targetZ-crown[-1,2])
                path=np.vstack((crown,np.c_[x,y,z]))
                outward=np.array([side*.32,0,1 if front else -1])
                normals=np.vstack((normals,unit(end+(outward-end)*fall[:,None])))
                for _ in range(3):
                    path[1:-1]=(path[:-2]+2*path[1:-1]+path[2:])*.25
                # В пределах одного локона ленты изгибаются вместе.
                height=path[:,1]
                phase=(sk.C[1]-height)*29+side*.9+i*.67+layer*.8
                amp=ss(1.99,1.72,height)*(.012+.019*ss(1.78,1.47,height))
                path[:,0]+=side*amp*np.sin(phase)
                path[:,2]+=.74*amp*np.cos(phase)
                path[:,0]+=side*.019*ss(1.94,1.8,height)*ss(1.45,1.7,height)
                t=np.linspace(0,1,len(path))
                width=rng.uniform(.046,.073)*(.43+.57*ss(0,.25,t))*(1-.95*ss(.75,1,t))
                col=root+(mid-root)*ss(0,.42,t[:,None])+(tip-mid)*ss(.45,1,t[:,None])
                w=ss(neck+.07,neck-.12,height)
                weights=np.zeros((len(t),4)); weights[:,0]=1-w
                weights[:,(1 if side>0 else 2) if front else 3]=w
                hair.ribbon(path,normals,width,col*rng.uniform(.84,1.18),weights,rng,tw=rng.uniform(-.85,.85))
    return hair.out()

def artur(p):
    # Короткие виски, открытый лоб, пряди на макушке зачёсаны в сторону.
    sk=Skull(p); hair=Hair(); rng=np.random.default_rng(p.c['seed'])
    root,mid,tip=map(hexc,p.c['hair'])
    def edge(a):
        return np.interp(abs(a),[0,.47,.82,1.17,1.43,1.75,2.1,2.55,np.pi],
                         [1.04,1.,1.06,1.45,1.68,1.52,1.7,2.03,2.18])
    cap(hair,sk,edge,mid,off=.009)
    t=np.linspace(0,1,8)
    weights=np.tile([1.,0,0,0],(len(t),1))
    for layer in range(3):
        for i in range(60):
            a=(i+rng.random())*np.pi/30-np.pi
            front=ss(1.4,.54,abs(a))
            stop=edge(a)*(1-.19*layer)+rng.uniform(-.07,.08)
            start=pol(a+.49*front,.46*stop) if layer<2 else pol(2.53,.24)
            end=pol(a,stop)
            d=unit(start+(end-start)*t[:,None])
            lift=.008+.006*layer+front*rng.uniform(.009,.028)
            path=sk.at(d,0)+d*(.004+lift*np.sin(t*2.46))[:,None]
            width=rng.uniform(.032,.051)*(.63+.37*np.sin(t*np.pi))*(1-.94*ss(.48,1,t))
            col=root+(mid-root)*ss(0,.46,t[:,None])+(tip-mid)*ss(.56,1,t[:,None])
            hair.ribbon(path,d,width,col*rng.uniform(.76,1.15),weights,rng,tw=rng.uniform(-.4,.4))
    return hair.out()

def streaks(n=256):
    rng=np.random.default_rng(2); x=np.ones(n); 
    for k in range(260): i=rng.integers(0,n); w=rng.uniform(.6,2.6); x+=rng.normal()*.16*np.exp(-(((np.arange(n)-i+n/2)%n-n/2)/w)**2)
    a=np.tile(x,(n//2,1)); 
    for _ in range(5): f=np.array(Image.fromarray(((rng.normal(size=(5,40))*.5+.5).clip(0,1)*255).astype('u1')).resize((n,n//2),Image.BICUBIC),float)/255-.5; a*=1+f*.13
    a=(a-a.mean())/a.std()*.115+.86; return Image.fromarray((a.clip(.3,1)*255).astype('u1')).convert('RGB')
