using System;
using System.IO;
using UnityEngine;
using UnityEditor;

// Put in Assets/Editor. Editor only. The selected root is the caster.
public static class SkillJudgeExport
{
    [Serializable] public class Circle { public float x, y, r; }
    [Serializable] public class Attack
    {
        public string name;
        public int version = 1;
        public bool draft = true;
        public Circle visual, damage;
        public int telegraphMs, minWarningMs, visualStartMs, damageStartMs, tolerance, timeToleranceMs;
        public int visualEndMs = 500, damageEndMs = 500, expectedHits = 1;
        public int[] hitsMs = new int[0];
    }

    static Circle ReadCircle(Transform root, string key)
    {
        var child = root.Find(key);
        var shape = child ? child.GetComponent<CircleCollider2D>() : null;
        if (!shape) throw new InvalidOperationException("Missing CircleCollider2D on " + key);
        var scale = child.lossyScale;
        if (!Mathf.Approximately(Mathf.Abs(scale.x), Mathf.Abs(scale.y)))
            throw new InvalidOperationException("Use uniform XY scale on " + key);
        Vector3 p = child.TransformPoint(shape.offset) - root.position;
        return new Circle { x = p.x, y = p.y, r = shape.radius * Mathf.Abs(scale.x) };
    }

    [MenuItem("Tools/SkillJudge/Export selected attack")]
    public static void Export()
    {
        var root = Selection.activeTransform;
        if (!root) throw new InvalidOperationException("Select the caster root");
        var attack = new Attack { name = root.name, visual = ReadCircle(root, "Visual"), damage = ReadCircle(root, "Damage") };
        string file = EditorUtility.SaveFilePanel("Export SkillJudge draft", "", "attack", "json");
        if (file.Length > 0) File.WriteAllText(file, JsonUtility.ToJson(attack, true));
    }
}
