extends Node3D
const Player = preload("res://scripts/player.gd")
const Hound = preload("res://scripts/hound.gd")
var player
var navigation := AStarGrid2D.new()
var enemies := Node3D.new()
var relays: Array[Node3D] = []
var completed: Array[Node3D] = []
var time_left := 480.0
var running := false
var status := Label.new()
var message := Label.new()
var menu := PanelContainer.new()
var start_button := Button.new()
var exit_point := Vector3(0, 0, -27)
var flash := 0.0
var marker := Label.new()

func material(color: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.85
	return mat

func block(parent: Node3D, at: Vector3, size: Vector3, color: Color, solid := true) -> Node3D:
	var root: Node3D = StaticBody3D.new() if solid else Node3D.new()
	parent.add_child(root)
	root.position = at
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh.mesh = box
	mesh.material_override = material(color)
	root.add_child(mesh)
	if solid:
		var shape := CollisionShape3D.new()
		var bounds := BoxShape3D.new()
		bounds.size = size
		shape.shape = bounds
		root.add_child(shape)
	return root

func _ready():
	navigation.region = Rect2i(-23,-31,47,63)
	navigation.cell_size = Vector2.ONE
	navigation.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	navigation.update()
	var environment := WorldEnvironment.new()
	var settings := Environment.new()
	settings.background_mode = Environment.BG_COLOR
	settings.background_color = Color("#536568")
	settings.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	settings.ambient_light_color = Color("#9bafac")
	settings.ambient_light_energy = 0.7
	settings.fog_enabled = true
	settings.fog_light_color = Color("#728381")
	settings.fog_density = 0.015
	environment.environment = settings
	add_child(environment)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-35, -30, 0)
	sun.light_energy = 0.8
	add_child(sun)
	block(self, Vector3(0,-0.3,0),Vector3(48,0.6,64),Color("#3b4847"))
	for x in [-24,24]:
		block(self,Vector3(x,1.5,0),Vector3(1,3,64),Color("#2d3739"))
	for z in [-32,32]:
		block(self,Vector3(0,1.5,z),Vector3(48,3,1),Color("#2d3739"))
	for row in range(4):
		for side in [-1,1]:
			var center := Vector3(side * 10, 1.6, 18-row*12)
			block(self,center,Vector3(8,3.2,8),Color("#365957"))
			for x in range(int(center.x)-5,int(center.x)+6):
				for z in range(int(center.z)-5,int(center.z)+6):
					navigation.set_point_solid(Vector2i(x,z))
			for rib in range(12):
				block(self,center+Vector3(-3.9+rib*.7,0,4.03),Vector3(.08,3.1,.08),Color("#4a6862"),false)
	for point in [Vector3(-3,0,12),Vector3(3,0,0),Vector3(-3,0,-14)]:
		var relay := block(self,point+Vector3(0,.9,0),Vector3(.8,1.8,.5),Color("#8b7855"))
		relays.append(relay)
		navigation.set_point_solid(Vector2i(point.x,point.z))
		var lamp := OmniLight3D.new()
		lamp.position.y = 1.3
		lamp.light_color = Color("#ffba5d")
		lamp.light_energy = 2
		lamp.omni_range = 5
		relay.add_child(lamp)
	block(self,exit_point+Vector3(0,.02,0),Vector3(5,.04,4),Color("#557c69"),false)
	player = Player.new()
	add_child(player)
	player.position = Vector3(0,1,27)
	player.shot.connect(shoot)
	player.interacted.connect(interact)
	add_child(enemies)
	build_ui()

func build_ui():
	var layer := CanvasLayer.new()
	add_child(layer)
	status.position = Vector2(24,18)
	status.add_theme_font_size_override("font_size",22)
	layer.add_child(status)
	message.position = Vector2(24,52)
	layer.add_child(message)
	marker.text = "+"
	marker.position = Vector2(570,310)
	layer.add_child(marker)
	var touch_pad := Control.new()
	touch_pad.set_script(preload("res://scripts/touch_pad.gd"))
	touch_pad.player = player
	layer.add_child(touch_pad)
	var controls := Label.new()
	controls.text = "WASD 移动 · 鼠标转向 · 左键开火 · E 中继\n触屏：左侧拖动移动 · 右侧滑动转向"
	controls.position = Vector2(24,570)
	layer.add_child(controls)
	for spec in [["开火",Vector2(1010,480),shoot],["交互",Vector2(880,520),interact]]:
		var button := Button.new()
		button.text = spec[0]
		button.position = spec[1]
		button.size = Vector2(110,70)
		button.pressed.connect(spec[2])
		layer.add_child(button)
	menu.position = Vector2(320,200)
	menu.custom_minimum_size = Vector2(510,220)
	var column := VBoxContainer.new()
	menu.add_child(column)
	var title := Label.new()
	title.text = "时间不多了\n四号泊位"
	title.add_theme_font_size_override("font_size",32)
	column.add_child(title)
	var instructions := Label.new()
	instructions.text = "切断三处中继，前往北端绿色接应区。\n裂口兽张嘴时及时退开。"
	column.add_child(instructions)
	start_button.text = "开始行动"
	start_button.pressed.connect(start)
	column.add_child(start_button)
	layer.add_child(menu)
	status.text = "四号泊位 · 末班船"

