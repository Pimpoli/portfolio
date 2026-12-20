extends Node
## Puente para juegos web de ROME. Nunca recibe credenciales ni rutas de recursos del jugador.
signal avatar_listo(datos: Dictionary)
var aspecto: Dictionary = {}
var _sdk
var _avatares := 0

func _enter_tree() -> void:
	if not OS.has_feature("web"): return
	_sdk = JavaScriptBridge.get_interface("ROMEPlayer")
	if _sdk == null: return
	var ajuste := str(_sdk.graphicsMode)
	if ajuste in ["auto", "webgpu", "webgl2"]:
		_modo = ajuste
		get_tree().node_added.connect(_configurar_api)
	var datos = JSON.parse_string(str(_sdk.avatarJSON))
	if datos is Dictionary and datos.has("suit"):
		aspecto = datos
		get_tree().node_added.connect(_nodo)
		avatar_listo.emit(aspecto.duplicate(true))
	process_mode = Node.PROCESS_MODE_ALWAYS
	_esperar_inicio.call_deferred()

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

func _nodo(nodo: Node) -> void:
	if nodo.get_class() != "RBXModel": return
	if not nodo.has_node("Head") or not nodo.has_node("UpperTorso"): return
	if nodo.name not in ["PimpoliDev", "MenuAvatar", "Avatar"] and not nodo.get_meta("ROMEAvatar", false): return
	aplicar(nodo)

func aplicar(modelo: Node) -> void:
	if aspecto.is_empty(): return
	var traje := Color.from_string(str(aspecto.suit), Color.MEDIUM_PURPLE)
	var acento := Color.from_string(str(aspecto.accent), Color.AQUAMARINE)
	var piel := Color.from_string(str(aspecto.skin), Color.BISQUE)
	var piernas := Color.from_string(str(aspecto.legs), Color.MIDNIGHT_BLUE)
	for pieza in modelo.get_children():
		var tipo := pieza.get_class()
		var nombre := String(pieza.name)
		if tipo == "BodyColors":
			pieza.set("HeadColor3", piel)
			pieza.set("TorsoColor3", traje)
			pieza.set("RightArmColor3", acento)
			pieza.set("LeftArmColor3", acento)
			pieza.set("RightLegColor3", piernas)
			pieza.set("LeftLegColor3", piernas)
		elif tipo == "Shirt":
			pieza.set("ShirtTemplate", "")
		elif tipo == "Pants":
			pieza.set("PantsTemplate", "")
		elif tipo == "Accessory":
			var mango := pieza.get_node_or_null("Handle")
			if mango != null:
				var estilo := int(aspecto.get("hat", 0))
				var mostrar := (nombre.contains("Corona") and estilo == 1) or (nombre.contains("Hair") and estilo == 2) or (nombre.contains("Staff") and estilo == 3)
				mango.set("Transparency", 0.0 if mostrar else 1.0)
				if mostrar:
					mango.set("Color", acento)
		elif tipo == "RBXMeshPart":
			var color := traje
			if nombre == "Head" or nombre.ends_with("Hand"): color = piel
			elif nombre.contains("Leg") or nombre == "LowerTorso": color = piernas
			elif nombre.contains("Foot") or nombre.contains("LowerArm"): color = acento
			if nombre != "Head": pieza.set("TextureId", "")
			pieza.set("BrickColor", color)
			pieza.set("Color", color)
	_avatares += 1
	if _sdk != null: _sdk.dressed(_avatares)

# La opción pertenece al navegador y solo se muestra cuando hay dos motores.
var _modo := ""

func _configurar_api(nodo: Node) -> void:
	if nodo.get_class() == "RobloxWorkspace":
		nodo.set_meta("RomeWebApi", _modo)
		nodo.set_meta("RomeWebMenu", true)
	elif nodo.name == &"RomeWebExitRequest" and nodo.get_class() == "StringValue":
		var world := nodo.get_parent()
		if world != null and world.get_class() == "RobloxWorkspace":
			_sdk.willExit()
			nodo.queue_free()
	elif nodo.name == &"RomeWebApiRequest" and nodo.get_class() == "StringValue":
		var parent := nodo.get_parent()
		if parent == null or parent.get_class() != "RobloxWorkspace":
			return
		var valor := str(nodo.get("Value"))
		if valor in ["auto", "webgpu", "webgl2"] and valor != _modo:
			_modo = valor
			parent.set_meta("RomeWebApi", _modo)
			_sdk.setGraphicsMode(_modo)
		nodo.queue_free()
