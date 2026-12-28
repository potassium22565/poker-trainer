import sys, json
import numpy as np
E=np.zeros((169,169));C=np.zeros((169,169))
for l in open(sys.argv[1]):
    i,j,e,c=l.split(); i,j=int(i),int(j)
    E[i,j]=float(e);E[j,i]=1-float(e);C[i,j]=C[j,i]=int(c)
np.fill_diagonal(E,.5)
w=C.sum(1); P=C/w[:,None]
def solve(S,iters=3000):
    push=np.ones(169)*.5;call=np.ones(169)*.5
    for t in range(1,iters+1):
        # SB best response: fold=-0.5
        ev=(P*((1-call)[None,:]*1.0 + call[None,:]*(E*2*S-S))).sum(1)
        br=(ev>-0.5).astype(float); push+=(br-push)/(t+1)
        num=(P*push[None,:]*(E*2*S-S)).sum(1); den=(P*push[None,:]).sum(1)
        bc=(num/den>-1).astype(float); call+=(bc-call)/(t+1)
    ev=(P*((1-call)+call*(E*2*S-S))).sum(1)
    br_sb=(w*np.maximum(ev,-.5)).sum()/w.sum(); cur=(w*(push*ev+(1-push)*-.5)).sum()/w.sum()
    return push,call,br_sb-cur
stacks=[2,3,4,5,6,7,8,9,10,11,12,13,14,15]
out={'push':{},'call':{}}
for S in stacks:
    p,c,gap=solve(S); print(S,'gap bb',round(gap,5),'push%',round((w*p).sum()/w.sum()*100,1),'call%',round((w*c).sum()/w.sum()*100,1))
    out['push'][S]=''.join(str(int(round(x*9))) for x in p); out['call'][S]=''.join(str(int(round(x*9))) for x in c)
# preflop ranking: equity vs random plus playability
vr=(P*E).sum(1)
def score(h):
    r,c=divmod(h,13)
    if r==c: return vr[h]+.02
    su=r>c; hi,lo=max(r,c),min(r,c); gap=hi-lo-1
    return vr[h]+(.035 if su else 0)+max(0,.025-.008*gap)
order=sorted(range(169),key=score,reverse=True)
combos=[6 if h//13==h%13 else 4 if h//13>h%13 else 12 for h in range(169)]
pct=[0]*169;acc=0
for h in order: pct[h]=round((acc+combos[h]/2)/1326,4); acc+=combos[h]
out['pct']=pct
json.dump(out,open(sys.argv[2],'w'),separators=(',',':'))
