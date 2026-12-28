"""Check native presentation steps and local motion reversals in an encoded film."""
import sys,json
from pathlib import Path
import cv2 as cv
import numpy as np
from frames import timeline,irregular_steps

def inspect(path):
    ticks,base=timeline(path)
    uneven=irregular_steps(ticks)
    cap=cv.VideoCapture(str(path))
    old=prev=None
    energy=[]
    reversals=[]
    for i in range(len(ticks)):
        ok,im=cap.read()
        if not ok:raise ValueError('Decode failed at '+str(i))
        gray=cv.cvtColor(cv.resize(im,(640,360),interpolation=cv.INTER_AREA),cv.COLOR_BGR2GRAY)
        if prev is not None:
            diff=cv.absdiff(prev,gray)
            energy.append(cv.mean(cv.threshold(diff,5,255,cv.THRESH_TOZERO)[1])[0])
        if old is not None and min(energy[-2:])>.01:
            # Track the same corner from the middle frame both ways.
            corners=cv.goodFeaturesToTrack(prev,240,.012,6)
            if corners is not None:
                tracks=[]
                valid=np.ones(len(corners),bool)
                for img in (old,gray):
                    p,ok,err=cv.calcOpticalFlowPyrLK(prev,img,corners,None,winSize=(15,15),maxLevel=2)
                    valid&=(ok.ravel()>0)&(err.ravel()<9)
                    tracks.append((p-corners).reshape(-1,2))
                a,b=tracks
                strength=np.minimum(np.linalg.norm(a,axis=1),np.linalg.norm(b,axis=1))
                mask=valid&(strength>.65)&(np.linalg.norm(a-b,axis=1)<strength*.7)
                if mask.sum()>=4:
                    xy=corners[mask].reshape(-1,2)
                    reversals.append(dict(frame=i-1,points=int(mask.sum()),pixels=round(float(np.median(strength[mask])),2),
                                          box640=cv.boundingRect(xy)))
        old,prev=prev,gray
    cap.release()
    gaps=[]
    for j in range(1,len(energy)-1):
        if energy[j]<.004 and energy[j-1]>.03:
            end=j+1
            while end<len(energy) and energy[end]<.004:end+=1
            if end<len(energy) and energy[end]>.03:
                gaps.append([j,end])
    spikes=[]
    for j in range(2,len(energy)-2):
        around=max(energy[j-2:j]+energy[j+1:j+3])
        if energy[j]>max(.35,4*around):spikes.append([j+1,round(energy[j],2)])
    return dict(file=str(path),frames=len(ticks),timeBase=str(base),uneven=uneven,
                holds=gaps,spikes=spikes,reversals=reversals)
if __name__=='__main__':
    for file in sys.argv[1:]:print(json.dumps(inspect(Path(file))),flush=True)
