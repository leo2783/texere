"""Presentation-order measurements. Raw observations stay in project files."""
import argparse, json, shutil, subprocess as sp, tempfile, sys
from fractions import Fraction
from pathlib import Path
import cv2 as cv
import numpy as np

cv.setNumThreads(1)

def timeline(file):
    data=json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=width,height,time_base,nb_frames:frame=best_effort_timestamp',
        '-of','json',str(file)]))
    stream=data['streams'][0]
    ticks=[int(f['best_effort_timestamp']) for f in data['frames']]
    if not ticks or int(stream.get('nb_frames',len(ticks)))!=len(ticks):
        raise ValueError('Frame count mismatch or no video')
    return ticks, Fraction(stream['time_base'])

def irregular_steps(ticks):
    """Flag suspect presentation intervals, indexed by their ending frame."""
    steps=np.diff(ticks)
    if not len(steps):return []
    typical=np.median(steps)
    # A one-tick rounding allowance must not hide a doubled display time.
    tolerance=min(1,typical*.5)
    return (np.flatnonzero((steps<=0)|(abs(steps-typical)>tolerance))+1).tolist()

def motion(prev,gray):
    keys=cv.goodFeaturesToTrack(prev,80,.015,5)
    if keys is None or len(keys)<4:return None
    dest,status,err=cv.calcOpticalFlowPyrLK(prev,gray,keys,None,winSize=(13,13),maxLevel=2)
    ok=(status.ravel()==1)&(err.ravel()<18)
    if ok.sum()<4:return None
    mat,mask=cv.estimateAffinePartial2D(keys[ok],dest[ok],ransacReprojThreshold=1.5)
    if mat is None:return None
    a,b,x=mat[0]
    return dict(dx=round(x,2),dy=round(mat[1,2],2),scale=round(np.hypot(a,b),4),
                degrees=round(np.degrees(np.arctan2(-b,a)),2),support=round(float(mask.mean()),3))

