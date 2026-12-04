// Auto Height Landscape: import a heightmap and paint terrain layers by height and slope.
// Put this file in Assets/Editor/ of your Unity project, then open Tools > Auto Height Landscape.
// The result is baked into the terrain's own splatmap, so no custom shader is needed.
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEngine;

public class AutoHeightLandscape : EditorWindow
{
    Terrain terrain;

    string heightmapPath = "";
    bool preRotated = false;
    float maxHeight = 200f;
    int smoothPasses = 1;

    AutoLandscapeProfile profile;
    bool livePreview = false;
    bool repaintQueued = false;
    double changedAt;
    Vector2 scroll;

    [MenuItem("Tools/Auto Height Landscape")]
    static void Open() { GetWindow<AutoHeightLandscape>("Auto Landscape"); }

    void OnEnable()
    {
        if (profile == null) NewProfile();
    }

    void NewProfile()
    {
        profile = CreateInstance<AutoLandscapeProfile>();
        profile.hideFlags = HideFlags.DontSave;
        profile.ResetRules(terrain != null ? terrain.terrainData.size.y : maxHeight);
    }

    float Top()
    {
        return Mathf.Max(1f, terrain != null ? terrain.terrainData.size.y : maxHeight);
    }

    void OnGUI()
    {
        scroll = EditorGUILayout.BeginScrollView(scroll);
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);

        EditorGUILayout.Space();
        EditorGUILayout.LabelField("1. Heightmap", EditorStyles.boldLabel);
        EditorGUILayout.BeginHorizontal();
        heightmapPath = EditorGUILayout.TextField("PNG / JPG", heightmapPath);
        if (GUILayout.Button("Browse", GUILayout.Width(70)))
        {
            string p = EditorUtility.OpenFilePanel("Heightmap", "", "png,jpg,jpeg");
            if (!string.IsNullOrEmpty(p)) heightmapPath = p;
        }
        EditorGUILayout.EndHorizontal();
        preRotated = EditorGUILayout.Toggle("Saved with ER2 pre-rotate", preRotated);
        maxHeight = EditorGUILayout.Slider("White = height (m)", maxHeight, 10f, 2000f);
        smoothPasses = EditorGUILayout.IntSlider("Smoothing passes", smoothPasses, 0, 8);
        using (new EditorGUI.DisabledScope(terrain == null || !File.Exists(heightmapPath)))
            if (GUILayout.Button("Import heightmap")) { if (ImportHeightmap()) QueueRepaint(); }

        EditorGUILayout.Space();
        EditorGUILayout.LabelField("2. Textures", EditorStyles.boldLabel);
        ProfileButtons();
        if (profile == null) NewProfile();

        EditorGUI.BeginChangeCheck();
        Undo.RecordObject(profile, "Edit landscape rules");
        profile.baseLayer = Layer("Base texture", profile.baseLayer);
        profile.seed = EditorGUILayout.IntField("Seed", profile.seed);
        EditorGUILayout.HelpBox("Rules paint from top to bottom: lower rules cover the ones above. A rule with no texture is skipped.", MessageType.None);
        DrawRules();
        if (EditorGUI.EndChangeCheck())
        {
            EditorUtility.SetDirty(profile);
            QueueRepaint();
        }

        EditorGUILayout.BeginHorizontal();
        if (GUILayout.Button("Add rule")) { profile.rules.Add(PaintRule.Make("New rule", 0f, 10000f, 0f, 90f)); EditorUtility.SetDirty(profile); }
        if (GUILayout.Button("Reset rules to terrain height"))
        {
            if (EditorUtility.DisplayDialog("Auto Landscape", "Replace all rules with the defaults?", "Replace", "Cancel"))
            {
                profile.ResetRules(Top());
                EditorUtility.SetDirty(profile);
                QueueRepaint();
            }
        }
        EditorGUILayout.EndHorizontal();

