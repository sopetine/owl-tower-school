# Движения: UAL (CC0) и KayKit (CC0) → наш скелет. Переносим мировые повороты относительно Т-позы
import sys; from person import *; from glb import *; from cfg import KIDS
G0=D+'kaykit.glb'
def qm(q): # кватернионы (…,4) xyzw → матрицы
    x,y,z,w=np.moveaxis(q,-1,0); return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(*q.shape[:-1],3,3)
def mq(M): # матрицы → кватернионы
    from scipy.spatial.transform import Rotation as Ro; s=M.shape[:-2]; return Ro.from_matrix(M.reshape(-1,3,3)).as_quat().reshape(*s,4)
class Src:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]; s.N={x.get('name',str(i)):i for i,x in enumerate(s.j['nodes'])}; s.par={c:i for i,x in enumerate(s.j['nodes']) for c in x.get('children',[])}; s.order=[]; st=list(s.j['scenes'][0]['nodes'])
        while st: i=st.pop(); s.order.append(i); st+=s.j['nodes'][i].get('children',[])
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t={5126:'f4',5125:'u4',5123:'u2',5122:'i2',5121:'u1',5120:'i1'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); z=np.dtype(t).itemsize*c; st=v.get('byteStride',z); r=np.frombuffer(s.b,np.uint8,count=(a['count']-1)*st+z,offset=o); r=np.lib.stride_tricks.as_strided(r,(a['count'],z),(st,1)).copy().view('<'+t).astype(float); return r/np.iinfo(t).max if a.get('normalized') else r
    def pose(s,clip,ts):
        """мировые матрицы поворота и точки всех узлов в моменты ts; clip=None: исходная поза"""
        n=len(ts); nd=s.j['nodes']; Tm=np.array([x.get('translation',[0,0,0]) for x in nd],float)[None].repeat(n,0); Q=np.array([x.get('rotation',[0,0,0,1]) for x in nd],float)[None].repeat(n,0); Sc=np.array([x.get('scale',[1,1,1]) for x in nd],float)
        if clip:
            a=next(x for x in s.j['animations'] if x['name']==clip)
            for c in a['channels']:
                sm=a['samplers'][c['sampler']]; k=s.acc(sm['input'])[:,0]; v=s.acc(sm['output']); i=c['target']['node']; p=c['target']['path']
                if sm.get('interpolation')=='CUBICSPLINE': v=v[1::3]
                if p=='scale': continue
                if p=='rotation': v=v.copy(); [v.__setitem__(m,-v[m]) for m in range(1,len(v)) if v[m]@v[m-1]<0]
                y=np.stack([np.interp(ts,k,v[:,d]) for d in range(v.shape[1])],1); (Tm if p=='translation' else Q)[:,i]=y
        Q/=np.linalg.norm(Q,axis=-1,keepdims=True); R=qm(Q); WR=np.zeros((n,len(nd),3,3)); WT=np.zeros((n,len(nd),3)); WS=np.ones(len(nd))
        for i in s.order:
            q=s.par.get(i)
            if q is None: WR[:,i]=R[:,i]; WT[:,i]=Tm[:,i]; WS[i]=Sc[i].mean()
            else: WR[:,i]=WR[:,q]@R[:,i]; WT[:,i]=WT[:,q]+np.einsum('nij,nj->ni',WR[:,q],Tm[:,i])*WS[q]; WS[i]=WS[q]*Sc[i].mean()
        return WR,WT
    def span(s,clip): a=next(x for x in s.j['animations'] if x['name']==clip); return max(s.acc(x['input']).max() for x in a['samplers'])
