# Основа MakeHuman (CC0): сетка, цели формы, суставы, веса
import numpy as np, json, os, functools
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src','')
V0=[];VT=[];GR={};g=None
for l in open(D+'base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V0.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': g=p[1]; GR.setdefault(g,[])
    elif p[0]=='f': GR[g].append([tuple(int(y or 0)-1 for y in x.split('/')[:2]) for x in p[1:]])
V0=np.array(V0); VT=np.array(VT); N=len(V0)
@functools.lru_cache(None)
def target(name):
    d=np.zeros((N,3))
    for l in open(D+'t/targets__'+name.replace('/','__')+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
def shape(sex,years,weight=.5,prop=.5,face={}):
    """sex: female/male, years 1..10, weight 0..1 (0.5 средний); face: {цель: сила}, sym(имя) для обеих сторон"""
    V=V0.copy(); c=np.clip((years-1)/9,0,1)
    for age,k in (('child',c),('baby',1-c)):
        if k<=0: continue
        V+=k*target(f'macrodetails/caucasian-{sex}-{age}')
        lo,mid,hi=max(0,1-2*weight),1-abs(2*weight-1),max(0,2*weight-1)
        for n,w in (('minweight',lo),('averageweight',mid),('maxweight',hi)):
            if w>0: V+=k*w*target(f'macrodetails/universal-{sex}-{age}-averagemuscle-{n}')
    for n,k in face.items():
        for m in ([n.replace('*',s) for s in 'lr'] if '*' in n else [n]): V+=k*target(m)
    return V
def joint(V,name): return V[sorted({a for q in GR['joint-'+name] for a,_ in q})].mean(0)
W=json.load(open(D+'t/rigs__default_weights.mhw'))['weights']
