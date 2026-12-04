// ER2 Terrain Tool - Unity importers. Place in Assets/Editor/ (Unity 2022.3).
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

/// <summary>Imports a 16-bit RAW heightmap exported by the web tool and/or paints layers from an AutoLandscapeProfile.</summary>
public class AutoHeightLandscape : EditorWindow
{
    Terrain terrain;
    string rawPath = "";
    int resolution = 513;
    float sizeXZ = 2000f, maxHeight = 120f;
    AutoLandscapeProfile profile;

    [MenuItem("ER2/Auto Height Landscape")]
    static void Open() => GetWindow<AutoHeightLandscape>("ER2 Height");

    void OnGUI()
    {
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);
        EditorGUILayout.LabelField("Heightmap import (RAW 16-bit, little-endian)", EditorStyles.boldLabel);
        using (new EditorGUILayout.HorizontalScope())
        {
            rawPath = EditorGUILayout.TextField("RAW file", rawPath);
            if (GUILayout.Button("...", GUILayout.Width(30)))
                rawPath = EditorUtility.OpenFilePanel("RAW heightmap", "", "raw");
        }
        resolution = EditorGUILayout.IntField("Resolution (2^n+1)", resolution);
        sizeXZ = EditorGUILayout.FloatField("Map size (m)", sizeXZ);
        maxHeight = EditorGUILayout.FloatField("Max height (m)", maxHeight);
        EditorGUI.BeginDisabledGroup(terrain == null || !File.Exists(rawPath));
        if (GUILayout.Button("Import heightmap")) ImportHeights();
        EditorGUI.EndDisabledGroup();

        EditorGUILayout.Space();
        EditorGUILayout.LabelField("Auto texture by height / slope", EditorStyles.boldLabel);
        profile = (AutoLandscapeProfile)EditorGUILayout.ObjectField("Profile", profile, typeof(AutoLandscapeProfile), false);
        EditorGUI.BeginDisabledGroup(terrain == null || profile == null);
        if (GUILayout.Button("Paint terrain from profile")) Paint();
        EditorGUI.EndDisabledGroup();
    }

    void ImportHeights()
    {
        byte[] bytes = File.ReadAllBytes(rawPath);
        if (bytes.Length != resolution * resolution * 2)
        {
            EditorUtility.DisplayDialog("ER2", $"File is {bytes.Length} bytes; expected {resolution * resolution * 2} for {resolution}x{resolution} 16-bit.", "OK");
            return;
        }
        var td = terrain.terrainData;
        Undo.RegisterCompleteObjectUndo(td, "Import ER2 heightmap");
        td.heightmapResolution = resolution;
        td.size = new Vector3(sizeXZ, maxHeight, sizeXZ);
        var h = new float[resolution, resolution];
        int p = 0;
        for (int y = 0; y < resolution; y++)
            for (int x = 0; x < resolution; x++, p += 2)
                h[y, x] = (bytes[p] | (bytes[p + 1] << 8)) / 65535f;
        td.SetHeights(0, 0, h);
        EditorUtility.SetDirty(td);
    }

    void Paint()
    {
        var td = terrain.terrainData;
        var layers = profile.rules.Select(r => r.layer).Append(profile.baseLayer).Where(l => l != null).Distinct().ToList();
        td.terrainLayers = layers.ToArray();
        int res = td.alphamapResolution;
        var maps = new float[res, res, layers.Count];
        int baseIdx = layers.IndexOf(profile.baseLayer);
        for (int y = 0; y < res; y++)
            for (int x = 0; x < res; x++)
            {
                float nx = x / (float)(res - 1), ny = y / (float)(res - 1);
                float hPct = td.GetInterpolatedHeight(nx, ny) / td.size.y * 100f;
                float slope = td.GetSteepness(nx, ny);
                float wx = nx * td.size.x, wz = ny * td.size.z;
                int pick = baseIdx;
                foreach (var r in profile.rules)
                {
                    if (r.layer == null) continue;
                    float rg = (Mathf.PerlinNoise(wx / (r.patchSize * 0.25f + 1f) + 100f, wz / (r.patchSize * 0.25f + 1f) + profile.seed) - 0.5f) * 2f * (r.ragged / 100f);
                    float hv = hPct + rg * 15f, sv = slope + rg * 12f;
                    if (hv < r.minHeightPercent || hv > r.maxHeightPercent || sv < r.minSlope || sv > r.maxSlope) continue;
                    float n = Mathf.Clamp01((Mathf.PerlinNoise(wx / r.patchSize + profile.seed * 3f, wz / r.patchSize) - 0.25f) * 2f);
                    if (r.coverage >= 100f || n < r.coverage / 100f) pick = layers.IndexOf(r.layer);
                }
                maps[y, x, pick] = 1f;
            }
        td.SetAlphamaps(0, 0, maps);
        EditorUtility.SetDirty(td);
    }
}
