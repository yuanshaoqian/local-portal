#!/usr/bin/env python3
"""Export the reviewed committed source only; never export runtime data or Git history."""
from pathlib import Path, PurePosixPath
from io import BytesIO
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha256
import subprocess, sys, json, re
root = Path(__file__).resolve().parents[1]
def git(*args):
    return subprocess.check_output(['git','-C',str(root),*args])
if len(sys.argv)!=2:
    raise SystemExit('Usage: python3 scripts/source-release.py NEW_DESTINATION_DIR')
if git('status','--porcelain','--untracked-files=no').strip():
    raise SystemExit('Commit the reviewed changes before building.')
rev=git('rev-parse','HEAD').decode().strip()
entries={}
for row in git('ls-tree','-r','-z',rev).split(b'\0'):
    if row:
        meta,name=row.split(b'\t',1); entries[name.decode()]=meta.decode().split()
names=[n for n in git('show',f'{rev}:release-files.txt').decode().splitlines() if n and not n.startswith('#')]
if not names or len(names)!=len(set(names)) or set(names)!=set(entries):
    raise SystemExit('Release allowlist must exactly match the reviewed tracked tree.')
buf=BytesIO(); allowed={}; review=[]
with ZipFile(buf,'w') as z:
    for n in sorted(names):
        p=PurePosixPath(n)
        if p.is_absolute() or n!=p.as_posix() or '..' in p.parts or '\\' in n or ':' in n or any(x in ('.git','data','uploads','backups','dist','node_modules') for x in p.parts):
            raise SystemExit('Unexpected path: '+n)
        mode,typ,oid=entries[n]
        if typ!='blob' or mode not in ('100644','100755'):
            raise SystemExit('Non-regular source: '+n)
        b=git('cat-file','blob',oid)
        screenshots={'docs/screenshots/desktop-en.png','docs/screenshots/desktop-zh.png','docs/screenshots/settings-en.png','docs/screenshots/mobile-en.png'}
        if n in screenshots:
            import struct
            if len(b)<33 or len(b)>2*1024*1024 or b[:8]!=bytes.fromhex('89504e470d0a1a0a') or b[12:16]!=b'IHDR':raise SystemExit('Invalid screenshot: '+n)
            width,height=struct.unpack('>II',b[16:24])
            if not (1<=width<=2048 and 1<=height<=2048):raise SystemExit('Screenshot dimensions invalid: '+n)
            text=''
        else:
            try: text=b.decode('utf8')
            except UnicodeError: raise SystemExit('Unexpected binary: '+n)
        # Fail on likely key material and real private-network literals; fixtures use loopback/reserved example domains.
        if re.search(r'-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{20,})',text):
            raise SystemExit('Potential credential in '+n)
        if re.search(r'(?<![\d.])(?:192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?![\d.])',text):
            raise SystemExit('Private IP literal in '+n)
        key='local-portal/'+n
        zi=ZipInfo(key);zi.create_system=3;zi.external_attr=int(mode,8)<<16
        z.writestr(zi,b,compress_type=ZIP_DEFLATED)
        allowed[key]=sha256(b).hexdigest()
        review.append({'path':n,'sha256':allowed[key],'bytes':len(b)})
buf.seek(0)
with ZipFile(buf) as z:
    if set(z.namelist())!=set(allowed) or z.testzip() or any(sha256(z.read(k)).hexdigest()!=v for k,v in allowed.items()):
        raise SystemExit('Archive verification failed')
out=Path(sys.argv[1]).resolve();out.mkdir(exist_ok=False,parents=False)
data=buf.getvalue();artifact=out/'local-portal-source.zip';artifact.write_bytes(data)
(out/'SHA256SUMS').write_text(f'{sha256(data).hexdigest()}  {artifact.name}\n',encoding='ascii')
(out/'SOURCE_COMMIT').write_text(rev+'\n',encoding='ascii')
(out/'source-manifest.json').write_text(json.dumps(review,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Verified source archive:',artifact.name,len(review),'files')
