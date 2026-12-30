using System;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using AfterBell;

public static class CampusBuild
{
    const string Scene="Assets/Campus/Scenes/Play.unity";
    static void Plugin(string path, BuildTarget target,string os,string cpu){
        var p=AssetImporter.GetAtPath(path) as PluginImporter;
        if(!p)throw new Exception("Missing plugin "+path);
        p.SetCompatibleWithAnyPlatform(false);
        p.SetCompatibleWithEditor(true);p.SetEditorData("OS",os);
        p.SetEditorData("CPU",cpu);
        p.SetCompatibleWithPlatform(BuildTarget.WebGL,false);
        p.SetCompatibleWithPlatform(BuildTarget.StandaloneOSX,target==BuildTarget.StandaloneOSX);
        p.SetCompatibleWithPlatform(BuildTarget.StandaloneWindows64,target==BuildTarget.StandaloneWindows64);
        p.SetPlatformData(target,"CPU",cpu);
        p.SaveAndReimport();
    }
    [MenuItem("Campus/Prepare project")]
    public static void Initialize(){
        PlayerSettings.companyName="Afterbell";
        PlayerSettings.productName="Campus Afterbell";
        PlayerSettings.bundleVersion="4.10.1";
        PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Standalone,"studio.afterbell.campus");
        PlayerSettings.defaultScreenWidth=1366;PlayerSettings.defaultScreenHeight=768;
        PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
        PlayerSettings.resizableWindow=true;PlayerSettings.runInBackground=true;
        PlayerSettings.colorSpace=ColorSpace.Linear;
        PlayerSettings.SetArchitecture(NamedBuildTarget.Standalone,2);
        PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
        PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.initialMemorySize=192;
        PlayerSettings.WebGL.maximumMemorySize=2048;
        PlayerSettings.WebGL.dataCaching=true;
        PlayerSettings.WebGL.template="APPLICATION:Default";
        Plugin("Assets/Plugins/macOS/libCampusRules.dylib",BuildTarget.StandaloneOSX,"OSX","AnyCPU");
        Plugin("Assets/Plugins/Windows/x86_64/CampusRules.dll",BuildTarget.StandaloneWindows64,"Windows","x86_64");
        var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        var root=new GameObject("Campus");root.AddComponent<CampusGame>();
        EditorSceneManager.SaveScene(scene,Scene);
        EditorBuildSettings.scenes=new []{new EditorBuildSettingsScene(Scene,true)};
        AssetDatabase.SaveAssets();
        Debug.Log("Campus/Ready paths registered");
    }
    [MenuItem("Campus/Build/macOS universal")] public static void Mac()=>Run(BuildTarget.StandaloneOSX,"macOS/Campus Afterbell.app");
    [MenuItem("Campus/Build/Windows 64")] public static void Windows()=>Run(BuildTarget.StandaloneWindows64,"Windows/Campus Afterbell.exe");
    [MenuItem("Campus/Build/Browser")] public static void Browser()=>Run(BuildTarget.WebGL,"Web");
    static void Run(BuildTarget target,string output){
        if(!File.Exists(Scene))Initialize();
        if(target==BuildTarget.StandaloneOSX){
            // Refuse to package a local-only signaling fixture as a release, and
            // keep network tests off the public service even with a stale plugin.
            bool tests=Environment.GetEnvironmentVariable("CAMPUS_TESTS")=="1";
            var payload=Encoding.ASCII.GetString(File.ReadAllBytes("Assets/Plugins/macOS/libCampusRules.dylib"));
            if(payload.Contains("Afterbell.PrivateFixture.1")!=tests||payload.Contains("Afterbell.Player.1")==tests)
                throw new BuildFailedException("Recompile the macOS plugin with "+(tests?"CAMPUS_TESTS=1 ":"")+"sh Tools/build-vm.sh before building.");
        }
        var face=AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Campus/Resources/Paper/face-boy.png");
        if(face){
            var targetIcons=NamedBuildTarget.Unknown;
            var sizes=PlayerSettings.GetIconSizes(targetIcons,IconKind.Application);
            var icons=PlayerSettings.GetIcons(targetIcons,IconKind.Application);
            if(sizes.Length>0&&(icons.Length!=sizes.Length||icons.Any(x=>x!=face)))
                PlayerSettings.SetIcons(targetIcons,Enumerable.Repeat(face,sizes.Length).ToArray(),IconKind.Application);
        }
        if(!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target),target))throw new Exception("Missing build support for "+target);
        var folder=Environment.GetEnvironmentVariable("CAMPUS_BUILDS")??Path.GetFullPath("Builds");
        var destination=Path.Combine(folder,output);
        Directory.CreateDirectory(Path.GetDirectoryName(destination));
        var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
            scenes=new[]{Scene},locationPathName=destination,target=target,
            extraScriptingDefines=Environment.GetEnvironmentVariable("CAMPUS_TESTS")=="1"?new[]{"CAMPUS_TESTS"}:Array.Empty<string>(),
            options=BuildOptions.StrictMode
        });
        var s=report.summary;
        Debug.Log($"Campus build {target} {s.result} {s.totalSize} bytes in {s.totalTime}");
        if(s.result!=BuildResult.Succeeded)throw new Exception("Failed "+target);
        if(target==BuildTarget.WebGL){
            File.Copy("Assets/Campus/Resources/Paper/face-boy.png",Path.Combine(destination,"app-icon.png"),true);
            File.Copy("Assets/Campus/Resources/Rules.txt",Path.Combine(destination,"rules.js"),true);
            var sounds=Path.Combine(destination,"assets","audio");
            Directory.CreateDirectory(sounds);
            foreach(var item in Directory.GetFiles("Tools/EventAudio")){
                File.Copy(item,Path.Combine(sounds,Path.GetFileName(item)),true);
            }
            foreach(string item in Directory.GetFiles("Tools/Browser")){
                File.Copy(item,Path.Combine(destination,Path.GetFileName(item)),true);
            }
        }
    }
}
