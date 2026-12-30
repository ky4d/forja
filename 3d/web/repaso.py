from PIL import Image
S='/tmp/claude-0/s/120728533505/scratchpad/'
a=Image.open(S+'rep_0_0.png'); w,h=a.size; c=(0,int(h*.14),w,int(h*.86)); H=c[3]-c[1]; print(w,h)
for q in range(3):
    g=Image.new('RGB',(w*9,H*5))
    for i in range(15):
        for j in range(3): g.paste(Image.open(f'{S}rep_{q*15+i}_{j}.png').convert('RGB').crop(c),(w*((i%3)*3+j),H*(i//3)))
    g.resize((2100,2100*H*5//(w*9))).save(f'{S}repaso_{q}.png')
