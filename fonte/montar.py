"""Gera ../index.html a partir de app-base.html + supabase-shim.js.
Uso (na pasta fonte):  python3 -I montar.py"""
import re, os
aqui = os.path.dirname(os.path.abspath(__file__))
h = open(os.path.join(aqui, 'app-base.html'), encoding='utf-8').read()
shim = open(os.path.join(aqui, 'supabase-shim.js'), encoding='utf-8').read()

# cabeçalho: sem meta do Claude; com ícones, manifesto e cor do tema
h = re.sub(r'<meta name="claude:search"[^\n]*\n', '', h)
extra = ('<meta name="theme-color" content="#0d6b73">\n'
         '<meta name="apple-mobile-web-app-capable" content="yes">\n'
         '<meta name="apple-mobile-web-app-title" content="Estoque">\n'
         '<link rel="manifest" href="manifest.webmanifest">\n'
         '<link rel="icon" href="icon.svg" type="image/svg+xml">\n'
         '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n')
alvo = '<title>Estoque do escritório</title>\n'
assert h.count(alvo) == 1
h = h.replace(alvo, alvo + extra)

# ajustes de texto e de regra
a = 'Peça acesso de colaborador ao responsável.'
assert h.count(a) == 1
h = h.replace(a, 'Peça ao responsável para liberar o seu acesso como editor.')
a = 'else if(m.tipo==="ajuste" && m.obs!=="Saldo inicial") aj+=q;'
assert h.count(a) == 1
h = h.replace(a, 'else if(m.tipo==="ajuste" && String(m.obs||"").indexOf("Saldo inicial")!==0) aj+=q;')

# biblioteca e camada de dados, antes do script principal
marca = '\n<script>\n(function(){\n"use strict";'
assert h.count(marca) == 1
h = h.replace(marca, '\n<script src="vendor/supabase.js"></script>\n' + shim + marca)
open(os.path.join(aqui, '..', 'index.html'), 'w', encoding='utf-8').write(h)
print('index.html gerado:', len(h), 'bytes')
