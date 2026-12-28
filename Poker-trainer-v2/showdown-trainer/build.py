"""Assemble src/ into the single-file index.html.  Run: python3 build.py"""
from pathlib import Path
src = Path(__file__).parent / 'src'
read = lambda name: (src / name).read_text(encoding='utf-8')
page = read('page.html').replace('ask Claude follow-up questions about each decision, ', '')
page = page.replace('/*DATA*/', 'const DATA=' + read('data.json') + ';')
page = page.replace('/*ENGINE*/', read('types.js') + read('engine.js') + read('explain.js') + read('ranges.js'))
page = page.replace('/*UI*/', read('chat.js') + read('ui.js'))
(src.parent / 'index.html').write_text(page, encoding='utf-8')
print('built index.html')
