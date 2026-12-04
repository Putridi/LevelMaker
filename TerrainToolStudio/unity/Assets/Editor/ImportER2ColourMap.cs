// Paints a terrain from a layer colour map: give each colour a terrain layer and apply.
// Put this file in Assets/Editor/, then open Tools > Import ER2 Colour Map.
// Works with the ER2 Terrain Tool's "Save layer colour map", or any PNG painted in flat colours.
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEngine;

public class ImportER2ColourMap : EditorWindow
{
    const int MaxColours = 32;
    const float MinShare = 0.001f;   // rarer unknown colours are treated as edge pixels

    // Key colours written by the terrain tool for its built-in textures.
    static readonly string[] KnownKeys = { "00FF00", "FFFF00", "804000", "400040", "FF8000", "FF0000", "808080", "006400", "FFFFFF" };
    static readonly string[] KnownNames = { "Grass", "Dry grass", "Dirt", "Mud", "Sand", "Rock", "Gravel", "Forest floor", "Snow" };

    Terrain terrain;
    string fileName = "";
    int width, height;
    int[] ids;                       // colour index per pixel, rows from south to north
    readonly List<Color32> colours = new List<Color32>();
    readonly List<float> shares = new List<float>();
    TerrainLayer[] slots = new TerrainLayer[0];
    int softness = 2;
    Vector2 scroll;

    [MenuItem("Tools/Import ER2 Colour Map")]
    static void Open() { GetWindow<ImportER2ColourMap>("ER2 Colour Map"); }

    void OnGUI()
    {
        scroll = EditorGUILayout.BeginScrollView(scroll);
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);
        if (GUILayout.Button("Open colour map PNG")) Browse();

