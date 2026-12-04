// ER2 Terrain Tool - Unity importers. Place in Assets/Editor/ (Unity 2022.3).
using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>Rules for painting terrain layers by height and slope.</summary>
[CreateAssetMenu(menuName = "ER2/Auto Landscape Profile", fileName = "AutoLandscapeProfile")]
public class AutoLandscapeProfile : ScriptableObject
{
    [Serializable]
    public class Rule
    {
        public TerrainLayer layer;
        [Range(0, 100)] public float minHeightPercent = 0;
        [Range(0, 100)] public float maxHeightPercent = 100;
        [Range(0, 90)] public float minSlope = 0;
        [Range(0, 90)] public float maxSlope = 90;
        [Range(0, 100)] public float coverage = 100;
        public float patchSize = 40f;
        [Range(0, 100)] public float ragged = 30;
    }

    public TerrainLayer baseLayer;
    public int seed = 1;
    public List<Rule> rules = new List<Rule>();
}
