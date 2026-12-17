# Gera as ilustrações dos produtos (SVG) no padrão de cores da Filadélfia.
import os
N="#003063";O="#F79902";P="#F3385B";C="#45C6EB";G="#c9d4e4";D="#8a9bb3";BG="#eaf1fa"
def svg(corpo):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">'
            f'<rect width="200" height="200" fill="{BG}"/><ellipse cx="100" cy="172" rx="62" ry="7" fill="#003063" opacity=".10"/>{corpo}</svg>')
def caneta(cor,tampa=None):
    return (f'<g transform="rotate(-38 100 100)"><rect x="28" y="91" width="112" height="18" rx="9" fill="{cor}"/>'
            f'<rect x="28" y="91" width="30" height="18" rx="9" fill="{N}"/><rect x="60" y="86" width="44" height="5" rx="2.5" fill="{G}" stroke="{D}"/>'
            f'<polygon points="138,92 168,100 138,108" fill="#e9eef6" stroke="{D}"/><polygon points="160,97 172,100 160,103" fill="#222"/></g>')
def marcador(x,cor):
    return (f'<rect x="{x}" y="70" width="34" height="86" rx="8" fill="#fff" stroke="{N}" stroke-width="3"/>'
            f'<rect x="{x-2}" y="48" width="38" height="30" rx="7" fill="{cor}"/><rect x="{x}" y="100" width="34" height="22" fill="{cor}" opacity=".85"/>')
def textmarker(x,cor):
    return (f'<rect x="{x}" y="84" width="30" height="76" rx="6" fill="{cor}"/><rect x="{x+4}" y="112" width="22" height="26" rx="3" fill="#fff" opacity=".85"/>'
            f'<polygon points="{x+3},84 {x+27},84 {x+23},58 {x+7},62" fill="#f4f6fa" stroke="{D}"/><polygon points="{x+7},62 {x+23},58 {x+21},48 {x+9},50" fill="{cor}"/>')
teclas=""
for r,(y,n,off) in enumerate([(78,11,0),(94,11,4),(110,10,8)]):
    for i in range(n):
        teclas+=f'<rect x="{34+off+i*12.6:.1f}" y="{y}" width="10" height="11" rx="2" fill="#fff"/>'
