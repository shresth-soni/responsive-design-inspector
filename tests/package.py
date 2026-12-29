"""Package only runtime assets in a reproducible archive."""
from pathlib import Path
import zipfile,json,hashlib,sys
root=Path(__file__).resolve().parents[1]
ext=root/'extension'
version=json.loads((ext/'manifest.json').read_text())['version']
dest=Path(sys.argv[1]) if len(sys.argv)>1 else root/f'responsive-design-inspector-{version}.zip'
with zipfile.ZipFile(dest,'w') as z:
    for f in sorted(ext.rglob('*')):
        if f.is_file():
            path=f.relative_to(ext).as_posix()
            assert f.suffix in {'.js','.mjs','.html','.css','.json','.png','.svg','.txt'}
            z.writestr(zipfile.ZipInfo(path),f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
print(dest, dest.stat().st_size,'bytes',hashlib.sha256(dest.read_bytes()).hexdigest())
