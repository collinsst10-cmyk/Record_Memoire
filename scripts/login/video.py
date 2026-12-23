# 40초 동안 8km 를 날아 처음 자리로 이어지는 영상 두 개: sky-wide(PC · 아이패드) · sky-tall(휴대폰) — CPU 4개로 약 35분
import sky,subprocess,sys
N=960
for name in sys.argv[1:] or ['wide','tall']:
    W,H,view=sky.VIEWS[name]
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','10','-preset','veryfast','-pix_fmt','yuv420p',sky.TMP+f'master-{name}.mp4'],stdin=subprocess.PIPE)
    for i in range(N):
        p.stdin.write(sky.frame(W,H,i/N,**view).tobytes())
        if i%32==0: print(name,i,flush=True)
    p.stdin.close();p.wait();print(name,'done',flush=True)
