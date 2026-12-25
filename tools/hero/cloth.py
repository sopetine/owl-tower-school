# Одежда: свитер, брюки, ботинки, плащ, кисти рук. Всё строится из вспомогательной сетки «tights» с отступом наружу
from hair import *; import scipy.sparse as sp
TT=tris([[a for a,_ in q] for q in GR['helper-tights']])
def compact(P,A,T): u,i=np.unique(T,return_inverse=True); return P[u],A[u],i.reshape(-1,3)
def clip(P,A,T,f):
    """оставить f>=0, рёбра режем точно по нулю"""
    P,A,f=list(P),list(A),list(f); new={}; out=[]
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in new: t=f[a]/(f[a]-f[b]); new[k]=len(P); P.append(P[a]*(1-t)+P[b]*t); A.append(A[a]*(1-t)+A[b]*t); f.append(0.)
        return new[k]
    for t in T:
        s=[f[i]>=0 for i in t]; n=sum(s)
        if n==3: out.append(tuple(t))
        elif n:
            r=[]
            for k in range(3):
                a,b=t[k],t[(k+1)%3]
                if f[a]>=0: r.append(a)
                if (f[a]>=0)!=(f[b]>=0): r.append(cut(a,b))
            out.append((r[0],r[1],r[2])); len(r)==4 and out.append((r[0],r[2],r[3]))
    out=[t for t in out if len(set(t))==3]; return compact(np.array(P),np.array(A),np.array(out))
def edges(T): e=np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1); return np.unique(e,axis=0,return_counts=True)
def border(T):
    """петли края по порядку, с тем же обходом, что у граней"""
    e,c=edges(T); bd={tuple(x) for x in e[c==1]}; nx={}
    for t in T:
        for k in range(3):
            a,b=t[k],t[(k+1)%3]
            if (min(a,b),max(a,b)) in bd: nx[a]=b
    L=[]
    while nx:
        a=next(iter(nx)); r=[a]; b=nx.pop(a)
        while b in nx: r.append(b); b=nx.pop(b)
        len(r)>5 and L.append(np.array(r))
    return L
def lap(P,T,n=1,k=.5,pin=None):
    e,_=edges(T); m=len(P); M=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(m,m)).tocsr(); d=np.maximum(np.asarray(M.sum(1)),1); P=P.copy(); b=np.zeros(m,bool)
    for L in border(T): b[L]=True
    for _ in range(n):
        Q=P+(M@P/d-P)*k
        for L in border_cache(T): Q[L]=P[L]+((P[np.roll(L,1)]+P[np.roll(L,-1)])/2-P[L])*k
        if pin is not None: Q=np.where(pin[:,None],P,Q)
        P=Q
    return P
_bc={}
def border_cache(T):
    k=(T.shape,int(T.sum()),int((T[:,0]*np.arange(len(T))).sum())); 
    if k not in _bc: _bc[k]=border(T)
    return _bc[k]
def subdiv(P,A,T):
    e=np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1); u,i=np.unique(e,axis=0,return_inverse=True); i=i.reshape(3,-1)+len(P); n=len(T); a,b,c=T.T; x,y,z=i
    return np.r_[P,(P[u[:,0]]+P[u[:,1]])/2],np.r_[A,(A[u[:,0]]+A[u[:,1]])/2],np.r_[np.c_[a,x,z],np.c_[x,b,y],np.c_[z,y,c],np.c_[x,y,z]]
class Part:
    """накопитель меша: точки, веса, развёртка, цвет"""
    def __init__(s): s.P=[];s.A=[];s.U=[];s.C=[];s.T=[];s.n=0
    def add(s,P,A,U,C,T): s.P.append(P);s.A.append(A);s.U.append(U);s.C.append(np.broadcast_to(C,(len(P),3)));s.T.append(np.asarray(T)+s.n);s.n+=len(P)
    def out(s): return [np.concatenate(q) for q in (s.P,s.A,s.U,s.C,s.T)]