        EditorGUILayout.Space();
        livePreview = EditorGUILayout.Toggle("Live preview", livePreview);
        using (new EditorGUI.DisabledScope(terrain == null || profile.baseLayer == null))
            if (GUILayout.Button("Paint terrain", GUILayout.Height(30))) Paint();
        EditorGUILayout.HelpBox("Painting replaces the terrain's layer list and splatmap. Back up the TerrainData first.", MessageType.Info);
        EditorGUILayout.EndScrollView();
    }

    void ProfileButtons()
    {
        var picked = (AutoLandscapeProfile)EditorGUILayout.ObjectField("Load preset", null, typeof(AutoLandscapeProfile), false);
        if (picked != null)
        {
            // Work on a copy so moving sliders does not overwrite the saved preset.
            profile = Instantiate(picked);
            profile.hideFlags = HideFlags.DontSave;
            QueueRepaint();
        }
        if (GUILayout.Button("Save settings as preset"))
        {
            string path = EditorUtility.SaveFilePanelInProject("Save preset", "MyLandscape", "asset", "Choose where to save the preset");
            if (!string.IsNullOrEmpty(path))
            {
                AutoLandscapeProfile copy = Instantiate(profile);
                copy.hideFlags = HideFlags.None;
                AssetDatabase.CreateAsset(copy, path);
                AssetDatabase.SaveAssets();
            }
        }
    }

    void DrawRules()
    {
        float top = Top();
        int move = -1, direction = 0, remove = -1;
        for (int i = 0; i < profile.rules.Count; i++)
        {
            PaintRule r = profile.rules[i];
            EditorGUILayout.BeginVertical(EditorStyles.helpBox);
            EditorGUILayout.BeginHorizontal();
            r.enabled = EditorGUILayout.Toggle(r.enabled, GUILayout.Width(18));
            r.expanded = EditorGUILayout.Foldout(r.expanded, r.name, true);
            if (GUILayout.Button("Up", GUILayout.Width(34))) { move = i; direction = -1; }
            if (GUILayout.Button("Down", GUILayout.Width(48))) { move = i; direction = 1; }
            if (GUILayout.Button("X", GUILayout.Width(24))) remove = i;
            EditorGUILayout.EndHorizontal();

            if (r.expanded)
            {
                r.name = EditorGUILayout.TextField("Name", r.name);
                r.layer = Layer("Texture", r.layer);
                r.strength = EditorGUILayout.Slider("Strength", r.strength, 0f, 1f);
                Range("Height (m)", ref r.minHeight, ref r.maxHeight, top, 10000f);
                r.heightBlend = EditorGUILayout.Slider("  Height blend (m)", r.heightBlend, 0f, top * 0.5f);
                Range("Slope (degrees)", ref r.minSlope, ref r.maxSlope, 90f, 90f);
                r.slopeBlend = EditorGUILayout.Slider("  Slope blend (degrees)", r.slopeBlend, 0f, 45f);
                r.coverage = EditorGUILayout.Slider("Coverage (patchiness)", r.coverage, 0f, 1f);
                r.patchSize = EditorGUILayout.Slider("  Patch size (m)", r.patchSize, 2f, 400f);
                r.edgeNoise = EditorGUILayout.Slider("Ragged edges (m)", r.edgeNoise, 0f, top * 0.2f);
            }
            EditorGUILayout.EndVertical();
        }

        if (remove >= 0) { profile.rules.RemoveAt(remove); GUI.changed = true; }
        else if (move >= 0 && move + direction >= 0 && move + direction < profile.rules.Count)
        {
            PaintRule r = profile.rules[move];
            profile.rules.RemoveAt(move);
            profile.rules.Insert(move + direction, r);
            GUI.changed = true;
        }
    }

    // Two-handled slider plus number boxes. "open" is stored when the upper handle is at the end.
    static void Range(string label, ref float min, ref float max, float limit, float open)
    {
        float lo = Mathf.Clamp(min, 0f, limit), hi = Mathf.Clamp(max, 0f, limit);
        EditorGUI.BeginChangeCheck();
        EditorGUILayout.BeginHorizontal();
        EditorGUILayout.PrefixLabel(label);
        lo = EditorGUILayout.FloatField(lo, GUILayout.Width(48));
        EditorGUILayout.MinMaxSlider(ref lo, ref hi, 0f, limit);
        hi = EditorGUILayout.FloatField(hi, GUILayout.Width(48));
        EditorGUILayout.EndHorizontal();
        if (EditorGUI.EndChangeCheck())
        {
            min = Mathf.Clamp(lo, 0f, limit);
            max = hi >= limit - 0.01f ? open : Mathf.Max(min, hi);
        }
    }

    static TerrainLayer Layer(string label, TerrainLayer value)
    {
        return (TerrainLayer)EditorGUILayout.ObjectField(label, value, typeof(TerrainLayer), false);
    }

    void QueueRepaint()
    {
        repaintQueued = true;
        changedAt = EditorApplication.timeSinceStartup;
    }

    // Live preview waits until the sliders have been still for a moment.
    void Update()
    {
        if (!repaintQueued || EditorApplication.timeSinceStartup - changedAt < 0.3) return;
        repaintQueued = false;
        if (livePreview && terrain != null && profile != null && profile.baseLayer != null) Paint();
    }

    bool ImportHeightmap()
    {
        var tex = new Texture2D(2, 2, TextureFormat.RGBA32, false, true);
        try
        {
            if (!tex.LoadImage(File.ReadAllBytes(heightmapPath)))
            {
                EditorUtility.DisplayDialog("Auto Landscape", "Could not read that image.", "OK");
                return false;
            }
            tex.wrapMode = TextureWrapMode.Clamp;

            TerrainData data = terrain.terrainData;
            Undo.RegisterCompleteObjectUndo(data, "Import heightmap");
            int res = data.heightmapResolution;
            var h = new float[res, res]; // [z, x]
            for (int z = 0; z < res; z++)
                for (int x = 0; x < res; x++)
                {
                    float u = x / (float)(res - 1), v = z / (float)(res - 1);
                    // The ER2 pre-rotation (mirror, then 90 degrees clockwise) swaps u and v here.
                    float s = preRotated ? v : u, t = preRotated ? u : v;
                    // Sample at texel centres so the edges of the image map to the edges of the terrain.
                    s = (s * (tex.width - 1) + 0.5f) / tex.width;
                    t = (t * (tex.height - 1) + 0.5f) / tex.height;
                    h[z, x] = tex.GetPixelBilinear(s, t).r;
                }
            for (int i = 0; i < smoothPasses; i++) h = Smooth(h);

            data.size = new Vector3(data.size.x, Mathf.Max(1f, maxHeight), data.size.z);
            data.SetHeights(0, 0, h);
            EditorUtility.SetDirty(data);
            return true;
        }
        finally { DestroyImmediate(tex); }
    }

    static float[,] Smooth(float[,] src)
    {
        int n = src.GetLength(0);
        var dst = new float[n, n];
        for (int z = 0; z < n; z++)
            for (int x = 0; x < n; x++)
            {
                float sum = 0f, weight = 0f;
                for (int j = -1; j <= 1; j++)
                    for (int i = -1; i <= 1; i++)
                    {
                        int a = x + i, b = z + j;
                        if (a < 0 || b < 0 || a >= n || b >= n) continue;
                        float w = (2 - Mathf.Abs(i)) * (2 - Mathf.Abs(j));
                        sum += src[b, a] * w;
                        weight += w;
                    }
                dst[z, x] = sum / weight;
            }
        return dst;
    }

    static float Ramp(float from, float to, float value)
    {
        if (to - from < 0.0001f) return value >= from ? 1f : 0f;
        float t = Mathf.Clamp01((value - from) / (to - from));
        return t * t * (3f - 2f * t);
    }

    // Lays one layer over the ones below it; the weights always add up to 1.
    static void Cover(float[] weights, int index, float amount)
    {
        if (index < 0 || amount <= 0f) return;
        for (int i = 0; i < weights.Length; i++) weights[i] *= 1f - amount;
        weights[index] += amount;
    }

    static int Add(List<TerrainLayer> list, TerrainLayer layer)
    {
        if (layer == null) return -1;
        int i = list.IndexOf(layer);
        if (i >= 0) return i;
        list.Add(layer);
        return list.Count - 1;
    }

    // How strongly a value falls inside min..max, with soft borders.
    static float Band(float value, float min, float max, float blend, float limit)
    {
        float half = blend * 0.5f;
        float low = min <= 0.01f ? 1f : Ramp(min - half, min + half, value);
        float high = max >= limit - 0.01f ? 1f : 1f - Ramp(max - half, max + half, value);
        return low * high;
    }

    void Paint()
    {
        TerrainData data = terrain.terrainData;
        float top = Top();
        var layers = new List<TerrainLayer>();
        int iBase = Add(layers, profile.baseLayer);
        var rules = new List<PaintRule>();
        var index = new List<int>();
        foreach (PaintRule r in profile.rules)
        {
            if (!r.enabled || r.layer == null) continue;
            rules.Add(r);
            index.Add(Add(layers, r.layer));
        }

        Undo.RegisterCompleteObjectUndo(data, "Auto paint terrain");
        data.terrainLayers = layers.ToArray();
        Undo.RegisterCompleteObjectUndo(data.alphamapTextures, "Auto paint terrain");

        int w = data.alphamapWidth, d = data.alphamapHeight;
        var map = new float[d, w, layers.Count]; // [z, x, layer]
        var weights = new float[layers.Count];
        var random = new System.Random(profile.seed);
        var offsets = new Vector2[rules.Count];
        for (int i = 0; i < rules.Count; i++) offsets[i] = new Vector2(random.Next(0, 10000), random.Next(0, 10000));

        try
        {
            for (int z = 0; z < d; z++)
            {
                if (z % 64 == 0) EditorUtility.DisplayProgressBar("Auto Landscape", "Painting", z / (float)d);
                for (int x = 0; x < w; x++)
                {
                    float u = x / (float)(w - 1), v = z / (float)(d - 1);
                    float mx = u * data.size.x, mz = v * data.size.z;
                    float height = data.GetInterpolatedHeight(u, v);
                    float slope = data.GetSteepness(u, v);

                    System.Array.Clear(weights, 0, weights.Length);
                    weights[iBase] = 1f;

                    for (int i = 0; i < rules.Count; i++)
                    {
                        PaintRule r = rules[i];
                        float ox = offsets[i].x, oz = offsets[i].y;
                        float jitter = (Mathf.PerlinNoise(ox + mx / 14f, oz + mz / 14f) - 0.5f) * 2f * r.edgeNoise;
                        float amount = r.strength
                                     * Band(height + jitter, r.minHeight, r.maxHeight, r.heightBlend, top)
                                     * Band(slope, r.minSlope, r.maxSlope, r.slopeBlend, 90f);
                        if (amount > 0f && r.coverage < 1f)
                        {
                            float size = Mathf.Max(1f, r.patchSize);
                            float patch = Mathf.PerlinNoise(oz + mx / size, ox + mz / size) * 0.75f
                                        + Mathf.PerlinNoise(ox + mx * 3f / size, oz + mz * 3f / size) * 0.25f;
                            float edge = 1f - r.coverage;
                            amount *= r.coverage <= 0f ? 0f : Ramp(edge - 0.1f, edge + 0.1f, patch);
                        }
                        Cover(weights, index[i], amount);
                    }

                    for (int i = 0; i < weights.Length; i++) map[z, x, i] = weights[i];
                }
            }
            data.SetAlphamaps(0, 0, map);
            EditorUtility.SetDirty(data);
        }
        finally { EditorUtility.ClearProgressBar(); }
    }
}
