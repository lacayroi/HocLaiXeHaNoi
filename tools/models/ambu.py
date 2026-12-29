from PIL import Image,ImageDraw,ImageFont,ImageOps
im=Image.open('mv/ambu.png').convert('RGB'); F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def t(cx,cy,w,h,s,op,clear):
    k=Image.new('RGB',(w,h),im.getpixel((clear[0],cy))); d=ImageDraw.Draw(k); f=ImageFont.truetype(F,int(h*.8)); b=d.textbbox((0,0),s,font=f); d.text(((w-b[2]+b[0])/2-b[0],(h-b[3]+b[1])/2-b[1]),s,font=f,fill='white')
    im.paste(op(k),(cx-w//2,cy-h//2))
t(485,572,260,28,'CẤP CỨU 115',lambda k:k.rotate(180),(340,0)); t(485,779,260,28,'CẤP CỨU 115',ImageOps.flip,(340,0)); t(892,766,222,28,'CẤP CỨU 115',ImageOps.flip,(785,0))
im.save('public/models/ambu.webp',quality=88); im.crop((300,540,1024,800)).save('mv/am2.png')
