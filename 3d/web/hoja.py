import sys; from PIL import Image; S='/tmp/claude-0/s/120728533505/scratchpad/'
for m in sys.argv[1:]:
    a=[Image.open(f'{S}m_{m}_{i}.png') for i in range(13)]; w,h=a[0].size; g=Image.new('RGB',(w*7,h*2))
    for i,x in enumerate(a+[Image.open(f'{S}lista_{m}_{w}.png')]): g.paste(x,(w*(i%7),h*(i//7)))
    g.resize((w*7*7//10,h*2*7//10)).save(f'{S}hoja_{m}.png')
