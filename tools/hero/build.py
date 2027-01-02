# build.py выход.glb кто [head]: собрать героя
import sys, os
from cloth import *; import hair as HR, pattern; from cfg import KIDS
def ao(P,Nr,T,name='',rays=64,occ=None,cell=.011):
    """доля видимого неба: с каждого направления строим карту глубины по точкам поверхности и сравниваем"""
    oP,oT=occ or (P,T); rng=np.random.default_rng(0); A,B,C=[oP[oT[:,k]] for k in range(3)]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1)/2; n=np.maximum(3,(ar/(cell*.6)**2).astype(int)); k=np.repeat(np.arange(len(oT)),n); a=np.sqrt(rng.random(len(k))); b=rng.random(len(k)); Q=A[k]*(1-a)[:,None]+B[k]*(a*(1-b))[:,None]+C[k]*(a*b)[:,None]
    i=np.arange(rays)+.5; ph=np.arccos(1-2*i/rays); th=np.pi*(1+5**.5)*i; D1=np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)]; vis=np.zeros(len(P)); tot=np.zeros(len(P)); X=P+Nr*.014
    for d in D1:
        u=unit(np.cross(d,[.3,1,.2])); v=np.cross(d,u); g=lambda R:((R@np.c_[u,v])/cell+400).astype(int); q=g(Q); m=np.full((800,800),-9.); np.maximum.at(m,(q[:,0],q[:,1]),Q@d); w=np.maximum(Nr@d,0)*(.75+.25*d[1]); x=g(X); vis+=w*(m[x[:,0],x[:,1]]<X@d+.006); tot+=w
    return vis/np.maximum(tot,1e-6)
EX=lambda n:f'expression/units/caucasian/{n}'
MORPH={'blink':{'eye-left-closure':1,'eye-right-closure':1},'smile':{'mouth-corner-puller':.64,'eye-left-slit':.16,'eye-right-slit':.16},'open':{'mouth-open':.75},'sad':{'eyebrows-left-inner-up':1,'eyebrows-right-inner-up':1,'mouth-depression':.8},'brow':{'eyebrows-left-up':1,'eyebrows-right-up':1,'eye-left-opened-up':.7,'eye-right-opened-up':.7}}
def split(F,uvf):
    """вершины с развёрткой: шов сзади раздваиваем"""
    key={}; P=[];U=[];T=[]
    for q in F:
        u=uvf[[a for a in q]].copy(); 
        if np.ptp(u[:,0])>.5: u[u[:,0]<.5,0]+=1
        r=[]
        for a,x in zip(q,u):
            k=(a,x[0]>1); 
            if k not in key: key[k]=len(P); P.append(a); U.append(x)
            r.append(key[k])
        T.append((r[0],r[1],r[2])); len(r)>3 and T.append((r[0],r[2],r[3]))
    return np.array(P),np.array(U),np.array(T)
def morphs(p,ix,extra=None):
    o={}
    for n,m in MORPH.items(): d=sum(k*p.T(EX(t)) for t,k in m.items()); o[n]=d[ix]
    return o
def head_mesh(G,p,skin=None,parent=None,only=None):
    V=p.V; F=[[a for a,_ in q] for q in HF]; sk=Skin(p); im=sk.paint(); im.save(f'skin_{p.c["name"]}.png'); uvf=np.zeros((N,2)); uvf[sk.fv]=sk.uv(V[sk.fv]); ix,U,T=split(F,uvf); Tn=tris(F); Nr=normals(V,Tn); A=np.ones(N); A[sk.fv]=ao(V[sk.fv],Nr[sk.fv],np.searchsorted(sk.fv,Tn)); a=.59+.41*ss(.08,.9,A); C=np.c_[a**.8,a**1.12,a**1.2]
    # Затемняем весь внутренний остров рта, включая дальнюю стенку при улыбке.
    lips=set(loops[0]); mouth={find(t) for q in HF for v,t in q if v in lips}-{main}
    C[list({v for q in HF for v,t in q if find(t) in mouth}-lips)]*=np.array([.16,.035,.044])
    j,w=top4(SW[ix]); m=G.mat('skin',G.img(im,q=90),rough=.55); return G.mesh('head',V[ix],T,Nr[ix],U,C[ix],j if skin is not None else None,w,m,morphs(p,ix),skin,parent)
