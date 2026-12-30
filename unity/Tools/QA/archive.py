"""Package the standalone build outputs without the Unity import cache or QA saves."""
import argparse, os, shutil, subprocess, tempfile, zipfile
from pathlib import Path
project=Path(__file__).resolve().parents[2]
tools=project/'Tools'
parser=argparse.ArgumentParser()
parser.add_argument('--mac',type=Path,help='verified macOS .app')
parser.add_argument('--web',type=Path,help='Unity WebGL build directory')
parser.add_argument('--win',type=Path,help='compiled WebView2 distribution')
parser.add_argument('--windowsPlayer',type=Path,help='native Unity Windows player folder')
parser.add_argument('--src',action='store_true')
parser.add_argument('--out',type=Path,required=True)
args=parser.parse_args()
out=args.out.resolve()
out.mkdir(parents=True,exist_ok=True)
def ignored(path):
    return any(x.startswith('._') or x in ('__pycache__','.DS_Store','.idea','.git','.vs','node_modules') for x in path.parts) or path.suffix in ('.pyc','.pyo')
def files(base,prefix=''):
    for p in sorted(base.rglob('*')):
        rel=p.relative_to(base)
        if ignored(rel) or not p.is_file():continue
        assert not p.is_symlink(),p
        yield p,(Path(prefix)/rel).as_posix()
def instructions(header,body):
    return ('\ufeff'+header+'\n'+body.strip()+'\n\n'+(tools/'Server/Play.txt').read_text(encoding='utf8')).replace('\n','\r\n').encode()
licenses=list(files(project/'ThirdParty','ThirdParty'))+[(tools/'LICENSE-QuickJS.txt','ThirdParty/LICENSE-QuickJS.txt')]
def archive(tag,folder,paths,readme=None):
    result=out/('Campus-Afterbell-'+tag+'.zip')
    tmp=result.with_suffix('.partial')
    seen=set()
    with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3,allowZip64=True) as z:
        for source,path in paths:
            if path.lower() in seen:raise ValueError('duplicate path '+path)
            seen.add(path.lower())
            method=zipfile.ZIP_STORED if source.suffix in ('.camp','.geom','.rig','.tex','.mp3','.mp4','.m4a','.ogg','.webp','.png') else zipfile.ZIP_DEFLATED
            z.write(source,folder+'/'+path,compress_type=method)
        if readme:z.writestr(folder+'/Start Here.txt',readme)
    with zipfile.ZipFile(tmp) as z:assert z.testzip() is None
    os.replace(tmp,result)
    print(tag,len(seen),'files',result.stat().st_size,flush=True)
if args.mac:
    app=args.mac.resolve()
    assert (app/'Contents/MacOS/Campus Afterbell').is_file()
    final=out/'Campus-Afterbell-Mac.zip'
    tmp=out/'Campus-Afterbell-Mac.partial.zip'
    with tempfile.TemporaryDirectory() as d:
        root=Path(d)/'Campus Afterbell'
        root.mkdir()
        subprocess.run(['ditto','--noextattr','--norsrc',str(app),str(root/app.name)],check=True)
        subprocess.run(['codesign','--verify','--deep','--strict',str(root/app.name)],check=True)
        for p,name in licenses:
            (root/name).parent.mkdir(exist_ok=True)
            shutil.copyfile(p,root/name)
        (root/'Start Here.txt').write_bytes(instructions('Mac  •  Unity 通用版','''
完整解压后，打开 Campus Afterbell.app。单人模式不需要另装 Unity 或 Node。
支持 Apple 芯片与 Intel 架构，使用本地临时签名，未做 Apple 公证。若系统拦截，请先核对压缩包校验值和来源。
'''))
        subprocess.run(['ditto','-c','-k','--norsrc','--keepParent',str(root),str(tmp)],check=True)
        unpack=Path(d)/'checked'
        subprocess.run(['ditto','-x','-k',str(tmp),str(unpack)],check=True)
        subprocess.run(['codesign','--verify','--deep','--strict',str(unpack/root.name/app.name)],check=True)
    os.replace(tmp,final)
    print('Mac verify',final.stat().st_size,flush=True)
if args.web:
    assert (args.web/'Build/Web.wasm').is_file()
    play=tools/'Server'
    server=[(play/'Start.command','Start.command'),(play/'Start.cmd','Start.cmd'),(play/'rooms.mjs','Server/rooms.mjs'),(play/'local.py','Server/local.py')]
    archive('Browser','Campus Browser',list(files(args.web,'Web'))+server+licenses,instructions('浏览器  •  Unity WebGL','''
完整解压。Mac 双击 Start.command，Windows 双击 Start.cmd。启动需要 Node.js 18+ 或 Python 3.8+ 其中一个，游戏不需要安装 Unity。
也可以在本目录打开终端，运行 node Server/rooms.mjs --open 或 python3 Server/local.py --open。地址以终端打印为准。
保持启动窗口开启，用启用了硬件加速和 WebGL 2 的浏览器打开网页。直接双击 index.html 时浏览器无法加载游戏数据。
如果部署到网站，原样上传 Web 目录内的文件。服务器要给 .wasm 文件设置 application/wasm，保留二进制文件和视频的原始字节。
'''))
if args.win:
    assert (args.win/'Campus Afterbell.exe').is_file() and (args.win/'CampusWeb/Build/Web.wasm').is_file()
    archive('Windows-x64-WebView2','Campus Windows',list(files(args.win))+licenses,instructions('Windows x64  •  Unity WebGL 桌面版','''
完整解压后运行 Campus Afterbell.exe。保留旁边的 CampusWeb 目录和 WebView2Loader.dll。
此包由本地窗口承载 Unity WebGL。需要 Microsoft Edge WebView2 Runtime 和支持 WebGL 2 的显卡驱动。
微软运行时下载页 https://developer.microsoft.com/microsoft-edge/webview2/
此包未签名，仅完成离线检查，未在 Windows 系统中启动。
'''))
if args.windowsPlayer:
    assert (args.windowsPlayer/'UnityPlayer.dll').is_file() and (args.windowsPlayer/'Campus Afterbell.exe').is_file()
    archive('Windows-x64','Campus Windows',[(p,k) for p,k in files(args.windowsPlayer) if 'DoNotShip' not in k]+licenses,instructions('Windows x64  •  Unity Player','完整解压后打开 Campus Afterbell.exe。保留同目录里的依赖和游戏数据。此包仅完成离线检查。'))
if args.src:
    paths=[(project/a,a) for a in ('.gitignore','README.md')]
    for part in ('Assets','Packages','ProjectSettings','Tools','ThirdParty'):
        paths.extend(files(project/part,part))
    archive('Unity-Source','Campus-Afterbell-Unity',paths)
