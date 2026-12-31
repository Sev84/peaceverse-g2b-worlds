using System.Collections.Generic;
using UnityEngine;

namespace SmartDrop.Topography
{
    public enum BrushMode { Raise, Lower, Flatten, Smooth, Terrace }

    /// <summary>
    /// Real-time Terrain sculpting & terracing brush with undo stack and live Cut/Fill (m³) estimate
    /// for collaborative geography & construction engineering lessons.
    /// </summary>
    public class TerraceBrush : MonoBehaviour
    {
        public Terrain targetTerrain;
        public BrushMode mode = BrushMode.Terrace;
        [Range(2f, 20f)] public float brushRadiusMeters = 6f;
        [Range(0.1f, 3f)] public float strength = 1.0f;
        [Range(0.5f, 5f)] public float terraceStepMeters = 2.0f;

        public float CutVolumeM3 { get; private set; }
        public float FillVolumeM3 { get; private set; }

        private float[,] _baselineHeights;
        private readonly Stack<float[,]> _undo = new Stack<float[,]>();

        private void Start()
        {
            CaptureBaseline();
        }

        public void CaptureBaseline()
        {
            if (targetTerrain == null) return;
            TerrainData td = targetTerrain.terrainData;
            int res = td.heightmapResolution;
            _baselineHeights = td.GetHeights(0, 0, res, res);
            CutVolumeM3 = 0f;
            FillVolumeM3 = 0f;
        }

        public void PushUndo()
        {
            if (targetTerrain == null) return;
            TerrainData td = targetTerrain.terrainData;
            int res = td.heightmapResolution;
            _undo.Push(td.GetHeights(0, 0, res, res));
            if (_undo.Count > 20)
            {
                var arr = _undo.ToArray();
                _undo.Clear();
                for (int i = 19; i >= 0; i--) _undo.Push(arr[i]);
            }
        }

        public void Undo()
        {
            if (targetTerrain == null || _undo.Count == 0) return;
            targetTerrain.terrainData.SetHeights(0, 0, _undo.Pop());
            RecalculateEarthwork();
        }

        public void ApplyAt(Vector3 worldPoint, float deltaTime, float flattenTargetY = 0f)
        {
            if (targetTerrain == null) return;
            TerrainData td = targetTerrain.terrainData;
            int res = td.heightmapResolution;
            Vector3 local = worldPoint - targetTerrain.transform.position;
            int cx = Mathf.RoundToInt(local.x / td.size.x * (res - 1));
            int cz = Mathf.RoundToInt(local.z / td.size.z * (res - 1));
            int radX = Mathf.CeilToInt(brushRadiusMeters / td.size.x * (res - 1));
            int radZ = Mathf.CeilToInt(brushRadiusMeters / td.size.z * (res - 1));

            int x0 = Mathf.Clamp(cx - radX, 0, res - 1);
            int x1 = Mathf.Clamp(cx + radX, 0, res - 1);
            int z0 = Mathf.Clamp(cz - radZ, 0, res - 1);
            int z1 = Mathf.Clamp(cz + radZ, 0, res - 1);
            int w = x1 - x0 + 1;
            int h = z1 - z0 + 1;

            float[,] patch = td.GetHeights(x0, z0, w, h);
            float[,] copy = mode == BrushMode.Smooth ? (float[,])patch.Clone() : null;
            float invHeight = 1f / Mathf.Max(0.01f, td.size.y);

            for (int dz = 0; dz < h; dz++)
            {
                for (int dx = 0; dx < w; dx++)
                {
                    float wx = (x0 + dx) / (float)(res - 1) * td.size.x;
                    float wz = (z0 + dz) / (float)(res - 1) * td.size.z;
                    float dist = Vector2.Distance(new Vector2(wx, wz), new Vector2(local.x, local.z));
                    if (dist > brushRadiusMeters) continue;

                    float falloff = Mathf.Pow(Mathf.Cos(dist / brushRadiusMeters * Mathf.PI * 0.5f), 2f);
                    float currentM = patch[dz, dx] * td.size.y;

                    switch (mode)
                    {
                        case BrushMode.Raise:
                            currentM += falloff * strength * deltaTime * 4.5f;
                            break;
                        case BrushMode.Lower:
                            currentM -= falloff * strength * deltaTime * 4.5f;
                            break;
                        case BrushMode.Flatten:
                            currentM = Mathf.Lerp(currentM, flattenTargetY - targetTerrain.transform.position.y, Mathf.Clamp01(falloff * strength * deltaTime * 5f));
                            break;
                        case BrushMode.Terrace:
                            float snappedM = Mathf.Round(currentM / terraceStepMeters) * terraceStepMeters;
                            currentM = Mathf.Lerp(currentM, snappedM, Mathf.Clamp01(falloff * strength * deltaTime * 6.5f));
                            break;
                        case BrushMode.Smooth:
                            float sum = 0f; int cnt = 0;
                            for (int oz = -1; oz <= 1; oz++)
                                for (int ox = -1; ox <= 1; ox++)
                                {
                                    int nz = dz + oz, nx = dx + ox;
                                    if (nz >= 0 && nz < h && nx >= 0 && nx < w) { sum += copy[nz, nx]; cnt++; }
                                }
                            currentM = Mathf.Lerp(copy[dz, dx], sum / cnt, Mathf.Clamp01(falloff * strength * deltaTime * 5f)) * td.size.y;
                            break;
                    }
                    patch[dz, dx] = Mathf.Clamp01(currentM * invHeight);
                }
            }

            td.SetHeights(x0, z0, patch);
            RecalculateEarthwork();
        }

        public void RecalculateEarthwork()
        {
            if (targetTerrain == null || _baselineHeights == null) return;
            TerrainData td = targetTerrain.terrainData;
            int res = td.heightmapResolution;
            float[,] cur = td.GetHeights(0, 0, res, res);
            float cellArea = (td.size.x / (res - 1)) * (td.size.z / (res - 1));
            float cut = 0f, fill = 0f;

            for (int z = 0; z < res; z++)
            {
                for (int x = 0; x < res; x++)
                {
                    float diffM = (cur[z, x] - _baselineHeights[z, x]) * td.size.y;
                    if (diffM < -0.01f) cut += -diffM * cellArea;
                    else if (diffM > 0.01f) fill += diffM * cellArea;
                }
            }
            CutVolumeM3 = cut;
            FillVolumeM3 = fill;
        }
    }
}
