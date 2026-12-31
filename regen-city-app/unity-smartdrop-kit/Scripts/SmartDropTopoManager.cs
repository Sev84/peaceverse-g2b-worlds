using UnityEngine;

namespace SmartDrop.Topography
{
    /// <summary>
    /// Controls contour lines (isohypses), hypsometric color map, equidistance interval,
    /// and ponding water plane height on a Unity Terrain using SmartDrop/TerrainContours.
    /// </summary>
    public class SmartDropTopoManager : MonoBehaviour
    {
        [Header("Scene References")]
        public Terrain targetTerrain;
        public Material contourMaterial;
        public Transform waterPlane;

        [Header("Display Settings")]
        public bool showContours = true;
        public bool showHypsometric = true;
        [Range(0.25f, 5.0f)] public float contourInterval = 1.0f;
        [Range(0.0f, 10.0f)] public float waterLevel = 1.2f;

        private Material _originalMaterial;

        private static readonly int ShowContoursID = Shader.PropertyToID("_ShowContours");
        private static readonly int ShowHypsoID = Shader.PropertyToID("_ShowHypsometric");
        private static readonly int IntervalID = Shader.PropertyToID("_ContourInterval");
        private static readonly int MinElevID = Shader.PropertyToID("_MinElevation");
        private static readonly int MaxElevID = Shader.PropertyToID("_MaxElevation");
        private static readonly int WaterLevelID = Shader.PropertyToID("_WaterLevel");

        private void Start()
        {
            if (targetTerrain != null)
            {
                _originalMaterial = targetTerrain.materialTemplate;
                if (contourMaterial != null)
                {
                    targetTerrain.materialTemplate = contourMaterial;
                }
            }
            ApplyAll();
        }

        public void ToggleContours(bool enabled)
        {
            showContours = enabled;
            ApplyAll();
        }

        public void ToggleHypsometric(bool enabled)
        {
            showHypsometric = enabled;
            ApplyAll();
        }

        public void SetContourInterval(float meters)
        {
            contourInterval = Mathf.Clamp(meters, 0.25f, 10.0f);
            ApplyAll();
        }

        public void SetWaterLevel(float meters)
        {
            waterLevel = Mathf.Max(0.0f, meters);
            ApplyAll();
        }

        public void ApplyAll()
        {
            if (contourMaterial != null)
            {
                contourMaterial.SetFloat(ShowContoursID, showContours ? 1f : 0f);
                contourMaterial.SetFloat(ShowHypsoID, showHypsometric ? 1f : 0f);
                contourMaterial.SetFloat(IntervalID, contourInterval);
                contourMaterial.SetFloat(WaterLevelID, waterLevel);

                if (targetTerrain != null && targetTerrain.terrainData != null)
                {
                    float baseY = targetTerrain.transform.position.y;
                    contourMaterial.SetFloat(MinElevID, baseY);
                    contourMaterial.SetFloat(MaxElevID, baseY + targetTerrain.terrainData.size.y);
                }
            }

            if (waterPlane != null)
            {
                Vector3 wp = waterPlane.position;
                wp.y = waterLevel;
                waterPlane.position = wp;
                waterPlane.gameObject.SetActive(waterLevel > 0.05f);
            }
        }

        private void OnDestroy()
        {
            if (targetTerrain != null && _originalMaterial != null)
            {
                targetTerrain.materialTemplate = _originalMaterial;
            }
        }
    }
}
