"""Build the original Warden asset. Run from repository root with Python 3."""
from math import sin,cos,tau,pi
from pathlib import Path
import json,random,struct,zlib
out=Path('src/game/realm')
bones=[]; verts=[]; faces=[]
def joint(name,parent,x,y,z):
    bones.append(dict(name=name,parent=parent,p=[x,y,z]))
    return len(bones)-1
root=joint('pelvis',-1,0,0,24)
chest=joint('spine',root,0,0,26)
head=joint('helm',chest,0,0,39)
cape=joint('mantle',chest,0,-6,36)
hem=joint('train',cape,0,-8,23)
def v(p,b,u,w,mat):
    j,k,a=b if isinstance(b,tuple) else (b,b,0)
    verts.append([*(round(c,3) for c in p),j,k,a,round(u,4),round(w,4),mat])
    return len(verts)-1
def quad(a,b,c,d):faces.extend([[a,b,c],[a,c,d]])
def shell(j,m,rows,n=10):
    # Horizontal pattern sections: height, half widths, center and optional influence.
    rings=[]
    for t,row in enumerate(rows):
        z,rx,ry,x,y,*extra=row
        ring=[]
        for i in range(n+1):
            a=tau*i/n-pi/2
            ring.append(v((x+rx*cos(a),y+ry*sin(a),z),extra[0] if extra else j,i/n,t/(len(rows)-1),m))
        if rings:
            lo=rings[-1]
            for i in range(n):quad(lo[i],lo[i+1],ring[i+1],ring[i])
        rings.append(ring)
    for i in range(1,n-1):
        faces.extend([[rings[0][0],rings[0][i+1],rings[0][i]],[ring[0],ring[i],ring[i+1]]])
def panel(j,m,pts):
    quad(*(v(p,j,u,w,m) for p,(u,w) in zip(pts,[(0,0),(1,0),(1,1),(0,1)])))
steel,gold,cloth,hide,black,light,mail,gem=range(8)
shell(root,mail,[(20,7,5,0,0),(25,6,4,0,0),(30,7,5,0,0,(root,chest,.75)),(37,8,4,0,0,chest)])
shell(chest,steel,[(25,6,4.7,0,0,(root,chest,.5)),(29,6.3,5,0,0),(34,9.1,6,0,.5),(37,8,5,0,0),(39,4,4,0,0)],12)
shell(root,hide,[(23,7.4,5.4,0,0),(26,7,5.2,0,0)])
shell(root,gold,[(23.4,2,.8,0,5.3),(26,2,.8,0,5.3)],6)
shell(chest,gold,[(35,1,1,0,6),(36.7,2.4,1,0,5.5),(38,1,1,0,4)],6)
shell(chest,gem,[(34,.2,.4,0,6.7),(36,1.2,.6,0,6.6),(37,.4,.3,0,6.2)],6)
# Fluted great helm, dark visor, nasal ridge and swept crest
shell(head,black,[(38,3,3,0,0),(42,4.8,4.6,0,.4),(46,4.5,4.8,0,0)])
shell(head,steel,[(38,2.8,3,0,1),(40,4.6,5,0,1),(43,5,5.4,0,.6)],12)
shell(head,steel,[(44.5,5.3,5.8,0,.3),(47,5,5,0,0),(49,3.4,3.6,0,-.5),(50,1,1,0,-1)],12)
shell(head,gold,[(44.4,5.45,5.95,0,.3),(45.3,5.4,5.8,0,.3)],12)
shell(head,gold,[(40,.2,.3,0,6),(45,.95,.7,0,6),(50,.45,.7,0,0)],5)
shell(head,cloth,[(48,.9,3,0,-1),(51,1.2,4.6,0,-2),(54,.9,4.3,0,-5),(55,.3,1,0,-10)],8)
for d in [-1,1]:
    # Ventilation slits in the visor and articulated temple plates.
    for i in range(3):
        x=1.2+.92*i
        y=6.4-.29*i
        panel(head,black,[(d*x,y,40.6),(d*(x+.36),y,40.75),(d*(x+.36),y+.15,42.5),(d*x,y+.15,42.4)])
    shell(head,gold,[(42,.6,.6,d*5,.4),(44,1.25,1.3,d*5,.4),(46,.6,.6,d*5,.4)],6)
    shell(head,steel,[(44,1.1,1.3,d*5,-.7),(48,1.25,2,d*5.7,-1.5),(51,.15,.3,d*6.2,-4)],6)
    panel(head,gem,[(d*.8,5.4,43.2),(d*3.6,4.5,43.7),(d*3.6,4.5,44.3),(d*.8,5.5,43.9)])
    panel(chest,gold,[(0,6.3,30),(d*7,4,35),(d*7,4,36.6),(0,6.6,32)])
    panel(root,cloth,[(d*.3,7,10),(d*4,6,13),(d*3,5.6,23),(0,5.8,23)])
    side='L' if d<0 else 'R'
    thigh=joint('thigh.'+side,root,d*3.6,0,24)
    shin=joint('shin.'+side,thigh,d*4,.8,13)
    foot=joint('boot.'+side,shin,d*4,0,4)
    x=4*d
    shell(thigh,mail,[(11,2.4,2.7,x,0,(thigh,shin,.55)),(18,3,3.3,x,0),(24,3.4,3.8,x,0)],8)
    for i in range(3):
        z=16+i*2.3
        shell(thigh,steel,[(z,4,4.5,x+d*.5,0),(z+3,3.6,4,x,0)],8)
    shell(shin,steel,[(3,2.4,2.5,x,0),(9,2.7,3.2,x,.2),(13,2.5,3,x,1)],8)
    shell(shin,light,[(10,1,1,x,3),(13,3.1,2,x,3),(15,2,1,x,3)],7)
    shell(foot,hide,[(.2,2.7,5,x,2),(2,2.8,5,x,2),(5,2.4,2.8,x,0)],8)
    shell(foot,steel,[(.8,2.9,3,x,4.3),(2.8,2.4,2.5,x,4.1)],8)
    arm=joint('arm.'+side,chest,d*9,0,36)
    elbow=joint('elbow.'+side,arm,d*11,0,28)
    hand=joint('hand.'+side,elbow,d*12,4,21)
    x=11*d
    shell(arm,mail,[(26,2.1,2.5,x,0,(arm,elbow,.55)),(30,2.6,2.9,x,0),(36,3,3,d*9,0)],8)
    shell(arm,steel,[(31,4.6,5,x,0),(36,5,5.6,d*10,0),(39,3,4,d*9,0),(40,1,2,d*9,0)])
    for offset in (-2,0,2):
        panel(arm,gold,[(x+offset,5.35,32),(x+offset+.36,5.35,32),(x+offset+.4-d,5.93,35),(x+offset-d,5.93,35)])
    shell(arm,gold,[(31,4.8,5.2,x,0),(32,5,5.4,x,0)])
    shell(arm,light,[(35,5.2,5.8,d*10,0),(36,5.3,5.8,d*10,0),(39,3.3,4,d*9,0)])
    shell(elbow,steel,[(21,2,2,d*12,4),(25,2.7,3,x,1),(28,2.8,3,x,0)],8)
    shell(hand,hide,[(18,1.9,2,d*12,4),(21,2.3,2.6,d*12,4),(23,2,2,d*12,4)],8)
    if d>0:
        shell(hand,hide,[(16,1,1,12,4),(25,1,1,12,4)],6)
        shell(hand,gold,[(24,5,.9,12,4),(25.5,5,.9,12,4)],6)
        shell(hand,light,[(25,2,.7,12,4),(29,2.5,.9,12,4),(49,1.3,.5,12,4),(54,.04,.04,12,4)],4)
    else:
        for m,y,r in [(gold,6,1),(steel,6.6,.88),(cloth,7,.64),(gold,7.4,.34)]:
            shell(hand,m,[(21-12*r,.2,.4,-12,y),(21-4*r,7*r,1,-12,y),(21+8*r,8*r,1,-12,y),(21+10*r,5*r,.5,-12,y)],8)
