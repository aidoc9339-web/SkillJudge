"""Run in Unreal Editor's Python console. Uses the Paper2D X/Z plane."""
import json
import os
import uuid
import unreal


def snapshot(actor):
    origin = actor.get_actor_location()
    data = {"version":1,"name":"Attack","telegraphMs":0,"minWarningMs":0,"visualStartMs":0,"visualEndMs":500,"damageStartMs":0,"damageEndMs":500,"expectedHits":1,"hitsMs":[],"tolerance":0,"timeToleranceMs":0,"draft":True}
    data["name"] = actor.get_actor_label()
    spheres = actor.get_components_by_class(unreal.SphereComponent)
    for key in ("visual", "damage"):
        matches = [
            c for c in spheres
            if key in [str(t).lower() for t in c.get_editor_property("component_tags")]
        ]
        if len(matches) != 1:
            raise ValueError("Tag exactly one sphere component with " + key)
        sphere = matches[0]
        center = sphere.get_world_location()
        if abs(center.y - origin.y) > 0.001:
            raise ValueError("Use the actor's XZ plane")
        data[key] = dict(x=center.x - origin.x, y=center.z - origin.z,
                         r=sphere.get_scaled_sphere_radius())
    return data


def export_selected():
    selection = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    actors = selection.get_selected_level_actors()
    if len(actors) != 1:
        raise ValueError("Select one attack actor")
    return export_actor(actors[0])


def export_actor(actor):
    data = snapshot(actor)
    folder = unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_saved_dir())
    path = os.path.join(folder, "SkillJudge-" + uuid.uuid4().hex + ".json")
    with open(path, "x", encoding="utf-8") as output:
        json.dump(data, output, indent=2)
    unreal.log(path)
    return path


if __name__ == "__main__":
    export_selected()

