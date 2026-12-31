using System.IO;
using System.Text;
using UnityEngine;

namespace SmartDrop.Topography
{
    /// <summary>
    /// Interactive A–B elevation cross-section profile draped across a Unity Terrain.
    /// Computes horizontal distance, Δh, average/max slope, and exports CSV for student reports.
    /// </summary>
    public class CrossSectionAB : MonoBehaviour
    {
        public Terrain targetTerrain;
        public LineRenderer drapedLine;
        public Transform pinA;
        public Transform pinB;
        [Range(16, 200)] public int sampleCount = 80;
        public float lineHeightOffset = 0.25f;

        public float[] SampleElevations { get; private set; }
        public float HorizontalLength { get; private set; }
        public float DeltaH { get; private set; }
        public float AverageSlopePercent { get; private set; }
        public float MaxSlopePercent { get; private set; }

        public void SetEndpoints(Vector3 worldA, Vector3 worldB)
        {
            if (pinA != null) pinA.position = SnapToTerrain(worldA);
            if (pinB != null) pinB.position = SnapToTerrain(worldB);
            RebuildProfile();
        }

        private Vector3 SnapToTerrain(Vector3 wp)
        {
            if (targetTerrain == null) return wp;
            wp.y = targetTerrain.SampleHeight(wp) + targetTerrain.transform.position.y;
            return wp;
        }

        public void RebuildProfile()
        {
            if (targetTerrain == null || pinA == null || pinB == null) return;
            Vector3 a = SnapToTerrain(pinA.position);
            Vector3 b = SnapToTerrain(pinB.position);
            pinA.position = a;
            pinB.position = b;

            SampleElevations = new float[sampleCount];
            Vector3[] linePts = new Vector3[sampleCount];
            HorizontalLength = Vector2.Distance(new Vector2(a.x, a.z), new Vector2(b.x, b.z));
            float stepDist = HorizontalLength / Mathf.Max(1, sampleCount - 1);
            MaxSlopePercent = 0f;

            for (int i = 0; i < sampleCount; i++)
            {
                float t = (float)i / (sampleCount - 1);
                Vector3 p = Vector3.Lerp(a, b, t);
                p.y = targetTerrain.SampleHeight(p) + targetTerrain.transform.position.y;
                SampleElevations[i] = p.y;
                linePts[i] = p + Vector3.up * lineHeightOffset;

                if (i > 0 && stepDist > 0.001f)
                {
                    float sp = Mathf.Abs(SampleElevations[i] - SampleElevations[i - 1]) / stepDist * 100f;
                    if (sp > MaxSlopePercent) MaxSlopePercent = sp;
                }
            }

            DeltaH = SampleElevations[sampleCount - 1] - SampleElevations[0];
            AverageSlopePercent = HorizontalLength > 0.001f ? Mathf.Abs(DeltaH) / HorizontalLength * 100f : 0f;

            if (drapedLine != null)
            {
                drapedLine.positionCount = sampleCount;
                drapedLine.SetPositions(linePts);
            }
        }

        public string ExportProfileCsv(string filename = "smartdrop_ab_section.csv")
        {
            if (SampleElevations == null || SampleElevations.Length == 0) RebuildProfile();
            var sb = new StringBuilder();
            sb.AppendLine("distance_m,elevation_m");
            for (int i = 0; i < SampleElevations.Length; i++)
            {
                float d = (float)i / (SampleElevations.Length - 1) * HorizontalLength;
                sb.AppendLine($"{d:F2},{SampleElevations[i]:F3}");
            }
            string path = Path.Combine(Application.persistentDataPath, filename);
            File.WriteAllText(path, sb.ToString(), Encoding.UTF8);
            return path;
        }
    }
}
