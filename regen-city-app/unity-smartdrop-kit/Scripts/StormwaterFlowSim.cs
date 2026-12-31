using UnityEngine;

namespace SmartDrop.Topography
{
    /// <summary>
    /// Computes D8 steepest-descent stormwater runoff vectors over a Unity Terrain
    /// and animates water droplet particles downhill toward drainage/pond basins.
    /// </summary>
    public class StormwaterFlowSim : MonoBehaviour
    {
        public Terrain targetTerrain;
        public int sampleGrid = 48;
        public int dropletCount = 200;
        public float runoffSpeed = 5.0f;
        public float pondWaterLevel = 1.2f;
        public ParticleSystem dropletSystem;

        private Vector2[,] _flowDir;
        private ParticleSystem.Particle[] _particles;

        private void Start()
        {
            RecomputeFlowField();
            _particles = new ParticleSystem.Particle[dropletCount];
        }

        public void RecomputeFlowField()
        {
            if (targetTerrain == null) return;
            TerrainData td = targetTerrain.terrainData;
            _flowDir = new Vector2[sampleGrid, sampleGrid];
            float[,] elev = new float[sampleGrid, sampleGrid];

            for (int z = 0; z < sampleGrid; z++)
                for (int x = 0; x < sampleGrid; x++)
                    elev[z, x] = td.GetInterpolatedHeight((float)x / (sampleGrid - 1), (float)z / (sampleGrid - 1));

            int[,] offsets = { { -1, -1 }, { 0, -1 }, { 1, -1 }, { -1, 0 }, { 1, 0 }, { -1, 1 }, { 0, 1 }, { 1, 1 } };
            for (int z = 0; z < sampleGrid; z++)
            {
                for (int x = 0; x < sampleGrid; x++)
                {
                    float h0 = elev[z, x];
                    float bestDrop = 0f;
                    Vector2 bestVec = Vector2.zero;
                    for (int k = 0; k < 8; k++)
                    {
                        int nx = x + offsets[k, 0], nz = z + offsets[k, 1];
                        if (nx < 0 || nx >= sampleGrid || nz < 0 || nz >= sampleGrid) continue;
                        float dist = Mathf.Sqrt(offsets[k, 0] * offsets[k, 0] + offsets[k, 1] * offsets[k, 1]);
                        float drop = (h0 - elev[nz, nx]) / dist;
                        if (drop > bestDrop)
                        {
                            bestDrop = drop;
                            bestVec = new Vector2(offsets[k, 0], offsets[k, 1]).normalized;
                        }
                    }
                    _flowDir[z, x] = bestVec;
                }
            }
        }

        private void Update()
        {
            if (targetTerrain == null || dropletSystem == null || _flowDir == null) return;
            TerrainData td = targetTerrain.terrainData;
            Vector3 origin = targetTerrain.transform.position;
            int alive = dropletSystem.GetParticles(_particles);

            for (int i = 0; i < alive; i++)
            {
                Vector3 p = _particles[i].position;
                float nx = Mathf.Clamp01((p.x - origin.x) / td.size.x);
                float nz = Mathf.Clamp01((p.z - origin.z) / td.size.z);
                float gh = targetTerrain.SampleHeight(p) + origin.y;

                if (p.y <= gh + 0.15f)
                {
                    int gx = Mathf.Clamp(Mathf.RoundToInt(nx * (sampleGrid - 1)), 0, sampleGrid - 1);
                    int gz = Mathf.Clamp(Mathf.RoundToInt(nz * (sampleGrid - 1)), 0, sampleGrid - 1);
                    Vector2 flow = _flowDir[gz, gx];
                    if (flow.sqrMagnitude < 0.01f || gh <= pondWaterLevel)
                    {
                        _particles[i].remainingLifetime = 0f;
                    }
                    else
                    {
                        p.x += flow.x * runoffSpeed * Time.deltaTime;
                        p.z += flow.y * runoffSpeed * Time.deltaTime;
                        p.y = targetTerrain.SampleHeight(p) + origin.y + 0.18f;
                        _particles[i].position = p;
                    }
                }
            }
            dropletSystem.SetParticles(_particles, alive);
        }
    }
}
