// Places the plants exported by the ER2 Terrain Tool ("Unity list (CSV)") on a terrain.
// Put this file in Assets/Editor/, then open Tools > Import ER2 Foliage.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEditor;
using UnityEngine;

public class ImportER2Foliage : EditorWindow
{
    class Plant
    {
        public string type;
        public float u, v, scale, rotation;
    }

    Terrain terrain;
    readonly List<Plant> plants = new List<Plant>();
    readonly List<string> types = new List<string>();
    readonly List<GameObject> prefabs = new List<GameObject>();
    Vector2 scroll;

    [MenuItem("Tools/Import ER2 Foliage")]
    static void Open() { GetWindow<ImportER2Foliage>("ER2 Foliage"); }

    void OnGUI()
    {
        scroll = EditorGUILayout.BeginScrollView(scroll);
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);
        if (GUILayout.Button("Open foliage CSV"))
        {
            string path = EditorUtility.OpenFilePanel("Foliage CSV", "", "csv");
            if (!string.IsNullOrEmpty(path) && !Load(File.ReadAllLines(path)))
                EditorUtility.DisplayDialog("ER2 Foliage", "That is not a foliage CSV from the terrain tool.", "OK");
        }

        if (plants.Count > 0)
        {
            EditorGUILayout.LabelField(plants.Count + " plants");
            EditorGUILayout.HelpBox("Pick a prefab for each plant type. Types left empty are skipped.", MessageType.None);
            for (int i = 0; i < types.Count; i++)
                prefabs[i] = (GameObject)EditorGUILayout.ObjectField(types[i], prefabs[i], typeof(GameObject), false);
            using (new EditorGUI.DisabledScope(terrain == null))
                if (GUILayout.Button("Place plants", GUILayout.Height(30))) Place();
        }
        EditorGUILayout.EndScrollView();
    }

    bool Load(string[] lines)
    {
        if (lines.Length < 2 || lines[0].Trim() != "type,u,v,scale,rotation") return false;
        var loaded = new List<Plant>();
        var names = new List<string>();
        for (int i = 1; i < lines.Length; i++)
        {
            if (lines[i].Trim().Length == 0) continue;
            string[] f = lines[i].Split(',');
            var p = new Plant();
            if (f.Length != 5 || !Number(f[1], out p.u) || !Number(f[2], out p.v)
                || !Number(f[3], out p.scale) || !Number(f[4], out p.rotation)) return false;
            p.type = f[0];
            if (!names.Contains(p.type)) names.Add(p.type);
            loaded.Add(p);
        }
        plants.Clear();
        plants.AddRange(loaded);
        types.Clear();
        types.AddRange(names);
        prefabs.Clear();
        foreach (string unused in names) prefabs.Add(null);
        return true;
    }

    static bool Number(string text, out float value)
    {
        return float.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out value);
    }

    void Place()
    {
        var root = new GameObject("ER2 Foliage");
        Undo.RegisterCreatedObjectUndo(root, "Place ER2 foliage");
        Vector3 origin = terrain.transform.position, size = terrain.terrainData.size;
        int placed = 0;
        try
        {
            for (int i = 0; i < plants.Count; i++)
            {
                if (i % 500 == 0) EditorUtility.DisplayProgressBar("ER2 Foliage", "Placing plants", i / (float)plants.Count);
                Plant p = plants[i];
                GameObject prefab = prefabs[types.IndexOf(p.type)];
                if (prefab == null) continue;

                // v is measured from the north edge; Unity's z runs south to north.
                float u = p.u, v = 1f - p.v;
                var position = new Vector3(origin.x + u * size.x,
                                           origin.y + terrain.terrainData.GetInterpolatedHeight(u, v),
                                           origin.z + v * size.z);
                var copy = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
                copy.transform.SetParent(root.transform, true);
                copy.transform.position = position;
                copy.transform.rotation = Quaternion.Euler(0f, p.rotation, 0f) * prefab.transform.rotation;
                copy.transform.localScale = prefab.transform.localScale * p.scale;
                placed++;
            }
        }
        finally { EditorUtility.ClearProgressBar(); }
        Debug.Log("ER2 Foliage: placed " + placed + " plants.");
    }
}
