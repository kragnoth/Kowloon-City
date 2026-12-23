# Same views at several hours. python3 tests/hours_shot.py NAME views... ; HOURS=7,12.5,18.3,0.5 DAY=3 MODE=ps3 GEN=1 SITE= OUT= (port 8136)
from greeble_shot import *
def run(pg,views,hours,out,day=3,mode='ps3',before=''):
    boot(pg);pg.evaluate(f"W.setMode('{mode}');"+before);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);ims=[]
    for v in views:
        for h in hours:
            pg.evaluate(f"W.hours.test.set({h},{day});W.hours.test.settle();for(let i=0;i<3;i++)W.step(.02)")
            im=img(pg.evaluate('n=>scene_(n)',v));ImageDraw.Draw(im).text((10,8),f'{v}  {pg.evaluate("W.hours.text()")}',font=f,fill=(255,240,200),stroke_width=2,stroke_fill=(20,10,10));ims.append(im)
    c=len(hours);w,h=ims[0].size;s=Image.new('RGB',(w*c,h*len(views)));[s.paste(m,(i%c*w,i//c*h)) for i,m in enumerate(ims)];s.save(f'{OUT}/{out}.png');print(out,s.size)
if __name__=='__main__':
    H=[float(x) for x in os.environ.get('HOURS','7,12.5,18.3,0.5').split(',')];g=os.environ.get('GEN')
    session(lambda pg:run(pg,sys.argv[2:],H,sys.argv[1],int(os.environ.get('DAY','3')),os.environ.get('MODE','ps3'),f"W.rpg.state.gen={g};W.build(W.city().seed);" if g else ''),640,400)
