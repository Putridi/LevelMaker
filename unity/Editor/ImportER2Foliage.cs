// ER2 Terrain Tool - Unity importers. Place in Assets/Editor/ (Unity 2022.3).
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEditor;
using UnityEngine;

/// <summary>Places plants from foliage.csv (type,name,x,y,z,rotY,scale) as scene objects or terrain trees.</summary>
public class ImportER2Foliage : EditorWindow
{
    static readonly string[] TypeNames = { "Oak tree", "Pine tree", "Birch", "Bush", "Hedge", "Tall grass", "Boulder" };
    Terrain terrain;
    string csvPath = "";
    GameObject[] prefabs = new GameObject[TypeNames.Length];
    bool originIsCenter = true;
    bool useTerrainTrees = true;
    Vector2 scroll;

    [MenuItem("ER2/Import Foliage")]
    static void Open() => GetWindow<ImportER2Foliage>("ER2 Foliage");

    void OnGUI()
    {
        scroll = EditorGUILayout.BeginScrollView(scroll);
        terrain = (Terrain)EditorGUILayout.ObjectField("Terrain", terrain, typeof(Terrain), true);
        using (new EditorGUILayout.HorizontalScope())
        {
            csvPath = EditorGUILayout.TextField("foliage.csv", csvPath);
            if (GUILayout.Button("...", GUILayout.Width(30))) csvPath = EditorUtility.OpenFilePanel("Foliage CSV", "", "csv");
        }
        originIsCenter = EditorGUILayout.Toggle("CSV origin is map centre", originIsCenter);
        useTerrainTrees = EditorGUILayout.Toggle("Use terrain trees (fast)", useTerrainTrees);
        EditorGUILayout.HelpBox("Terrain trees render thousands of plants cheaply but replace existing tree instances. Turn off to spawn one GameObject per plant (slow above a few thousand).", MessageType.Info);
        EditorGUILayout.LabelField("Prefab per plant type", EditorStyles.boldLabel);
        for (int i = 0; i < prefabs.Length; i++)
            prefabs[i] = (GameObject)EditorGUILayout.ObjectField($"{i}: {TypeNames[i]}", prefabs[i], typeof(GameObject), false);
        EditorGUI.BeginDisabledGroup(terrain == null || !File.Exists(csvPath));
        if (GUILayout.Button("Import")) Import();
        EditorGUI.EndDisabledGroup();
        EditorGUILayout.EndScrollView();
    }

    void Import()
    {
        var td = terrain.terrainData;
        var origin = terrain.transform.position;
        var lines = File.ReadAllLines(csvPath);
        var inv = CultureInfo.InvariantCulture;
        float cx = originIsCenter ? td.size.x * 0.5f : 0f, cz = originIsCenter ? td.size.z * 0.5f : 0f;

        var trees = new List<TreeInstance>();
        var protoIndex = new Dictionary<int, int>();
        if (useTerrainTrees)
        {
            var protos = new List<TreePrototype>();
            for (int i = 0; i < prefabs.Length; i++)
                if (prefabs[i] != null) { protoIndex[i] = protos.Count; protos.Add(new TreePrototype { prefab = prefabs[i] }); }
            td.treePrototypes = protos.ToArray();
        }
        GameObject parent = useTerrainTrees ? null : new GameObject("ER2 Foliage");
        int placed = 0, skipped = 0;
        for (int li = 1; li < lines.Length; li++)
        {
            var c = lines[li].Split(',');
            if (c.Length < 7) continue;
            int t = int.Parse(c[0], inv);
            if (t < 0 || t >= prefabs.Length || prefabs[t] == null) { skipped++; continue; }
            float x = float.Parse(c[2], inv) + cx, z = float.Parse(c[4], inv) + cz;
            float rot = float.Parse(c[5], inv), sc = float.Parse(c[6], inv);
            if (x < 0 || z < 0 || x > td.size.x || z > td.size.z) { skipped++; continue; }
            if (useTerrainTrees)
            {
                trees.Add(new TreeInstance
                {
                    prototypeIndex = protoIndex[t],
                    position = new Vector3(x / td.size.x, 0f, z / td.size.z),
                    widthScale = sc, heightScale = sc,
                    rotation = rot * Mathf.Deg2Rad,
                    color = Color.white, lightmapColor = Color.white
                });
            }
            else
            {
                var go = (GameObject)PrefabUtility.InstantiatePrefab(prefabs[t], parent.transform);
                var p = origin + new Vector3(x, 0f, z);
                p.y = terrain.SampleHeight(p) + origin.y;
                go.transform.SetPositionAndRotation(p, Quaternion.Euler(0f, rot, 0f));
                go.transform.localScale = Vector3.one * sc;
                Undo.RegisterCreatedObjectUndo(go, "ER2 foliage");
            }
            placed++;
        }
        if (useTerrainTrees) { td.SetTreeInstances(trees.ToArray(), true); EditorUtility.SetDirty(td); }
        Debug.Log($"ER2 foliage: placed {placed}, skipped {skipped} (no prefab assigned or outside terrain).");
    }
}