teclas+=f'<rect x="64" y="126" width="72" height="11" rx="2" fill="#fff"/><rect x="34" y="126" width="26" height="11" rx="2" fill="{C}"/><rect x="140" y="126" width="26" height="11" rx="2" fill="{O}"/>'
S={
"p65-borracha":f'<g transform="rotate(-22 100 100)"><rect x="42" y="72" width="116" height="56" rx="10" fill="{P}"/><rect x="80" y="72" width="52" height="56" fill="{N}"/><rect x="80" y="72" width="52" height="8" fill="#fff" opacity=".25"/></g>',
"p68-branquinho":f'<rect x="72" y="96" width="56" height="72" rx="12" fill="#fff" stroke="{N}" stroke-width="4"/><rect x="72" y="116" width="56" height="30" fill="{C}"/><rect x="82" y="64" width="36" height="34" rx="7" fill="{O}"/><rect x="94" y="46" width="12" height="20" rx="3" fill="{N}"/>',
"p67-cadernos":f'<rect x="62" y="38" width="92" height="126" rx="8" fill="{C}" transform="rotate(7 100 100)"/><rect x="48" y="34" width="96" height="132" rx="8" fill="{N}"/><rect x="66" y="60" width="62" height="40" rx="4" fill="#fff"/><rect x="66" y="112" width="62" height="8" rx="4" fill="{O}"/>'+"".join(f'<circle cx="48" cy="{50+i*16}" r="5" fill="#fff" stroke="{D}"/>' for i in range(7)),
"p61-caneta-esferografica-azul":caneta("#1c5bd9"),
"p63-caneta-esferografica-preta":caneta("#2b2b33"),
"p64-caneta-esferografica-vermelh":caneta("#e0243f"),
"p57-caneta-para-lousa-vermelho-p":marcador(34,"#e0243f")+marcador(83,"#2b2b33")+marcador(132,"#1c5bd9"),
"p54-clipes-medios":f'<g fill="none" stroke-width="7" stroke-linecap="round"><path d="M70 132V64a20 20 0 0 1 40 0V142a30 30 0 0 1-60 0V78" stroke="{N}" transform="rotate(-12 100 100)"/><path d="M118 124V70a16 16 0 0 1 32 0V138a24 24 0 0 1-48 0V86" stroke="{O}" transform="rotate(10 100 100)"/></g>',
"p55-durex":f'<circle cx="100" cy="100" r="60" fill="{C}" opacity=".35" stroke="{C}" stroke-width="5"/><circle cx="100" cy="100" r="30" fill="{BG}" stroke="{D}" stroke-width="4"/><path d="M148 140l24 20-30 4z" fill="{C}" opacity=".7"/>',
"p62-elastico":"".join(f'<ellipse cx="{x}" cy="{y}" rx="58" ry="26" fill="none" stroke="{c}" stroke-width="9" transform="rotate({a} {x} {y})"/>' for c,a,x,y in [(O,-14,96,84),(P,8,104,102),(C,-4,100,120)]),
"p59-envelope-a4":f'<rect x="32" y="56" width="136" height="96" rx="6" fill="#e8c07d"/><path d="M32 60l68 52 68-52" fill="none" stroke="#b98a3e" stroke-width="4"/><path d="M32 150l50-42M168 150l-50-42" stroke="#b98a3e" stroke-width="3"/><rect x="118" y="124" width="32" height="18" rx="3" fill="#fff"/>',
"p58-envelope-grande-maior-que-a4":f'<rect x="48" y="30" width="104" height="140" rx="6" fill="#e8c07d"/><path d="M48 34l52 46 52-46" fill="none" stroke="#b98a3e" stroke-width="4"/><circle cx="100" cy="82" r="9" fill="{O}" stroke="#b98a3e" stroke-width="3"/><path d="M100 91v22" stroke="#b98a3e" stroke-width="3"/><rect x="68" y="126" width="64" height="24" rx="3" fill="#fff"/>',
"p66-extrator":f'<path d="M34 118Q34 82 74 82H152Q168 82 168 96V112H84Q74 112 74 122Z" fill="{N}"/><rect x="58" y="126" width="116" height="14" rx="5" fill="{G}" stroke="{D}"/>'+"".join(f'<polygon points="{150+i*6},126 {153+i*6},116 {156+i*6},126" fill="{D}"/>' for i in range(3))+f'<circle cx="64" cy="102" r="7" fill="{O}"/>',
"p52-grafite-0-7-mm":f'<rect x="76" y="60" width="48" height="104" rx="8" fill="#fff" stroke="{N}" stroke-width="4"/><rect x="72" y="46" width="56" height="22" rx="6" fill="{O}"/>'+"".join(f'<line x1="{86+i*9}" y1="80" x2="{86+i*9}" y2="152" stroke="#2b2b33" stroke-width="3" stroke-linecap="round"/>' for i in range(4)),
"p53-grampos":f'<rect x="44" y="96" width="112" height="64" rx="6" fill="{O}"/><rect x="56" y="110" width="88" height="34" rx="4" fill="#fff"/><rect x="62" y="120" width="40" height="6" rx="3" fill="{N}"/>'+"".join(f'<path d="M{64+i*28} 82v-16h22v16" fill="none" stroke="{D}" stroke-width="5" stroke-linejoin="round"/>' for i in range(3)),
"p60-lapiseira":f'<g transform="rotate(-38 100 100)"><rect x="34" y="91" width="96" height="18" rx="4" fill="{N}"/><rect x="22" y="93" width="16" height="14" rx="5" fill="{P}"/><rect x="84" y="91" width="26" height="18" fill="{C}"/><polygon points="130,93 156,98 156,102 130,107" fill="{G}" stroke="{D}"/><rect x="156" y="99" width="16" height="2" fill="#2b2b33"/></g>',
"p56-marca-texto-coloridos":textmarker(34,"#ffd21f")+textmarker(85,P)+textmarker(136,C),
"p50-papel-a4-para-impressoras":f'<rect x="46" y="56" width="108" height="100" rx="5" fill="#dfe7f2"/><rect x="42" y="64" width="108" height="100" rx="5" fill="#fff" stroke="{D}"/><rect x="42" y="94" width="108" height="42" fill="{O}"/><text x="96" y="124" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="30" fill="#fff">A4</text>',
"p51-pilhas-aa-e-aaa":f'<rect x="58" y="52" width="42" height="112" rx="8" fill="{N}"/><rect x="73" y="42" width="12" height="12" rx="3" fill="{D}"/><rect x="58" y="76" width="42" height="22" fill="{O}"/><rect x="114" y="74" width="34" height="90" rx="7" fill="{C}"/><rect x="126" y="65" width="10" height="11" rx="3" fill="{D}"/><rect x="114" y="94" width="34" height="18" fill="{N}"/>',
"p69-adaptador-usb":f'<rect x="38" y="84" width="58" height="32" rx="4" fill="{G}" stroke="{D}" stroke-width="3"/><rect x="50" y="94" width="10" height="7" fill="#2b2b33"/><rect x="72" y="94" width="10" height="7" fill="#2b2b33"/><rect x="96" y="76" width="68" height="48" rx="10" fill="{N}"/><circle cx="148" cy="100" r="5" fill="{O}"/>',
"p70-espuminha-para-headset":f'<ellipse cx="100" cy="104" rx="64" ry="58" fill="#34465f"/><ellipse cx="100" cy="104" rx="36" ry="30" fill="{BG}"/><ellipse cx="100" cy="98" rx="52" ry="46" fill="none" stroke="#fff" stroke-width="4" opacity=".25"/>',
"p75-headset":f'<path d="M44 112V96a56 56 0 0 1 112 0v16" fill="none" stroke="{N}" stroke-width="10" stroke-linecap="round"/><rect x="30" y="104" width="28" height="48" rx="12" fill="{N}"/><rect x="142" y="104" width="28" height="48" rx="12" fill="{N}"/><rect x="36" y="116" width="10" height="24" rx="5" fill="{C}"/><path d="M50 150q6 24 44 24" fill="none" stroke="{D}" stroke-width="5" stroke-linecap="round"/><circle cx="98" cy="174" r="7" fill="{O}"/>',
"p73-monitor-segunda-tela":f'<rect x="28" y="40" width="144" height="98" rx="8" fill="{N}"/><rect x="36" y="48" width="128" height="80" rx="3" fill="{C}"/><path d="M36 128l44-48 30 30 20-20 34 38z" fill="#fff" opacity=".35"/><rect x="92" y="138" width="16" height="20" fill="{D}"/><rect x="66" y="156" width="68" height="10" rx="5" fill="{N}"/>',
"p74-mouse":f'<rect x="64" y="42" width="72" height="118" rx="36" fill="#fff" stroke="{N}" stroke-width="5"/><path d="M64 92h72M100 42v50" stroke="{N}" stroke-width="4"/><rect x="94" y="58" width="12" height="22" rx="6" fill="{O}"/>',
"p77-mouse-pad":f'<rect x="30" y="52" width="140" height="104" rx="14" fill="{N}"/><rect x="30" y="144" width="140" height="12" rx="6" fill="{O}"/><rect x="88" y="72" width="30" height="48" rx="15" fill="#fff"/><path d="M88 94h30M103 72v22" stroke="{N}" stroke-width="2.5"/>',
"p76-ring-light-pequena":f'<circle cx="100" cy="78" r="48" fill="none" stroke="{N}" stroke-width="20"/><circle cx="100" cy="78" r="48" fill="none" stroke="#fff" stroke-width="11"/><rect x="90" y="66" width="20" height="26" rx="4" fill="{O}"/><path d="M100 126v26M100 152l-30 18M100 152l30 18" stroke="{N}" stroke-width="7" stroke-linecap="round"/>',
"p78-suporte-para-notebook":f'<polygon points="44,120 160,152 44,152" fill="{D}"/><polygon points="44,120 160,152 160,158 44,158" fill="{N}" opacity=".0"/><g transform="translate(44 120) rotate(15.4)"><rect x="0" y="-9" width="118" height="9" rx="3" fill="{N}"/><g transform="rotate(-100)"><rect x="0" y="-5" width="84" height="10" rx="3" fill="{N}"/><rect x="6" y="-4" width="72" height="3" fill="{C}"/></g></g>',
"p72-teclado":f'<rect x="22" y="62" width="156" height="92" rx="10" fill="{N}"/>'+teclas,
"p71-toner-das-impressoras-127-te":f'<rect x="38" y="76" width="124" height="70" rx="10" fill="{N}"/><rect x="44" y="58" width="112" height="22" rx="11" fill="{G}" stroke="{D}"/><rect x="54" y="92" width="64" height="38" rx="4" fill="#fff"/><rect x="60" y="100" width="28" height="6" fill="{O}"/><rect x="60" y="112" width="44" height="6" fill="{C}"/><rect x="128" y="92" width="22" height="38" rx="4" fill="{P}"/>',
}
for k,v in S.items():
    open(os.path.join(os.path.dirname(__file__),"..","fotos",k+".svg"),"w").write(svg(v))
print(len(S),"ilustrações")
