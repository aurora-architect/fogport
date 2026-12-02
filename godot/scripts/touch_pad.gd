extends Control
var player
func _ready():
	mouse_filter = Control.MOUSE_FILTER_IGNORE
func _process(_dt):
	queue_redraw()
func _draw():
	if not player or not player.active:
		return
	var center: Vector2 = player.origin if player.move_finger >= 0 else Vector2(130,490)
	draw_circle(center,65,Color(0.65,0.8,0.76,0.12))
	draw_arc(center,65,0,TAU,48,Color(0.75,0.9,0.86,0.45),2,true)
	draw_circle(center+player.movement*48,22,Color(.7,.85,.8,.5))