def band(part,P,A,L,Nr,prof,col,uv,ribs=0,amp=.0):
    """кант по петле края: prof = [(наружу, вдоль)], вдоль = от ткани прочь"""
    R=P[L]; n=len(L); cen=R.mean(0); d=unit(np.roll(R,-1,0)-np.roll(R,1,0)); o=Nr[L]; ax=unit(np.cross(d,o).mean(0)); ax=ax if np.dot(ax,cen-P.mean(0))>0 or True else -ax
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[R,R[:1]],axis=0),axis=1))]; m=len(prof); Q=[];AA=[];U=[];C=[]
    for i in range(n+1):
        k=i%n
        for j,(a,b) in enumerate(prof): w=(1+amp*np.cos(s[i]/s[-1]*ribs*2*np.pi)) if ribs else 1; Q.append(R[k]+o[k]*a*w+ax*b); AA.append(A[L[k]]); U.append(uv(s[i]/s[-1],j/(m-1))); C.append(col[j] if isinstance(col,list) else col)
    T=[]
    for i in range(n):
        for j in range(m-1): a=i*m+j; b=a+m; T+=[(a,a+1,b+1),(a,b+1,b)]
    Q,T=np.array(Q),np.array(T); f=np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]]); 
    if (f*(Q[T].mean(1)-cen)).sum()<0: T=T[:,::-1]
    part.add(Q,np.array(AA),np.array(U),np.array(C),T)
def along(p,s): # точки локтя и запястья, доля пути от локтя
    a,b=p.J[BI[f'lowerarm.{s}']],p.J[BI[f'hand.{s}']]; return a,b
def swap(P,A,T,lo,hi): pass
TILE=.44
def neckring(P,T):
    """номер кольца сетки от верхнего края шеи"""
    L=max(border(T),key=lambda l:P[l][:,1].mean()); e,_=edges(T); nb=collections.defaultdict(set); [(nb[a].add(b),nb[b].add(a)) for a,b in e]; r=np.full(len(P),99.); r[L]=0; fr=list(L)
    for k in range(1,14): fr=sorted({u for v in fr for u in nb[v] if r[u]==99}); r[fr]=k
    return r
