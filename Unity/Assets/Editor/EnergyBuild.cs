using System;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class EnergyBuild
{
    const string ScenePath="Assets/Wohnung.unity";
    [MenuItem("EnergieKlar/Open apartment")]
    public static void Open(){
        if(EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
            EditorSceneManager.OpenScene(ScenePath);
    }
    [MenuItem("EnergieKlar/Build WebGL")]
    public static void Build(){
        EnergyRoom.Read();
        PlayerSettings.productName="EnergieKlar";
        PlayerSettings.companyName="EnergieKlar";
        // The logo would cover the room and swallow the first clicks.
        PlayerSettings.SplashScreen.show=false;
        PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.dataCaching=false;
        PlayerSettings.WebGL.nameFilesAsHashes=false;
        var result=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
          scenes=new[]{ScenePath},locationPathName="Build/Room",
          target=BuildTarget.WebGL,options=BuildOptions.None});
        if(result.summary.result!=BuildResult.Succeeded)throw new Exception(result.summary.result.ToString());
        Debug.Log("EK_BUILD_OK");
    }
}