U,K=Src(D+'ual.glb'),Src(G0)
MU={'hips':'DEF-hips','spine':'DEF-spine.001','chest':'DEF-spine.003','neck':'DEF-neck','head':'DEF-head'}; MK={'hips':'hips','spine':'spine','chest':'chest','head':'head'}
for s in 'LR':
    MU.update({f'shoulder.{s}':f'DEF-shoulder.{s}',f'upperarm.{s}':f'DEF-upper_arm.{s}',f'lowerarm.{s}':f'DEF-forearm.{s}',f'hand.{s}':f'DEF-hand.{s}',f'upperleg.{s}':f'DEF-thigh.{s}',f'lowerleg.{s}':f'DEF-shin.{s}',f'foot.{s}':f'DEF-foot.{s}',f'toes.{s}':f'DEF-toe.{s}'}); q=s.lower(); MK.update({f'upperarm.{s}':f'upperarm.{q}',f'lowerarm.{s}':f'lowerarm.{q}',f'hand.{s}':f'hand.{q}',f'upperleg.{s}':f'upperleg.{q}',f'lowerleg.{s}':f'lowerleg.{q}',f'foot.{s}':f'foot.{q}',f'toes.{s}':f'toes.{q}'})
CH={'upperarm':'lowerarm','lowerarm':'hand','upperleg':'lowerleg','lowerleg':'foot'}
def between(a,b): # кратчайший поворот a → b
    a,b=a/np.linalg.norm(a),b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; X=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+X+X@X/(1+c)
def align(p,src,M,T0):
    """поворот нашей исходной позы в исходную позу источника для каждой кости"""
    A={}; J=lambda n:p.J[BI[n]]
    for b in [x[0] for x in BONES]:
        k,_,s=b.partition('.'); A[b]=np.eye(3)
        if k in CH: A[b]=between(J(f'{CH[k]}.{s}')-J(b),T0[src.N[M[f'{CH[k]}.{s}']]]-T0[src.N[M[b]]])
        elif k in('foot','toes'): d=J(f'toes.{s}')-J(f'foot.{s}'); e=T0[src.N[M[f'toes.{s}']]]-T0[src.N[M[f'foot.{s}']]]; d[1]=e[1]=0; A[b]=between(d,e)
        elif k=='hand': # направление среднего пальца и плоскость ладони
            q=s.lower(); V=p.V; F=lambda f:joint(V,f'{q}-finger-{f}-1'); d=unit3(F(3)-J(b)); w=unit3(F(5)-F(2)); w=unit3(w-(w@d)*d); FT=np.stack([d,w,np.cross(d,w)],1); g=lambda f:TU[U.N[f'DEF-f_{f}.01.{s}']]; d2=unit3(g('middle')-TU[U.N[f'DEF-hand.{s}']]); w2=unit3(g('pinky')-g('index')); w2=unit3(w2-(w2@d2)*d2); A[b]=np.stack([d2,w2,np.cross(d2,w2)],1)@FT.T
    return A
unit3=lambda v:v/np.linalg.norm(v)
RU,TU=[x[0] for x in U.pose(None,[0.])]; RK,TK=[x[0] for x in K.pose(None,[0.])]
def clip(p,src,name,M,R0,T0,fps=30,spread=0.,rng=None):
    a,b=rng or (0,src.span(name)); ts=np.linspace(a,b,max(2,int(round((b-a)*fps))+1)); WR,WT=src.pose(name,ts); A=align(p,src,M,T0); D={k:WR[:,src.N[v]]@R0[src.N[v]].T for k,v in M.items()}; n=len(ts)
    if 'neck' not in D: # у KayKit нет шеи: половина пути между грудью и головой
        from scipy.spatial.transform import Rotation as Ro; r=Ro.from_matrix(D['chest'].transpose(0,2,1)@D['head']); D['neck']=D['chest']@Ro.from_rotvec(r.as_rotvec()*.5).as_matrix()
    for s in 'LR': D.setdefault(f'shoulder.{s}',D['chest'])
    W={}
    for b in [x[0] for x in BONES]: W[b]=D[b]@A[b]
    for s,g in (('L',1),('R',-1)): # руки чуть шире: одежда толще тела
        if spread:
            c,q=np.cos(spread*g),np.sin(spread*g); Z=np.array([[c,-q,0],[q,c,0],[0,0,1]]); X=D['chest']@Z@D['chest'].transpose(0,2,1)
            for b in ('upperarm','lowerarm','hand'): W[f'{b}.{s}']=X@W[f'{b}.{s}']
    L={}; 
    for b,q,_ in BONES: L[b]=mq(W[b] if q is None else W[q].transpose(0,2,1)@W[b])
    h=src.N[M['hips']]; lg=lambda T,f,t:abs(T[f][1]-T[t][1]); k=(p.J[BI['hips']][1]-p.J[BI['foot.L']][1])/(T0[h][1]-T0[src.N[M['foot.L']]][1]); H=(WT[:,h]-T0[h])*k
    return ts-ts[0],L,H