def cape(p,out):
    """плащ на спине: ткань отдельно, золотой кант и застёжка в общий меш"""
    J=lambda n:p.J[BI[n]]; ny,nz=J('neck')[1],J('neck')[2]; sh=J('upperarm.L')[1]+.06; bot=.36; us=np.r_[-1,-.975,-.95,np.linspace(-.9,.9,37),.95,.975,1]; vs=np.r_[0,.02,.045,.08,.12,.17,.23,np.linspace(.3,.96,14),.98,1]; P=[];A=[]
    for v in vs:
        y=np.interp(v,[0,.12,1],[ny-.0,sh-.02,bot]); k=ss(0,.12,v); q=ss(.1,1,v); 
        for u in us:
            f=u*np.radians(np.interp(v,[0,.05,.13,1],[128,112,70,62])); rx=np.interp(v,[0,.05,.12,.3,1],[.118,.17,.245,.29,.42]); rz=np.interp(v,[0,.05,.12,.3,1],[.1,.125,.165,.2,.34]); w=.05*q*np.cos(u*np.pi*4.5+.4)*(1-.25*abs(u))+.012*q*np.cos(u*np.pi*11); yy=y-(1-k)*.035*(1-np.cos(f))+(.0 if v<.9 else .012*np.cos(u*9)*(v-.9)*10); P.append(((rx+w)*np.sin(f),yy,nz-.012-(rz+w)*np.cos(f)*np.interp(v,[0,.12,1],[1,1,1]))); a=np.zeros(NB); c1=ss(.16,.42,v); c2=ss(.45,.8,v); a[BI['chest']]=1-c1; a[BI['cape1']]=c1*(1-c2); a[BI['cape2']]=c1*c2; A.append(a)
    P=np.array(P);A=np.array(A);n=len(us);m=len(vs);T=[]
    for i in range(m-1):
        for j in range(n-1): a=i*n+j; T+=[(a,a+n,a+n+1),(a,a+n+1,a+1)]
    T=np.array(T); ed=np.zeros((m-1,n-1),bool); ed[:, :2]=ed[:, -2:]=True; ed[-2:]=True; g=np.repeat(ed.ravel(),2); Nr=normals(P,T); gold=hexc('#c99a3c')
    P2=P+Nr*np.where(True,.002,0); I,t=np.unique(T[g],return_inverse=True); 
    for q,fl in ((P2+Nr*.003,False),(P2-Nr*.005,True)): x=t.reshape(-1,3); out.add(q[I],A[I],np.zeros((len(I),2)),gold,x[:,::-1] if fl else x)
    # стоячий воротник
    K=25; cq=[];ca=[];ct=[]; a1=np.zeros(NB); a1[BI['chest']]=1
    for i in range(K):
        f=np.radians(-126+252*i/(K-1)); h=.1*np.sin(np.pi*(i+.6)/(K+.2))**.5
        for (r,y) in ((0,0),(.02,.35),(.032,.75),(.045,1.),(.036,.97),(.02,.7)): cq.append(((.118+r)*np.sin(f),ny-.0-.035*(1-np.cos(f))*1+h*y,nz-.012-(.1+r)*np.cos(f))); ca.append(a1)
    for i in range(K-1):
        for j in range(5): a=i*6+j; ct+=[(a,a+1,a+7),(a,a+7,a+6)]
    col=(np.array(cq),np.array(ca),np.array(ct)[:,::-1])
    # застёжка
    y0=ny-.035*(1-np.cos(np.radians(126)))-.012; z0=p.c.get('clasp',nz+.1); 
    for s in (1,-1):
        X=np.array([(.118*np.sin(np.radians(126))*s*(1-t*.78),y0-.03*t,nz-.012-.1*np.cos(np.radians(126))+(z0-nz-.05)*t**.7) for t in np.linspace(0,1,7)]); r=[];tt=[]
        for i,x in enumerate(X):
            for q in range(6): e=q/6*2*np.pi; r.append(x+np.array([0,np.cos(e)*.008,np.sin(e)*.008]))
        for i in range(6):
            for q in range(6): a,b=i*6+q,i*6+(q+1)%6; tt+=[(a,b,b+6),(a,b+6,a+6)]
        out.add(np.array(r),np.tile(a1,(len(r),1)),np.zeros((len(r),2)),gold,np.array(tt)[:,::-1 if s>0 else 1])
    c0=np.array([0,y0-.034,z0+.008]); r=[(c0+[0,0,.02])]; tt=[]; H=20
    for k,(a,b) in enumerate(((.022,.018),(.034,.01),(.038,-.004))):
        for q in range(H): e=q/H*2*np.pi; s5=1+.0*np.cos(5*e); r.append(c0+[np.sin(e)*a*s5,np.cos(e)*a*s5,b])
    for q in range(H): tt.append((0,1+(q+1)%H,1+q))
    for k in range(2):
        for q in range(H): a,b=1+k*H+q,1+k*H+(q+1)%H; tt+=[(a,b,b+H),(a,b+H,a+H)]
    r=np.array(r); tt=np.array(tt); f=np.cross(r[tt[:,1]]-r[tt[:,0]],r[tt[:,2]]-r[tt[:,0]]); tt=np.where((f[:,2]<0)[:,None],tt[:,::-1],tt); out.add(r,np.tile(a1,(len(r),1)),np.zeros((len(r),2)),gold,tt); st=[c0+[0,0,.03]]+[c0+[np.sin(k*np.pi/5)*(.021 if k%2==0 else .009),np.cos(k*np.pi/5)*(.021 if k%2==0 else .009),.021] for k in range(10)]; out.add(np.array(st),np.tile(a1,(11,1)),np.zeros((11,2)),hexc('#fff0c0'),np.array([(0,1+(k+1)%10,1+k) for k in range(10)])[:,::1])
    U=np.array([[u*1.6,v*2.6] for v in vs for u in us]); return P,A,U,T,col
