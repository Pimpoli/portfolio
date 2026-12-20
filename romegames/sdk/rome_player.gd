extends Node
## Autoload JugadorROME. Mantén rome_figure.gd en la misma carpeta.
signal avatar_listo(datos: Dictionary)
signal premio_procesado(clave: String, estado: String)
const Figura = preload("rome_figure.gd")
var aspecto: Dictionary = {}
var user_id := 0
var username := ""
var _retrato: Dictionary = {}
var game_id := 0
var _sdk
var _avatares := 0
var _trajes := {}
var _prendas := {}
var _reloj := 0.0
var _config := ""
var _callback
var _pendientes := {}
var _concedidos := {}

func _enter_tree() -> void:
	if not OS.has_feature("web"): return
	_sdk = JavaScriptBridge.get_interface("ROMEPlayer")
	if _sdk == null: return
	process_mode = Node.PROCESS_MODE_ALWAYS
	process_priority = 99
	if _sdk.userId != null: user_id = int(_sdk.userId)
	# El apodo es presentación pública. No cambia la identidad de red ni las claves de guardado.
	if user_id > 0 and _sdk.username != null:
		var nombre := str(_sdk.username)
		if nombre.length() >= 3 and nombre.length() <= 24 and ("u" + nombre).is_valid_ascii_identifier():
			username = nombre
	if _sdk.gameId != null: game_id = int(_sdk.gameId)
	_config = str(_sdk.graphicsMode)
	get_tree().node_added.connect(_configurar_api)
	_identificar_mundo.call_deferred()
	if _sdk.listenAwards != null:
		_callback = JavaScriptBridge.create_callback(_respuesta)
		_sdk.listenAwards(_callback)
	var datos = JSON.parse_string(str(_sdk.avatarJSON))
	if datos is Dictionary and datos.has("suit"):
		aspecto = datos
	if not username.is_empty():
		_retrato = aspecto
		if _retrato.is_empty() and _sdk.menuAvatarJSON != null:
			var menu = JSON.parse_string(str(_sdk.menuAvatarJSON))
			if menu is Dictionary and menu.has("suit"): _retrato = menu
	if not aspecto.is_empty() or not _retrato.is_empty():
		var prendas = JSON.parse_string(str(_sdk.wearablesJSON)) if _sdk.wearablesJSON != null else {}
		if prendas is Dictionary: _prendas = prendas
		get_tree().node_added.connect(_nodo)
	if not aspecto.is_empty():
		avatar_listo.emit(aspecto.duplicate(true))
	_esperar_inicio.call_deferred()

func _identificar_mundo() -> void:
	var escena := get_tree().current_scene
	if escena:
		var mundo := escena.get_node_or_null("Workspace")
		if mundo: _configurar_api(mundo)

func _esperar_inicio() -> void:
	for frame in 900:
		await get_tree().process_frame
		if not is_instance_valid(get_tree().current_scene): continue
		if not get_tree().current_scene.is_node_ready(): continue
		if frame < 6: continue
		await RenderingServer.frame_post_draw
		await RenderingServer.frame_post_draw
		_sdk.painted(_avatares)
		return

func conceder(modelo: String) -> bool:
	# La ruta solo identifica el premio local. El servidor elige la pieza y la cuenta.
	var clave := modelo.get_file().get_basename() if modelo.begins_with("res://") else modelo
	if _sdk == null or _callback == null or clave.is_empty(): return false
	if _pendientes.has(clave) or _concedidos.has(clave): return false
	_pendientes[clave] = true
	_sdk.awardItem(clave)
	return true

func _respuesta(args: Array) -> void:
	if args.size() != 2: return
	var clave := str(args[0])
	var estado := str(args[1])
	_pendientes.erase(clave)
	if estado in ["granted", "owned"]: _concedidos[clave] = true
	premio_procesado.emit(clave, estado)

func _nodo(nodo: Node) -> void:
	if not nodo is Node3D: return
	if not _retrato.is_empty() and nodo.get_meta("ROMEMenuAvatar", false) and _visor(nodo) != null:
		_aplicar.call_deferred(nodo, _retrato, true)
	elif not aspecto.is_empty() and nodo.get_meta("ROMEAvatar", false):
		aplicar.call_deferred(nodo)

func _visor(n: Node) -> Node:
	var v := n.get_parent()
	while v:
		if v.get_class()=="ViewportFrame": return v
		v = v.get_parent()
	return null

func aplicar(modelo: Node3D) -> Node3D:
	return _aplicar(modelo, aspecto, false)

func _aplicar(modelo: Node3D, look: Dictionary, retrato: bool) -> Node3D:
	# El modelo físico sigue siendo dueño del movimiento, las colisiones y las cámaras.
	if look.is_empty() or not is_instance_valid(modelo) or not modelo.is_inside_tree(): return null
	var id := modelo.get_instance_id()
	if id in _trajes: return _trajes[id].figura
	var view := _visor(modelo)
	var raiz := modelo.get_node_or_null("HumanoidRootPart") as Node3D
	var escala := float(modelo.get_meta("ROMEAvatarScale",1.45 if raiz else 1.0))
	var base := float(modelo.get_meta("ROMEAvatarY",-3.08 if raiz else 0.0))
	var plano := int(look.get("dim",3)) == 2
	var espacio := Node3D.new()
	espacio.name = "ROMEAspecto"
	var figura := Figura.new()
	espacio.add_child(figura)
	figura.construir(look.duplicate(true))
	for slot in _prendas:
		if slot not in ["cap","back","glasses","jacket"]: continue
		var ancla := figura.ancla(slot) as Node3D
		if ancla: _vestir(ancla,_prendas[slot],plano)
	var padre := view if view != null else modelo
	padre.add_child(espacio,false,Node.INTERNAL_MODE_BACK)
	espacio.top_level = true
	if view:
		modelo.hide()
		if view.has_method("_gl_vf_reasignar"): view.call_deferred("_gl_vf_reasignar")
	elif raiz or modelo.get_meta("ROMEAvatarReplace",false):
		for pieza in modelo.get_children():
			if pieza is Node3D and pieza != espacio: pieza.hide()
	var info := {"figura":figura, "raiz":raiz if raiz else modelo, "plano":plano,
		"view":view, "nodo":espacio, "escala":escala, "base":base, "modelo":modelo,
		"sigue_rig":raiz != null, "retrato":retrato}
	_trajes[id]=info
	modelo.tree_exiting.connect(_salir.bind(id),CONNECT_ONE_SHOT)
	_posicionar(info)
	if retrato: return figura
	_avatares += 1
	if _sdk != null: _sdk.dressed(_avatares)
	return figura

