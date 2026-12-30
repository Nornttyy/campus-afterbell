"""Offline package integrity checks on any host. No binary or VM is launched.
Arguments: player-folder browser-build-folder [WebView2.nupkg]
"""
from pathlib import Path
import sys,hashlib,struct,json,re,uuid,zipfile
ROOT=Path(__file__).resolve().parents[2]
win=Path(sys.argv[1]);web=Path(sys.argv[2]);wd=ROOT/'Tools/Windows'
def digest(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for buf in iter(lambda:f.read(1024*1024),b''): h.update(buf)
    return h.hexdigest()
def pe(path,gui=False,dll=False):
    data=path.read_bytes()
    def word(off):return struct.unpack_from('<H',data,off)[0]
    def number(off):return struct.unpack_from('<I',data,off)[0]
    n=number(0x3c);opt=n+24
    assert data[:2]==b'MZ' and data[n:n+4]==b'PE\0\0' and word(n+4)==0x8664,path
    assert word(opt)==0x20b and bool(word(n+22)&0x2000)==dll,path
    if gui:assert word(opt+68)==2 and number(opt+16)>0 and number(opt+112+8*2)>0,path
    sections=[]
    for i in range(word(n+6)):
        off=opt+word(n+20)+40*i
        size,rva,lenraw,raw=struct.unpack_from('<4I',data,off+8)
        assert raw+lenraw<=len(data),path
        sections.append((rva,lenraw,raw))
    def filepos(r):
        for va,size,raw in sections:
            if va<=r<va+size:return raw+(r-va)
        raise ValueError(path)
    def identifier(va):
        i=filepos(va)
        return data[i:data.index(b'\0',i)].decode('ascii')
    exports=set()
    if number(opt+112):
        exp=filepos(number(opt+112))
        num=number(exp+24)
        names=filepos(number(exp+32))
        exports={identifier(number(names+4*i)) for i in range(num)}
    imports=[]
    if number(opt+120):
        imp=filepos(number(opt+120))
        while number(imp+12):
            imports.append(identifier(number(imp+12)).lower());imp+=20
    return data,exports,imports
main,_,deps=pe(win/'Campus Afterbell.exe',gui=True)
loader,names,_=pe(win/'WebView2Loader.dll',dll=True)
assert 'CreateCoreWebView2EnvironmentWithOptions' in names
for string in ['https://campus-afterbell.example/','WebView2Loader.dll','CampusWeb']:
    assert string.encode('utf-16le') in main,string
vm,exports,_=pe(ROOT/'Assets/Plugins/Windows/x86_64/CampusRules.dll',dll=True)
assert {'campus_new','campus_init','campus_step','campus_drop'}<=exports
check=win/'CampusWeb'
files=lambda base:{f.relative_to(base).as_posix():digest(f) for f in base.rglob('*') if f.is_file() and not f.name.startswith('.')}
before,after=files(web),files(check)
assert after==before,sorted(k for k in before.keys()|after.keys() if before.get(k)!=after.get(k))
assert before['rules.js']==digest(ROOT/'Assets/Campus/Resources/Rules.txt')
for file in ['index.html','app-icon.png','rules.js','local-audio.js','streams.js','room-worker.js','peers.js','Build/Web.framework.js','Build/Web.loader.js','Build/Web.data','Build/Web.wasm']:
    assert file in after and (check/file).stat().st_size>0,file
assert (check/'Build/Web.wasm').read_bytes()[:8]==b'\x00asm\x01\0\0\0'
assert 'StreamingAssets/Campus/items.camp' in after
assert len([f for f in after if f.endswith('.geom')])==8
assert len([f for f in after if f.endswith('.camp') and not f.endswith('/items.camp')])==33
verified=0
if len(sys.argv)>3:
    package=Path(sys.argv[3])
    assert digest(package)==(wd/'sha256.txt').read_text().strip()
    with zipfile.ZipFile(package) as z:
        assert loader==z.read('runtimes/win-x64/native/WebView2Loader.dll')
        header=z.read('build/native/include/WebView2.h').decode('utf-8-sig')
    source=(wd/'Player.c').read_text()
    guids={k:uuid.UUID(v) for v,k in re.findall(r'MIDL_INTERFACE\("([-0-9a-fA-F]+)"\)\s+(\w+)\s*:',header)}
    matches=re.findall(r'CALLBACK_OBJECT\(\w+,(ICore\w+),([^\n]+?)\);',source)
    matches.append(('ICoreWebView2_3',re.search(r'GUID web3=(.*);',source)[1]))
    for name,expr in matches:
        ints=[int(v,16) for v in re.findall(r'0x[\da-fA-F]+',expr)]
        guid=uuid.UUID(bytes=struct.pack('>IHH8B',*ints))
        assert guid==guids[name],(name,guid,guids[name])
        verified+=1
    assert verified==5
print(json.dumps(dict(x64=True,gui=True,imports=deps,dll_api=True,interfaces=verified,identicalFiles=len(before),nativeWindowsPlayer=False,executed=False)))

