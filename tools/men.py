# 男生身材怎麼來的：照 GNM 的用法隨機抽很多人，量尺寸，篩出胸口平、肩寬臀窄的，再取平均。
# 用法：python tools/men.py gnm_body.npz（到 huggingface.co/google/gnm-v4 下載，Apache 2.0）
import sys, numpy as np
z=np.load(sys.argv[1],allow_pickle=False); V=z["template_vertex_positions"]; F=z["triangles"]
def nrm(v):
    n=np.zeros_like(v); f=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
B=z["vertex_identity_basis"][61:79]; gn=z["vertex_group_names"].tolist(); skin=z["vertex_groups"][gn.index("skin")]>.5
W=z["skinning_weights"]; jn=z["joint_names"].tolist(); arm=sum(W[i] for i,n in enumerate(jn) if any(k in n for k in("_arm","elbow","hand")))
N=nrm(V); ok=skin&(arm<.35)
def pt(x,y,side="f"):
    m=ok&((N[:,2]>.3) if side=="f" else (N[:,2]<-.3)); i=np.where(m)[0]; return i[np.argmin((V[i,0]-x)**2+(V[i,1]-y)**2)]
ys=np.arange(1.02,1.42,.03)
# 胸部最高點：正面離開中線的地方，每個高度的前緣
fr={(x,round(y,2)):pt(x,y) for x in(0,.05,.085,.12) for y in ys}
def wid(y,a=.35):
    i=np.where(skin&(arm<a)&(abs(V[:,1]-y)<.008))[0]; return i[np.argmax(V[i,0])]
keys=list(fr); I=np.array([fr[k] for k in keys]+[wid(1.07),wid(.93),wid(1.24)]+[pt(0,1.1,"b"),pt(0,1.25,"b")]+[np.where(skin&(abs(V[:,1]-1.40)<.02))[0][np.argmax(V[skin&(abs(V[:,1]-1.40)<.02)][:,0])]])
print("腰",V[I[-6]].round(3),"臀",V[I[-5]].round(3),"胸寬",V[I[-4]].round(3),"肩",V[I[-1]].round(3))
rng=np.random.default_rng(7); Z=rng.standard_normal((60000,18)); P=V[I][None]+np.einsum("nk,kvc->nvc",Z,B[:,I]); 
def z_(x,y): return P[:,keys.index((x,round(y,2))),2]
Y=[round(y,2) for y in ys]
lump=np.stack([z_(.085,y)-.5*(z_(.085,round(y+.12,2))+z_(.085,round(y-.12,2))) for y in Y if round(y+.12,2) in Y and round(y-.12,2) in Y]).max(0)
side=np.stack([np.maximum(z_(.085,y),z_(.12,y))-z_(0,y) for y in Y if 1.17<=y<=1.3]).max(0)
waist,hip,chw,sh=P[:,-6,0],P[:,-5,0],P[:,-4,0],P[:,-1,0]; dep=z_(0,1.11)-P[:,-3,2]
q=lambda a:np.percentile(a*100,[2,25,50,75,98]).round(1)
for n,a in dict(胸部隆起=lump,兩側比中間凸=side,腰=waist,臀=hip,胸寬=chw,肩=sh,腰厚=dep).items(): print(n,q(a))
print("相關 隆起/肩臀比",np.corrcoef(lump,sh/hip)[0,1].round(2),"隆起/腰臀比",np.corrcoef(lump,waist/hip)[0,1].round(2))
def sd(a): return (a-a.mean())/a.std()
score=-sd(lump)-sd(side)+sd(waist/hip)+sd(sh/hip); keep=score>np.percentile(score,97); print("留下",keep.sum())
M=Z[keep]; fat=(waist+dep)[keep]; o=np.argsort(fat); n=len(o); G={"slim":o[int(n*.02):int(n*.2)],"mid":o[int(n*.4):int(n*.6)],"big":o[int(n*.85):int(n*.98)]}
m={k:M[i].mean(0) for k,i in G.items()}
for k,v in dict(MANB=(m["slim"]+m["mid"])/2,MANT=m["slim"],MANF=m["big"]).items(): print(k,v.round(2).tolist())
