// Arguments: width height particles frames. Use 640 360 50000 60 for two seconds at 30 fps.
// More particles increase density and cost. Increase frames with fps to preserve duration.
// Change the 8 and 5 in the angle expression together for spin. The .72 factor flattens the orbit.
// Deterministic RGBA vortex overlay. Redirect binary stdout or pipe to FFmpeg.
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <vector>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
int main(int argc,char** argv){
    if(argc!=5)return 1;
    int w=atoi(argv[1]),h=atoi(argv[2]),n=atoi(argv[3]),frames=atoi(argv[4]);
    if(w<1||h<1||w>8192||h>8192||n<1||frames<1)return 2;
#ifdef _WIN32
    _setmode(_fileno(stdout),_O_BINARY);
#endif
    std::vector<unsigned char> pixels(w*h*4);
    for(int f=0;f<frames;f++){
        std::fill(pixels.begin(),pixels.end(),0);
        double t=(f+.5)/frames;
        for(int i=0;i<n;i++){
            double r=sqrt((i+.5)/n),a=i*2.399963+t*(8-5*r);
            double d=r*h*(.18+1.4*(1-t)*(1-t));
            int x=int(w*.5+d*cos(a)),y=int(h*.5+d*sin(a)*.72);
            if(x<0||y<0||x>=w||y>=h)continue;
            auto p=&pixels[(y*w+x)*4];
            p[0]=255;p[1]=150+100*r;p[2]=90+150*r;p[3]=255*sin(t*3.14159265);
        }
        if(fwrite(pixels.data(),1,pixels.size(),stdout)!=pixels.size())return 3;
    }
}