CLIPS=dict(Idle=(U,'Idle_Loop',.1),Walking_A=(U,'Walk_Loop',.12),Running_A=(U,'Jog_Fwd_Loop',.08),Interact=(U,'Interact',.05),Spellcast_Shoot=(U,'Spell_Simple_Shoot',.05),Spellcasting=(U,'Spell_Simple_Idle_Loop',.05),Sit_Chair_Idle=(U,'Sitting_Idle_Loop',.05),Hit_A=(U,'Hit_Chest',.08),PickUp=(U,'PickUp_Table',.05),Dance=(U,'Dance_Loop',.05),Talk=(U,'Idle_Talking_Loop',.08),Cheer=(K,'Cheer',0),Jump_Full_Short=(K,'Jump_Full_Short',.05),Spellcast_Raise=(K,'Spellcast_Raise',0),Use_Item=(K,'Use_Item',0),Throw=(K,'Throw',0),Swing=(U,'Sword_Attack',.05),Spin=(K,'2H_Melee_Attack_Spin',0),Kick=(K,'Unarmed_Melee_Attack_Kick',.05),Roll=(U,'Roll',.05),Drive=(U,'Driving_Loop',.05),Shield=(K,'Blocking',0),Fly=(U,'Swim_Fwd_Loop',.05),Floor=(K,'Sit_Floor_Idle',0))
if __name__=='__main__':
    p=Person(KIDS['girl']); print('Т-поза UAL: рука',(TU[U.N['DEF-hand.L']]-TU[U.N['DEF-upper_arm.L']]).round(2),'стопа',(TU[U.N['DEF-toe.L']]-TU[U.N['DEF-foot.L']]).round(2),'| KayKit рука',(TK[K.N['hand.l']]-TK[K.N['upperarm.l']]).round(2),'стопа',(TK[K.N['toes.l']]-TK[K.N['foot.l']]).round(2)); G=GLB(); ids={}
    for b in BONES: G.j['nodes'].append(dict(name=b[0])); ids[b[0]]=len(G.j['nodes'])-1; (G.j['nodes'][ids[b[1]]].setdefault('children',[]) if b[1] else G.j['scenes'][0]['nodes']).append(ids[b[0]])
    for n,(src,q,sp) in CLIPS.items():
        ts,L,H=clip(p,src,q,MU if src is U else MK,RU if src is U else RK,TU if src is U else TK,spread=sp); an=dict(name=n,channels=[],samplers=[]); ti=G.acc(ts,mm=True); t1=G.acc(ts[:1],mm=True)
        for b,v in L.items():
            for m in range(1,len(v)): v[m]*=np.sign(v[m]@v[m-1]) or 1
            still=np.abs(v@v[0]).min()>.99999; an['samplers'].append(dict(input=t1 if still else ti,output=G.acc(v[:1] if still else v,'i2',norm=True),interpolation='LINEAR')); an['channels'].append(dict(sampler=len(an['samplers'])-1,target=dict(node=ids[b],path='rotation')))
        an['samplers'].append(dict(input=ti,output=G.acc(H),interpolation='LINEAR')); an['channels'].append(dict(sampler=len(an['samplers'])-1,target=dict(node=ids['hips'],path='translation'))); G.j['animations'].append(an); print(n,'←',q,round(ts[-1],2),'с, бёдра',H.min(0).round(2),H.max(0).round(2))
    G.save(sys.argv[1]); print('размер',os.path.getsize(sys.argv[1])//1024,'КБ')
