#!/usr/bin/env python3
# =============================================================================
# DODGE — tools/empacotar.py
# Monta o .zip pra subir no CrazyGames (ou em qualquer portal de jogos HTML5):
# só o index.html e os scripts que ele carrega — nada de testes, ferramentas,
# documentos ou o neon arquivado. Confere se todo arquivo citado existe.
# Uso:  python3 tools/empacotar.py      → dist/dodge-<versão>.zip
# =============================================================================
import os
import re
import sys
import zipfile

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html = open(os.path.join(raiz, 'index.html'), encoding='utf8').read()
scripts = re.findall(r'<script src="([^"]+)"', html)
if not scripts:
    sys.exit('index.html sem scripts?')
faltando = [s for s in scripts if not os.path.isfile(os.path.join(raiz, s))]
if faltando:
    sys.exit('faltam arquivos: ' + ', '.join(faltando))
if any('://' in s for s in scripts):
    sys.exit('o index.html carrega script de fora (o portal não deixa): ' + ', '.join(s for s in scripts if '://' in s))

config = open(os.path.join(raiz, 'config.js'), encoding='utf8').read()
versao = re.search(r"versao: '([^']+)'", config).group(1)
destino = os.path.join(raiz, 'dist')
os.makedirs(destino, exist_ok=True)
saida = os.path.join(destino, 'dodge-' + versao + '.zip')

arquivos = ['index.html'] + scripts
with zipfile.ZipFile(saida, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for a in arquivos:
        z.write(os.path.join(raiz, a), a)

total = sum(os.path.getsize(os.path.join(raiz, a)) for a in arquivos)
print('%d arquivos, %.0f KB (%.0f KB compactado) → %s' % (len(arquivos), total / 1024, os.path.getsize(saida) / 1024, os.path.relpath(saida, raiz)))