func _salir(id: int) -> void:
	var item: Dictionary = _trajes.get(id,{})
	_trajes.erase(id)
	if not item.is_empty() and is_instance_valid(item.nodo): item.nodo.queue_free()

func _process(delta: float) -> void:
	_reloj += delta
	for id in _trajes:
		var i:Dictionary = _trajes[id]
		if not is_instance_valid(i.raiz) or not is_instance_valid(i.nodo): continue
		if is_instance_valid(i.view) and not i.view.is_visible_in_tree(): continue
		_posicionar(i)

func _posicionar(i: Dictionary) -> void:
	var xf: Transform3D = i.raiz.global_transform
	var orient := xf.basis.orthonormalized()
	if i.sigue_rig: orient = orient.rotated(orient.y,PI)
	var dir := orient
	if i.plano:
		if is_instance_valid(i.view):
			var camera = i.view.get_node_or_null(i.view.get("CurrentCamera"))
			if camera is Node3D: dir = camera.global_basis.orthonormalized()
		else:
			var cam := get_viewport().get_camera_3d()
			if cam: dir = cam.global_basis.orthonormalized()
	var factor := float(i.escala)
	var look := _retrato if i.retrato else aspecto
	var ancho := clampf(float(look.get("width", 100)), 80, 120) * .01
	var alto := clampf(float(look.get("height", 100)), 85, 115) * .01
	var matriz := dir.scaled_local(Vector3(factor*ancho, factor*alto, factor * (0.04 if i.plano else ancho)))
	i.nodo.global_transform = Transform3D(matriz,xf.origin + orient.y*float(i.base))
	i.figura.animar(_reloj)

func _vestir(padre: Node3D, datos: Array, plana: bool) -> void:
	# El portal ya verificó la huella del GLB. Aquí solo se crean triángulos.
	for parte in datos:
		var vertices := PackedVector3Array()
		var colores := PackedColorArray()
		var puntos: Array = parte.v
		var color: Array = parte.c
		if puntos.size()>49152 or puntos.size()!=color.size() or puntos.size()%3!=0: continue
		var luz := Vector3(-0.45,0.72,0.54).normalized()
		var normal: Array = parte.n
		for k in range(0,puntos.size(),3):
			vertices.append(Vector3(puntos[k],puntos[k+1],puntos[k+2]))
			var brillo := 1.0
			if not plana and normal.size()==puntos.size():
				brillo = clampf(.86+.24*Vector3(normal[k],normal[k+1],normal[k+2]).dot(luz),.58,1.06)
			var c := Color(color[k],color[k+1],color[k+2]).linear_to_srgb()
			colores.append(Color(c.r*brillo,c.g*brillo,c.b*brillo))
		var indices := PackedInt32Array(parte.i)
		if indices.size()>49152 or indices.size()%3!=0 or indices.is_empty(): continue
		var buffers := []
		buffers.resize(Mesh.ARRAY_MAX)
		buffers[Mesh.ARRAY_VERTEX]=vertices
		buffers[Mesh.ARRAY_COLOR]=colores
		buffers[Mesh.ARRAY_INDEX]=indices
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,buffers)
		var mat := StandardMaterial3D.new()
		mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.cull_mode=BaseMaterial3D.CULL_DISABLED
		mat.vertex_color_use_as_albedo=true
		mat.vertex_color_is_srgb=true
		var pieza := MeshInstance3D.new()
		pieza.mesh=m
		pieza.material_override=mat
		pieza.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		padre.add_child(pieza)

func _configurar_api(nodo: Node) -> void:
	if nodo.get_class()=="RobloxWorkspace":
		nodo.set_meta("ROMEUserId", user_id)
		nodo.set_meta("ROMEGameId", game_id)
		if not username.is_empty():
			nodo.set_meta("ROMEUsername", username)
			if not _retrato.is_empty():
				nodo.set_meta("ROMEMenuAvatar", true)
				nodo.set_meta("ROMEHeight", clampf(float(_retrato.get("height",100)),85,115)*0.01)
		if _config in ["auto","webgpu","webgl2"]:
			nodo.set_meta("RomeWebApi", _config)
			nodo.set_meta("RomeWebMenu", true)
	elif nodo.get_class()=="StringValue" and nodo.name in [&"RomeWebExitRequest",&"RomeWebApiRequest",&"RomeAwardRequest"]:
		var parent := nodo.get_parent()
		if parent == null or parent.get_class() != "RobloxWorkspace": return
		var valor := str(nodo.get("Value"))
		if nodo.name==&"RomeWebExitRequest": _sdk.willExit()
		elif nodo.name==&"RomeAwardRequest": conceder(valor)
		elif valor in ["auto","webgpu","webgl2"] and valor != _config:
			_config = valor
			parent.set_meta("RomeWebApi", _config)
			_sdk.setGraphicsMode(_config)
		nodo.queue_free()
