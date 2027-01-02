import zipfile,os
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
W=os.environ.get('TRIAL_WORK','/tmp/trial-test');os.makedirs(W+'/fx',exist_ok=True);os.chdir(W+'/fx')
pdfmetrics.registerFont(UnicodeCIDFont('HYSMyeongJo-Medium'))
c=canvas.Canvas('옛글꼴.pdf',pagesize=(400,600))
for i in range(5):
    c.setFont('HYSMyeongJo-Medium',28);c.drawString(40,500,f'글꼴 없는 한글 {i+1}쪽');c.drawString(40,440,'가나다라마바사');c.setFont('Helvetica',24);c.drawString(40,380,'Hello Helvetica');c.showPage()
c.save()
# KSCms-UHC-H(완성형) 직접 작성
txt='가나다라 완성형 옛 한글'.encode('cp949').hex()
objs=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 600]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',None,
'<</Type/Font/Subtype/Type0/BaseFont/HYGoThic-Medium/Encoding/KSCms-UHC-H/DescendantFonts[6 0 R]>>',
'<</Type/Font/Subtype/CIDFontType0/BaseFont/HYGoThic-Medium/CIDSystemInfo<</Registry(Adobe)/Ordering(Korea1)/Supplement 1>>/DW 1000/FontDescriptor 7 0 R>>',
'<</Type/FontDescriptor/FontName/HYGoThic-Medium/Flags 4/FontBBox[0 -200 1000 900]/ItalicAngle 0/Ascent 900/Descent -200/CapHeight 700/StemV 80>>']
st=f'BT /F1 28 Tf 30 450 Td <{txt}> Tj ET';objs[3]=f'<</Length {len(st)}>>stream\n{st}\nendstream'
o=b'%PDF-1.4\n';off=[]
for i,x in enumerate(objs,1): off.append(len(o));o+=f'{i} 0 obj{x}endobj\n'.encode()
x=len(o);o+=f'xref\n0 {len(objs)+1}\n0000000000 65535 f \n'.encode()+b''.join(f'{k:010d} 00000 n \n'.encode() for k in off)+f'trailer<</Size {len(objs)+1}/Root 1 0 R>>\nstartxref\n{x}\n%%EOF'.encode()
open('완성형.pdf','wb').write(o)
for v in (1,2):
    para=''.join(f'<p>{v}권 문단 {i}. 창밖에는 눈이 소리 없이 내리고 있었다. 나는 찻잔을 내려놓고 다음 장을 넘겼다.</p>' for i in range(120))
    z=zipfile.ZipFile(f'시험소설 {v}권.epub','w');z.writestr('mimetype','application/epub+zip')
    z.writestr('META-INF/container.xml','<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="c.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
    z.writestr('c.opf','<package xmlns="http://www.idpf.org/2007/opf" version="2.0"><metadata/><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>')
    h='<html xmlns="http://www.w3.org/1999/xhtml"><head><title>t</title></head><body>'
    z.writestr('a.xhtml',h+'<p><font color="#000000">검은 글자로 적힌 줄</font></p><table bgcolor="#ffffff"><tr><td bgcolor="#ffffff">흰 칸 글자</td></tr></table>'+para+'</body></html>')
    z.writestr('b.xhtml',h+para+'</body></html>');z.close()
open('겨울밤.txt','w').write('\n'.join(f'{i}번째 줄. 겨울밤의 책방에는 난로 타는 소리만 들렸다. 귤이는 책장을 넘기다 말고 창밖을 보았다.\n' for i in range(400)))
