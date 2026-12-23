from up import *
def f(pg):
    o=[]
    for sex in(0,1):
        for b in range(4):
            for y in(.0,1.3):
                o.append(grab(pg,f"W.setMode('ps3');W.setLook({{sex:{sex},build:{b},face:{sex*4}+{b},hair:{[[9,1,2,5],[11,3,10,6]][sex][b]},hat:0,beard:{1 if b==3 and not sex else 0},top:{b%2},sleeves:{[0,1,0,1][b]},outer:0,legs:{2 if sex and b==1 else 1},feet:1,shirt:{[0,4,8,6][b]},pants:3,height:1}});W.tab('body');W.Cm.yaw={y};for(let i=0;i<30;i++)W.step(.03)").crop((250,60,590,620)).resize((225,370)))
    sheet(o,8,'../a.png')
session2(f,1280,720)