def eyes(G,p,parent=None):
    tx=G.mat('eye',G.img(eyetex(p.c),q=92),rough=.26); r=p.er*p.c.get('eyek',1.); P=[];U=[];T=[]; A,Bn=14,22
    for i in range(A+1):
        for k in range(Bn+1): a=i/A*1.75; b=k/Bn*2*np.pi; P.append((np.sin(a)*np.cos(b)*r,np.sin(a)*np.sin(b)*r,np.cos(a)*r+r*.09*np.exp(-(a/.42)**4))); q=min(1,np.sin(min(a,np.pi/2))); U.append((.5+q*np.cos(b)*.5,.5-q*np.sin(b)*.5))
    for i in range(A):
        for k in range(Bn): a=i*(Bn+1)+k; b=a+Bn+1; T+=[(a,b,b+1),(a,b+1,a+1)]
    P,U,T=map(np.array,(P,U,T)); out=[]
    for q in 'lr': n=G.mesh('eye_'+q,P,T,normals(P,T),U,mat=tx,parent=parent); G.j['nodes'][n]['translation']=[float(x) for x in p.eye[q]-p.J[BI['head']]]; out.append(n)
    return out
def lashes(G,p,parent=None):
    V=p.V; c=p.c; Ps=[];Ts=[];src=[]; m=G.mat('lash',color=(.05,.028,.022,1),rough=.8,double=True)
    for L0 in loops[2:4]:
        cen=V[L0].mean(0); rim=[v for v,q in rings(L0,3).items() if q==3]; up=[v for v in rim if V[v,1]>cen[1]+.0005]; sg=np.sign(cen[0]); up=sorted(up,key=lambda v:sg*V[v,0]); n=len(up); b=len(Ps)
        for i,v in enumerate(up): f=i/(n-1); out=V[v]-p.eye['l' if sg>0 else 'r']; out/=np.linalg.norm(out); d=out*.7+np.array([sg*.75*f,.55+.25*f,.35]); d/=np.linalg.norm(d); l=c.get('lash',.02)*(.25+1.1*np.sin(np.pi*min(1,.12+f*.95))**.7*(.55+.75*f)); Ps+=[V[v]+out*.001,V[v]+d*l]; src+=[v,v]
        for i in range(n-1): a=b+i*2; Ts+=[(a,a+1,a+3),(a,a+3,a+2)]
    P,T=np.array(Ps),np.array(Ts); return G.mesh('lash',P-p.J[BI['head']],T,normals(P,T),mat=m,morph=morphs(p,src),parent=parent)
def hair_mesh(G,p,skin=None,bones=None,parent=None):
    P,Nr,U,C,T,W,D=getattr(HR,p.c['name'])(p); m=G.mat('hair',G.img(streaks(),q=88),rough=.5,double=True); print('прядей треугольников',len(T)); J=np.tile(np.array(bones or [0,0,0,0]),(len(P),1)); J=np.where(W>0,J,0); return G.mesh('hair',P,T,Nr,U,C,J if skin is not None else None,W,m,None,skin,parent,extra=dict(_DIR=G.acc(D,'i1',norm=True,target=34962)))
def lin(c): return np.clip(c,0,1)**2.2
def stars(n=256):
    """ткань плаща: саржа и редкие звёзды, цвет задаёт игра"""
    rng=np.random.default_rng(5); y,x=np.mgrid[0:n,0:n]; a=.93+.05*np.sin((x+y)*2*np.pi/8)+rng.normal(size=(n,n))*.015; im=Image.fromarray((a.clip(0,1)*205).astype('u1')).resize((n*3,n*3),Image.BICUBIC); d=ImageDraw.Draw(im)
    for _ in range(9):
        cx,cy=rng.uniform(0,n*3,2); r=rng.uniform(9,20); t=rng.uniform(0,1.2)
        for ox in (-n*3,0,n*3):
            for oy in (-n*3,0,n*3): d.polygon([(cx+ox+np.sin(t+k*np.pi/5)*(r if k%2==0 else r*.42),cy+oy+np.cos(t+k*np.pi/5)*(r if k%2==0 else r*.42)) for k in range(10)],fill=255)
    return im.resize((n,n),Image.LANCZOS).convert('RGB')
def skeleton(G,p):
    J=p.J; names=[b[0] for b in BONES]+XB; ids=[]; 
    for i,(n,q) in enumerate(zip(names,PAR)):
        k=BI[q] if q else None; G.j['nodes'].append(dict(name=n,translation=[float(x) for x in (J[i]-(J[k] if k is not None else 0))])); a=len(G.j['nodes'])-1; ids.append(a); (G.j['nodes'][ids[k]].setdefault('children',[]) if k is not None else G.j['scenes'][0]['nodes']).append(a)
    M=np.tile(np.eye(4),(len(J),1,1)); M[:,:3,3]=-J; G.j['skins'].append(dict(joints=ids,skeleton=ids[0],inverseBindMatrices=G.acc(M.transpose(0,2,1).reshape(-1,16)))); return ids
