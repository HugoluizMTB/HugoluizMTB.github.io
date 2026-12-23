import json,glob,base64,os,re,math,sys
W='/home/claude/w/web/';P=sys.argv[1];OUT=sys.argv[2];TEST=len(sys.argv)>3
rd=lambda f:open(W+f).read()
def icon(n): 
    s=open(f'/home/claude/w/npm/ph/package/assets/regular/{n}.svg').read(); return re.search(r'(<svg[^>]*>)(.*)</svg>',s,re.S).group(2)
ICO=['plant','flower','sun','cloud-rain','leaf','snowflake','drop-slash','fire','wind']
COL=['#b9c288','#d9c3a4','#c9cf86','#aebdb8','#d8b07a','#dfe4e0','#d6c79a','#d09a76','#b4b0a4']
def pt(r,a): a=math.radians(a-90); return f'{300+r*math.cos(a):.2f} {300+r*math.sin(a):.2f}'
def arc(r0,r1,a,b): return f'M{pt(r1,a)}A{r1} {r1} 0 0 1 {pt(r1,b)}L{pt(r0,b)}A{r0} {r0} 0 0 0 {pt(r0,a)}Z'
d='<circle cx="300" cy="300" r="296" fill="#ece8d8"/><g id="rs" role="slider" tabindex="0" aria-label="Estação" aria-valuemin="0" aria-valuemax="8">'
for i in range(9):
    a=i*40; d+=f'<g class="it" data-i="{i}"><path d="{arc(204,290,a-20,a+20)}" fill="{COL[i]}" stroke="#ece8d8" stroke-width="7"/>'
    d+=f'<g transform="rotate({a} 300 300) translate(264 17) scale(.281)" class="ic">{icon(ICO[i])}</g></g>'
for i in range(0):
    if i%20: d+=f'<path d="M{pt(290,i*2)}L{pt(284 if i%10 else 280,i*2)}" stroke="#3b4028" stroke-opacity=".28" stroke-width="1"/>'
d+='<circle class="fr" cx="300" cy="300" r="290" fill="none" stroke="#c4bfa6"/></g>'
sky=[(0,'#454f5c'),(4.5,'#4d5866'),(5.8,'#a79a92'),(7,'#d9c4a0'),(9,'#cfd8cf'),(12,'#d3dedb'),(15.5,'#d2d9cb'),(17.2,'#dbb88a'),(18.3,'#bd8a72'),(19.6,'#5e6271'),(24,'#454f5c')]
def sc(h):
    for (a,c),(b,e) in zip(sky,sky[1:]):
        if a<=h<=b:
            t=(h-a)/(b-a); f=lambda c:[int(c[i:i+2],16) for i in (1,3,5)]; return '#%02x%02x%02x'%tuple(round(x+(y-x)*t) for x,y in zip(f(c),f(e)))
d+='<g id="rh" role="slider" tabindex="0" aria-label="Hora do dia" aria-valuemin="0" aria-valuemax="23">'
for i in range(96): d+=f'<path d="{arc(108,196,i*3.75-.15,i*3.75+4.6)}" fill="{sc(i/4)}" stroke="{sc(i/4)}" stroke-width="1.5"/>'
for h in range(24):
    dk=h<5.6 or h>18.8; c='#ece8d8' if dk else '#3b4028'
    if h%6==0: d+=f'<text transform="rotate({h*15} 300 300)" x="300" y="166" text-anchor="middle" font-size="54" font-weight="600" fill="{c}">{h}</text>'
    if h%6 and h%3==0: d+=f'<path d="M{pt(180,h*15)}L{pt(124,h*15)}" stroke="{c}" stroke-opacity=".45" stroke-width="6"/>'
d+='<circle class="fr" cx="300" cy="300" r="200" fill="none" stroke="#c4bfa6"/></g><circle cx="300" cy="300" r="106" fill="#ece8d8"/><path d="M300 30L278 -8 322 -8Z" fill="#ece8d8" stroke="#3b4028" stroke-width="7" stroke-linejoin="round"/>'
f={}
for p in [q for q in sorted(glob.glob(P+'/*.avif')) if 'deer' not in q]: f[os.path.basename(p)[:-5]]=base64.b64encode(open(p,'rb').read()).decode()
A=dict(snd={os.path.basename(q)[:-4]:base64.b64encode(open(q,'rb').read()).decode() for q in sorted(glob.glob('/home/claude/w/snd/*.mp3'))},f=f,sc={n:json.load(open(f'{P}/{n}.json'))['sc'] for n in ('broto','primavera','verao','chuva','outono','neve','seca','cinzas')},sky=json.load(open(P+'/sky.json')),fire=json.load(open('/home/claude/w/out/fire_pts.json')))
h=rd('tpl.html'); h=re.sub(r'/\*I:([\w-]+)\*/',lambda m:f'<svg viewBox="0 0 256 256" aria-hidden="true">{icon(m.group(1))}</svg>',h)
SH={k:rd(v) for k,v in dict(quad='quad.vert',scene='scene.frag',post='post.frag',down='down.frag',sprv='spr.vert',sprf='spr.frag').items()}
h=h.replace('/*DIAL*/',d).replace('/*TEST*/','window.__TEST=1;' if TEST else '').replace('/*SH*/',json.dumps(SH)).replace('/*APP*/',rd('app.js')).replace('/*ASSETS*/',json.dumps(A,separators=(',',':')))
open(OUT,'w').write(h); print(OUT,round(len(h)/1e6,1),'MB')
