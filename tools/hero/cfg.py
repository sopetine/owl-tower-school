KIDS={
 'girl':dict(sex='female',years=9.2,fat=.5,big=1.57,leg=1.0,tall=2.0,seed=3,mimic={'eye-left-closure':.025,'eye-right-closure':.025,'mouth-corner-puller':.32},
  face={'head/head-oval':.32,'head/head-scale-horiz-decr':.09,'chin/chin-height-incr':.04,'head/head-fat-incr':.18,'cheek/*-cheek-volume-incr':.52,'cheek/*-cheek-bones-incr':.08,'chin/chin-width-decr':.22,'eyes/*-eye-scale-incr':1.23,'eyes/*-eye-height2-incr':.08,'nose/nose-scale-horiz-decr':-.09,'nose/nose-width1-decr':.06,'nose/nose-width2-decr':.05,'nose/nose-point-up':.07,'mouth/mouth-upperlip-volume-incr':.46,'mouth/mouth-lowerlip-volume-incr':.46,'mouth/mouth-scale-horiz-incr':.35,'forehead/forehead-scale-vert-incr':-.0,'neck/neck-scale-horiz-decr':.3},
  skin='#f5c29d',blush=('#eb8c73',.26),lip='#bc5359',lipdark='#963c48',lipa=.69,lipring=6,liner=7,brow=dict(pts=[(.44,.29),(.82,.35),(1.21,.37),(1.59,.31)],w=.049,c='#704831',a=.7,n=180),freckles=32,irisr=.55,iris=('#536159','#263132','#96845a'),lash=.0065,hair=('#63432f','#72452d','#a76435','#403759','#38356a'),wave=(.031,.23),long=.52,collar=4.,rib=('#b9babd','#c4c5c8'),pants='#2b2d40',boots=('#5b3f33','#2a1d18','#7a5a48'),lock=(.115,.09)),
 'boy':dict(sex='male',years=7.0,fat=.56,big=1.57,leg=.96,tall=2.0,seed=8,mimic={'eye-left-closure':.075,'eye-right-closure':.075,'mouth-corner-puller':.135,'eyebrows-left-inner-up':.12,'eyebrows-right-inner-up':.12},
  face={'head/head-round':.46,'cheek/*-cheek-volume-incr':.38,'chin/chin-width-decr':.14,'chin/chin-height-decr':.4,'eyes/*-eye-scale-incr':1.1,'eyes/*-eye-height2-incr':.04,'eyes/*-eye-corner2-down':.12,'nose/nose-scale-horiz-decr':-.21,'nose/nose-volume-decr':.14,'nose/nose-point-up':.14,'nose/nose-scale-vert-decr':.16,'mouth/mouth-upperlip-volume-incr':.22,'mouth/mouth-lowerlip-volume-incr':.25,'mouth/mouth-scale-horiz-decr':.04,'forehead/forehead-scale-vert-incr':.1},
  skin='#f5cbb0',blush=('#ea7968',.31),lip='#c05952',lipdark='#a03a42',lipa=.64,lipring=6,liner=5,brow=dict(pts=[(.45,.25),(.79,.27),(1.18,.26),(1.56,.18)],w=.05,c='#805331',a=.57,n=180),freckles=9,irisr=.56,iris=('#4c6266','#29353c','#887f60'),lash=.0028,hair=('#664830','#805637','#946640'),fringe=.55,collar=4.,rib=('#15694f','#187258'),inner='#6d479c',pants='#333743',boots=('#6a4c35','#2c2119','#8a6a4c')),
}

KIDS['olivia'] = dict(KIDS['girl'], years=10, big=1.32, leg=1.09, seed=21,
    face={**KIDS['girl']['face'], 'head/head-oval':.5, 'chin/chin-width-decr':.32,
          'eyes/*-eye-scale-incr':.86, 'cheek/*-cheek-volume-incr':.24, 'mouth/mouth-scale-horiz-incr':.5},
    skin='#f6c7ad', blush=('#ec8378',.23), freckles=4, lip='#ae4d54',
    brow=dict(KIDS['girl']['brow'], c='#45291f', w=.055),
    iris=('#67432c','#281917','#985c34'), hair=('#271a18','#442c25','#6b4231','#583529','#744231'),
    long=.55, wave=(.037,.28), lock=(.121,.08), rib=('#efe8dc','#2d2a3b'), pants='#262538',
    boots=('#e6dfcf','#aaa094','#fcf5ec'))
KIDS['artur'] = dict(KIDS['boy'], seed=36, fat=.51, big=1.51, leg=1.,
    mimic={'eye-left-closure':.04,'eye-right-closure':.04,'mouth-corner-puller':.44},
    face={**KIDS['boy']['face'], 'head/head-round':.23, 'chin/chin-height-decr':.18,
          'eyes/*-eye-scale-incr':.96, 'mouth/mouth-scale-horiz-decr':-.32},
    skin='#f4c4a5', freckles=3, fringe=1.05, brow=dict(KIDS['boy']['brow'], c='#92704b'),
    hair=('#79583d','#a77950','#cda469'), iris=('#68482d','#302218','#8e6c47'),
    knit='#107fba', rib=('#09609a','#138ac7'), inner='#e5f4ff', pants='#203450',
    boots=('#263f5c','#182035','#439fc3'))