def sweater(p):
    V,c=p.V,p.c; J=lambda n:p.J[BI[n]]; P,A,T=compact(V,SW,TT); hem=J('hips')[1]-.035; ny=J('neck')[1]
    P,A,T=clip(P,A,T,P[:,1]-hem); nr=neckring(P,T); P,A,nr,T=clip(P,np.c_[A,nr],T,nr-c['collar'])[0],*(lambda q:(q[1][:,:-1],q[1][:,-1],q[2]))(clip(P,np.c_[A,nr],T,nr-c['collar']))
    for s in 'LR': a,b=along(p,s); d=b-a; sg=1 if s=='L' else -1; P,A,T=clip(P,A,T,np.where(P[:,0]*sg>.2,.93-(P-a)@d/(d@d),1.))
    P,A,T=subdiv(P,A,T); P=lap(P,T,7,.5); Nr=normals(P,T); arm=ss(.25,.75,sum(A[:,BI[f'{q}.{s}']] for q in ('upperarm','lowerarm','hand') for s in 'LR')); low=1-ss(hem,hem+.28,P[:,1])
    th=.02+.016*arm+.02*low*(1-arm); rng=np.random.default_rng(1); w=np.zeros(len(P))
    for s in 'LR': # складки у локтя и запястья
        a,b=along(p,s); d=b-a; t=(P-a)@d/(d@d); u=J(f'upperarm.{s}'); d2=a-u; t2=(P-u)@d2/(d2@d2); m=arm*(P[:,0]*(1 if s=='L' else -1)>.1); q=np.where(t>0,t,t2-1); an=np.arctan2(P[:,1]-a[1],P[:,2]-a[2]); w+=m*(.006*np.sin(q*26+np.sin(an)*1.6)*np.exp(-(q/.35)**2)+.007*np.sin(q*34+np.cos(an*2)*1.2)*ss(.5,.85,q))
    w+=(1-arm)*(.007*np.sin(P[:,1]*46+np.sin(np.arctan2(P[:,0],P[:,2])*3)*1.8)*ss(hem+.2,hem+.03,P[:,1])); P=P+Nr*(th+w)[:,None]; P=lap(P,T,1,.4); Nr=normals(P,T)
    out=Part(); k=(P[T].mean(1)); at=arm[T].mean(1)>.5; zc=J('spine')[2]+.02; col=np.ones(3)
    def put(sel,f): # треугольники с одной развёрткой, шов по кругу раздваиваем
        t=T[sel]; u=f(P); key={}; ix=[]; UU=[]; TT2=[]
        for q in t:
            x=u[q].copy(); r=[]; w0=np.ptp(x[:,0])>.5*f.w
            for a,y in zip(q,x):
                if w0 and y[0]<f.w*.5: y=y+[f.w,0]
                z=(a,round(float(y[0]),4)); 
                if z not in key: key[z]=len(ix); ix.append(a); UU.append(y)
                r.append(key[z])
            TT2.append(r)
        out.add(P[ix],A[ix],np.array(UU)/TILE,col,np.array(TT2)); out.N=getattr(out,'N',[])+[Nr[ix]]
    f=lambda Q: np.c_[(np.arctan2(Q[:,0],-(Q[:,2]-zc))/(2*np.pi)+.5)*3*TILE,Q[:,1]]; f.w=3*TILE; put(~at,f)
    for s in 'LR':
        a,b=along(p,s); u=J(f'upperarm.{s}'); d1,d2=a-u,b-a; l1,l2=np.linalg.norm(d1),np.linalg.norm(d2); sg=1 if s=='L' else -1
        def g(Q,a=a,u=u,d1=d1,d2=d2,l1=l1,l2=l2):
            t2=((Q-a)@d2)/l2; t1=((Q-u)@d1)/l1; q=np.where((t2>0)&(t1>l1*.9),l1+t2,np.minimum(t1,l1)); ax=np.where((t2>0)[:,None],a+np.outer(np.maximum(t2,0),d2/l2),u+np.outer(t1,d1/l1)); e=Q-ax; return np.c_[(np.arctan2(e[:,1],e[:,2])/(2*np.pi)+.5)*TILE,-q]
        g.w=TILE; put(at&(k[:,0]*sg>0),g)
    N0=np.concatenate(out.N); Ls=border(T); rc=[hexc(x) for x in c['rib']]; bands=Part()
    for L in Ls:
        q=P[L].mean(0); flat=lambda a,b,n=(28 if abs(q[0])>.2 else 46 if q[1]>1.2 else 70):(a*n,b)
        if abs(q[0])>.2: band(bands,P,A,L,Nr,[(-.002,-.012),(.004,-.004),(.0,.012),(-.006,.03),(-.012,.034),(-.018,.02),(-.02,-.02)],rc[0],flat,26,.0)
        elif q[1]>1.2: band(bands,P,A,L,Nr,[(-.004,.012),(.006,.006),(.012,-.006),(.011,-.02),(.002,-.029),(-.008,-.024),(-.012,-.014)]+([(-.012,-.03),(-.02,-.032),(-.026,-.01)] if 'inner' in c else []),[rc[1]]*7+([hexc(c['inner'])]*3 if 'inner' in c else []),flat,40)
        else: band(bands,P,A,L,Nr,[(-.002,-.012),(.004,-.004),(-.002,.02),(-.012,.045),(-.02,.048),(-.03,.03),(-.03,-.02)],rc[0],flat,60)
    return (*out.out(),N0),bands.out(),hem
