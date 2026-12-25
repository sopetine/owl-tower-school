# Голова: какие грани берём, кольца вокруг рта и глаз
from mh import *; from glb import *; import collections
R=json.load(open(D+'t/rigs__default.mhskel'))['bones']
def under(b,a):
    while b:
        if b==a: return True
        b=R[b]['parent']
    return False
def weight(names):
    w=np.zeros(N)
    for b in names:
        for i,x in W.get(b,[]): w[i]+=x
    return w
HB=[b for b in R if under(b,'neck01')]; hw=weight(HB); tw=sum(weight([b]) for b in W); hw/=np.maximum(tw,1e-9)
HF=[q for q in GR['body'] if np.mean([hw[a] for a,_ in q])>.12]
# острова развёртки
par=list(range(len(VT)))
def find(a):
    while par[a]!=a: par[a]=par[par[a]]; a=par[a]
    return a
for q in HF:
    for _,t in q[1:]: par[find(t)]=find(q[0][1])
isl=collections.Counter(find(q[0][1]) for q in HF); main=isl.most_common(1)[0][0]; face=[q for q in HF if find(q[0][1])==main]
# граница острова = рёбра с одной гранью; делим на петли
ed=collections.Counter(); 
for q in face:
    for k in range(4): a,b=q[k][0],q[(k+1)%4][0]; ed[(min(a,b),max(a,b))]+=1
bd=[e for e,c in ed.items() if c==1]; adj=collections.defaultdict(set); [ (adj[a].add(b),adj[b].add(a)) for a,b in bd]; seen=set(); loops=[]
for s in adj:
    if s in seen: continue
    st=[s]; L=[]; seen.add(s)
    while st:
        x=st.pop(); L.append(x)
        for y in adj[x]-seen: seen.add(y); st.append(y)
    loops.append(L)
nb=collections.defaultdict(set)
for a,b in ed: nb[a].add(b); nb[b].add(a)
def rings(L,n):
    r={v:0 for v in L}; fr=list(L)
    for k in range(1,n+1):
        nx=[]
        for v in fr:
            for u in nb[v]:
                if u not in r: r[u]=k; nx.append(u)
        fr=nx
    return r
if __name__=='__main__':
    V=shape('female',8); print('островов',isl.most_common(8)); [print('петля',len(L),'центр',V[L].mean(0).round(2),'размах',np.ptp(V[L],axis=0).round(2)) for L in loops]
