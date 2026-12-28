import numpy as np, wave
SR=48000;N=21*SR;t=np.arange(N)/SR;rng=np.random.default_rng(3)
mus=np.zeros((N,2));fx=np.zeros((N,2))
def add(buf,at,x,pan=0.,g=1.):
    i=int(at*SR);x=x[:N-i];buf[i:i+len(x),0]+=x*g*(1-max(pan,0));buf[i:i+len(x),1]+=x*g*(1+min(pan,0))
def tt(d): return np.arange(int(d*SR))/SR
def env(d,a,r): x=tt(d);return np.minimum(1,x/a)*np.minimum(1,(d-x)/r)
f=lambda m:440*2**((m-69)/12)
def lp(x,fc):
    X=np.fft.rfft(x);fr=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(fr/fc)**4),len(x))
def bp(x,lo,hi): return lp(x,hi)-lp(x,lo)
# music: soft pad + bell arpeggio
chords=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,69]]
for k,ch in enumerate(chords+[chords[0]]):
    at=k*4.2;d=min(5.0,21-at)
    if d<=0: break
    x=tt(d);e=env(d,1.2,1.3)
    for n,m in enumerate(ch):
        v=sum(np.sin(2*np.pi*f(m)*dt*x) for dt in (1,1.003,.997))/3+.15*np.sin(4*np.pi*f(m)*x)
        add(mus,at,v*e,(n-1.5)*.2,.055)
    for j in range(8):
        a=at+j*.525
        if a>20.3: break
        y=tt(1.4);m=ch[[0,2,3,1,2,3,1,2][j]]+12
        add(mus,a,np.sin(2*np.pi*f(m)*y)*np.exp(-y*4)*np.minimum(1,y/.008),(-1)**j*.35,.05)
def noise(d): return rng.standard_normal(int(d*SR))
def click(at,pan):
    y=tt(.09);add(fx,at,(np.sin(2*np.pi*1900*y)+.6*noise(.09))*np.exp(-y*90),pan,.22)
# title chime, lid whoosh and thud
for i,m in enumerate([72,76,79]):
    y=tt(1.2);add(fx,.35+i*.11,np.sin(2*np.pi*f(m)*y)*np.exp(-y*4),0,.09)
add(fx,3.9,bp(noise(2.2),300,2500)*np.sin(np.pi*tt(2.2)/2.2)**2,-.2,.45)
y=tt(.5);add(fx,5.7,np.sin(2*np.pi*70*y)*np.exp(-y*12),0,.3)
# turning motor
for a,b in [(7.6,9.1),(9.6,11.5),(12,12.8)]:
    d=b-a;x=tt(d);sp=np.sin(np.pi*x/d)**.35;ph=2*np.pi*np.cumsum(70+55*sp)/SR
    m=sum(np.sin(ph*h)/h for h in range(1,9))+.5*bp(noise(d),900,2200)*(.6+.4*np.sin(ph/4))
    add(fx,a,lp(m,1800)*env(d,.08,.12),.3,.11);click(a,.3);click(b,.3)
# fan and air
air=bp(noise(21),120,1100);lvl=np.interp(t,[0,4.5,6.5,12.8,14.2,17,18.5,21],[0,0,.07,.09,.3,.3,.1,0])
air=air*lvl*(1+.18*np.sin(2*np.pi*23*t))+.012*np.sin(2*np.pi*161*t)*np.clip(lvl/.3,0,1)
add(fx,0,air,-.25,1)
for a in (17.7,17.95):
    y=tt(.13);add(fx,a,np.sin(2*np.pi*1760*y)*env(.13,.005,.03),0,.1)
out=mus+fx;out*=np.interp(t,[0,.3,19.8,21],[0,1,1,0])[:,None];out*=.84/np.abs(out).max()
w=wave.open('audio.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes());w.close()
