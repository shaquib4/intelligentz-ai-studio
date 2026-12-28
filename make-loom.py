"""Original parametric blue-ribbon study. Rebuild the static, transparent hero asset."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from math import sin, cos, pi
from pathlib import Path
root=Path(__file__).parent
W=1200; H=1060; N=440; M=48
def norm(x): return x/np.linalg.norm(x)
def curve(t):
    a=1.85+0.78*cos(3*t+0.1)
    return np.array([a*cos(2*t), a*sin(2*t), 1.08*sin(3*t+0.1)])
def rot(a,k):
    s=sin(a); c=cos(a)
    return [np.array([[1,0,0],[0,c,-s],[0,s,c]]),np.array([[c,0,s],[0,1,0],[-s,0,c]]),np.array([[c,-s,0],[s,c,0],[0,0,1]])][k]
R=rot(-0.32,2)@rot(-0.53,0)@rot(0.49,1)
T=np.arange(N)*2*pi/N
mesh=[]; normals=[]
for t in T:
    center=curve(t); forward=norm(curve(t+0.0001)-curve(t-0.0001))
    right=norm(np.cross(forward,[0,0,1]))
    up=norm(np.cross(right,forward))
    row=[]; ns=[]
    for j in range(M):
        a=2*pi*j/M
        # A broad ribbed face and rolled edge, rather than a round torus.
        x=np.sign(cos(a))*abs(cos(a))**0.70
        y=np.sign(sin(a))*abs(sin(a))**0.70
        row.append(R@(center + right*x*.165 + up*y*.42))
        n=norm(right*(np.sign(cos(a))*abs(cos(a))**1.30/.165) + up*(np.sign(sin(a))*abs(sin(a))**1.30/.42))
        ns.append(R@n)
    mesh.append(row); normals.append(ns)
g=np.array(mesh); normals=np.array(normals)
low=g.min(axis=(0,1)); hi=g.max(axis=(0,1)); center=(hi+low)/2
scale=min((W-45)/(hi[0]-low[0]),(H-54)/(hi[1]-low[1]))
def project(v):return [(v[0]-center[0])*scale+W/2,H/2-(v[1]-center[1])*scale]
light=norm(np.array([-.52,.70,.68])); rim=norm(np.array([.78,.35,.52])); h=norm(light+np.array([0,0,1]))
rev=norm(np.array([-.8,-.4,.7])); polys=[]
for i in range(N):
 for j in range(M):
    i2=(i+1)%N; j2=(j+1)%M
    idx=[(i,j),(i2,j),(i2,j2),(i,j2)]
    vs=np.array([g[k] for k in idx]); p=[project(v) for v in vs]; n=norm(np.mean([normals[k] for k in idx],axis=0))
    if n[2]<-.10:continue
    # Cobalt enamel, a cool reflection, horizontal milling grooves.
    dif=max(0,n@light); edge=max(0,n@rim); spec=max(0,n@h)
    chrome=max(0,n@rev)
    color=np.array([10.,21.,90.])+np.array([30,40,130])*dif+np.array([13,31,37])*edge+np.array([105,120,43])*spec**7+np.array([66,63,53])*chrome**6
    color+=np.array([48,52,56])*max(0,spec-.76)**.8
    ridge=1. if j%3!=0 else .67
    # Fine alternating milled strips run the entire length.
    color=color*ridge+(np.array([14,17,24]) if j%3==1 else 0)
    col=tuple(int(x) for x in np.clip(color,0,255))
    polys.append((vs[:,2].mean(),p,col))
im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im)
for _,p,c in sorted(polys,key=lambda v:v[0]):d.polygon(p,fill=(*c,255))
im=im.resize((900,795),Image.Resampling.LANCZOS)
im.save((root/'dist' if (root/'dist').is_dir() else root)/'relay.webp',quality=92,method=6)
im.thumbnail((420,370))
bg=Image.new("RGBA",im.size,"#e9edff");bg.alpha_composite(im);bg.convert("RGB").save(root/'relay-study.jpg')
