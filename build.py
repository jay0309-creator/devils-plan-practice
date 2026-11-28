# src/ 와 data/ 를 합쳐 한 파일짜리 index.html 을 만듭니다: python3 build.py
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(p, encoding='utf-8').read()
strip = lambda s, name: s.replace("if (typeof module !== 'undefined') module.exports = { %s };" % name, "")
logic = '\n'.join([strip(rd('src/logic.js'), 'PG, GR, EQ'), strip(rd('src/wg_logic.js'), 'WG'), strip(rd('src/sc_logic.js'), 'SC'), rd('data/kw_data.js'), strip(rd('src/hw_logic.js'), 'HW')])
ui = '\n'.join(rd('src/' + f) for f in ['wg_ui.js', 'sc_ui.js', 'hw_ui.js', 'ui.js'])
t = rd('src/template.html').replace('/*STYLE*/', rd('src/style.css')).replace('/*LOGIC*/', logic).replace('/*UI*/', ui)
open('index.html', 'w', encoding='utf-8').write(t)
print(len(t.encode()), 'bytes')
