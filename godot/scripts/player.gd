extends CharacterBody3D

var camera := Camera3D.new()
var movement := Vector2.ZERO
var move_finger := -1
var look_finger := -1
var origin := Vector2.ZERO
var active := false
var health := 100
var cooldown := 0.0
signal shot
signal interacted

func _ready():
	var shape := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.3
	capsule.height = 1.7
	shape.shape = capsule
	shape.position.y = 0.85
	add_child(shape)
	camera.position.y = 1.55
	camera.fov = 75
	add_child(camera)

func reset_controls():
	movement = Vector2.ZERO
	move_finger = -1
	look_finger = -1
	velocity = Vector3.ZERO

func _notification(what):
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		reset_controls()
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func look(delta: Vector2):
	rotation.y -= delta.x * 0.003
	camera.rotation.x = clampf(camera.rotation.x - delta.y * 0.003, -1.35, 1.35)

func fire():
	if active and cooldown <= 0:
		shot.emit()

func _input(event):
	if event is InputEventScreenTouch and not event.pressed:
		if event.index == move_finger:
			move_finger = -1
			movement = Vector2.ZERO
		if event.index == look_finger:
			look_finger = -1

func _unhandled_input(event):
	if not active:
		return
	if event is InputEventKey and event.pressed:
		if event.keycode == KEY_ESCAPE:
			Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
			reset_controls()
		if event.keycode == KEY_E:
			interacted.emit()
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		fire()
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		look(event.relative)
	if event is InputEventScreenTouch:
		if not event.pressed:
			if event.index == move_finger:
				move_finger = -1
				movement = Vector2.ZERO
			if event.index == look_finger:
				look_finger = -1
		elif event.position.x < get_viewport().get_visible_rect().size.x * 0.42 and move_finger < 0:
			move_finger = event.index
			origin = event.position
		elif look_finger < 0:
			look_finger = event.index
	if event is InputEventScreenDrag:
		if event.index == move_finger:
			movement = ((event.position - origin) / 65.0).limit_length()
		elif event.index == look_finger:
			look(event.relative)

func _physics_process(dt):
	cooldown -= dt
	if not active:
		return
	var keys := Vector2(float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)), float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W)))
	var axis := (keys + movement).limit_length()
	var direction := global_basis * Vector3(axis.x, 0, axis.y)
	velocity.x = direction.x * 4.3
	velocity.z = direction.z * 4.3
	velocity.y -= 20 * dt
	move_and_slide()
