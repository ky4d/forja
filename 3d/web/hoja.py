import sys; from PIL import Image; S='/tmp/claude-0/s/120728533505/scratchpad/'
for m in sys.argv[1:]:
    a=[Image.open(f'{S}m_{m}_{i}.png') for i in range(29)]; w,h=a[0].size; g=Image.new('RGB',(w*8,h*4))
    for i,x in enumerate(a+[Image.open(f'{S}lista_{m}_{w}.png')]): g.paste(x,(w*(i%8),h*(i//8)))
    g.resize((w*8*6//10,h*4*6//10)).save(f'{S}hoja_{m}.png')
