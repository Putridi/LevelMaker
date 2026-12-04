// Settings for Auto Height Landscape. Lives in Assets/Editor/ next to AutoHeightLandscape.cs.
using System;
using System.Collections.Generic;
using UnityEngine;

[Serializable]
public class PaintRule
{
    public string name = "New rule";
    public bool enabled = true;
    public bool expanded = true;
    public TerrainLayer layer;
    public float strength = 1f;

    // Height in metres. A handle at the end of its slider means "no limit" on that side.
    public float minHeight = 0f, maxHeight = 10000f, heightBlend = 10f;
    // Slope in degrees.
    public float minSlope = 0f, maxSlope = 90f, slopeBlend = 8f;

    public float coverage = 1f;     // 1 = solid, lower = broken into patches
    public float patchSize = 60f;   // metres
    public float edgeNoise = 5f;    // metres of height jitter, for ragged borders

    public static PaintRule Make(string name, float minH, float maxH, float minS, float maxS)
    {
        return new PaintRule { name = name, minHeight = minH, maxHeight = maxH, minSlope = minS, maxSlope = maxS };
    }
}

public class AutoLandscapeProfile : ScriptableObject
{
    public TerrainLayer baseLayer;
    public List<PaintRule> rules = new List<PaintRule>();
    public int seed = 1944;

    // Starting rules, scaled to how tall the terrain is.
    public void ResetRules(float top)
    {
        rules = new List<PaintRule>();

        PaintRule dirt = PaintRule.Make("Dirt patches", 0f, 10000f, 0f, 90f);
        dirt.coverage = 0.35f;
        rules.Add(dirt);

        PaintRule high = PaintRule.Make("High ground", top * 0.5f, 10000f, 0f, 90f);
        high.heightBlend = top * 0.12f;
        rules.Add(high);

        PaintRule shore = PaintRule.Make("Shore sand / mud", 0f, top * 0.11f, 0f, 25f);
        shore.heightBlend = top * 0.02f;
        shore.edgeNoise = 1f;
        rules.Add(shore);

        PaintRule rock = PaintRule.Make("Cliff rock", 0f, 10000f, 32f, 90f);
        rules.Add(rock);

        // Snow sits on high ground but slides off the steepest faces.
        PaintRule snow = PaintRule.Make("Mountain snow", top * 0.72f, 10000f, 0f, 48f);
        snow.heightBlend = top * 0.08f;
        snow.edgeNoise = top * 0.04f;
        rules.Add(snow);
    }
}