def trousers(p,hem):
    V,c=p.V,p.c; J=lambda n:p.J[BI[n]]; out=Part(); P,A,T=compact(V,SW,TT); P,A,T=clip(P,A,T,hem+.05-P[:,1]); P,A,T=clip(P,A,T,P[:,1]-.305); P=lap(P,T,8,.5); Nr=normals(P,T); kn=J('lowerleg.L')[1]
    y=P[:,1]; an=np.arctan2(P[:,2],np.abs(P[:,0])-.17); th=.016+.012*ss(kn+.1,.15,y); w=.006*np.sin((y-kn)*40+np.sin(an)*1.4)*np.exp(-((y-kn)/.11)**2)+.008*np.sin(y*42+np.cos(an)*1.5)*ss(.34,.16,y); P=P+Nr*(th+w)[:,None]
    for s,sg in (('L',1),('R',-1)):
        h,k,f=[J(f'{q}.{s}') for q in ('upperleg','lowerleg','foot')]; ys=[f[1],k[1],h[1]]; ax=np.c_[np.interp(P[:,1],ys,[f[0],k[0],h[0]]),np.interp(P[:,1],ys,[f[2]-.0,k[2]-.028,h[2]])]; e=P[:,[0,2]]-ax; r=np.linalg.norm(e,axis=1); R0=np.interp(P[:,1],[.12,.3,kn-.05,kn+.05,kn+.25],[.068,.084,.098,.1,0]); m=(P[:,0]*sg>0)&(P[:,1]<h[1]-.12); k2=np.where(m&(r<R0),(r*.25+R0*.75)/np.maximum(r,1e-6),1); P[:,[0,2]]=ax*1+e*k2[:,None] if False else np.where(m[:,None],ax+e*k2[:,None],P[:,[0,2]])
    P=lap(P,T,2,.4); col=hexc(c['pants']); out.add(P,A,np.zeros((len(P),2)),col,T); Nr=normals(P,T)
    for L in border(T):
        if P[L][:,1].mean()<.5: band(out,P,A,L,Nr,[(-.002,-.02),(.008,-.012),(.009,.02),(-.004,.026),(-.02,.01)],col*.8,lambda a,b:(0,b*.1))
    return out
