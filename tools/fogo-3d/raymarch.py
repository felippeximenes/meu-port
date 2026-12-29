import numpy as np, cv2
# Render do volume simulado no Blender: percorre a profundidade de frente para trás
# somando emissão e absorção. A densidade restante é a "idade" da chama, então a cor
# vai do amarelo (base, quente) ao laranja e ao vermelho (borda, quase apagada).
RAMP = [(0.00,(0.62,0.06,0.05)),(0.16,(0.86,0.17,0.07)),(0.36,(1.00,0.39,0.15)),
        (0.58,(1.00,0.60,0.24)),(0.80,(1.00,0.80,0.42)),(1.00,(1.00,0.93,0.68))]
XS=[p for p,_ in RAMP]
def ramp(t):
    return np.stack([np.interp(t,XS,[c[i] for _,c in RAMP]) for i in range(3)],-1).astype(np.float32)
LUT=ramp(np.linspace(0,1,1024))
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def render(d, W, thr=0.08, soft=0.25, k=2.0, hot=1.12, pot=0.52):
    """d: (z,y,x) 0..1. Devolve RGBA pré-multiplicado (H,W,4), z para cima."""
    nz,ny,nx=d.shape; H=round(W*nz/nx)
    rgb=np.zeros((H,W,3),np.float32); T=np.ones((H,W),np.float32)
    for y in range(ny):                       # câmera em -y
        s=d[:,y,:]
        if s.max()<thr*0.5: continue
        s=cv2.resize(s[::-1],(W,H),interpolation=cv2.INTER_CUBIC)
        s=np.clip(cv2.GaussianBlur(s,(0,0),W/nx*1.0),0,1)
        a=1-np.exp(-k*smooth(thr,thr+soft,s)*(0.35+s))
        c=LUT[(np.clip((s-thr)/(1-thr)*hot,0,1)**pot*1023).astype(np.int32)]
        rgb+=(T*a)[...,None]*c; T*=1-a
    return np.dstack([rgb,1-T])
def sobre(o,bg):
    return o[...,:3]+bg*(1-o[...,3:])
