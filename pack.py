from pathlib import Path as P
def js(name,id='',typ='text/javascript'):
 s=P(name+'.js').read_text(encoding='utf-8').replace('</script',r'<\/script')
 return f'<script id="{id}" type="{typ}">'+s+'\n</script>\n'
s=P('source.html').read_text(encoding='utf-8').replace('<!--libraries-->',js('math','mathjs')+js('tex')+js('cas','casjs','text/plain')+js('worker','worker','text/plain'))
P('Calc991/Calculator.html').write_text(s,encoding='utf-8')
