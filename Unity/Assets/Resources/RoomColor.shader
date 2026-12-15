Shader "EnergieKlar/RoomColor" {
 Properties { _Chosen ("Chosen",Float) = 0 }
 SubShader { Pass {
 Cull Off
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 struct V {float4 pos:POSITION; fixed4 color:COLOR;};
 struct F {float4 pos:SV_POSITION; fixed4 color:COLOR;};
 float _Chosen;
 F vert(V v) { F o; o.pos=UnityObjectToClipPos(v.pos);
 o.color=fixed4(lerp(v.color.rgb,float3(.40,1,.65),.34*_Chosen),1); return o; }
 fixed4 frag(F f):SV_Target {return f.color;}
 ENDCG
 } }
}
