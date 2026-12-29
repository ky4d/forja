import sys; from PIL import Image; S='/tmp/claude-0/s/120728533505/scratchpad/'; n=sys.argv[1]; k=int(sys.argv[2]); a=[Image.open(f'{S}{n}_{i}.png') for i in range(k)]; w=Image.new('RGB',(sum(x.width for x in a),a[0].height)); o=0
for x in a: w.paste(x,(o,0)); o+=x.width
w.save(f'{S}{n}.png')
