// ER2 Terrain Tool - Unity importers. Place in Assets/Editor/ (Unity 2022.3).
using System.IO;
using UnityEditor;
using UnityEngine;

/// <summary>Applies the "Paint index map" PNG exported by the web tool. Pixel value r = index of the terrain layer (0-7).</summary>
public class ImportER2Paint : EditorWindow
{
    Terrain terrain;
    string pngPath = "";

    [MenuItem("ER2/Import Painted Textures")]
    static void Open() => GetWindow<ImportER2Paint>("ER2 Paint");

    void OnGUI()
    {
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);
        EditorGUILayout.HelpBox("Assign terrain layers on the Terrain first, in this order: 0 Grass, 1 Dirt, 2 Forest floor, 3 Gravel, 4 Sand, 5 Rock, 6 Snow, 7 Mud (only as many as you use).", MessageType.Info);
        using (new EditorGUILayout.HorizontalScope())
        {
            pngPath = EditorGUILayout.TextField("paint_index PNG", pngPath);
            if (GUILayout.Button("...", GUILayout.Width(30))) pngPath = EditorUtility.OpenFilePanel("Paint index map", "", "png");
        }
        EditorGUI.BeginDisabledGroup(terrain == null || !File.Exists(pngPath));
        if (GUILayout.Button("Apply")) Apply();
        EditorGUI.EndDisabledGroup();
    }

    void Apply()
    {
        var td = terrain.terrainData;
        int layerCount = td.terrainLayers.Length;
        if (layerCount == 0) { EditorUtility.DisplayDialog("ER2", "Terrain has no layers assigned.", "OK"); return; }
        var tex = new Texture2D(2, 2, TextureFormat.RGBA32, false, true);
        tex.LoadImage(File.ReadAllBytes(pngPath)); // bottom row of the image = south edge = terrain z 0
        int res = td.alphamapResolution;
        var maps = new float[res, res, layerCount];
        for (int y = 0; y < res; y++)
            for (int x = 0; x < res; x++)
            {
                int px = Mathf.RoundToInt(x / (float)(res - 1) * (tex.width - 1));
                int py = Mathf.RoundToInt(y / (float)(res - 1) * (tex.height - 1));
                int idx = Mathf.Clamp(Mathf.RoundToInt(tex.GetPixel(px, py).r * 255f), 0, layerCount - 1);
                maps[y, x, idx] = 1f;
            }
        Undo.RegisterCompleteObjectUndo(td, "Import ER2 paint");
        td.SetAlphamaps(0, 0, maps);
        EditorUtility.SetDirty(td);
        DestroyImmediate(tex);
    }
}
