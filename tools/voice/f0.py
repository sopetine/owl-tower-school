# Высота голоса по времени: нужна, чтобы все фразы звучали одним тоном
import numpy as np
def f0(a,sr=24000,hop=.01,win=.04):
    n=int(win*sr); h=int(hop*sr); T=[];F=[]
    for i in range(0,len(a)-n,h):
        x=a[i:i+n]; x=x-x.mean(); e=np.sqrt((x**2).mean())
        if e<.02: continue
        c=np.correlate(x,x,'full')[n-1:]; lo,hi=int(sr/520),int(sr/110); k=lo+np.argmax(c[lo:hi])
        if c[k]>.5*c[0]: T.append(i/sr); F.append(sr/k)
    return np.array(T),np.array(F)