def boots(p,out):
    V,c=p.V,p.c; col=hexc(c['boots'][0]); sole=hexc(c['boots'][1])
    for s,sg in (('L',1),('R',-1)):
        P,A,T=compact(V,SW,TT); P,A,T=clip(P,A,T,.33-P[:,1]); P,A,T=clip(P,A,T,P[:,0]*sg-.02); P,A,T=subdiv(P,A,T); P=lap(P,T,14,.5); Nr=normals(P,T); f=p.J[BI[f'foot.{s}']]; t=p.J[BI[f'toes.{s}']]; d=(t-f)*[1,0,1]; d/=np.linalg.norm(d); q=(P-f)@d; toe=ss(.08,.2,q)
        P=P+Nr*(.026+.012*toe+.022*ss(.14,.3,P[:,1]))[:,None]; P[:,1]=np.maximum(P[:,1],-.012); P=lap(P,T,2,.5); Nr=normals(P,T); y=P[:,1]; C=np.tile(col,(len(P),1)); C*=(1-.35*ss(.03,-.01,y))[:,None]; out.add(P,A,np.zeros((len(P),2)),C,T)
        for L in border(T): band(out,P,A,L,Nr,[(-.002,-.018),(.01,-.012),(.013,.004),(.004,.016),(-.02,.012),(-.03,-.03)],hexc(c['boots'][2]),lambda a,b:(0,b*.1))
        # подошва по очертанию ступни
        F=P[y<.03][:,[0,2]]; cen=F.mean(0); a=np.linspace(-np.pi,np.pi,29)[:-1]; ds=np.c_[np.cos(a),np.sin(a)]; r=np.array([(((F-cen)@x)/np.maximum(1e-6,1)).max() for x in ds]); hp=np.array([cen+x*(k+.006) for x,k in zip(ds,r)])
        from scipy.spatial import ConvexHull
        H=F[ConvexHull(F).vertices]; ang=np.arctan2(H[:,1]-cen[1],H[:,0]-cen[0]); R=np.interp(a,ang[np.argsort(ang)],np.linalg.norm(H-cen,axis=1)[np.argsort(ang)],period=2*np.pi); K=len(a); W4=A[np.argmin(((P[None]-np.c_[cen[0]+ds[:,0]*R,np.zeros(K),cen[1]+ds[:,1]*R][:,None])**2).sum(2),axis=1)]
        rows=[(.99,.014),(1.05,.01),(1.06,-.02),(1.02,-.03)]; Q=np.concatenate([np.c_[cen[0]+ds[:,0]*R*k,np.full(K,h),cen[1]+ds[:,1]*R*k] for k,h in rows]+[[[cen[0],-.03,cen[1]]]]); AA=np.concatenate([W4]*len(rows)+[W4.mean(0,keepdims=True)]); t2=[]
        for i in range(len(rows)-1):
            for k in range(K): a0=i*K+k; b0=i*K+(k+1)%K; t2+=[(a0,b0,b0+K),(a0,b0+K,a0+K)]
        for k in range(K): t2.append(((len(rows)-1)*K+k,(len(rows)-1)*K+(k+1)%K,len(Q)-1))
        out.add(Q,AA,np.zeros((len(Q),2)),sole,np.array(t2))
    return out
def curl(p,s,ang,thumb):
    """кисть: согнуть пальцы на заданные углы; возвращает смещённые точки"""
    V=p.V; q=s.lower(); J=lambda f,k:joint(V,f'{q}-finger-{f}-{k}'); X=V.copy(); acc=np.zeros((N,3)); tw=np.zeros(N); ac=unit(J(5,1)-J(2,1)); fd=unit(J(3,4)-J(3,1)); n=np.cross(ac,fd) if s=='L' else np.cross(fd,ac)
    def rot(ax,a): x,y,z=unit(ax); c_,s_=np.cos(a),np.sin(a); K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]); return np.eye(3)+s_*K+(1-c_)*K@K
    pd=np.sign((J(3,1)-joint(V,f'{q}-hand'))@fd); 
    for f in range(1,6):
        M=np.eye(3); t=np.zeros(3); ax=ac if f>1 else unit(ac*.35+n*(1 if s=='L' else -1)*.0+fd*.6)
        for k in range(1,4):
            c0=J(f,k); a=(ang if f>1 else thumb)[k-1]; r=rot(ax*(1 if s=='L' else -1),a); M2=M@r; t=M@(c0-r@c0)+t; M=M2
            b=f'finger{f}-{k}.{s}'
            for i,w in W.get(b,[]): acc[i]+=w*(M@V[i]+t); tw[i]+=w
    m=np.minimum(tw,1); return X*(1-m)[:,None]+acc
def hand(p,s,ang,thumb):
    H=weight([b for b in R if b.endswith('.'+s) and any(b.startswith(k) for k in ('wrist','metacarpal','finger'))]); F=[[a for a,_ in q] for q in GR['body'] if np.mean([H[a] for a,_ in q])>.35]; return F,curl(p,s,ang,thumb)
