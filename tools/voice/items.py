# Что и как произносить: ключ записи, текст для голоса, образец для сверки
import json,re,os
L=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'lines.json'))); key=lambda s: re.sub(r'\s+',' ',re.sub(r'[«»"!?.,:;…()—]','',str(s).lower())).strip()
U='ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать'.split(); D=['','','двадцать','тридцать','сорок','пятьдесят','шестьдесят','семьдесят','восемьдесят','девяносто']; H=['','сто','двести','триста','четыреста','пятьсот','шестьсот','семьсот','восемьсот','девятьсот']
def num(n):
    if n==1000: return 'тысяча'
    o=[]; 
    if n>=100: o.append(H[n//100]); n%=100
    if n>=20: o.append(D[n//10]); n%=10; o+= [U[n]] if n else []
    elif n or not o: o.append(U[n])
    return ' '.join(o)
NM=dict(zip('БВГДЖЗКЛМНПРСТФХЦЧШЩЙЬЪ','бэ,вэ,гэ,дэ,жэ,зэ,ка,эль,эм,эн,пэ,эр,эс,тэ,эф,ха,цэ,че,ша,ща,и краткое,мягкий знак,твёрдый знак'.split(',')))
Q=re.compile(r'^(сколько|какое|какая|какой|какие|какую|каким|кто|что|где|когда|почему|зачем|как|чем|чей|чья|чьи|куда|откуда|с какой|в каком|в какой|у кого|из чего|кем|кому|о чём|столица какой|на какой|на каком)\b',re.I)
UN=dict(мм='миллиметр',см='сантиметр',дм='дециметр',м='метр',кг='килограмм')
UR=r'(\d+) (мм|см|дм|м|кг)(?![А-Яа-яёЁ-])'
def unit(m): # «2 м 4 дм» -> «два метра четыре дециметра»
    n=int(m[1]); return num(n)+' '+UN[m[2]]+('ов' if n%100 in (11,12,13,14) or n%10 in (0,5,6,7,8,9) else '' if n%10==1 else 'а')
def speak(x):
    t=re.sub(UR,unit,re.sub(r'[«»"()]','',x['t'])).strip(); src=' '.join(x['s'])
    if ('duel.syl' in src or 'duel.root' in src) and re.search(r'[а-яё]-[а-яё]',t) and ' ' not in t: t=t.replace('-',', ')
    t=re.sub(r'(?<![А-Яа-яЁё])(ЧК|ЧН|НЧ|ЩН|НЩ)(?![А-Яа-яё])',lambda m:'-'.join(NM[c] for c in m[1]),t)
    t=re.sub(r'(?<![А-Яа-яЁё])(ЧА|ЩА|ЖИ|ШИ|ЧУ|ЩУ|КАК|СЛОВНО|БУДТО)(?![А-Яа-яё])',lambda m:m[1].lower(),t)
    t=re.sub(r'(?<=[^\s])\s([А-ЯЁ])(?![А-Яа-яЁё])',lambda m:' '+NM.get(m[1],m[1].lower()),t); t=re.sub(r'^([БВГДЖЗКЛМНПРСТФХЦЧШЩЙ])(?=[,!]|\.|$)',lambda m:NM[m[1]],t)
    t=re.sub(r'\s+,',',',t).rstrip(' ,:;.—'); end=re.search(r'[!?…]$',t)
    if not (end and end[0] in '!?'): t+= '?' if x['f']>=x['m'] and Q.match(t) and not re.search(r'значит|столько',t) else ',' if x['m']>x['f'] else '.'
    t=re.sub(r'[А-ЯЁ]{4,}',lambda m:m[0].lower(),t) # слово из одних заглавных голос читает хуже
    return t[0].upper()+t[1:]
def items():
    out=[]
    for x in L['L']:
        en=bool(re.search('[a-z]',x['k'])); t=speak(x) if not en else re.sub(r'\s*…\s*',' ... ',x['t']).strip(' ,:;'); t=t if not en or re.search(r'[.!?]$',t) else t[0].upper()+t[1:]+(',' if x['m']>x['f'] else '.')
        out.append(dict(k=x['k'],t=t,v='en' if en else 'ru',mid=x['m']>x['f'],n=2))
    for t in L['X']['narr']: out.append(dict(k=key(t),t=t if re.search(r'[.!?]$',t) else t+',',v='ru',mid=not re.search(r'[.!?]$',t),n=3))
    for t in L['X']['mid']: out.append(dict(k=key(t),t=t.capitalize()+',',v='ru',mid=True,n=3))
    for t in L['X']['owl']: out.append(dict(k=key(t),t=t,v='owl',mid=False,n=4))
    for n in list(range(101))+list(range(200,1000,100)):
        w=num(n).capitalize(); out.append(dict(k=str(n),t=w+',',v='ru',mid=True,n=5)); out.append(dict(k=f'{n}f',t=w+'.',v='ru',mid=False,n=5))
    s=set(); r=[]
    for o in out:
        if o['k'] in s: continue
        s.add(o['k']); 
        if o['mid'] and len(o['t'])<16: o['n']=max(o['n'],5)
        r.append(o)
    return r
def norm(s):
    s=re.sub(UR,unit,s.lower()).replace('ё','е'); s=re.sub(r'\d+',lambda m:' '+num(int(m[0]))+' ' if int(m[0])<=1000 else m[0],s); s=re.sub(r'[^а-яa-z ]',' ',s); return re.sub(r'\s+','',s)
LET={k.lower():v for k,v in NM.items()}
def lev(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,y in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(x!=y)))
        p=q
    return p[-1]
def match(t,h):
    # буквы распознаватель пишет знаком: «Пишем Б» = «пишем бэ»
    h2=re.sub(r'(?<![а-яё])([бвгджзклмнпрстфхцчшщйьъ])(?![а-яё])',lambda m:LET[m[1]],h.lower()); a=norm(t); dv=lambda w: re.sub(r'[бвгджз]$',lambda m:dict(zip('бвгджз','пфктшс'))[m[0]],w); return 1. if any(dv(a)==dv(norm(x)) for x in (h,h2)) else max((1-lev(a,norm(x))/max(len(a),len(norm(x)),1)) for x in (h,h2))
U_EN='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); D_EN=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety']
def num_en(n): return U_EN[n] if n<20 else D_EN[n//10]+(U_EN[n%10] if n%10 else '') if n<100 else U_EN[n//100]+'hundred'+(num_en(n%100) if n%100 else '') if n<1000 else 'onethousand' if n==1000 else str(n)
def match_en(t,h):  # «120» и «one hundred and twenty» одно и то же
    f=lambda s: re.sub(r'[^a-z0-9]','',re.sub(r'\d+',lambda m:num_en(int(m[0])),s.lower().replace('hundred and ','hundred ').replace('$',''))); a,b=f(t),f(h); return 1-lev(a,b)/max(len(a),len(b),1)
