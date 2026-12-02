extends CharacterBody3D
var navigation: AStarGrid2D
var path := PackedVector2Array()
var rethink := 0.0
var alerted := false
var target: CharacterBody3D
var alive := true
var hp := 90
var cooldown := 1.0
var windup := 0.0
var phase := 0.0
var legs: Array[Node3D] = []
var jaw: Node3D
var home := Vector3.ZERO
var patrol := 0.0
signal bitten(amount: int)
signal killed

func visible_target() -> bool:
	var query := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP, target.global_position + Vector3.UP)
	query.exclude = [get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	return hit.get("collider") == target

func damage(amount: int):
	if not alive:
		return
	hp -= amount
	if hp <= 0:
		alive = false
		killed.emit()
		queue_free()

func _physics_process(dt):
	if not alive or not target.active:
		return
	cooldown -= dt
	phase += dt * 9
	var offset := target.global_position - global_position
	offset.y = 0
	var distance := offset.length()
	var sees := distance < 22 and visible_target()
	alerted = alerted or sees
	rethink -= dt
	if alerted and rethink <= 0:
		rethink = 0.6
		var from := Vector2i(roundi(position.x),roundi(position.z))
		var to := Vector2i(roundi(target.position.x),roundi(target.position.z))
		if navigation.is_in_boundsv(from) and navigation.is_in_boundsv(to) and not navigation.is_point_solid(from) and not navigation.is_point_solid(to):
			path = navigation.get_point_path(from,to)
	if windup > 0:
		windup = maxf(0, windup - dt)
		if windup == 0 and distance < 1.65 and visible_target():
			bitten.emit(9)
	elif sees and distance < 1.65 and cooldown <= 0:
		windup = 0.28
		cooldown = 1.55
	var heading := offset.normalized()
	var speed := 3.0 if alerted and distance > 1.35 else 0.0
	while path.size()>0 and Vector2(position.x,position.z).distance_to(path[0])<.6:
		path.remove_at(0)
	if alerted and not sees:
		if path.is_empty():
			speed = 0
		else:
			heading = (Vector3(path[0].x,position.y,path[0].y)-position).normalized()
	if not alerted:
		patrol += dt * 0.4
		var goal := home + Vector3(sin(patrol), 0, cos(patrol)) * 3
		heading = (goal - global_position).normalized()
		speed = 0.8
	if windup > 0:
		speed = 0
	velocity.x = heading.x * speed
	velocity.z = heading.z * speed
	velocity.y -= 20 * dt
	move_and_slide()
	if heading.length() > 0.1:
		rotation.y = lerp_angle(rotation.y, atan2(-heading.x, -heading.z), minf(1, dt * 6))
	for i in legs.size():
		legs[i].rotation.x = sin(phase + (PI if i == 1 or i == 2 else 0.0)) * minf(speed * 0.15, 0.45)
	if jaw:
		jaw.rotation.x = -0.7 * sin(PI * clampf(windup / 0.28, 0, 1))
