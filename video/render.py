import subprocess,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8768'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
ff=subprocess.Popen('ffmpeg -y -v error -f image2pipe -framerate 30 -c:v mjpeg -i - -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p video.part.mp4'.split(),stdin=subprocess.PIPE)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':1280,'height':720})
    pg.goto('http://localhost:8768/film.html');pg.wait_for_function("window.ready",timeout=90000)
    for i in range(630):
        pg.evaluate(f"frame({i/30})");ff.stdin.write(pg.screenshot(type='jpeg',quality=92,timeout=90000))
        if i%90==0: print(i,flush=True)
    b.close()
ff.stdin.close();assert ff.wait()==0;os.rename('video.part.mp4','video.mp4');srv.kill();print('done')
