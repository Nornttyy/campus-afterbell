# 校园课堂 · Campus Afterbell 4.10.1

[在线打开 Unity 版](https://nornttyy.github.io/campus-afterbell/unity/) · [下载 macOS、Windows 和离线包](https://github.com/Nornttyy/campus-afterbell/releases/tag/unity-v4.10.1) · [原网页版](https://nornttyy.github.io/campus-afterbell/)

本版修正了普通教室、阶梯教室、停电教室、考试教室、食堂、火锅教室和大扫除的桌椅金属。钢管随镜头反射窗户，钢管接头、脚套上沿和抽屉折边保留局部阴影。倒放的椅子和拉开的抽屉共用物件局部坐标。

游戏项目由原网页项目移植。Unity 负责场景、角色渲染、输入、界面、特效与资源装载。玩法逻辑继续执行同一份规则，保留手感和网络协议。原网页项目和 Unity 工程独立。

## 直接运行

安装包随附的 `Start Here.txt` 和工程中的 [操作说明](Tools/Server/Play.txt) 包含键位、工坊和多人房间用法。

- **macOS**　推荐用 DMG，将应用拖入「应用程序」。通用二进制同时包含 arm64 和 x86_64。本地临时签名，无 Apple 公证。若使用 ZIP，解压到非同步的本机目录，云盘附加的 Finder 属性可能影响严格验签。
- **Windows x64**　解压整个 WebView2 包，运行 `Campus Afterbell.exe`，保留旁边的 `CampusWeb` 和 `WebView2Loader.dll`。它使用 Unity WebGL 和本机 Microsoft Edge WebView2 Runtime。本次 Windows 包只做构建与离线检查，未启动虚拟机。
- **浏览器**　解压后双击 Mac 的 `Start.command` 或 Windows 的 `Start.cmd`，使用本地 Node.js 18+ 或 Python 3.8+。也可在该目录执行 `node Server/rooms.mjs --open`。默认只监听本机。静态部署用完整 `Web` 目录，按 `application/wasm` 提供 wasm 文件。浏览器需要 WebGL 2 和 WebAssembly，音频需要首次用户操作。关闭浏览器不会自动结束后台服务，可在启动窗口按 Ctrl+C。
- **自建联机**　用浏览器包的 Node.js 服务器，局域网用 `node Server/rooms.mjs --lan`。服务器打印的局域网地址可填到各客户端的「房间服务器」。只在可信局域网使用。Python 只提供静态网页。默认点对点模式依赖可达的信令服务和双方的网络环境。语音和公网质量仍需多设备验证。点歌使用本机自选文件，音乐不会上传或随安装包分发。

## 打开工程

用 Unity Hub 打开含本文件的目录。版本为 **6000.3.20f1**，渲染使用内置管线、线性色彩空间。打开 [Play.unity](Assets/Campus/Scenes/Play.unity)，点 Play。首次导入会生成 Library。工程已经包含游戏所需的规则、材质、音效、插件和场景数据，普通构建无需原网页目录，无需 npm。请将工程放在可写的普通本机目录中。

构建使用 Unity 顶部的 **Campus → Build** 菜单，并为对应目标安装同版本的构建支持。每次构建会重新创建单入口场景，游戏内容从运行时代码及数据生成。请在调整场景前另存副本。

| 目标 | 方法 | 输出 |
|---|---|---|
| macOS 通用版 | CampusBuild.Mac | Builds/macOS/Campus Afterbell.app |
| Unity 原生 Windows x64 | CampusBuild.Windows | Builds/Windows/Campus Afterbell.exe |
| Unity WebGL | CampusBuild.Browser | Builds/Web/index.html |

使用 `CAMPUS_BUILDS` 可覆盖输出根目录。以下示例从工程根目录运行。

```sh
unity="/Applications/Unity/Hub/Editor/6000.3.20f1/Unity.app/Contents/MacOS/Unity"
"$unity" -batchmode -nographics -quit -projectPath "$PWD" -buildTarget StandaloneOSX -executeMethod CampusBuild.Mac -logFile "$PWD/mac.log"
"$unity" -batchmode -nographics -quit -projectPath "$PWD" -buildTarget WebGL -executeMethod CampusBuild.Browser -logFile "$PWD/browser.log"
CAMPUS_WEB_ROOT="$PWD/Builds/Web" node Tools/Server/rooms.mjs --open
```

在具备 Windows Build Support (Mono) 的机器上使用 `-buildTarget StandaloneWindows64 -executeMethod CampusBuild.Windows` 构建原生 Player。本次开发机已安装 macOS 和 WebGL 组件，Windows 目标组件下载端点未提供可用文件。当前 Windows WebView2 包由 [Windows/build.sh](Tools/Windows/build.sh) 构建，依赖 Zig 和 [WebView2 NuGet 包](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4443.33)，版本和归档校验值见同目录的 version.txt、sha256.txt。运行此命令不会启动 Windows。

```sh
sh Tools/Windows/build.sh "$PWD/Builds/Windows-Web" "/path/to/webview2.nupkg" "$PWD/Builds/Web"
python3 Tools/QA/windows.py Builds/Windows-Web Builds/Web "/path/to/webview2.nupkg"
```

## 代码和素材

| 路径 | 用途 |
|---|---|
| [CampusGame.cs](Assets/Campus/Runtime/CampusGame.cs)、[Rules.cs](Assets/Campus/Runtime/Rules.cs) | 游戏入口、世界状态、平台间规则调用 |
| [Tools/Rules](Tools/Rules) 和 [Tools/WebSources](Tools/WebSources) | 玩法、交互和联机代码以及编译所用的原项目脚本快照 |
| [Stage.cs](Assets/Campus/Runtime/Stage.cs)、[Streams.cs](Assets/Campus/Runtime/Streams.cs) | 33 套场景骨架、随机桌位和交互部件。启动时按需装载 |
| [Company.cs](Assets/Campus/Runtime/Company.cs)、[Character.cs](Assets/Campus/Runtime/Character.cs)、[FirstPerson.cs](Assets/Campus/Runtime/FirstPerson.cs) | 骨骼帧、上下半身动作、握持、角色和第一人称 |
| [finishes.py](Tools/finishes.py) 和 [PropDetail.cginc](Assets/Campus/Shaders/PropDetail.cginc) | 沿罐身横向重复的标签、线性空间的法线和材质通道 |
| [ToolPose.cs](Assets/Campus/Runtime/ToolPose.cs) | 扫帚和搋子双手握点、手臂逆向运动学、第一人称与旁观姿态 |
| [Street.cs](Assets/Campus/Runtime/Street.cs) 和 [road.mjs](Tools/Rules/road.mjs) | 大巴按实际行程更换窗外街区，回站与电梯门板同步 |
| [Grounding.cs](Assets/Campus/Runtime/Grounding.cs)、[Sun.cs](Assets/Campus/Runtime/Sun.cs)、[Shaders](Assets/Campus/Shaders) | 接触阴影、局部光场、手电遮挡、材质响应和显示映射 |
| [Effects.cs](Assets/Campus/Runtime/Effects.cs)、[Fragments.cs](Assets/Campus/Runtime/Fragments.cs)、[Spells.cs](Assets/Campus/Runtime/Spells.cs) | 投掷、碎屑、遮挡、工坊特效和特写 |
| [Controls.cs](Assets/Campus/Runtime/Controls.cs)、[Touch.cs](Assets/Campus/Runtime/Touch.cs)、[Preferences.cs](Assets/Campus/Runtime/Preferences.cs) | 按键、触屏编辑、画面与音效设置 |
| [Connections.cs](Assets/Campus/Runtime/Connections.cs)、[AppleTransport.m](Tools/AppleTransport.m)、[Server](Tools/Server) | 房间和网络传输 |
| [StreamingAssets/Campus](Assets/StreamingAssets/Campus) | 场景和交互物 .camp、角色动画 .rig、贴图 .tex、机房内视频 |
| [ThirdParty](ThirdParty) | 第三方许可。QuickJS 许可另见 [LICENSE-QuickJS.txt](Tools/LICENSE-QuickJS.txt) |

## 维护规则与插件

修改 Tools/Rules 后可运行下列命令。若本机没有 esbuild，先在工程外准备 esbuild 0.25.10，并设置环境变量 `ESBUILD` 为该模块目录。规则构建默认使用工程内的快照。`CAMPUS_WEB` 只在主动同步到另一个网页源码版本时指定。重做整个三维素材烘焙需要原项目的完整 dist、模型和纹理，随工程提供的成品数据可以直接构建。

```sh
node Tools/Rules/build.mjs
node Tools/Server/build.mjs
node Tools/foley-web.mjs
```

macOS 插件使用系统 JavaScriptCore，Apple 传输库嵌入网页联机脚本。更新传输代码后在 Mac 上执行 `sh Tools/build-vm.sh`。Windows 原生插件使用 QuickJS 2025-09-13，如需重编可在 Mac 上传入解压后的 QuickJS 源码目录，构建还需要 Zig。正式构建时保持 CAMPUS_TESTS 未设置。

## 运行时优化

- 已含可直接构建的材质。仅在从相邻的网页工程重新导出时，先用 `ALL_POSES=1 TAKE="$PWD/Tools/QA/furniture-source.js" node Tools/export.mjs` 采集钢管和搪瓷的线性双通道纹理及十张基准图，再打包地图。
- 同一地图的多套布局共享几何体。33 套布局保留自己的座位、灯光、碰撞、材质和交互对象。用 `python3 Tools/floors.py` 检查共享数据包可无损展开。重新烘焙时，`Tools/pack.py` 在几何体导出完成后调用打包流程。
- 浏览器通过 HTTP 协商 gzip。Node 服务使用 `--lan` 或 `CAMPUS_COMPRESS=1` 时缓存压缩后的启动文件，保留未压缩文件供本机访问和范围请求使用。关卡和角色资源按需读取。
- 白天，第一人称手部和道具使用场景遮挡缓存。移动到缓存边界或物件移动时刷新阴影。夜间沿用手电深度图。切换道具不会改变手的比例。

## 回归测试

```sh
node Tools/QA/traces.mjs
node Tools/QA/bell.mjs
node Tools/QA/layout.mjs
node Tools/QA/route.mjs
node Tools/QA/surfaces.mjs
python3 Tools/QA/check-board.py
python3 Tools/QA/fingers.py
python3 Tools/floors.py
python3 Tools/QA/compare.py
python3 Tools/QA/timing.py
node Tools/QA/server.mjs Builds/Web
```

上面依次检查规则输入、双人按铃权限、随机布局、大巴沿途物件、角色与道具贴图、粉笔尖和手腕的完整书写周期、手指和道具接触点（需要 NumPy）、布局数据、原生插件与 Node 的输入回放、规则执行耗时、服务器读取。规则耗时不含渲染。`check-board.py` 解包实际角色动作数据，在普通教室和大巴上分别计算粉笔尖位置，每 0.01 秒对照一次项目网页版角色。工程附带原始采样结果，配有原网页素材的环境可以用 `TAKE="$PWD/Tools/QA/contact-source.js" node Tools/export.mjs` 更新采样。服务器测试只监听临时回环端口。Mac 的图形回放需要测试构建，普通玩家包不含这些入口。

```sh
CAMPUS_TESTS=1 sh Tools/build-vm.sh
CAMPUS_TESTS=1 CAMPUS_BUILDS="$PWD/Builds/Tests" "$unity" -batchmode -nographics -quit -projectPath "$PWD" -buildTarget StandaloneOSX -executeMethod CampusBuild.Mac -logFile "$PWD/testbuild.log"
game="$PWD/Builds/Tests/macOS/Campus Afterbell.app/Contents/MacOS/Campus Afterbell"
"$game" -batchmode -screen-fullscreen 0 -campusQA "$PWD/Builds/captures" -maps "classroom,bus,dorm" -role student -film 1 -logFile "$PWD/motion.log"
```

使用 `-stride 1 -gripViews 1` 拍正面、左右侧持物，`-settle 1 -measure 1` 保存骨骼点，`-lobby 1 -travel swap -touchTrip 1` 测试 G 层和普通教室选层。用 `-maps classroom -handleTest 1` 检查四名同学和第一人称的工具握点，加 `-club 1` 覆盖工坊造型。用 `-maps toilet-2,toilet -bowlTest 1` 让测试程序操作抽屉、冲水、起身和疏通。用 `-maps classroom-3,classroom-5,classroom-10,classroom-7,classroom-2,classroom-1 -storage 1 -dropTest 1` 验证六件物品从抽屉取出、起身、丢落、拾回的完整路径。用 `-maps bus -roadTest 1` 导出换段前后和回站两组图，然后使用 `python3 Tools/QA/compare-route.py Builds/captures` 对比像素，需要安装 Pillow。工具输出的图片只写入 `-campusQA` 指定的文件夹。

第一人称板书回归分为普通课堂和工坊。每组在普通教室、大巴、停电教室、操场各写 300 帧。输出取自渲染用的右手矩阵，夜间同时检查左手手电。工程随带两份网页基准，解压后可离线比对。用 `TAKE="$PWD/Tools/QA/writing-source.js" node Tools/export.mjs` 从原项目重录，加 `CLUB=1` 录工坊。

```sh
"$game" -batchmode -screen-fullscreen 0 -campusQA "$PWD/Builds/writing" -maps "classroom,bus,night,playground" -role teacher -writingTest 1 -logFile "$PWD/writing.log"
python3 Tools/QA/compare-writing.py Builds/writing
"$game" -batchmode -screen-fullscreen 0 -campusQA "$PWD/Builds/club-writing" -maps "classroom,bus,night,playground" -role teacher -club 1 -writingTest 1 -logFile "$PWD/club-writing.log"
python3 Tools/QA/compare-writing.py --club Builds/club-writing
```

桌椅回归用测试版播放器添加 `-campusQA /tmp/afterbell-chairs -role student -settle 1 -maps classroom,cleanup,tiered,exam,cafeteria,hotpot,night -furniture "$PWD/Tools/QA/furniture.json"`。在工程目录执行 `python3 Tools/QA/furniture.py /tmp/afterbell-chairs` 检查机位、钢管亮度和反光，需要 NumPy 和 Pillow。有网页基准图时加 `--reference BuildCache/actors`。

测试程序的图形检查需要 Metal，运行播放器时请保留图形设备。正式插件和测试插件已分开。测试插件只允许本机联机信令。发布前运行 `sh Tools/build-vm.sh` 恢复正式插件并清除 `CAMPUS_TESTS` 环境变量。若插件与构建目标不符，Mac 构建会中止。

第一人称物品用 14 组动作、每组 3 个时刻回放。下列第一行使用工程自带采样。重新采样需要原网页项目和导出依赖，执行后两行将直接更新 `Tools/QA/palm-student.json`。

```sh
"$game" -batchmode -screen-fullscreen 0 -campusQA "$PWD/Builds/palm" -maps classroom -role student -palmTest "$PWD/Tools/QA/palm-student.json" -logFile "$PWD/palm.log"
CAST=1 ONLY=student PALM_QA=1 CLIPS=hold-drink,hold-burger,hold-lunch,hold-smoke,hold-flash,hold-chips,hold-snack,walk-drink,use-drink,use-burger,use-flash,walk-lunch,walk-smoke,walk-flash TAKE="$PWD/Tools/view.js" node Tools/export.mjs
python3 Tools/QA/palm.py
```

`Tools/QA/bell.mjs` 让每张地图上的房主和访客经过真实的房间命令校验，检查 E 的按住、松开、直接按铃和仅房主有权开课的情况。脚本仅在内存中创建房间。
