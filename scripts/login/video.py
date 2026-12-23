# 32초 동안 8km 를 날아 처음 자리로 이어지는 영상 (약 10~15분 걸림)
import sky,subprocess,sys
N=768;p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','600x800','-r','24','-i','-','-c:v','libx264','-crf','10','-preset','veryfast','-pix_fmt','yuv444p',sky.TMP+'master.mp4'],stdin=subprocess.PIPE)
for i in range(N):
    p.stdin.write(sky.frame(600,800,i/N,200).tobytes())
    if i%32==0: print(i,flush=True)
p.stdin.close();p.wait();print('done')