func start():
	for child in enemies.get_children():
		child.free()
	completed.clear()
	for relay in relays:
		relay.get_child(0).material_override.albedo_color = Color("#8b7855")
		relay.get_child(2).light_color = Color("#ffba5d")
	player.position = Vector3(0,1,27)
	player.rotation = Vector3.ZERO
	player.camera.rotation = Vector3.ZERO
	player.health = 100
	player.reset_controls()
	player.active = true
	running = true
	time_left = 480
	message.text = "找到中继柜，靠近后交互。"
	menu.hide()
	for point in [Vector3(0,1,7),Vector3(2,1,-10),Vector3(-2,1,-23)]:
		var hound = Hound.new()
		enemies.add_child(hound)
		hound.position = point
		hound.home = point
		hound.target = player
		hound.navigation = navigation
		var collision := CollisionShape3D.new()
		var shape := CapsuleShape3D.new()
		shape.radius = .38
		shape.height = 1.2
		collision.shape = shape
		collision.position.y = .6
		hound.add_child(collision)
		block(hound,Vector3(0,.85,0),Vector3(.48,.48,1.1),Color("#796c55"),false)
		block(hound,Vector3(0,1,-.65),Vector3(.28,.25,.5),Color("#71634d"),false)
		hound.jaw = block(hound,Vector3(0,.87,-.62),Vector3(.24,.08,.48),Color("#423830"),false)
		for x in [-.22,.22]:
			for z in [-.36,.36]:
				var leg := block(hound,Vector3(x,.37,z),Vector3(.13,.72,.15),Color("#5c5547"),false)
				hound.legs.append(leg)
		hound.bitten.connect(take_damage)

func take_damage(amount):
	if not running:
		return
	player.health = maxi(0,player.health-amount)
	message.text = "受伤了，拉开距离。"
	if player.health == 0:
		finish("行动失败")

func shoot():
	if not running or player.cooldown > 0:
		return
	player.cooldown = .22
	var eye: Vector3 = player.camera.global_position
	var query := PhysicsRayQueryParameters3D.create(eye,eye-player.camera.global_basis.z*70)
	query.exclude = [player.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	flash = .08
	if hit and hit.collider.has_method("damage"):
		hit.collider.damage(30)
		marker.text = "×"
	else:
		marker.text = "·"

func interact():
	if not running:
		return
	for relay in relays:
		if relay in completed:
			continue
		if player.global_position.distance_to(relay.global_position) < 2.5:
			var query := PhysicsRayQueryParameters3D.create(player.camera.global_position,relay.global_position)
			query.exclude = [player.get_rid()]
			var hit := get_world_3d().direct_space_state.intersect_ray(query)
			if hit.get("collider") != relay:
				continue
			completed.append(relay)
			relay.get_child(0).material_override.albedo_color = Color("#37684d")
			relay.get_child(2).light_color = Color("#68d69b")
			message.text = "中继已切断。" if completed.size()<3 else "接应灯亮了，前往北端绿色接应区。"
			return

func finish(reason: String):
	running = false
	player.active = false
	player.reset_controls()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	message.text = reason
	start_button.text = "重新行动"
	menu.show()

func _process(dt):
	if not running:
		return
	time_left = maxf(0,time_left-dt)
	flash = maxf(0,flash-dt)
	if flash == 0:
		marker.text = "+"
	status.text = "%02d:%02d   生命 %d   中继 %d/3" % [int(time_left)/60,int(time_left)%60,player.health,completed.size()]
	if time_left == 0:
		finish("末班船已经离港")
	if completed.size()==3 and player.position.distance_to(exit_point)<3:
		finish("撤离成功")
