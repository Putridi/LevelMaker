import os
OUT=os.environ.get('OUT','./out')
import sys
from PIL import Image
tag,style,scen=sys.argv[1:4]
names=sys.argv[4].split(',')
ims=[Image.open(f'{OUT}/{tag}_{style}_{scen}_{n}.png').resize((570,352)) for n in names]
cols=4;rows=(len(ims)+3)//4
W=Image.new('RGB',(570*cols,352*rows))
for i,im in enumerate(ims):W.paste(im,((i%cols)*570,(i//cols)*352))
W.save(f'{OUT}/sheet_{tag}_{style}_{scen}.png')
