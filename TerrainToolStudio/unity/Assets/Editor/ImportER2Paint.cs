// Applies the texture painting exported by the ER2 Terrain Tool ("Save paint for Unity").
// Put this file in Assets/Editor/, then open Tools > Import ER2 Paint.
using System;
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEngine;

public class ImportER2Paint : EditorWindow
{
    [Serializable]
    class Header
    {
        public string app;
        public int n;
        public float mapSize;
        public string[] layers;
    }

    Terrain terrain;
    Header header;
    byte[] data;
    int start;
    TerrainLayer[] slots = new TerrainLayer[0];
    Vector2 scroll;

    [MenuItem("Tools/Import ER2 Paint")]
    static void Open() { GetWindow<ImportER2Paint>("ER2 Paint"); }

    void OnGUI()
    {
        scroll = EditorGUILayout.BeginScrollView(scroll);
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);
        if (GUILayout.Button("Open .er2paint file"))
        {
            string path = EditorUtility.OpenFilePanel("ER2 paint file", "", "er2paint");
            if (!string.IsNullOrEmpty(path) && !Load(File.ReadAllBytes(path)))
                EditorUtility.DisplayDialog("ER2 Paint", "That is not a complete ER2 paint file.", "OK");
        }

        if (header != null)
        {
            EditorGUILayout.LabelField("Made for a " + header.mapSize + " m map");
            EditorGUILayout.HelpBox("Pick a terrain layer for each texture. An empty one uses the first layer instead.", MessageType.None);
            for (int i = 0; i < slots.Length; i++)
                slots[i] = (TerrainLayer)EditorGUILayout.ObjectField(header.layers[i], slots[i], typeof(TerrainLayer), false);
            using (new EditorGUI.DisabledScope(terrain == null || slots[0] == null))
                if (GUILayout.Button("Apply paint", GUILayout.Height(30))) Apply();
            EditorGUILayout.HelpBox("This replaces the terrain's layer list and splatmap. Back up the TerrainData first.", MessageType.Info);
        }
        EditorGUILayout.EndScrollView();
    }

    bool Load(byte[] bytes)
    {
        int cut = Array.IndexOf(bytes, (byte)10);
        if (cut < 0) return false;
        Header h;
        try { h = JsonUtility.FromJson<Header>(System.Text.Encoding.UTF8.GetString(bytes, 0, cut)); }
        catch (ArgumentException) { return false; }
        if (h == null || h.app != "er2paint" || h.layers == null || h.layers.Length == 0 || h.n < 2) return false;
        if (bytes.Length - cut - 1 != h.n * h.n * h.layers.Length) return false;
        header = h;
        data = bytes;
        start = cut + 1;
        slots = new TerrainLayer[h.layers.Length];
        return true;
    }

    void Apply()
    {
        TerrainData td = terrain.terrainData;
        var layers = new List<TerrainLayer>();
        var target = new int[slots.Length];
        for (int i = 0; i < slots.Length; i++)
        {
            TerrainLayer layer = slots[i] != null ? slots[i] : slots[0];
            if (!layers.Contains(layer)) layers.Add(layer);
            target[i] = layers.IndexOf(layer);
        }

        Undo.RegisterCompleteObjectUndo(td, "Import ER2 paint");
        td.terrainLayers = layers.ToArray();
        Undo.RegisterCompleteObjectUndo(td.alphamapTextures, "Import ER2 paint");

        int w = td.alphamapWidth, d = td.alphamapHeight, n = header.n;
        var map = new float[d, w, layers.Count]; // [z, x, layer]
        for (int z = 0; z < d; z++)
            for (int x = 0; x < w; x++)
            {
                // Rows in the file run north to south; Unity's z runs south to north.
                float sx = x / (float)(w - 1) * (n - 1), sy = (1f - z / (float)(d - 1)) * (n - 1);
                int x0 = Mathf.Min(n - 2, (int)sx), y0 = Mathf.Min(n - 2, (int)sy);
                float fx = sx - x0, fy = sy - y0, total = 0f;
                for (int l = 0; l < slots.Length; l++)
                {
                    int i = start + l * n * n + y0 * n + x0;
                    float value = Mathf.Lerp(Mathf.Lerp(data[i], data[i + 1], fx), Mathf.Lerp(data[i + n], data[i + n + 1], fx), fy);
                    map[z, x, target[l]] += value;
                    total += value;
                }
                if (total <= 0f) { map[z, x, 0] = 1f; continue; }
                for (int l = 0; l < layers.Count; l++) map[z, x, l] /= total;
            }
        td.SetAlphamaps(0, 0, map);
        EditorUtility.SetDirty(td);
    }
}
