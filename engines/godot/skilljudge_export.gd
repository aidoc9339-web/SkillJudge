@tool
extends EditorScript

func _circle(root: Node2D, key: String) -> Dictionary:
	var node := root.get_node_or_null(NodePath(key)) as CollisionShape2D
	if node == null or not node.shape is CircleShape2D:
		push_error("Missing CircleShape2D on " + key)
		return {}
	var scale_xy := node.global_scale.abs()
	if not is_equal_approx(scale_xy.x, scale_xy.y):
		push_error("Use uniform scale on " + key)
		return {}
	var p := node.global_position - root.global_position
	return {"x": p.x, "y": -p.y, "r": node.shape.radius * scale_xy.x}

func _run() -> void:
	var root := get_scene() as Node2D
	if root == null:
		push_error("Open a Node2D attack scene")
		return
	var data := {"version":1,"name":"Attack","telegraphMs":0,"minWarningMs":0,"visualStartMs":0,"visualEndMs":500,"damageStartMs":0,"damageEndMs":500,"expectedHits":1,"hitsMs":[],"tolerance":0,"timeToleranceMs":0,"draft":true}
	data.name = str(root.name)
	data.visual = _circle(root, "Visual")
	data.damage = _circle(root, "Damage")
	if data.visual.is_empty() or data.damage.is_empty():
		return
	var path := "user://skilljudge_" + str(Time.get_ticks_usec()) + ".json"
	if FileAccess.file_exists(path):
		push_error("Export already exists")
		return
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		push_error("Cannot write SkillJudge JSON")
		return
	file.store_string(JSON.stringify(data, "  "))
	file.close()
	print(ProjectSettings.globalize_path(path))