# Weighted pleated mantle with embroidered edges
last=None
for j,(z,w,y,b) in enumerate([(5,12,-12,hem),(7,12,-12,hem),(17,11,-10,(cape,hem,.76)),(25,10,-8,(cape,hem,.21)),(34,10,-7,cape),(38,7,-4,chest)]):
    row=[v((i*w/6,y+cos(i*2)*1.1,z+abs(i)*.3),b,(i+6)/12,j/5,cloth) for i in range(-6,7)]
    if last:
        for i in range(12):quad(last[i],last[i+1],row[i+1],row[i])
    last=row
palette=['3e4d60','c39b56','692233','503529','131922','8699a9','37404b','65edfb']
rng=random.Random(47)
raw=bytearray()
for y in range(256):
    raw.append(0)
    for x in range(512):
        m=y//128*4+x//128
        u=x%128; w=y%128
        rgb=bytes.fromhex(palette[m])
        k=1+rng.uniform(-.085,.085)
        if m in (0,1,5):k+=.16*sin(u*.21)+.13*cos(w*.047)+.05*sin(w*3)
        if m in (0,5):
            if w in (7,8,119,120):k*=.48
            if w in (9,118):k*=1.5
            if abs(w-70-9*sin(u*.19))<1.2:k*=.62
            if (u%16-8)**2+(w-14)**2<5:rgb=bytes.fromhex(palette[1])
        if m==6:k+=.35*cos(u*.73+pi*(w//5))*sin(w*.62)
        if m==2:
            k+=.06*cos(u*2)+.07*sin(w*3)
            if min(u,127-u,w,127-w) in (5,6,9) or abs(abs(u-64)+abs(w-69)*.68-20)<2:rgb=bytes.fromhex(palette[1])
        raw.extend(max(0,min(255,int(c*k))) for c in rgb)
def chunk(tag,data):
    return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',512,256,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b'')
(out/'warden.png').write_bytes(png)
(out/'warden.json').write_text(json.dumps(dict(bones=bones,verts=verts,faces=faces,palette=palette),separators=(',',':')))
print(len(bones),len(verts),len(faces))
