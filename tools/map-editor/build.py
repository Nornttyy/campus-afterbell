"""Build the offline Mac application. Usage: python3 tools/map-editor/build.py /path/to/校园地图编辑器.app"""
import argparse
import plistlib
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

source = Path(__file__).resolve().parent
game = source.parents[1] / "dist"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
args = parser.parse_args()
destination = args.output.resolve()
if destination.suffix not in (".app", ".zip") or destination.exists():
    parser.error("请选择尚不存在的 .app 或 .zip 输出路径")
destination.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as temp:
    bundle = Path(temp) / (destination.stem + ".app")
    contents = bundle / "Contents"
    binary = contents / "MacOS" / "CampusStudio"
    binary.parent.mkdir(parents=True)
    cache = Path(temp) / "swift-cache"
    subprocess.run(["xcrun", "swiftc", "-O", "-module-cache-path", str(cache), str(source/"Studio.swift"), "-o", str(binary)], check=True)
    resources = contents/"Resources"
    shutil.copytree(source/"studio", resources/"studio")
    dep = resources/"game"
    dep.mkdir()
    for path in game.glob("*.js"):
        shutil.copy2(path, dep/path.name)
    shutil.copytree(game/"vendor", dep/"vendor")
    shutil.copytree(game/"assets", dep/"assets", ignore=shutil.ignore_patterns("audio", ".DS_Store"))
    (contents/"Info.plist").write_bytes(plistlib.dumps(dict(
        CFBundleName="校园地图编辑器", CFBundleDisplayName="校园地图编辑器",
        CFBundleIdentifier="io.github.nornttyy.CampusMapStudio", CFBundleExecutable="CampusStudio",
        CFBundlePackageType="APPL", CFBundleShortVersionString="1.0", CFBundleVersion="1",
        CFBundleDevelopmentRegion="zh_CN", NSHighResolutionCapable=True,
        NSAppTransportSecurity={"NSAllowsLocalNetworking":True},
    )))
    subprocess.run(["xattr", "-cr", str(bundle)], check=True)
    subprocess.run(["codesign", "--force", "--sign", "-", str(bundle)], check=True)
    subprocess.run(["codesign", "--verify", "--strict", str(bundle)], check=True)
    if destination.suffix == ".zip":
        # Keep executable permissions while leaving behind Finder/iCloud metadata.
        archive = Path(temp) / destination.name
        with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=3) as package:
            for path in sorted(bundle.rglob("*")):
                if path.is_file():
                    package.write(path, path.relative_to(bundle.parent))
        shutil.copyfile(archive, destination)
    else:
        destination.mkdir()
        for path in sorted(bundle.rglob("*")):
            target = destination / path.relative_to(bundle)
            if path.is_dir():
                target.mkdir()
            else:
                shutil.copyfile(path, target)
                target.chmod(path.stat().st_mode & 0o777)
        subprocess.run(["codesign", "--verify", "--strict", str(destination)], check=True)
print(destination)
