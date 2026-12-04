// ER2 Terrain Tool - Unity importers. Place in Assets/Editor/ (Unity 2022.3).
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEditor;
using UnityEngine;

/// <summary>Places buildings from buildings.csv (style,type,name,x,y,z,yaw,width,depth,height).
/// Assign a prefab to each building name (e.g. normandy_farmhouse). Unassigned names can become placeholder cubes.
/// Prefab pivot is assumed at the footprint centre on the ground, with the front/door facing +Z.</summary>
public class ImportER2Buildings : EditorWindow
{
    Terrain terrain;
    string csvPath = "";
    bool originIsCenter = true, snapToTerrain = true, placeholders = true;
    float yawOffset = 0f;
    readonly List<string> names = new List<string>();
    readonly Dictionary<string, GameObject> map = new Dictionary<string, GameObject>();
    Vector2 scroll;

    [MenuItem("ER2/Import Buildings")]
    static void Open() => GetWindow<ImportER2Buildings>("ER2 Buildings");

    void OnGUI()
    {
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);
        using (new EditorGUILayout.HorizontalScope())
        {
            csvPath = EditorGUILayout.TextField("buildings.csv", csvPath);
            if (GUILayout.Button("...", GUILayout.Width(30))) { csvPath = EditorUtility.OpenFilePanel("Buildings CSV", "", "csv"); LoadNames(); }
            if (GUILayout.Button("Reload", GUILayout.Width(60))) LoadNames();
        }
        originIsCenter = EditorGUILayout.Toggle("CSV origin is map centre", originIsCenter);
        snapToTerrain = EditorGUILayout.Toggle("Snap Y to terrain", snapToTerrain);
        placeholders = EditorGUILayout.Toggle("Cubes for unassigned names", placeholders);
        yawOffset = EditorGUILayout.FloatField("Yaw offset (deg)", yawOffset);
        EditorGUILayout.LabelField("Prefab per building name", EditorStyles.boldLabel);
        scroll = EditorGUILayout.BeginScrollView(scroll);
        foreach (var n in names)
        {
            map.TryGetValue(n, out var cur);
            map[n] = (GameObject)EditorGUILayout.ObjectField(n, cur, typeof(GameObject), false);
        }
        EditorGUILayout.EndScrollView();
        EditorGUI.BeginDisabledGroup(terrain == null || !File.Exists(csvPath));
        if (GUILayout.Button("Import")) Import();
        EditorGUI.EndDisabledGroup();
    }

    void LoadNames()
    {
        names.Clear();
        if (!File.Exists(csvPath)) return;
        var seen = new HashSet<string>();
        foreach (var line in File.ReadAllLines(csvPath))
        {
            var c = line.Split(',');
            if (c.Length >= 10 && c[0] != "style" && seen.Add(c[2])) names.Add(c[2]);
        }
    }

    void Import()
    {
        var td = terrain.terrainData;
        var origin = terrain.transform.position;
        var inv = CultureInfo.InvariantCulture;
        float cx = originIsCenter ? td.size.x * 0.5f : 0f, cz = originIsCenter ? td.size.z * 0.5f : 0f;
        var parent = new GameObject("ER2 Buildings");
        Undo.RegisterCreatedObjectUndo(parent, "ER2 buildings");
        int made = 0;
        foreach (var line in File.ReadAllLines(csvPath))
        {
            var c = line.Split(',');
            if (c.Length < 10 || c[0] == "style") continue;
            string name = c[2];
            float x = float.Parse(c[3], inv) + cx, y = float.Parse(c[4], inv), z = float.Parse(c[5], inv) + cz;
            float yaw = float.Parse(c[6], inv) + yawOffset;
            float w = float.Parse(c[7], inv), d = float.Parse(c[8], inv), h = float.Parse(c[9], inv);
            var pos = origin + new Vector3(x, 0f, z);
            pos.y = snapToTerrain ? terrain.SampleHeight(pos) + origin.y : y + origin.y;
            map.TryGetValue(name, out var prefab);
            GameObject go;
            if (prefab != null) go = (GameObject)PrefabUtility.InstantiatePrefab(prefab, parent.transform);
            else if (placeholders)
            {
                go = GameObject.CreatePrimitive(PrimitiveType.Cube);
                go.transform.SetParent(parent.transform);
                go.transform.localScale = new Vector3(w, h, d);
                pos.y += h * 0.5f; // cube pivot is its centre
            }
            else continue;
            go.name = name;
            go.transform.SetPositionAndRotation(pos, Quaternion.Euler(0f, yaw, 0f));
            made++;
        }
        Debug.Log($"ER2 buildings: placed {made}.");
    }
}
