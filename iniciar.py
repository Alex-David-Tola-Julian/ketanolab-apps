from pathlib import Path
import sqlite3
ROOT = Path(__file__).resolve().parent
KEYS = 'requisitos revision pruebas dependencias respaldo privacidad autorizacion'.split()
PRODUCTS = ['Agenda de ferias','Catálogo de talleres','Panel de obras','Registro de mentorías','Directorio de expositores','Agenda de visitas','Biblioteca técnica','Portal de proyectos']
def init():
    with sqlite3.connect(ROOT/'data'/'releases.sqlite') as db:
        fields = ', '.join(f'{k} INTEGER NOT NULL CHECK({k} IN (0,1))' for k in KEYS)
        db.execute(f'CREATE TABLE IF NOT EXISTS releases(codigo TEXT PRIMARY KEY, producto TEXT NOT NULL, version TEXT NOT NULL, {fields})')
        for i in range(128):
            flags=[int(bit) for bit in f'{i:07b}']
            db.execute('INSERT OR IGNORE INTO releases VALUES (?,?,?,?,?,?,?,?,?,?)',(f'KL-{i+1:03}',PRODUCTS[i%8],f'1.{i//8}.0',*flags))
if __name__=='__main__': init()
