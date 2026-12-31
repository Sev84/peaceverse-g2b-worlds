Shader "SmartDrop/TerrainContours"
{
    Properties
    {
        _ShowContours ("Show Contours (0/1)", Float) = 1.0
        _ShowHypsometric ("Show Hypsometric Map (0/1)", Float) = 1.0
        _ContourInterval ("Contour Interval (m)", Range(0.25, 10.0)) = 1.0
        _MajorMultiplier ("Major Index Multiplier", Float) = 5.0
        _MinElevation ("Min Elevation (m)", Float) = 0.0
        _MaxElevation ("Max Elevation (m)", Float) = 18.0
        _WaterLevel ("Water Level (m)", Float) = 1.2
        _ContourColor ("Minor Contour Color", Color) = (0.08, 0.16, 0.13, 0.65)
        _MajorContourColor ("Major Contour Color", Color) = (0.03, 0.09, 0.07, 0.90)
        _GrassColor ("Grass Base Color", Color) = (0.31, 0.56, 0.23, 1.0)
        _RockColor ("Steep Slope Rock Color", Color) = (0.64, 0.55, 0.43, 1.0)
    }

    SubShader
    {
        Tags { "RenderType" = "Opaque" }
        LOD 200

        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"

            struct appdata
            {
                float4 vertex : POSITION;
                float3 normal : NORMAL;
            };

            struct v2f
            {
                float4 pos : SV_POSITION;
                float3 worldPos : TEXCOORD0;
                float3 worldNormal : TEXCOORD1;
            };

            float _ShowContours;
            float _ShowHypsometric;
            float _ContourInterval;
            float _MajorMultiplier;
            float _MinElevation;
            float _MaxElevation;
            float _WaterLevel;
            fixed4 _ContourColor;
            fixed4 _MajorContourColor;
            fixed4 _GrassColor;
            fixed4 _RockColor;

            v2f vert(appdata v)
            {
                v2f o;
                o.pos = UnityObjectToClipPos(v.vertex);
                o.worldPos = mul(unity_ObjectToWorld, v.vertex).xyz;
                o.worldNormal = UnityObjectToWorldNormal(v.normal);
                return o;
            }

            fixed3 HypsoColor(float h)
            {
                float t = saturate((h - _MinElevation) / max(0.001, _MaxElevation - _MinElevation));
                fixed3 c0 = fixed3(0.11, 0.50, 0.29);
                fixed3 c1 = fixed3(0.37, 0.70, 0.30);
                fixed3 c2 = fixed3(0.71, 0.84, 0.35);
                fixed3 c3 = fixed3(0.91, 0.79, 0.35);
                fixed3 c4 = fixed3(0.83, 0.54, 0.26);
                fixed3 c5 = fixed3(0.62, 0.35, 0.22);
                fixed3 c6 = fixed3(0.94, 0.91, 0.88);
                if (t < 0.18) return lerp(c0, c1, t / 0.18);
                if (t < 0.38) return lerp(c1, c2, (t - 0.18) / 0.20);
                if (t < 0.56) return lerp(c2, c3, (t - 0.38) / 0.18);
                if (t < 0.74) return lerp(c3, c4, (t - 0.56) / 0.18);
                if (t < 0.90) return lerp(c4, c5, (t - 0.74) / 0.16);
                return lerp(c5, c6, (t - 0.90) / 0.10);
            }

            fixed4 frag(v2f i) : SV_Target
            {
                float h = i.worldPos.y;
                float3 n = normalize(i.worldNormal);
                float slope = 1.0 - saturate(n.y);
                float3 lightDir = normalize(float3(-0.55, 0.72, 0.42));
                float shade = 0.46 + 0.64 * max(dot(n, lightDir), 0.0);

                fixed3 baseCol = lerp(_GrassColor.rgb, _RockColor.rgb, smoothstep(0.25, 0.65, slope));
                fixed3 col = lerp(baseCol, HypsoColor(h), saturate(_ShowHypsometric));
                col *= shade;

                if (_ShowContours > 0.5)
                {
                    float fw = max(fwidth(h), 0.002);
                    float minorDist = abs(frac(h / _ContourInterval - 0.5) - 0.5) * _ContourInterval / fw;
                    float minorLine = 1.0 - smoothstep(0.65, 1.65, minorDist);

                    float majInterval = _ContourInterval * max(2.0, _MajorMultiplier);
                    float majDist = abs(frac(h / majInterval - 0.5) - 0.5) * majInterval / fw;
                    float majLine = 1.0 - smoothstep(0.9, 2.1, majDist);

                    col = lerp(col, _ContourColor.rgb, minorLine * _ContourColor.a);
                    col = lerp(col, _MajorContourColor.rgb, majLine * _MajorContourColor.a);
                }

                if (h < _WaterLevel + 0.12 && h >= _WaterLevel - 0.05)
                {
                    col = lerp(col, fixed3(0.18, 0.55, 0.72), 0.45);
                }

                return fixed4(col, 1.0);
            }
            ENDCG
        }
    }
    FallBack "Diffuse"
}
