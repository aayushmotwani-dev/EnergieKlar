using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.Rendering;

public sealed class EnergyRoom : MonoBehaviour
{
    [Serializable] public class Geometry { public Part[] parts; }
    [Serializable] public class Part { public string id; public float[] faces; }
    readonly Dictionary<string, Material> materials = new Dictionary<string, Material>();
    readonly List<Mesh> meshes = new List<Mesh>();
    Camera view;
    string selected = "dryer";
    float yaw = 19f;
#if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")] static extern void EKChoose(string id);
#endif
    public static Geometry Read()
    {
        var source = Resources.Load<TextAsset>("Room");
        if (!source) throw new InvalidOperationException("Missing Room.json");
        var data = JsonUtility.FromJson<Geometry>(source.text);
        var required = new HashSet<string>{"room","dryer","washer","tv","light"};
        foreach (var p in data.parts)
            if (!required.Remove(p.id) || p.faces.Length == 0 || p.faces.Length % 12 != 0)
                throw new FormatException("Invalid mesh "+p.id);
        if (required.Count != 0) throw new FormatException("Incomplete room");
        return data;
    }
    void Awake()
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        // The parent page owns the slider and device buttons. Keep rendering while it has focus.
        Application.runInBackground = true;
        Application.targetFrameRate = 30;
#endif
        gameObject.name = "EnergyRoom";
        view = new GameObject("Wohnung").AddComponent<Camera>();
        view.transform.SetParent(transform,false);
        view.orthographic = true;
        view.clearFlags = CameraClearFlags.SolidColor;
        view.backgroundColor = new Color32(232,246,239,255);
        var shader = Resources.Load<Shader>("RoomColor");
        if (!shader) throw new InvalidOperationException("Room shader missing");
        foreach (var part in Read().parts)
        {
            var obj = new GameObject(part.id);
            obj.transform.SetParent(transform,false);
            var f = part.faces;
            var v = new Vector3[f.Length/4];
            var colors = new Color32[v.Length];
            var indices = new int[v.Length];
            for(int i=0;i<v.Length;i++){
                int k=i/3*12, j=k+(i%3)*3;
                v[i]=new Vector3(f[j],f[j+1],f[j+2]);
                colors[i]=new Color32((byte)f[k+9],(byte)f[k+10],(byte)f[k+11],255);
                indices[i]=i;
            }
            var m = new Mesh {name=part.id,vertices=v,colors32=colors,triangles=indices};
            m.RecalculateBounds();
            meshes.Add(m);
            obj.AddComponent<MeshFilter>().sharedMesh=m;
            var mat = new Material(shader);
            materials.Add(part.id,mat);
            obj.AddComponent<MeshRenderer>().sharedMaterial=mat;
            if(part.id!="room") {
                var box=obj.AddComponent<BoxCollider>();
                box.center=m.bounds.center; box.size=m.bounds.size;
            }
        }
        SelectDevice(selected);
        PositionCamera();
    }
    void PositionCamera()
    {
        var rotation=Quaternion.Euler(23f,-yaw,0);
        view.transform.SetPositionAndRotation(new Vector3(0,1.42f,0)-rotation*Vector3.forward*18,rotation);
        view.orthographicSize=Mathf.Max(3.42f,5.25f/Mathf.Max(.1f,view.aspect));
    }
    public void SetAngle(string angle)
    {
        if(int.TryParse(angle,out var degrees)) yaw=Mathf.Clamp(degrees,3,33);
        PositionCamera();
    }
    public void SelectDevice(string id)
    {
        if(id=="room"||!materials.ContainsKey(id))return;
        selected=id;
        foreach(var pair in materials)pair.Value.SetFloat("_Chosen",pair.Key==id?1:0);
    }
    void Choose(string id)
    {
        SelectDevice(id);
#if UNITY_WEBGL && !UNITY_EDITOR
        EKChoose(id);
#endif
    }
    void Update()
    {
        PositionCamera();
        if(Input.GetMouseButtonDown(0) && Physics.Raycast(view.ScreenPointToRay(Input.mousePosition),out var hit,60))
            Choose(hit.collider.gameObject.name);
    }
#if !UNITY_WEBGL || UNITY_EDITOR
    void OnGUI()
    {
        string[] labels={"Trockner","Waschmaschine","Fernseher","Licht"};
        string[] ids={"dryer","washer","tv","light"};
        float w=Screen.width/4f;
        for(int i=0;i<4;i++){
            GUI.backgroundColor=selected==ids[i]?Color.green:Color.white;
            if(GUI.Button(new Rect(i*w,Screen.height-36,w,34),labels[i]))Choose(ids[i]);
        }
        GUI.backgroundColor=Color.white;
        yaw=GUI.HorizontalSlider(new Rect(15,15,160,20),yaw,3,33);
    }
#endif
    void OnDestroy()
    {
        foreach(var mat in materials.Values) Destroy(mat);
        foreach(var mesh in meshes) Destroy(mesh);
    }
}
