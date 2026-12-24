#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ $# -ne 1 ]];then echo 'Usage: scripts/build-release.sh NEW_DEST_DIR' >&2;exit 1;fi
DEST="$1"
NODE_VER="${NODE_VERSION:-v24.23.0}"
[[ "$NODE_VER" =~ ^v24\.[0-9]+\.[0-9]+$ ]] || { echo 'Use a pinned Node 24.x version.' >&2;exit 1; }
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
python3 "$ROOT/scripts/source-release.py" "$WORK/source"
ZIP="$WORK/node.zip"
NAME="node-$NODE_VER-win-x64.zip"
BASE="https://nodejs.org/dist/$NODE_VER"
if [[ -n "${NODE_ARCHIVE:-}" ]];then cp -- "$NODE_ARCHIVE" "$ZIP";else curl --proto '=https' --proto-redir '=https' --fail --location --max-time 180 "$BASE/$NAME" -o "$ZIP";fi
curl --proto '=https' --proto-redir '=https' --fail --location --max-time 30 "$BASE/SHASUMS256.txt" -o "$WORK/SHASUMS256.txt"
python3 - "$WORK" "$DEST" "$NODE_VER" "$NAME" <<'PY'
import sys,zipfile,hashlib,json,pathlib,shutil,re
work,dest,version,name=pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]),sys.argv[3],sys.argv[4]
checks=[line.split()[0] for line in (work/'SHASUMS256.txt').read_text().splitlines() if len(line.split())==2 and line.split()[1]==name]
assert len(checks)==1 and re.fullmatch('[0-9a-fA-F]{64}',checks[0]),'Missing official checksum'
nodezip=work/'node.zip'
with nodezip.open('rb') as f: digest=hashlib.file_digest(f,'sha256').hexdigest()
assert digest.lower()==checks[0].lower(),'Runtime archive checksum mismatch'
out=work/'local-portal-win-x64.zip'
with zipfile.ZipFile(work/'source/local-portal-source.zip') as source,zipfile.ZipFile(nodezip) as runtime,zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as pkg:
    for n in source.namelist():pkg.writestr(n,source.read(n))
    prefix='node-'+version+'-win-x64/'
    for n,new in [('node.exe','runtime/node.exe'),('LICENSE','runtime/LICENSE-node.txt')]:
      data=runtime.read(prefix+n)
      if not data:raise SystemExit('Incomplete runtime')
      pkg.writestr('local-portal/'+new,data)
    pkg.writestr('local-portal/runtime/ORIGIN.txt',f'Official Node.js {version} Windows x64\nhttps://nodejs.org/dist/{version}/{name}\nSHA256 of official archive: {digest}\n')
with zipfile.ZipFile(out) as pkg:
    assert pkg.testzip() is None and 'local-portal/runtime/LICENSE-node.txt' in pkg.namelist()
dest.mkdir(exist_ok=False,parents=False)
for n in ['local-portal-source.zip','SOURCE_COMMIT','source-manifest.json']:shutil.copy2(work/'source'/n,dest/n)
shutil.copy2(out,dest/out.name)
with (dest/'SHA256SUMS').open('w') as sums:
  for file in sorted(dest.glob('*.zip')):
    with file.open('rb') as f: sums.write(hashlib.file_digest(f,'sha256').hexdigest()+'  '+file.name+'\n')
print('Verified source and Windows portable archive; execute on Windows before release.')
PY
