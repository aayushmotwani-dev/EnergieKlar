using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

// This check runs the real scene without a separate test framework.
[InitializeOnLoad]
public static class EnergyRoomCheck
{
    const string Key = "EnergieKlar.RoomCheck";
    const string Scene = "Assets/Wohnung.unity";
    static EnergyRoomCheck()
    {
        EditorApplication.playModeStateChanged += Changed;
        if (SessionState.GetBool(Key, false) && EditorApplication.isPlaying)
            EditorApplication.update += Check;
    }
    [MenuItem("EnergieKlar/Test apartment in Play Mode")]
    public static void Run()
    {
        if (EditorApplication.isPlayingOrWillChangePlaymode || EditorApplication.isCompiling)
            throw new InvalidOperationException("Run the check in Edit Mode after compilation.");
        if (SceneManager.sceneCount != 1 || SceneManager.GetActiveScene().isDirty)
            throw new InvalidOperationException("Save changes and open a single scene first.");
        if (SceneManager.GetActiveScene().path != Scene)
            EditorSceneManager.OpenScene(Scene, OpenSceneMode.Single);
        if (!UnityEngine.Object.FindAnyObjectByType<EnergyRoom>())
            throw new Exception("EnergyRoom was not loaded from the scene.");
        Directory.CreateDirectory("Logs");
        File.WriteAllText("Logs/RoomCheck.txt", "Started " + DateTime.UtcNow.ToString("o"));
        SessionState.SetBool(Key,true);
        EditorApplication.EnterPlaymode();
    }
    static void Changed(PlayModeStateChange state)
    {
        if (state==PlayModeStateChange.EnteredPlayMode && SessionState.GetBool(Key,false))
        {
            EditorApplication.update -= Check;
            EditorApplication.update += Check;
        }
    }
    static void Require(bool ok, string description)
    {
        if (!ok) throw new Exception(description);
    }
    static void Check()
    {
        if (!Application.isPlaying || Time.frameCount < 5) return;
        EditorApplication.update -= Check;
        if (!SessionState.GetBool(Key,false)) return;
        SessionState.SetBool(Key,false);
        try
        {
            var room = UnityEngine.Object.FindAnyObjectByType<EnergyRoom>();
            Require(room && room.gameObject.scene.path == Scene, "Wrong scene");
            var camera = room.GetComponentInChildren<Camera>();
            Require(camera && camera.orthographic, "Camera");
            int triangles=0, checks=0;
            foreach (var filter in room.GetComponentsInChildren<MeshFilter>())
            {
                var mat=filter.GetComponent<Renderer>().sharedMaterial;
                Require(mat && mat.shader.isSupported && !ShaderUtil.ShaderHasError(mat.shader), "Shader");
                triangles += filter.sharedMesh.triangles.Length / 3;
            }
            Require(triangles==3026,"Triangle count");
            Physics.SyncTransforms();
            var ids=new[]{"dryer","washer","tv","light"};
            foreach(int angle in new[]{3,19,33})
            {
                room.SetAngle(angle.ToString());
                Require(Mathf.Abs(Mathf.DeltaAngle(camera.transform.eulerAngles.y,-angle))<.1f,"Camera angle");
                foreach(var id in ids)
                {
                    var item=room.transform.Find(id);
                    var mesh=item.GetComponent<MeshCollider>();
                    Require(mesh && mesh.sharedMesh==item.GetComponent<MeshFilter>().sharedMesh,"Collider "+id);
                    var point=camera.WorldToViewportPoint(mesh.bounds.center);
                    Require(point.x>0 && point.x<1 && point.y>0 && point.y<1 && point.z>0, "Off screen: "+id);
                    var ray=camera.ViewportPointToRay(point);
                    Require(room.PointAt(ray,true)==id,"Picking "+id);
                    room.SelectDevice(id);
                    room.SelectDevice("invalid-id");
                    foreach(var other in ids)
                    {
                        var mat=room.transform.Find(other).GetComponent<Renderer>().sharedMaterial;
                        Require(mat.GetFloat("_Hover")== (id==other?1f:0f), "Hover "+id);
                        Require(mat.GetFloat("_Chosen")== (id==other?1f:0f), "Highlight "+id);
                    }
                    room.PointAt(ray,false);
                    Require(item.GetComponent<Renderer>().sharedMaterial.GetFloat("_Hover")==0,"Clear hover");
                    checks++;
                }
            }
            room.SetAngle("19");
            room.SelectDevice("dryer");
            var target=RenderTexture.GetTemporary(960,560,24);
            var prior=RenderTexture.active;
            var old=camera.targetTexture;
            var screenshot=new Texture2D(960,560,TextureFormat.RGB24,false);
            try
            {
                camera.targetTexture=target;
                camera.Render();
                RenderTexture.active=target;
                screenshot.ReadPixels(new Rect(0,0,960,560),0,0);
                screenshot.Apply();
                File.WriteAllBytes("Logs/Apartment.png",screenshot.EncodeToPNG());
            }
            finally
            {
                camera.targetTexture=old;
                RenderTexture.active=prior;
                RenderTexture.ReleaseTemporary(target);
                UnityEngine.Object.Destroy(screenshot);
            }
            string message="PASS | Wohnung.unity | "+triangles+" triangles | shader | "+checks+" raycasts, hover and exclusive highlights | 3 camera angles";
            File.WriteAllText("Logs/RoomCheck.txt",message);
            Debug.Log(message);
        }
        catch(Exception ex)
        {
            File.WriteAllText("Logs/RoomCheck.txt","FAIL "+ex);
            Debug.LogException(ex);
        }
        finally { EditorApplication.ExitPlaymode(); }
    }
}
