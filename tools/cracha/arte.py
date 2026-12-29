import subprocess, base64
from playwright.sync_api import sync_playwright
P='../../public/'
b=lambda f,m:f'data:{m};base64,'+base64.b64encode(open(f,'rb').read()).decode()
foto=b(P+'felippe-portrait.webp','image/webp'); None
import json
L=json.load(open('../../src/data/logoPath.json'))['contours']; xs=[p[0] for c in L for p in c['points']]; ys=[p[1] for c in L for p in c['points']]
d=''.join('M'+'L'.join(f'{x-min(xs):.4f} {max(ys)-y:.4f}' for x,y in c['points'])+'Z' for c in L)
fx='data:image/svg+xml;base64,'+base64.b64encode(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {max(xs)-min(xs):.4f} {max(ys)-min(ys):.4f}"><path fill="#ff6436" fill-rule="evenodd" d="{d}"/></svg>'.encode()).decode()
import glob
def ff(n,w,pkg): return f"@font-face{{font-family:{n};font-weight:{w};src:url({b(f'node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2','font/woff2')})}}"
css=ff('Anton',400,'anton')+ff('Mono',600,'ibm-plex-mono')+ff('Inter',600,'inter')
qr=subprocess.run(['node','-e',"require('qrcode').toString('https://www.felippeximenes.com.br',{type:'svg',margin:2,errorCorrectionLevel:'M',color:{dark:'#161616',light:'#f8f8f8'}}).then(s=>process.stdout.write(s))"],capture_output=True,text=True).stdout
base=f"<style>{css}*{{box-sizing:border-box;margin:0}}body{{width:1024px;height:1448px;overflow:hidden;position:relative}}.a{{position:absolute}}.m{{font:600 25px Mono;text-transform:uppercase}}</style>"
frente=base+f"""<body style="background:#ff6436">
<div class=a style="inset:0;background:radial-gradient(120% 70% at 50% 42%,#ff8a5c 0,#ff6436 48%,#e94c1f 100%)"></div>
<div class="a m" style="left:56px;top:176px;color:#161616">Rio de Janeiro</div><div class="a m" style="right:56px;top:176px;color:#161616">2026</div>
<div class=a style="left:0;right:0;top:218px;text-align:center;font:400 262px/1 Anton;color:#fff;letter-spacing:-4px">FELIPPE</div>
<div class=a style="left:0;right:0;top:474px;text-align:center;font:400 262px/1 Anton;color:#fff;letter-spacing:-4px">XIMENES</div>
<img class=a src="{foto}" style="width:1090px;left:-37px;top:410px">
<div class=a style="left:0;right:0;bottom:0;height:470px;background:linear-gradient(#16161600,#161616 62%)"></div>
<div class=a style="left:56px;bottom:118px;color:#fff;font:600 58px/1 Inter;letter-spacing:-2.6px">Full-Stack &amp; AI Engineer</div>
<div class="a m" style="left:58px;bottom:62px;color:#c9c7cc">TypeScript · Python · React · AWS</div>
<img class=a src="{fx}" style="width:92px;right:50px;bottom:50px"></body>"""
verso=base+f"""<body style="background:#161616">
<div class="a m" style="left:56px;top:176px;color:#a2a2a2">Full-Stack</div><div class="a m" style="right:56px;top:176px;color:#a2a2a2">AI Engineer</div>
<img class=a src="{fx}" style="width:700px;left:162px;top:270px">
<div class=a style="left:56px;right:56px;bottom:318px;height:2px;background:#3c3a3e"></div>
<div class=a style="left:58px;bottom:58px;width:232px;height:232px;border-radius:14px;overflow:hidden">{qr}</div>
<div class="a m" style="left:326px;bottom:206px;color:#a2a2a2">Portfolio</div>
<div class=a style="left:324px;bottom:138px;color:#fff;font:600 49px/1.2 Inter;letter-spacing:-2px">felippeximenes.com.br</div>
<div class="a m" style="left:326px;bottom:62px;color:#a2a2a2">github.com/felippeximenes</div></body>"""
fita=f"<style>{css}body{{margin:0;width:1536px;height:128px;background:#161616;position:relative;overflow:hidden}}</style><div style='position:absolute;left:0;right:0;top:7px;height:3px;background:#ff6436'></div><div style='position:absolute;left:0;right:0;bottom:7px;height:3px;background:#ff6436'></div><div style='display:flex;align-items:center;justify-content:space-around;height:128px;font:400 66px Anton;color:#fff;letter-spacing:2px;white-space:nowrap'><span>FELIPPE XIMENES</span><img src='{fx}' style='height:68px'><span>FULL-STACK &amp; AI ENGINEER</span><img src='{fx}' style='height:68px'></div>"
with sync_playwright() as p:
    br=p.chromium.launch()
    for n,h,s in (('frente',frente,(1024,1448)),('verso',verso,(1024,1448)),('fita',fita,(1536,128))):
        pg=br.new_page(viewport={'width':s[0],'height':s[1]}); pg.set_content('<!doctype html><meta charset=utf8>'+h); pg.wait_for_timeout(700); pg.evaluate("document.fonts.ready"); pg.screenshot(path=n+'.png')
from PIL import Image
for n,q in (('frente',88),('verso',86),('fita',88)): Image.open(n+'.png').convert('RGB').save(n+'.webp',quality=q,method=6)
W=Image.new('RGB',(2068,1600),'#888');W.paste(Image.open('frente.png'),(0,0));W.paste(Image.open('verso.png'),(1044,0));W.paste(Image.open('fita.png'),(0,1460));W.resize((1034,800)).save('arte.jpg')
