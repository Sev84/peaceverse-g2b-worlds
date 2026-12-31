using UnityEngine;
using UnityEngine.Events;

namespace SmartDrop.Topography
{
    /// <summary>
    /// Samples elevation (m), slope (% and degrees), downhill compass direction, and
    /// drainage classification at any clicked/hovered Terrain point.
    /// </summary>
    public class SlopeElevationProbe : MonoBehaviour
    {
        public Terrain targetTerrain;
        public Camera viewCamera;
        public LayerMask terrainMask = ~0;
        public float referenceDatumOffset = 0.0f;

        [System.Serializable]
        public struct ProbeResult
        {
            public Vector3 worldPoint;
            public float elevationMeters;
            public float slopeDegrees;
            public float slopePercent;
            public string downhillDirection;
            public string classification;
        }

        public UnityEvent<ProbeResult> onProbeUpdated;
        public ProbeResult LastResult { get; private set; }

        private void Awake()
        {
            if (viewCamera == null) viewCamera = Camera.main;
        }

        private void Update()
        {
            if (viewCamera == null || targetTerrain == null) return;
            Ray ray = viewCamera.ScreenPointToRay(Input.mousePosition);
            if (Physics.Raycast(ray, out RaycastHit hit, 500f, terrainMask))
            {
                if (hit.collider.gameObject == targetTerrain.gameObject)
                {
                    EvaluatePoint(hit.point);
                }
            }
        }

        public ProbeResult EvaluatePoint(Vector3 worldPoint)
        {
            TerrainData td = targetTerrain.terrainData;
            Vector3 local = worldPoint - targetTerrain.transform.position;
            float nx = Mathf.Clamp01(local.x / td.size.x);
            float nz = Mathf.Clamp01(local.z / td.size.z);

            float elev = targetTerrain.SampleHeight(worldPoint) + targetTerrain.transform.position.y + referenceDatumOffset;
            float deg = td.GetSteepness(nx, nz);
            float pct = Mathf.Tan(deg * Mathf.Deg2Rad) * 100f;
            Vector3 nrm = td.GetInterpolatedNormal(nx, nz);

            string dir = "—";
            if (pct > 0.8f)
            {
                float ang = Mathf.Atan2(nrm.x, nrm.z) * Mathf.Rad2Deg;
                string[] labels = { "N", "NE", "E", "SE", "S", "SW", "W", "NW" };
                int idx = ((Mathf.RoundToInt(ang / 45f) % 8) + 8) % 8;
                dir = labels[idx];
            }

            string cls = pct < 1.5f ? "Flat / Ponding"
                       : pct < 5.0f ? "Gentle (<5%)"
                       : pct < 15.0f ? "Moderate (5–15%)"
                       : "Steep (>15%)";

            LastResult = new ProbeResult
            {
                worldPoint = worldPoint,
                elevationMeters = elev,
                slopeDegrees = deg,
                slopePercent = pct,
                downhillDirection = dir,
                classification = cls
            };
            onProbeUpdated?.Invoke(LastResult);
            return LastResult;
        }
    }
}
