import csv,io,json,socket,sys,time,subprocess,urllib.request,urllib.error
from pathlib import Path
from contextlib import ExitStack
from iniciar import ROOT,KEYS,PRODUCTS,init
urllib.request.install_opener(urllib.request.build_opener(urllib.request.ProxyHandler({})))
def start(stack,php,root):
    with socket.socket() as s:
        s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    proc=subprocess.Popen([php,'-S',f'127.0.0.1:{port}','-t',str(root)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    stack.callback(proc.wait);stack.callback(proc.terminate)
    url=f'http://127.0.0.1:{port}/'
    for _ in range(50):
        try: urllib.request.urlopen(url,timeout=2).close();return url
        except urllib.error.URLError: time.sleep(.1)
    raise RuntimeError('Servidor no disponible')
def fetch(base,query):
    with urllib.request.urlopen(base+query,timeout=5) as r:return list(csv.reader(io.StringIO(r.read().decode())))
def main():
    init();ev=ROOT/'evidencia';ev.mkdir(exist_ok=True);cases=[]
    with ExitStack() as stack:
        a,b=[start(stack,sys.argv[1] if len(sys.argv)>1 else 'php',ROOT/d) for d in ['public','interno']]
        for i in range(128):
            code=f'KL-{i+1:03}';q='?formato=csv&codigo='+code
            p=fetch(a,q);r=fetch(b,q);flags=f'{i:07b}'
            labels=['Requisitos aprobados','Revisión independiente','Pruebas aceptadas','Dependencias revisadas','Restauración verificada','Datos publicables','Autorización de entrega']
            miss=[v for v,f in zip(labels,flags) if f=='0']
            base=[code,PRODUCTS[i%8],f'1.{i//8}.0']
            assert p[1:]==([] if miss else [base]) and len(p[0])==3
            assert r[1:]==[base+['Retener' if miss else 'Liberar',', '.join(miss)]]
            cases.append(dict(code=code,producto=base[1],version=base[2],flags=flags,missing=miss,publicas=len(p)-1,internas=len(r)-1,decision=r[1][3]))
        for name,url,n in [('catalogo',a,1),('registro',b,128)]:
            rows=fetch(url,'?formato=csv');assert len(rows)==n+1
            with (ev/(name+'.csv')).open('w',newline='',encoding='utf-8-sig') as f:csv.writer(f).writerows(rows)
            assert not fetch(url,'?formato=csv&codigo=KL-999')[1:]
            try:urllib.request.urlopen(url+'?codigo=abc',timeout=2);raise AssertionError()
            except urllib.error.HTTPError as e:assert e.code==400
    (ev/'casos.json').write_text(json.dumps(cases,indent=2,ensure_ascii=False),'utf8')
    print(len(cases),'pares de respuestas conciliados')
if __name__=='__main__':main()

