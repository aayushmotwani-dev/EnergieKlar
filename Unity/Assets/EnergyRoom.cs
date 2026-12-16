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
    string hovered, keyboard;
    bool pointerEnabled = true;
    int cameraWidth, cameraHeight;
    float cameraYaw = float.NaN;
    float yaw = 19f;
#if UNITY_WEBGL && !UNITY_EDITOR
    const int IdleInterval = 30;
    int framesToDraw;
    [DllImport("__Internal")] static extern void EKChoose(string id);
    [DllImport("__Internal")] static extern void EKHover(string id);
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
        EKHover("");
#endif
        gameObject.name = "EnergyRoom";
        view = new GameObject("Wohnung").AddComponent<Camera>();
        view.transform.SetParent(transform,false);
        view.orthographic = true;
        view.clearFlags = CameraClearFlags.SolidColor;
        SetTheme("light");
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
            if(part.id!="room")
                obj.AddComponent<MeshCollider>().sharedMesh=m;
        }
        SelectDevice(selected);
        PositionCamera();
    }
    // Input is still checked on idle frames. Only the drawing pauses.
    void Redraw()
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        framesToDraw = 2;
        OnDemandRendering.renderFrameInterval = 1;
#endif
    }
    void PositionCamera()
    {
        if (cameraWidth == view.pixelWidth && cameraHeight == view.pixelHeight && cameraYaw == yaw) return;
        cameraWidth = view.pixelWidth;
        cameraHeight = view.pixelHeight;
        cameraYaw = yaw;
        var rotation=Quaternion.Euler(23f,-yaw,0);
        view.transform.SetPositionAndRotation(new Vector3(0,1.42f,0)-rotation*Vector3.forward*18,rotation);
        view.orthographicSize=Mathf.Max(3.42f,5.25f/Mathf.Max(.1f,view.aspect));
        Redraw();
    }
    public void SetAngle(string angle)
    {
        if(int.TryParse(angle,out var degrees)) yaw=Mathf.Clamp(degrees,3,33);
        PositionCamera();
    }
    public void SelectDevice(string id)
    {
        if(!Valid(id))return;
        selected=id;
        Refresh();
    }
    bool Valid(string id) => !string.IsNullOrEmpty(id) && id != "room" && materials.ContainsKey(id);
    void Refresh()
    {
        foreach(var pair in materials)
        {
            bool active = pair.Key == selected, over = pair.Key == (hovered ?? keyboard);
            pair.Value.SetFloat("_Chosen",active ? 1 : 0);
            pair.Value.SetFloat("_Hover",over ? 1 : 0);
            pair.Value.SetInt("_Mask",active || over ? 1 : 0);
        }
        Redraw();
    }
    public void SetTheme(string theme)
    {
        if(theme=="dark")view.backgroundColor=new Color32(27,60,57,255);
        if(theme=="light")view.backgroundColor=new Color32(225,244,233,255);
        Redraw();
    }
    public void SetKeyboard(string id)
    {
        keyboard=Valid(id)?id:null;
        Refresh();
    }
    public void SetPointer(string state)
    {
        pointerEnabled=state=="on";
        if(!pointerEnabled) Hover(null);
    }
    void Hover(string id)
    {
        if(hovered==id)return;
        hovered=id;
        Refresh();
#if UNITY_WEBGL && !UNITY_EDITOR
        EKHover(id ?? "");
#endif
    }
    public string PointAt(Ray ray, bool allowHover)
    {
        // The procedural meshes are double sided, including faces with reversed winding.
        bool previous=Physics.queriesHitBackfaces;
        string id=null;
        try
        {
            Physics.queriesHitBackfaces=true;
            if(Physics.Raycast(ray,out var hit,60) && Valid(hit.collider.name))id=hit.collider.name;
        }
        finally { Physics.queriesHitBackfaces=previous; }
        Hover(allowHover?id:null);
        return id;
    }
    // Draw only the active silhouettes. Screen offsets also work on the thin lamp stem.
    void OnRenderObject()
    {
        if(Camera.current!=view)return;
        foreach(var pair in materials)
        {
            bool chosen=pair.Key==selected;
            if(!chosen && pair.Key!=(hovered??keyboard))continue;
            var filter=transform.Find(pair.Key).GetComponent<MeshFilter>();
            var mat=pair.Value;
            for(int rim=1;rim>=0;rim--)
            {
                mat.SetFloat("_Rim",rim);
                for(int i=0;i<8;i++)
                {
                    float angle=i*Mathf.PI/4f;
                    mat.SetVector("_Offset",new Vector4(Mathf.Cos(angle),Mathf.Sin(angle),0,0)*((chosen?4:2)+rim));
                    if(mat.SetPass(1)) Graphics.DrawMeshNow(filter.sharedMesh,filter.transform.localToWorldMatrix);
                }
            }
        }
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
#if UNITY_WEBGL && !UNITY_EDITOR
        if(framesToDraw > 0) framesToDraw--;
        else OnDemandRendering.renderFrameInterval = IdleInterval;
#endif
        PositionCamera();
        var pos=Input.mousePosition;
        if(!view.pixelRect.Contains(pos)){ Hover(null);return; }
        var id=PointAt(view.ScreenPointToRay(pos),pointerEnabled && Input.touchCount==0);
        if(Input.GetMouseButtonDown(0) && id!=null) Choose(id);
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
