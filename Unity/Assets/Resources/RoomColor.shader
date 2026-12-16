Shader "EnergieKlar/RoomColor" {
 Properties {
  _Chosen ("Chosen",Float) = 0
  _Hover ("Hover",Float) = 0
  _Mask ("Mask",Int) = 0
 }
 SubShader {
  Cull Off
  Pass {
   Stencil { Ref [_Mask] WriteMask 1 Comp Always Pass Replace }
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   struct V {float4 pos:POSITION; fixed4 color:COLOR;};
   struct F {float4 pos:SV_POSITION; fixed4 color:COLOR;};
   float _Chosen, _Hover;
   F vert(V v) {
    F o; o.pos=UnityObjectToClipPos(v.pos);
    float3 base=lerp(v.color.rgb,float3(.12,.9,.61),.58*_Chosen);
    o.color=fixed4(lerp(base,float3(.8,1,.87),.38*_Hover),1);
    return o;
   }
   fixed4 frag(F f):SV_Target {return f.color;}
   ENDCG
  }
  Pass {
   Tags { "LightMode"="EKOutline" }
   ZWrite Off
   Stencil { Ref 1 ReadMask 1 Comp NotEqual }
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   float4 _Offset;
   float _Rim;
   float4 vert(float4 vertex:POSITION):SV_POSITION {
    float4 p=UnityObjectToClipPos(vertex);
    p.xy+=2*_Offset.xy*p.w/_ScreenParams.xy;
    return p;
   }
   fixed4 frag():SV_Target {return lerp(fixed4(0,.29,.21,1),fixed4(1,1,1,1),_Rim);}
   ENDCG
  }
 }
}
