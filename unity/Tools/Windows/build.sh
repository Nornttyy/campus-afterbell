#!/bin/sh
# Run with ZIG set to an absolute path or with zig on PATH.
# For a native Mono build use CampusBuild.Windows instead.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
project=$(cd "$here/../.." && pwd)
dest=$1
pkg=$2
: "${ZIG:=zig}"
expected=$(cat "$here/sha256.txt")
mkdir -p "$dest"
dest=$(cd "$dest" && pwd)
work=$(mktemp -d)
trap 'rm -f "$work/Game.ico" "$work/Game.rc" "$work/Game.res" "$work/WebView2.h" "$work/Loader.dll"; rmdir "$work"' EXIT
python3 - "$pkg" "$expected" "$work" "$project" <<'PY'
import sys,struct,zipfile,hashlib
from pathlib import Path
package,expected,work,project=sys.argv[1:]
if hashlib.sha256(Path(package).read_bytes()).hexdigest()!=expected: raise ValueError('WebView2 package mismatch')
work=Path(work)
with zipfile.ZipFile(package) as z:
 (work/'WebView2.h').write_bytes(z.read('build/native/include/WebView2.h'))
 (work/'Loader.dll').write_bytes(z.read('runtimes/win-x64/native/WebView2Loader.dll'))
data=(Path(project)/'Assets/Campus/Resources/Paper/face-boy.png').read_bytes()
x,y=struct.unpack('>II',data[16:24])
def resource(kind,key,data):
 # DWORD-aligned resource record. Package the original PNG without conversion.
 return struct.pack('<IIHHHHIHHII',len(data),32,65535,kind,65535,key,0,0x1030 if key else 0,0,0,0)+data+bytes((-len(data))%4)
group=struct.pack('<HHHBBBBHHIH',0,1,1,x%256,y%256,0,0,1,24,len(data),1)
(work/'Game.res').write_bytes(resource(0,0,b'')+resource(3,1,data)+resource(14,1,group))
PY
"$ZIG" cc -target x86_64-windows-gnu -std=c11 -O2 -s -I"$work" -I"$here" -municode -Wl,--subsystem,windows "$here/Player.c" "$work/Game.res" -luser32 -lshell32 -lgdi32 -lole32 -luuid -o "$dest/Campus Afterbell.exe"
cp "$work/Loader.dll" "$dest/WebView2Loader.dll"
cp "$project/ThirdParty/License-Microsoft.Web.WebView2.txt" "$dest/"
if test -n "${3:-}";then
 mkdir -p "$dest/CampusWeb"
 cp -R "$3"/. "$dest/CampusWeb/"
fi
file "$dest/Campus Afterbell.exe" "$dest/WebView2Loader.dll"

