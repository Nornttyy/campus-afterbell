using System;
using System.Linq;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.SceneManagement;

// Keep native audio out of the WebGL data file. This is applied to the temporary
// scene being serialized by Unity, never to the scene a designer is editing.
public sealed class CampusSoundBuild : IProcessSceneWithReport
{
    public int callbackOrder=>0;
    public void OnProcessScene(Scene scene,BuildReport report){
        if(report==null||report.summary.platform==BuildTarget.WebGL)return;
        var campus=scene.GetRootGameObjects().Select(g=>g.GetComponent<AfterBell.CampusGame>()).FirstOrDefault(c=>c);
        if(!campus)return;
        var paths=AssetDatabase.FindAssets("t:AudioClip",new[]{"Assets/Campus/Sounds"})
                      .Select(AssetDatabase.GUIDToAssetPath).OrderBy(p=>p,StringComparer.Ordinal);
        campus.eventSounds=paths.Select(p=>AssetDatabase.LoadAssetAtPath<AudioClip>(p)).ToArray();
        if(campus.eventSounds.Any(c=>!c)||campus.eventSounds.Length<298)
            throw new BuildFailedException("Missing campus event clips");
        Debug.Log("Campus native audio bank "+campus.eventSounds.Length+" clips");
    }
}