        if (ids != null)
        {
            EditorGUILayout.LabelField(fileName + "  (" + width + " x " + height + ")");
            EditorGUILayout.HelpBox("Give each colour a terrain layer. Your choices are remembered for next time. A colour left empty uses the layer of the largest assigned colour.", MessageType.None);
            for (int i = 0; i < colours.Count; i++)
            {
                EditorGUILayout.BeginHorizontal();
                Rect swatch = GUILayoutUtility.GetRect(22, 18, GUILayout.Width(22));
                EditorGUI.DrawRect(swatch, colours[i]);
                string label = Name(colours[i]) + "  " + (shares[i] * 100f).ToString("0.0") + "%";
                EditorGUI.BeginChangeCheck();
                slots[i] = (TerrainLayer)EditorGUILayout.ObjectField(label, slots[i], typeof(TerrainLayer), false);
                if (EditorGUI.EndChangeCheck()) Remember(colours[i], slots[i]);
                EditorGUILayout.EndHorizontal();
            }
            softness = EditorGUILayout.IntSlider("Edge softness", softness, 0, 12);
            using (new EditorGUI.DisabledScope(terrain == null || Fallback() < 0))
                if (GUILayout.Button("Paint terrain", GUILayout.Height(30))) Apply();
            EditorGUILayout.HelpBox("This replaces the terrain's layer list and splatmap. Back up the TerrainData first.", MessageType.Info);
        }
        EditorGUILayout.EndScrollView();
    }

    void Browse()
    {
        string path = EditorUtility.OpenFilePanel("Layer colour map", "", "png");
        if (string.IsNullOrEmpty(path)) return;
        // Linear, uncompressed and without mipmaps, so the key colours arrive unchanged.
        var tex = new Texture2D(2, 2, TextureFormat.RGBA32, false, true);
        try
        {
            if (!tex.LoadImage(File.ReadAllBytes(path)) || !Read(tex.GetPixels32(), tex.width, tex.height))
                EditorUtility.DisplayDialog("ER2 Colour Map", "That image is not a flat colour map: it needs between 1 and " + MaxColours + " main colours.", "OK");
            else fileName = Path.GetFileName(path);
        }
        finally { DestroyImmediate(tex); }
    }

    static string Hex(Color32 c) { return c.r.ToString("X2") + c.g.ToString("X2") + c.b.ToString("X2"); }

    static string Name(Color32 c)
    {
        int i = System.Array.IndexOf(KnownKeys, Hex(c));
        return i >= 0 ? KnownNames[i] : "#" + Hex(c);
    }

    static int Pack(Color32 c) { return (c.r << 16) | (c.g << 8) | c.b; }

    bool Read(Color32[] pixels, int w, int h)
    {
        var counts = new Dictionary<int, int>();
        foreach (Color32 p in pixels)
        {
            int key = Pack(p), n;
            counts.TryGetValue(key, out n);
            counts[key] = n + 1;
        }

        var main = new List<KeyValuePair<int, int>>();
        foreach (var pair in counts)
        {
            var c = new Color32((byte)(pair.Key >> 16), (byte)(pair.Key >> 8), (byte)pair.Key, 255);
            if (pair.Value >= pixels.Length * MinShare || System.Array.IndexOf(KnownKeys, Hex(c)) >= 0) main.Add(pair);
        }
        if (main.Count == 0 || main.Count > MaxColours) return false;
        main.Sort((a, b) => b.Value.CompareTo(a.Value));

        colours.Clear();
        var index = new Dictionary<int, int>();
        foreach (var pair in main)
        {
            index[pair.Key] = colours.Count;
            colours.Add(new Color32((byte)(pair.Key >> 16), (byte)(pair.Key >> 8), (byte)pair.Key, 255));
        }

        var total = new int[colours.Count];
        ids = new int[pixels.Length];
        for (int i = 0; i < pixels.Length; i++)
        {
            int key = Pack(pixels[i]), id;
            if (!index.TryGetValue(key, out id)) index[key] = id = Nearest(pixels[i]);
            ids[i] = id;
            total[id]++;
        }
        shares.Clear();
        foreach (int n in total) shares.Add(n / (float)pixels.Length);

        width = w;
        height = h;
        slots = new TerrainLayer[colours.Count];
        for (int i = 0; i < slots.Length; i++) slots[i] = Recall(colours[i]);
        return true;
    }

    int Nearest(Color32 c)
    {
        int best = 0, bestDistance = int.MaxValue;
        for (int i = 0; i < colours.Count; i++)
        {
            int r = c.r - colours[i].r, g = c.g - colours[i].g, b = c.b - colours[i].b;
            int distance = r * r + g * g + b * b;
            if (distance < bestDistance) { bestDistance = distance; best = i; }
        }
        return best;
    }

    static string PrefKey(Color32 c) { return "ER2ColourMap." + Application.dataPath + "." + Hex(c); }

    static void Remember(Color32 c, TerrainLayer layer)
    {
        string path = layer == null ? "" : AssetDatabase.GetAssetPath(layer);
        EditorPrefs.SetString(PrefKey(c), path);
    }

    static TerrainLayer Recall(Color32 c)
    {
        string path = EditorPrefs.GetString(PrefKey(c), "");
        return path.Length == 0 ? null : AssetDatabase.LoadAssetAtPath<TerrainLayer>(path);
    }

    // The assigned colour covering the most ground, or -1 if nothing is assigned. Colours are sorted by size.
    int Fallback()
    {
        for (int i = 0; i < slots.Length; i++)
            if (slots[i] != null) return i;
        return -1;
    }

    void Apply()
    {
        TerrainData data = terrain.terrainData;
        int fallback = Fallback();
        var layers = new List<TerrainLayer>();
        var target = new int[slots.Length];
        for (int i = 0; i < slots.Length; i++)
        {
            TerrainLayer layer = slots[i] != null ? slots[i] : slots[fallback];
            if (!layers.Contains(layer)) layers.Add(layer);
            target[i] = layers.IndexOf(layer);
        }

        Undo.RegisterCompleteObjectUndo(data, "Paint from colour map");
        data.terrainLayers = layers.ToArray();
        Undo.RegisterCompleteObjectUndo(data.alphamapTextures, "Paint from colour map");

        int w = data.alphamapWidth, d = data.alphamapHeight;
        var map = new float[d, w, layers.Count]; // [z, x, layer]
        // Image rows and Unity's z both run from south to north here, so no flip is needed.
        for (int z = 0; z < d; z++)
            for (int x = 0; x < w; x++)
            {
                int px = Mathf.Min(width - 1, (int)((x + 0.5f) / w * width));
                int py = Mathf.Min(height - 1, (int)((z + 0.5f) / d * height));
                map[z, x, target[ids[py * width + px]]] = 1f;
            }

        if (softness > 0)
        {
            Blur(map, softness, true);
            Blur(map, softness, false);
        }
        data.SetAlphamaps(0, 0, map);
        EditorUtility.SetDirty(data);
    }

    // Box blur along one axis. The layer weights at each point keep adding up to 1.
    static void Blur(float[,,] map, int radius, bool alongX)
    {
        int d = map.GetLength(0), w = map.GetLength(1), count = map.GetLength(2);
        int lines = alongX ? d : w, length = alongX ? w : d;
        var line = new float[length];
        for (int layer = 0; layer < count; layer++)
            for (int a = 0; a < lines; a++)
            {
                for (int i = 0; i < length; i++) line[i] = alongX ? map[a, i, layer] : map[i, a, layer];
                for (int i = 0; i < length; i++)
                {
                    float sum = 0f;
                    for (int k = -radius; k <= radius; k++) sum += line[Mathf.Clamp(i + k, 0, length - 1)];
                    float value = sum / (radius * 2 + 1);
                    if (alongX) map[a, i, layer] = value; else map[i, a, layer] = value;
                }
            }
    }
}
