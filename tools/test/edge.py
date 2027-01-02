import os,numpy as np
W=os.environ.get('TRIAL_WORK','/tmp/trial-test')
from PIL import Image
for d in ('360x780','412x892','360x1060'):
    bad=[]
    for i in range(1,13):
        a=np.asarray(Image.open(f'{W}/edge/{d}_{i}.png').convert('RGB')).astype(float)[1:-1,1:-1]
        for n,l in (('좌',a[:,0]),('우',a[:,-1]),('상',a[0]),('하',a[-1])):
            if l.mean()>225 and np.percentile(l.min(axis=1),10)>205: bad.append(f'{i}{n}')
    print(d,f"{a.shape[1]}x{a.shape[0]}",'흰 가장자리:',bad or '없음')
