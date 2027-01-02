# Человек целиком: форма, скелет, веса. Единицы игры, рост около 2, лицо смотрит в +z
from head import *
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
BONES=[('hips',None,'pelvis'),('spine','hips','spine-3'),('chest','spine','spine-2'),('neck','chest','neck'),('head','neck','head')]+[x for s in 'LR' for x in [(f'shoulder.{s}','chest',f'{s.lower()}-clavicle'),(f'upperarm.{s}',f'shoulder.{s}',f'{s.lower()}-shoulder'),(f'lowerarm.{s}',f'upperarm.{s}',f'{s.lower()}-elbow'),(f'hand.{s}',f'lowerarm.{s}',f'{s.lower()}-hand'),(f'upperleg.{s}','hips',f'{s.lower()}-upper-leg'),(f'lowerleg.{s}',f'upperleg.{s}',f'{s.lower()}-knee'),(f'foot.{s}',f'lowerleg.{s}',f'{s.lower()}-ankle'),(f'toes.{s}',f'foot.{s}',f'{s.lower()}-foot-1')]]
XB=['cape1','cape2','hairL','hairR','hairB']; BI={b[0]:i for i,b in enumerate(BONES)}; BI.update({n:len(BONES)+i for i,n in enumerate(XB)}); PAR=[b[1] for b in BONES]+['chest','cape1','head','head','head']
def mine(b):
    s=b[-1] if b[-2:] in('.L','.R') else ''
    if under(b,'head'): return 'head'
    if b.startswith('neck'): return 'neck'
    if b in('root','spine05') or b.startswith('pelvis'): return 'hips'
    if b in('spine04','spine03'): return 'spine'
    if b in('spine02','spine01') or b.startswith('breast'): return 'chest'
    for k,v in (('clavicle','shoulder'),('shoulder01','shoulder'),('upperarm','upperarm'),('lowerarm','lowerarm'),('wrist','hand'),('metacarpal','hand'),('finger','hand'),('upperleg','upperleg'),('lowerleg','lowerleg'),('foot','foot'),('toe','toes')):
        if b.startswith(k): return f'{v}.{s}'
    raise KeyError(b)
NB=len(BONES)+len(XB); SW=np.zeros((N,NB))
for b in W: SW[:,BI[mine(b)]]+=weight([b])
SW/=np.maximum(SW.sum(1,keepdims=True),1e-9); HW=weight([b for b in R if under(b,'head')]); HW/=np.maximum(tw,1e-9)
def top4(w):
    j=np.argsort(-w,axis=1)[:,:4]; v=np.take_along_axis(w,j,1); v/=np.maximum(v.sum(1,keepdims=True),1e-9); j[v<=0]=0; return j,v
class Person:
    def __init__(s,c):
        body=shape('male',c['years']); head=shape(c['sex'],c['years'],weight=c.get('fat',.5),face={**c['face'],**{'expression/units/caucasian/'+k:v for k,v in c.get('mimic',{}).items()}}); head=head+(joint(body,'neck')-joint(head,'neck'))
        V=body+(head-body)*ss(.05,.9,hw)[:,None]; piv=joint(V,'head')*.6+joint(V,'neck')*.4; V=V+(V-piv)*((c['big']-1)*ss(0,1,HW))[:,None]
        leg=joint(V,'l-upper-leg')[1]; g=V[:,1].min(); V[:,1]=np.where(V[:,1]<leg,leg+(V[:,1]-leg)*c.get('leg',1),V[:,1]); g=V[:13380,1].min(); top=V[:13380,1].max(); k=c['tall']/(top-g); s.k=k; V=(V-[0,g,0])*k; s.V=V; s.c=c; s.T=lambda n:target(n)*k*c['big']
        # Немного раздвигаем глаза вместе с веками и суставами, опускаем кончик носа.
        eye=joint(V,'l-eye'); h=eye[1]-V[loops[0],1].mean(); x,y,z=(V-eye*[0,1,1]).T/h
        front=ss(-.35,0,z); lateral=ss(.08,.34,abs(x))*ss(1.25,.78,abs(x))
        orbit=lateral*ss(.58,.2,abs(y))*front
        nose=ss(.48,.16,abs(x))*ss(.5,.12,abs(y+.49))*front
        if c.get('name')=='olivia':
            # Более узкий овал, приподнятые уголки глаз и чуть асимметричная улыбка.
            V[:,0]-=h*.018*np.sign(x)*orbit
            V[:,0]*=1-.056*ss(.63,1.15,abs(x))*ss(-1.2,-.5,y)*ss(1.85,.95,y)
            V[:,1]+=h*(.05*(abs(x)-.5)*orbit-.104*nose)
            V[:,1]-=h*.055*ss(-.1,-.9,y)*ss(-2.14,-1.72,y)*front
            V[:,1]-=h*.055*x*ss(.7,.25,abs(x))*ss(.37,.08,abs(y+1))*front
        else:
            V[:,0]+=np.sign(x)*h*.041*orbit
            V[:,1]-=h*.091*nose
            if c.get('name')=='artur':
                # Широкая улыбка, открытые уши и мягко закруглённый подбородок.
                V[:,0]+=h*.07*np.sign(x)*ss(1.22,1.46,abs(x))*ss(.69,.24,abs(y))*ss(-.78,-1.23,z)
                V[:,0]+=h*.13*x*ss(.8,.44,abs(x))*ss(.48,.14,abs(y+1))*front
                V[:,0]*=1-.055*ss(-.72,-1.3,y)*ss(-1.96,-1.72,y)*ss(-1.5,-.75,z)
                V[:,1]-=h*.052*ss(-1.,-1.48,y)*ss(-1.96,-1.68,y)*front
        s.J=np.array([joint(V,b[2]) for b in BONES]); n,cz=s.J[BI['neck']],s.J[BI['chest']][2]; s.J=np.r_[s.J,[[0,n[1]-.12,cz-.13],[0,.86,cz-.22],[.17,n[1]+.1,.06],[-.17,n[1]+.1,.06],[0,n[1]+.1,-.12]]]; s.eye={q:joint(V,q+'-eye') for q in 'lr'}; s.er=float(np.median(np.linalg.norm(V[sorted({a for q in GR['helper-l-eye'] for a,_ in q})]-s.eye['l'],axis=1)))
        s.mouth=V[loops[0]].mean(0)
