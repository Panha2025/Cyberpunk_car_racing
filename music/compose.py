"""Render the three original NEON instrumentals. Run from this directory with NumPy, SciPy and ffmpeg."""
import numpy as np
from scipy.signal import butter,sosfilt
from functools import lru_cache
import subprocess
rate=32000
pi=np.pi
def filt(x,hz,kind='lowpass'):
 return sosfilt(butter(2,hz,fs=rate,btype=kind,output='sos'),x)
# Each harmony contains the bass note and upper voicing. Lead notes use sixteenth-note positions.
songs=[
(118,[(33,52,55,60,64),(29,48,52,57,60),(36,48,55,59,64),(31,50,55,59,62)],
[(0,76,3),(3,79,2),(6,81,5),(12,76,3),(16,72,5),(22,74,2),(24,76,5),(32,79,3),(36,76,3),(39,74,2),(42,72,5),(48,71,3),(51,74,3),(56,67,5),(62,71,2)]),
(142,[(30,49,54,57,61),(30,49,52,57,61),(26,45,50,54,61),(28,47,52,56,59)],
[(0,73,2),(3,73,2),(6,78,3),(10,76,2),(12,73,2),(16,69,3),(20,73,2),(23,76,3),(28,71,3),(32,69,4),(38,66,2),(40,69,3),(44,73,3),(48,71,5),(54,68,3),(58,71,2),(60,76,3)]),
(94,[(31,50,53,58,65),(27,46,50,55,62),(34,50,53,57,62),(29,48,53,57,60)],
[(2,70,4),(7,74,4),(12,77,3),(16,79,6),(24,77,3),(27,74,3),(34,72,4),(39,70,3),(44,69,4),(50,65,5),(56,69,3),(60,72,3)])]
for song,(bpm,chords,melody) in enumerate(songs):
 rng=np.random.default_rng(234+song)
 beat=60/bpm
 size=int(rate*64*4*beat)
 drums=np.zeros((size,2),np.float32);music=np.zeros_like(drums);fx=np.zeros_like(drums)
 def put(buf,t,x,vol=1,pan=0):
  i=round(t*beat*rate)
  if i>=size:return
  y=x[:size-i]*vol
  buf[i:i+len(y),0]+=y*np.sqrt(1-pan)
  buf[i:i+len(y),1]+=y*np.sqrt(1+pan)
 def time(sec):return np.arange(round(sec*rate))/rate
 t=time(.49)
 kick=np.sin(2*pi*(50*t+3.1*(1-np.exp(-48*t))))*np.exp(-10*t)+.17*rng.normal(size=len(t))*np.exp(-540*t)
 t=time(.38)
 clap=sum(np.exp(-np.maximum(0,t-j)*32)*(t>=j) for j in [0,.011,.023])
 snare=filt(rng.normal(size=len(t)),1350,'highpass')*.19*clap+.48*np.sin(2*pi*188*t)*np.exp(-24*t)
 t=time(.28);metal=filt(rng.normal(size=len(t)),7400,'highpass')
 hat=metal*np.exp(-48*t);openhat=metal*np.exp(-13*t)
 @lru_cache(None)
 def note(kind,key,dur):
  f=440*2**((key-69)/12)
  attack,tail=[(.006,.05),(.09,.54),(.003,.19),(.015,.24)][kind]
  t=time(dur*beat+tail)
  env=np.minimum(1,t/attack)*np.maximum(0,1-np.maximum(0,t-dur*beat)/tail)**2
  p=2*pi*f*t
  if kind==0:
   x=np.sin(p)+.61*np.sin(2*p)+.31*np.sin(3*p)+.13*np.sin(5*p)
   x=np.tanh(x*1.45)*np.exp(-2*t)
  elif kind==1:
   x=sum(np.sin(p*k*detune+.2*k)/k**1.4 for k in range(1,8) for detune in [.997,1.003])*.5
  elif kind==2:
   x=np.sin(p+1.9*np.exp(-19*t)*np.sin(2*p))*np.exp(-8*t)
  else:
   phase=p+.18*np.sin(t*33)*np.minimum(t*4,1)
   x=sum(np.sin(phase*detune*k)/k**1.45 for k in range(1,6) for detune in [.996,1.004])*.54
   if song==2:x=np.sin(phase+1.1*np.sin(phase*2)*np.exp(-7*t))
   x*=.64+.36*np.exp(-6*t)
  return x*env
 for bar in range(64):
  b=bar*4;section=bar//8
  chord=chords[bar%4];root=chord[0]
  drop=section in [2,3,5,6];breakdown=section==4
  for i,k in enumerate(chord[1:]):
   put(music,b,note(1,k,3.86),.064,[-.65,.45,-.32,.75][i])
  if not breakdown or bar%8>=4:
   pattern=[[0,1,2,3],[0,.75,2,2.75],[0,1.5,2.75]][song]
   for u in pattern:put(drums,b+u,kick,.78)
   for u in [1,3]:
    put(drums,b+u,snare,.51)
    put(fx,b+u,snare,.084)
   for j in range(8):
    put(drums,b+j*.5+(song==2 and j%2)*.053,openhat if j%2 and drop else hat,.099 if j%2 else .053,.25*(-1)**j)
   if bar%8==7:
    for j in range(4):put(drums,b+3+j/4,snare,.13+j*.05)
   for j in range(8):
    if song==2 and j in [1,4,7]:continue
    key=root+([0,12,0,7,0,12,0,12] if song==1 else [0,0,12,0,0,7,0,12])[j]
    put(music,b+j*.5,note(0,key,.34 if song==1 else .42),.28)
  if section not in [4,7] or bar%8<4:
   for j in range(16):
    if not drop and j%2==0:continue
    idx=[[1,3,2,4,3,2,4,2],[1,2,1,3,1,4,3,2],[3,4,1,2,4,2,1,2]][song][j%8]
    put(fx,b+j*.25,note(2,chord[idx]+12,.105),.087 if song!=2 else .063,.51*np.sin(j*1.7))
  if drop or section==1 or (section==0 and bar<4):
   for pos,k,dur in melody:
    if pos//16!=bar%4:continue
    if bar%8>=4 and pos>=48:k+=12 if pos>=56 else 0
    put(fx,b+(pos%16)*.25,note(3,k,dur*.235),.164 if drop else .117)
    if section==6:put(fx,b+(pos%16)*.25,note(3,k-12,dur*.22),.091)
  if bar%8==7 and bar!=63:
   t=time(beat*4)
   put(fx,b,filt(rng.normal(size=len(t)),3400,'highpass')*(t/t[-1])**3,.068)
 for delay,gain in [(.75,.31),(1.5,.14),(2.25,.068),(.097,.12),(.163,.09)]:
  offset=int(beat*delay*rate)
  music[offset:]+=fx[:-offset,::-1]*gain
 music+=fx
 phase=(np.arange(size)/(rate*beat))%1
 music*=(1-.55*np.exp(-phase*8))[:,None]
 mix=np.tanh((music+drums)*1.65)*.63
 mix[-rate*2:]*=np.linspace(1,0,rate*2)[:,None]
 print(song,bpm,len(mix)/rate,np.mean(mix**2)**.5,flush=True)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-b:a','112k',str(song)+'.mp3'],input=mix.astype('<f4').tobytes(),check=True)