def put(G,name,P,T,Nr,U,C,A,mat,morph=None): j,w=top4(A); return G.mesh(name,P,T,Nr,U,C,j,w,mat,morph,0)
def dress(G,p):
    (P,A,U,C,T,Nr),(bP,bA,bU,bC,bT),hem=sweater(p); w=trousers(p,hem); boots(p,w); w.add(bP,bA,bU,bC,bT); cP,cA,cU,cT,(kP,kA,kT)=cape(p,w); WP,WA,WU,WC,WT=w.out(); F=[[a for a,_ in q] for q in HF]; oP=np.r_[p.V+normals(p.V,TT)*.012,p.V,cP]; oT=np.r_[TT,tris(F)+N,cT+2*N]
    if p.c['name']=='olivia': top=pattern.starlight()
    elif p.c['name']=='girl': top=pattern.cats()
    elif p.c['name']=='artur':
        # Синяя куртка с запахом и светлой футболкой под ней.
        top=pattern.ribs()
        x,y,z=P.T
        depth=p.J[BI['neck']][1]-y
        edge=np.where(depth<.25,abs(x),x)+.49*depth-.12
        front=(z>p.J[BI['chest']][2]) & (abs(x)<.23)
        C[:]=lin(hexc('#159bda'))
        C[front & (depth<.25) & (edge<0)]=lin(hexc('#fffaf1'))
        C[front & (abs(edge)<.03)]=lin(hexc('#0868aa'))
    else: top=pattern.knit()
    a=ao(P,Nr,None,occ=(oP,oT)); a=.42+.58*ss(.05,.85,a); put(G,'top',P,T,Nr,U*[1,-1],C*np.c_[a,a,a**.95],A,G.mat('top',G.img(top,q=84),rough=.85))
    Wn=normals(WP,WT); a=ao(WP,Wn,None,occ=(oP,oT)); a=(.5+.5*ss(.05,.8,a))[:,None]; put(G,'wear',WP,WT,Wn,WU,lin(WC)*a,WA,G.mat('wear',G.img(pattern.ribs(),q=88),rough=.75))
    CP,CT,CA=np.r_[cP,kP],np.r_[cT,kT+len(cP)],np.r_[cA,kA]; CU=np.r_[cU,kP[:,[0,1]]*4]; Cn=normals(CP,CT); a=.55+.45*ss(.1,.9,ao(CP,Cn,None,occ=(oP,oT))); put(G,'cape',CP,CT,Cn,CU,np.c_[a,a,a],CA,G.mat('cape',G.img(stars(),q=86),rough=.8,double=True)); print('треугольников: свитер',len(T),'остальное',len(WT),'плащ',len(CT))
def hands(G,p,tex):
    for s in 'LR': F,V=hand(p,s,(.3,.42,.3),(.1,.15,.2)); _,V2=hand(p,s,(1.0,1.35,.8),(.35,.5,.5)); I,T=np.unique(tris(F),return_inverse=True); T=T.reshape(-1,3); put(G,'hand_'+s,V[I],T,normals(V[I],T),np.tile([.5,.985],(len(I),1)),np.ones((len(I),3)),SW[I],tex,{'grip':(V2-V)[I]})
def palm(p,s):
    q=s.lower(); F=lambda f,k:joint(p.V,f'{q}-finger-{f}-{k}'); h=p.J[BI[f'hand.{s}']]; k=(F(2,1)+F(3,1)+F(4,1)+F(5,1))/4; d=unit(k-h); w=unit(F(2,1)-F(5,1)); w=unit(w-(w@d)*d); n=np.cross(d,w)*(1 if s=='L' else -1); th=F(1,3)-k; n=n*np.sign(n@th) if abs(n@th)>1e-4 else n
    return dict(at=[float(x) for x in k*.8+h*.2+n*.045*p.k*1.0-h],finger=d.tolist(),thumb=w.tolist(),palm=n.tolist())
if __name__=='__main__':
    out,who=sys.argv[1:3]; c=dict(KIDS[who],name=who); p=Person(c); G=GLB(); ids=skeleton(G,p); hd=ids[BI['head']]; head_mesh(G,p,0); 
    for f in (eyes,lashes): f(G,p,hd)
    hair_mesh(G,p,0,[BI[b] for b in ('head','hairL','hairR','hairB')]); dress(G,p); hands(G,p,0); sk=HR.Skull(p); h=p.J[BI['head']]; G.j['nodes'][hd]['extras']=dict(skull=[float(x) for x in sk.C-h]+[float(sk.h)],eye=[float(x) for x in p.eye['l']-h]); [G.j['nodes'][ids[BI[f'hand.{s}']]].update(extras=palm(p,s)) for s in 'LR']; G.save(out); print(who,'размер',os.path.getsize(out)//1024,'КБ')
