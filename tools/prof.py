import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from names import fs
import numpy as np
from PIL import Image
from scipy import ndimage as nd
# (front, side, back) sheets for each build: men lean->stocky, then women lean->sturdy
SETS=[(30,11,26),(28,10,25),(18,9,23),(17,8,22),(3,5,19),(2,6,20),(1,12,27),(14,7,21)]
def img(i): return np.asarray(Image.open(fs[i]).convert('RGB')).astype(np.float32)
def edges(a,x0,x1,th=11):
    """outermost silhouette edges per row inside [x0,x1], robust to the grey shorts"""
    bg=np.median(np.concatenate([a[:,4:20],a[:,-20:-4]],1),1); bg=nd.gaussian_filter1d(bg,25,axis=0)[:,None]
    d=nd.gaussian_filter(np.abs(a-bg).max(2),.8); q=d>th; q=nd.binary_opening(q,np.ones((2,3)))
    L=np.full(len(a),np.nan);R=L.copy()
    for y in range(180,1015):
        w=np.where(q[y,x0:x1])[0]
        if len(w): L[y]=x0+w[0];R[y]=x0+w[-1]+1
    return nd.median_filter(L,9),nd.median_filter(R,9)
if __name__=='__main__':
    for s in SETS:
        f,sd,b=[img(i) for i in s]
        L,R=edges(f,250,614); A,Bk=edges(sd,380,560)
        print(s)
        for n,v in(('L',L),('R',R),('A',A),('B',Bk)): print(' ',n,[int(v[y]) if v[y]==v[y] else -1 for y in (190,200,212,224,234,244,254,264,274,284,294,304,314,324,410,440,470,500,540,575,600,640,680,720,745,770,800,840,880,920,950,970,985,1000)])
