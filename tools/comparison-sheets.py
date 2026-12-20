"""Generate contact sheets from the untouched before/after game captures."""
from PIL import Image,ImageOps,ImageDraw,ImageFont
from pathlib import Path
import argparse
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('pairs',type=Path);ap.add_argument('out',type=Path);a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True)
serif='/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf';sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def font(size,path=sans):
 try:return ImageFont.truetype(path,size)
 except OSError:return ImageFont.load_default(size=size)
titles=['Главное меню','Синяя макака: портрет','Игровая камера','Джунгли','Деревня макак','Плантация','Водопад','Высокогорье','Руины','Тропический порт','Открытое море','Лодка','Остров храма','Римский порт','Улицы Рима','Рынок','Форум','Колизей','Дворец','Ночной Рим','Карта мира','Инвентарь','Торговля','Мобильное управление']
old={p.stem[:2]:p for p in (a.pairs/'1.0.0').glob('*.jpg')};new={p.stem[:2]:p for p in (a.pairs/'2.0.0').glob('*.jpg')}
sections={'01_Cover':[1,2,4,11,14,18], '02_Tropics':list(range(3,11)), '03_Rome_Sea':list(range(11,21)), '04_Interfaces':list(range(21,25))}
for name,numbers in sections.items():
 held=[(n,old[f'{n:02d}'],new[f'{n:02d}']) for n in numbers if f'{n:02d}' in old and f'{n:02d}' in new]
 if not held:continue
 page=Image.new('RGB',(1492,144+len(held)*466),'#102322');d=ImageDraw.Draw(page)
 d.text((32,25),'BANANA IMPERIUM  /  VISUAL RENAISSANCE',fill='#f0daae',font=font(35,serif))
 d.text((32,92),'1.0.0 · ДО',fill='#c4c6b5',font=font(19));d.text((754,92),'2.0.0 · ПОСЛЕ',fill='#e8ca85',font=font(19))
 for i,(n,op,np) in enumerate(held):
  y=136+i*466
  d.line([(30,y),(1461,y)],fill='#4e6357',width=1)
  d.text((32,y+12),f'{n:02d}   {titles[n-1]}',fill='#efe0bd',font=font(20))
  for x,p in [(32,op),(754,np)]:
   im=ImageOps.contain(Image.open(p),(706,411));page.paste(im,(x+(706-im.width)//2,y+47+(411-im.height)//2))
 page.save(a.out/(name+'.jpg'),quality=88,optimize=True)