def sheet(file,start,end,step,path):
    if start<0 or end<start or (end-start)/step>=64:raise ValueError('Select 1–64 cells')
    command=['ffmpeg','-v','error','-xerror','-i',str(file),'-map','0:v:0','-vf',
        f"select=between(n\\,{start}\\,{end}),scale=384:216:force_original_aspect_ratio=decrease,pad=384:216:(ow-iw)/2:(oh-ih)/2",
        '-fps_mode','passthrough','-frames:v',str(end-start+1),'-pix_fmt','bgr24','-f','rawvideo','-']
    frames=np.frombuffer(sp.check_output(command),np.uint8).reshape(-1,216,384,3)
    if len(frames)!=end-start+1:raise ValueError('Range beyond last frame')
    cells=[]
    for i,img in enumerate(frames):
        if i and step==.5:cells.append((f'{start+i-.5} blend',cv.addWeighted(frames[i-1],.5,img,.5,0)))
        cells.append((str(start+i),img))
    cols=min(4,len(cells))
    grid=np.zeros((((len(cells)+cols-1)//cols)*242,cols*384,3),np.uint8)
    for n,(label,img) in enumerate(cells):
        x,y=n%cols*384,n//cols*242
        grid[y:y+216,x:x+384]=img
        cv.putText(grid,label,(x+6,y+235),cv.FONT_HERSHEY_SIMPLEX,.55,(90,190,255) if 'blend' in label else (255,255,255),1,cv.LINE_AA)
    with path.open('xb') as out:out.write(cv.imencode('.png',grid)[1].tobytes())
    return dict(cells=len(cells),sheet=str(path))

def scan(file,args):
    ticks,base=timeline(file)
    if args.expect is not None and args.expect!=len(ticks):
        raise ValueError(f'Expected {args.expect} original frames, decoded {len(ticks)}')
    timing=set(irregular_steps(ticks))
    x,y,w,h=map(float,args.roi.split(','))
    if min(x,y)<0 or min(w,h)<=0 or x+w>1 or y+h>1:raise ValueError('Invalid normalized ROI')
    roi=f'crop=iw*{w}:ih*{h}:iw*{x}:ih*{y},' if (x,y,w,h)!=(0,0,1,1) else ''
    W,H=224,128
    cmd=['ffmpeg','-v','error','-xerror','-i',str(file),'-map','0:v:0','-vf',roi+f'scale={W}:{H}:flags=area',
         '-fps_mode','passthrough','-pix_fmt','bgr24','-f','rawvideo','-']
    out=args.out or file.with_suffix('.frames.jsonl')
    if out.resolve()==file.resolve() or out.exists():raise ValueError('Choose an unused --out path')
    counts={}
    prev=older=last_mask=last_center=velocity=None
    target=np.array(list(bytes.fromhex(args.color))[::-1],dtype=int) if args.color else None
    quiet=None
    recent=[]
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        temp=Path(tmp)/'rows'
        with temp.open('w',encoding='utf8') as log, sp.Popen(cmd,stdout=sp.PIPE) as proc:
            try:
                for i,tick in enumerate(ticks):
                    t=float((tick-ticks[0])*base)
                    raw=proc.stdout.read(W*H*3)
                    if len(raw)!=W*H*3:raise ValueError(f'Missing decoded frame {i}')
                    frame=np.frombuffer(raw,np.uint8).reshape(H,W,3)
                    gray=cv.cvtColor(frame,cv.COLOR_BGR2GRAY)
                    events=[]
                    row=dict(frame=i,pts=tick,timeBase=str(base),seconds=t,events=events,
                             rgb=[round(v,1) for v in cv.mean(frame)[:3][::-1]],contrast=round(float(gray.std()),2))
                    if i:
                        dt=tick-ticks[i-1]
                        if i in timing:events.append('timing')
                        diff=cv.absdiff(frame,prev)
                        mask=cv.inRange(diff,(0,0,0),(19,19,19))
                        mask=cv.bitwise_not(mask)
                        cells=cv.resize(mask,(8,8),interpolation=cv.INTER_AREA)
                        coverage=cv.mean(mask)[0]/255
                        row.update(delta=round(sum(cv.mean(diff)[:3])/3,3),area=round(coverage,5),
                                   hotCells=np.flatnonzero(cells>40).tolist())
                        if coverage>.65:events.append('large-change')
                        if older is not None:
                            back=cv.inRange(cv.absdiff(frame,older),(0,0,0),(12,12,12))
                            overlap=cv.bitwise_and(cv.bitwise_and(mask,last_mask),back)
                            restored=cv.resize(overlap,(8,8),interpolation=cv.INTER_AREA)
                            stable=cv.resize(back,(8,8),interpolation=cv.INTER_AREA)
                            flash=np.flatnonzero((restored>50)&(stable>240)) if cv.mean(back)[0]>245 else []
                            if len(flash):
                                events.append('return')
                                row.update(checkFrame=i-1,returnCells=flash.tolist())
                        if coverage<.0005:
                            if quiet is None:quiet=i-1
                            if i-quiet==3:events.append('hold')
                        elif quiet is not None:
                            if i-quiet>3:
                                events.append('resume')
                                row['holdFrom']=quiet
                            quiet=None
                        if args.step==.5:
                            log.write(json.dumps(dict(frame=i-.5,kind='blend',between=[i-1,i],
                                seconds=t-float(base*dt)/2))+'\n')
                        recent=(recent+[coverage])[-6:]
                        if len(recent)==6 and max(recent[::2])<.0005 and min(recent[1::2])>.015:
                            events.append('stepping')
                        if args.track and coverage>.0005:
                            row['affine']=motion(last_gray,gray)
                            n,_,stats,_=cv.connectedComponentsWithStats(mask)
                            row['regions']=n-1
                            if n>1:
                                largest=stats[1:][np.argmax(stats[1:,4])]
                                row['largestChange']=largest[:4].tolist()
                                if n>50 and largest[4]<coverage*W*H*.15:events.append('scattered')
                                if largest[3]>=H*.9 and largest[2]<W*.35:events.append('vertical-band')
                                if largest[2]>=W*.9 and largest[3]<H*.35:events.append('horizontal-band')
                        last_mask=mask
                    if args.color:
                        seg=cv.inRange(frame,np.clip(target-args.tolerance,0,255).astype('uint8'),np.clip(target+args.tolerance,0,255).astype('uint8'))
                        m=cv.moments(seg,True)
                        center=np.array([m['m10']/W,m['m01']/H])/m['m00'] if m['m00'] else None
                        row['center']=center.tolist() if center is not None else None
                        v=None
                        if center is not None and last_center is not None and dt>0:
                            v=(center-last_center)/float(dt*base)
                            row['velocity']=v.tolist()
                            if velocity is not None:row['acceleration']=((v-velocity)/float(dt*base)).tolist()
                        velocity,last_center=v,center
                    for event in events:counts[event]=counts.get(event,0)+1
                    log.write(json.dumps(row,separators=(',',':'))+'\n')
                    older,prev,last_gray=prev,frame,gray
                if proc.stdout.read(1) or proc.wait():raise ValueError('Decoder and timestamp count disagree')
            finally:
                if proc.poll() is None:proc.kill()
        temp.rename(out)
    return dict(file=str(file),originals=len(ticks),blends=len(ticks)-1 if args.step==.5 else 0,events=counts,report=str(out))

def main():
    p=argparse.ArgumentParser()
    p.add_argument('file')
    p.add_argument('span',nargs='?')
    p.add_argument('sheet',nargs='?',type=Path)
    p.add_argument('--step',type=float,choices=[.5,1],default=1)
    p.add_argument('--out',type=Path)
    p.add_argument('--expect',type=int,help='required original frame count for a planned render')
    p.add_argument('--roi',default='0,0,1,1')
    p.add_argument('--track',action='store_true')
    p.add_argument('--color')
    p.add_argument('--tolerance',type=int,default=20)
    p.add_argument('--event')
    p.add_argument('--uvx',action='store_true',help='run the yt-dlp package via uvx for YouTube input')
    a=p.parse_args()
    if a.event and not a.file.endswith('.jsonl'):p.error('Use --event with a JSONL report')
    if a.color and len(bytes.fromhex(a.color))!=3:p.error('Expected RRGGBB')
    with tempfile.TemporaryDirectory() as tmp:
        file=Path(a.file)
        if a.file.startswith(('https://www.youtube.com/watch?','https://youtu.be/')):
            file=Path(tmp)/'input.mp4'
            tool=['uvx','--from','yt-dlp[default]','yt-dlp'] if a.uvx else (['yt-dlp'] if shutil.which('yt-dlp') else [sys.executable,'-m','yt_dlp'])
            sp.run(tool+['--ignore-config','--no-playlist','--js-runtimes','node','-f','bestvideo[ext=mp4][acodec=none][height<=720]','-o',str(file),a.file],check=True,stdout=sys.stderr)
            if not a.out:a.out=Path('youtube.frames.jsonl')
        if a.event or file.suffix=='.jsonl':
            lo,hi=map(float,a.span.split('-')) if a.span else (0,float('inf'))
            with file.open(encoding='utf8') as log:
                for line in log:
                    row=json.loads(line)
                    if lo<=row['frame']<=hi and (not a.event or a.event in row.get('events',[])):print(line.rstrip())
            return
        if a.span and a.sheet:result=sheet(file,*map(int,a.span.split('-')),a.step,a.sheet)
        elif a.span:p.error('Supply a PNG output for a video range')
        else:result=scan(file,a)
        if a.file.startswith('https://'):result['file']=a.file
        print(json.dumps(result))
if __name__=='__main__':
    main()
