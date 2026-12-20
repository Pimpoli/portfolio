extends Node3D
## Figura de ROME. +Y arriba, +Z hacia la cara, planta de los pies en Y=0.
## El reloj pertenece al juego. Llama a construir(aspecto) y después a animar(segundos).
## Las piezas rígidas se funden por articulación. No se crean recursos durante un ciclo.

const TINTA := Color("#201c37")
const NIEVE := Color("#f6f6ff")
const CICLOS := [3.2, 1.0, 3.0, 2.0]
const CAMISETAS := {5: Color("#17274b"), 6: Color("#d53043"), 7: Color("#aa8af3"), 8: Color("#faeace")}
const RIBETES := {5: Color("#42e4da"), 6: Color("#fff8f3"), 7: Color("#8365d4"), 8: Color("#faeace")}
const PANTALONES := {1: Color("#325883"), 2: Color("#596156")}

# Un lote de triángulos por segmento, con el color ya iluminado en reposo.
# La vista plana conserva las superficies y sus oclusiones sin la iluminación.
class Pieza extends MeshInstance3D:
	var plana: bool
	var xyz := PackedVector3Array()
	var normales := PackedVector3Array()
	var colores := PackedColorArray()
	var indices := PackedInt32Array()

	func sellar() -> void:
		if xyz.is_empty(): return
		var datos := []
		datos.resize(Mesh.ARRAY_MAX)
		datos[Mesh.ARRAY_VERTEX] = xyz
		datos[Mesh.ARRAY_NORMAL] = normales
		datos[Mesh.ARRAY_COLOR] = colores
		datos[Mesh.ARRAY_INDEX] = indices
		var lote := ArrayMesh.new()
		lote.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, datos)
		mesh = lote
		xyz = PackedVector3Array()
		normales = PackedVector3Array()
		colores = PackedColorArray()
		indices = PackedInt32Array()

	func punto(p: Vector3, n: Vector3, color: Color, metal := false) -> void:
		xyz.append(p)
		normales.append(n)
		if plana:
			colores.append(color)
			return
		# Luz principal cálida, relleno frío y contraluz de la sala de prueba.
		var sol := maxf(0.0, n.dot(Vector3(-.40, .70, .60)))
		var relleno := maxf(0.0, n.dot(Vector3(.74, .37, .56)))
		var borde := maxf(0.0, n.dot(Vector3(.42, .71, -.56)))
		var brillo := pow(maxf(0.0, n.dot(Vector3(-.224, .39, .893))), 18.0 if metal else 9.0)
		var base := .69 + .12 * n.y + .32 * sol + .13 * relleno + .36 * borde
		var reflejo := (.29 if metal else .073) * brillo
		colores.append(Color(color.r * base + reflejo, color.g * (base + .023) + reflejo,
			color.b * (base + .046 + .062 * borde) + reflejo))

	func cara(i: int, j: int, k: int) -> void:
		var normal := (xyz[j] - xyz[i]).cross(xyz[k] - xyz[i])
		if normal.length_squared() < 1.0e-17: return
		indices.append(i)
		if normal.dot(normales[i]) < 0:
			indices.append(j)
			indices.append(k)
		else:
			indices.append(k)
			indices.append(j)

	# El SDK entrega las mallas de Studio centradas y orientadas a +Z.
	# El centro y la articulación están en las unidades del rig original.
	func importar(malla: Dictionary, pivote: Vector3, color: Color) -> void:
		var origen: Array = malla.center
		var centro := Vector3(origen[0], origen[1], origen[2]) - pivote
		var v: Array = malla.v
		var n: Array = malla.n
		var caras: Array = malla.i
		var inicio := xyz.size()
		for j in range(0, v.size(), 3):
			var normal := Vector3(n[j], n[j + 1], n[j + 2]).normalized()
			punto(centro + Vector3(v[j], v[j + 1], v[j + 2]), normal, color)
		# Los triángulos de Godot se recorren en sentido horario.
		for j in range(0, caras.size(), 3):
			indices.append(inicio + int(caras[j]))
			indices.append(inicio + int(caras[j + 2]))
			indices.append(inicio + int(caras[j + 1]))

	func cuadricula(inicio: int, nx: int, ny: int) -> void:
		for j in ny:
			var fila := inicio + j * (nx + 1)
			for i in nx:
				var a := fila + i
				var b := a + nx + 1
				cara(a, a + 1, b)
				cara(a + 1, b + 1, b)

	func triangulo(a: Vector3, b: Vector3, c: Vector3, n: Vector3, color: Color) -> void:
		var i := xyz.size()
		punto(a, n, color, true)
		punto(b, n, color, true)
		punto(c, n, color, true)
		cara(i, i + 1, i + 2)

	# Estampados: una sola lámina sobre el tejido, sin caras laterales ni relieve.
	func imprimir(color: Color, xy: Array, z: float, rot := Basis.IDENTITY) -> void:
		var perfil := PackedVector2Array()
		var inicio := xyz.size()
		for i in range(0, xy.size(), 2):
			perfil.append(Vector2(xy[i], xy[i + 1]))
			punto(rot * Vector3(xy[i], xy[i + 1], z), rot.z, color)
		var caras := Geometry2D.triangulate_polygon(perfil)
		for i in range(0, caras.size(), 3):
			cara(inicio + caras[i], inicio + caras[i + 1], inicio + caras[i + 2])

	func franja(color: Color, x: float, y: float, z: float, ancho: float, alto: float,
			rot := Basis.IDENTITY) -> void:
		var a := ancho * .5
		var b := alto * .5
		imprimir(color, [x-a, y-b, x+a, y-b, x+a, y+b, x-a, y+b], z, rot)

	func entallar(inicio: int, talla: Vector3) -> void:
		for i in range(inicio, xyz.size()):
			xyz[i] *= talla
			normales[i] = (normales[i] / talla).normalized()

	# Seis caras con bisel continuo. Las dos filas centrales delimitan la zona lisa.
	func caja(color: Color, x: float, y: float, z: float, w: float, h: float, d: float,
			r := .065, rot := Basis.IDENTITY, metal := false) -> void:
		var mitad := Vector3(w, h, d) * .5
		r = minf(r, mitad[mitad.min_axis_index()])
		var interior := mitad - Vector3.ONE * r
		var centro := Vector3(x, y, z)
		const T := [-1.0, -.5, 0.0, 0.0, .5, 1.0]
		for eje in 3:
			var u := (eje + 1) % 3
			var v := (eje + 2) % 3
			for lado in [-1, 1]:
				var inicio := xyz.size()
				var n := Vector3.ZERO
				var p := Vector3.ZERO
				n[eje] = lado
				p[eje] = interior[eje] * lado
				for j in 6:
					n[v] = T[j]
					p[v] = interior[v] if j >= 3 else -interior[v]
					for i in 6:
						n[u] = T[i]
						p[u] = interior[u] if i >= 3 else -interior[u]
						var normal := rot * n.normalized()
						punto(centro + rot * p + r * normal, normal, color, metal)
				cuadricula(inicio, 5, 5)

	func esfera(color: Color, x: float, y: float, z: float, w: float, h := 0.0, d := 0.0) -> void:
		var centro := Vector3(x, y, z)
		var radios := Vector3(w, h if h > 0 else w, d if d > 0 else w)
		var inicio := xyz.size()
		for j in 11:
			var b := PI * j / 10
			for i in 17:
				var a := TAU * i / 16
				var n := Vector3(cos(a) * sin(b), cos(b), sin(a) * sin(b))
				punto(centro + radios * n, (n / radios).normalized(), color)
		cuadricula(inicio, 16, 10)

	func aro(color: Color, x: float, y: float, z: float, radio: float, ancho: float,
			rot := Basis.IDENTITY, alto := 1.0) -> void:
		var centro := Vector3(x, y, z)
		var inicio := xyz.size()
		var factor := Vector3(1, alto, 1)
		for j in 33:
			var a := TAU * j / 32
			var dir := Vector3(cos(a), sin(a), 0)
			for i in 9:
				var b := TAU * i / 8
				var n := dir * cos(b) + Vector3.BACK * sin(b)
				punto(centro + rot * ((dir * radio + n * ancho) * factor), rot * (n / factor).normalized(), color, true)
		cuadricula(inicio, 8, 32)

	func cilindro(color: Color, x: float, y: float, z: float, radio: float, h: float,
			inferior := 0.0, rot := Basis.IDENTITY) -> void:
		var centro := Vector3(x, y, z)
		if inferior <= 0: inferior = radio
		var inicio := xyz.size()
		for i in 25:
			var a := TAU * i / 24
			var dir := Vector3(cos(a), 0, sin(a))
			var n := rot * Vector3(dir.x, (inferior - radio) / h, dir.z).normalized()
			punto(centro + rot * (dir * radio + Vector3.UP * h * .5), n, color, true)
			punto(centro + rot * (dir * inferior - Vector3.UP * h * .5), n, color, true)
		cuadricula(inicio, 1, 24)
		for i in 24:
			var j := inicio + i * 2
			triangulo(centro + rot.y * h * .5, xyz[j], xyz[j + 2], rot.y, color)
			triangulo(centro - rot.y * h * .5, xyz[j + 1], xyz[j + 3], -rot.y, color)

	func gema(color: Color, x: float, y: float, z: float, r: float, h: float, rot := Basis.IDENTITY) -> void:
		var centro := Vector3(x, y, z)
		for i in 4:
			var a := rot * Vector3(cos(i * PI / 2) * r, 0, sin(i * PI / 2) * r)
			var b := rot * Vector3(cos((i + 1) * PI / 2) * r, 0, sin((i + 1) * PI / 2) * r)
			for lado in [-1, 1]:
				var c := rot.y * h * float(lado)
				var n := (b - a).cross(c - a).normalized()
				if n.dot(a) < 0: n = -n
				triangulo(centro + a, centro + b, centro + c, n, color)

	func recorte(color: Color, xy: Array, x: float, y: float, z: float, d := .03, rot := Basis.IDENTITY) -> void:
		var centro := Vector3(x, y, z)
		var perfil := PackedVector2Array()
		var borde := PackedVector3Array()
		for i in range(0, xy.size(), 2):
			perfil.append(Vector2(xy[i], xy[i + 1]))
			borde.append(centro + rot * Vector3(xy[i], xy[i + 1], 0))
		var caras := Geometry2D.triangulate_polygon(perfil)
		var fondo := rot.z * d
		for i in range(0, caras.size(), 3):
			var a := borde[caras[i]]
			var b := borde[caras[i + 1]]
			var c := borde[caras[i + 2]]
			triangulo(a, b, c, -rot.z, color)
			triangulo(a + fondo, b + fondo, c + fondo, rot.z, color)
		var signo := -1.0 if Geometry2D.is_polygon_clockwise(perfil) else 1.0
		for i in borde.size():
			var a := borde[i]
			var b := borde[(i + 1) % borde.size()]
			var n := (b - a).cross(rot.z).normalized() * signo
			triangulo(a, b, a + fondo, n, color)
			triangulo(a + fondo, b + fondo, b, n, color)

	func trazo(color: Color, x: float, y: float, z: float, xy: Array, r: float) -> void:
		var centro := Vector3(x, y, z)
		var ruta := PackedVector3Array()
		for j in range(0, xy.size() - 2, 2):
			var b := Vector3(xy[j], xy[j + 1], 0)
			var c := Vector3(xy[j + 2], xy[j + 3], 0)
			var a := Vector3(xy[j - 2], xy[j - 1], 0) if j > 0 else 2 * b - c
			var d := Vector3(xy[j + 4], xy[j + 5], 0) if j + 5 < xy.size() else 2 * c - b
			for k in 5:
				ruta.append(b.cubic_interpolate(c, a, d, k * .2))
		ruta.append(Vector3(xy[-2], xy[-1], 0))
		var inicio := xyz.size()
		for i in ruta.size():
			var dir := (ruta[mini(i + 1, ruta.size() - 1)] - ruta[maxi(0, i - 1)]).normalized()
			var transversal := dir.cross(Vector3.BACK)
			for k in 9:
				var n := transversal * cos(TAU * k / 8) + Vector3.BACK * sin(TAU * k / 8)
				punto(centro + ruta[i] + n * r, n, color)
		cuadricula(inicio, 8, ruta.size() - 1)


var _rig := 15
var _mov := 0
var _plano := false
var _studio := false
var _escala := 1.0
var _base := 1.29
var _material: StandardMaterial3D
var _torso: Pieza
var _cintura: Pieza
var _cabeza: Pieza
var _brazos: Array[Pieza] = []
var _antebrazos: Array[Pieza] = []
var _manos: Array[Pieza] = []
var _muslos: Array[Pieza] = []
var _piernas: Array[Pieza] = []
var _pies: Array[Pieza] = []
var _halo: Pieza
var _espalda: Pieza
var _anclas := {}
var _piezas: Array[Pieza] = []
var _traje: Color
var _acento: Color
var _pantalon: Color
var _piel: Color
var _ribete: Color

func _pieza(padre: Node3D, nombre: String, x := 0.0, y := 0.0, z := 0.0) -> Pieza:
	var p := Pieza.new()
	p.name = nombre
	p.position = Vector3(x, y, z)
	p.rotation_order = EULER_ORDER_XYZ
	p.material_override = _material
	p.plana = _plano
	padre.add_child(p)
	_piezas.append(p)
	return p

func _anclar(padre: Pieza, slot: String, lugar: Vector3, talla := Vector3.ONE) -> void:
	var nodo := Node3D.new()
	nodo.name = "Ancla_" + slot
	nodo.position = lugar * talla
	nodo.scale = talla
	padre.add_child(nodo)
	_anclas[slot] = nodo

func ancla(slot: String) -> Node3D:
	return _anclas.get(slot)

func construir(aspecto: Dictionary) -> void:
	for segmento in _piezas:
		if is_instance_valid(segmento) and segmento.get_parent() == self:
			segmento.free()
	_piezas.clear()
	_anclas.clear()
	_brazos.clear()
	_antebrazos.clear()
	_manos.clear()
	_muslos.clear()
	_piernas.clear()
	_pies.clear()
	_halo = null
	_espalda = null
	_rig = 6 if int(aspecto.get("rig", 15)) == 6 else 15
	_mov = clampi(int(aspecto.get("motion", 0)), 0, 3)
	_plano = int(aspecto.get("dim", 3)) == 2
	_material = StandardMaterial3D.new()
	_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_material.vertex_color_use_as_albedo = true
	_material.vertex_color_is_srgb = true
	_traje = Color.from_string(str(aspecto.get("suit", "")), Color("#8158ff"))
	_acento = Color.from_string(str(aspecto.get("accent", "")), Color("#36d5cf"))
	_pantalon = Color.from_string(str(aspecto.get("legs", "")), Color("#26243d"))
	_piel = Color.from_string(str(aspecto.get("skin", "")), Color("#efb783"))
	var ropa := int(aspecto.get("jacket", 0))
	var pantalon := int(aspecto.get("pants", 0))
	_traje = CAMISETAS.get(ropa, _traje)
	_ribete = RIBETES.get(ropa, _acento)
	_pantalon = PANTALONES.get(pantalon, _pantalon)
	var gorra := int(aspecto.get("cap", 0))
	var clasico := int(aspecto.get("hat", 1))
	if gorra != 0 or aspecto.get("custom", {}).has("cap"): clasico = 0
	var emblema := int(aspecto.get("mark", 0))
	var cara := int(aspecto.get("face", 0))
	var gafas := int(aspecto.get("glasses", 0))
	var mallas = aspecto.get("studio")
	_studio = int(aspecto.get("style", 0)) == 0 and mallas is Dictionary and _rig_completo(mallas)
	var talla := Vector3.ONE
	if _studio:
		_escala = .75 if _rig == 6 else .70
		_base = 2.0 if _rig == 6 else 2.1925
		_modelo_studio(mallas, ropa, cara)
		talla = Vector3(2.0 / 1.19, (2.0 if _rig == 6 else 2.098) / 1.18, 1.0 / .72)
	else:
		_escala = 1.0
		_base = 1.29
		_tronco()
		_extremidades(-1, ropa)
		_extremidades(1, ropa)
		_rostro(cara)
	if pantalon in PANTALONES: _vestir_piernas(pantalon)
	var extras: Dictionary = aspecto.get("costume", {})
	_adornos(_cabeza, extras.get("head", []))
	if gafas != 4: _gafas(cara, gafas)
	_tocado(clasico, gorra)
	var inicio := _torso.xyz.size()
	_vestir(emblema, ropa)
	_mochila(int(aspecto.get("back", 0)))
	_adornos(_torso, extras.get("back", []))
	if _studio:
		# Adaptar la ropa de ROME al pecho de Studio sin deformar los huesos.
		_torso.entallar(inicio, talla)
		if _espalda:
			_espalda.position *= talla
			_espalda.scale = talla
	_anclar(_cabeza, "cap", Vector3(0, 1.23, 0))
	_anclar(_cabeza, "glasses", Vector3(0, .60, .67))
	_anclar(_torso, "back", Vector3(0, .63, -.36), talla)
	_anclar(_torso, "jacket", Vector3(0, .60, 0), talla)
	for segmento in _piezas: segmento.sellar()
	animar(0.0)

# El portal envía únicamente las prendas seleccionadas, en el espacio de la articulación.
func _adornos(segmento: Pieza, lotes: Array) -> void:
	var presupuesto := 49152
	for lote in lotes:
		if not lote is Dictionary or not lote.has_all(["center", "v", "n", "i", "color"]): return
		if lote.center.size() != 3 or lote.v.size() != lote.n.size() or lote.v.size() % 3 or lote.i.size() % 3: return
		presupuesto -= lote.v.size()
		if presupuesto < 0 or lote.i.size() > lote.v.size() * 3: return
		for indice in lote.i:
			if indice < 0 or indice * 3 >= lote.v.size(): return
		segmento.importar(lote, Vector3.ZERO, Color.from_string(str(lote.color), NIEVE))

# Un juego con el SDK antiguo aún puede dibujar el estilo ROME sin el paquete
# del modelo clásico. Nunca se combinan las piezas de dos rigs diferentes.
func _rig_completo(mallas: Dictionary) -> bool:
	var nombres := ["Head", "Torso"] if _rig == 6 else ["Head", "UpperTorso", "LowerTorso"]
	var partes := [" Arm", " Leg"] if _rig == 6 else ["UpperArm", "LowerArm", "Hand", "UpperLeg", "LowerLeg", "Foot"]
	for lado in ["Left", "Right"]:
		for parte in partes: nombres.append(lado + parte)
	for nombre in nombres:
		var datos = mallas.get(nombre)
		if not datos is Dictionary: return false
		for clave in ["center", "v", "n", "i"]:
			if not datos.get(clave) is Array: return false
		if datos.center.size() != 3 or datos.v.size() != datos.n.size(): return false
		if datos.v.is_empty() or datos.v.size() % 3 or datos.i.is_empty() or datos.i.size() % 3: return false
	return true

func _modelo_studio(mallas: Dictionary, ropa: int, cara: int) -> void:
	var origen := Vector3.UP * _base
	var bloque := _rig == 6
	_torso = _pieza(self, "Torso" if bloque else "UpperTorso")
	_torso.scale = Vector3.ONE * _escala
	_torso.importar(mallas[_torso.name], origen, _traje)
	if bloque:
		_cintura = _torso
	else:
		_cintura = _pieza(self, "LowerTorso")
		_cintura.scale = _torso.scale
		_cintura.importar(mallas.LowerTorso, origen, _pantalon)
	var cuello := Vector3.UP * (float(mallas.Head.center[1]) - .632)
	_cabeza = _pieza(_torso, "Head", 0, cuello.y - _base)
	_cabeza.importar(mallas.Head, cuello, _piel)
	_cara_studio(cara)
	for lado in [-1, 1]:
		# Las mallas miran a +Z. La izquierda del personaje queda a la derecha en pantalla.
		var nombre := "Left" if lado == 1 else "Right"
		var x := float(lado) * (1.5 if bloque else 1.4721)
		var hombro := Vector3(x, 1.5 if bloque else 1.8465, 0)
		var cadera := Vector3(.5 * float(lado), _base, 0)
		var brazo := _pieza(_torso, nombre + (" Arm" if bloque else "UpperArm"), x, hombro.y)
		var muslo := _pieza(self, nombre + (" Leg" if bloque else "UpperLeg"), cadera.x * _escala)
		muslo.scale = _torso.scale
		_brazos.append(brazo)
		_muslos.append(muslo)
		var manga := _acento if ropa == 1 else _traje
		brazo.importar(mallas[brazo.name], origen + hombro, _piel if bloque else manga)
		muslo.importar(mallas[muslo.name], cadera, _pantalon)
		if bloque:
			if ropa == 7:
				brazo.caja(manga, 0, -.27, 0, 1.04, 1.57, 1.02, .085)
				brazo.caja(_ribete, 0, -1.11, 0, 1.05, .19, 1.025, .045)
			else:
				brazo.caja(manga, 0, .09, 0, 1.012, .84, .992, .04)
				if ropa in [5, 6]: brazo.caja(_ribete, 0, -.29, 0, 1.03, .115, 1.012, .025)
			continue
		# Offset de cada Motor6D de rig.json desde su articulación superior.
		var codo := _pieza(brazo, nombre + "LowerArm", 0, -.7738)
		var mano := _pieza(codo, nombre + "Hand", 0, -.807)
		var rodilla := _pieza(muslo, nombre + "LowerLeg", 0, -.9207)
		var pie := _pieza(rodilla, nombre + "Foot", 0, -1.0098)
		var eje_codo := origen + hombro + codo.position
		var eje_rodilla := cadera + rodilla.position
		codo.importar(mallas[codo.name], eje_codo, _piel if ropa in [5, 6, 8] else _traje)
		if ropa in [5, 6]:
			brazo.caja(_ribete, 0, -.62, 0, 1.012, .11, .99, .034)
		elif ropa == 7:
			brazo.caja(manga, 0, -.405, 0, 1.035, 1.21, 1.015, .1)
			codo.caja(manga, 0, -.253, 0, 1.005, .86, 1.033, .1)
			codo.caja(_ribete, 0, -.716, 0, 1.022, .19, 1.041, .044)
		mano.importar(mallas[mano.name], eje_codo + mano.position, _piel)
		rodilla.importar(mallas[rodilla.name], eje_rodilla, _pantalon)
		pie.importar(mallas[pie.name], eje_rodilla + pie.position, _acento)
		_antebrazos.append(codo)
		_manos.append(mano)
		_piernas.append(rodilla)
		_pies.append(pie)

# Coordenadas locales compartidas con faceArt. Todos los trazos siguen a Head.
func _ovalo(color: Color, x: float, y: float, rx: float, ry: float, capa := 0) -> void:
	_cabeza.esfera(color, x, y, .65 + capa * 1.55, rx, ry, 1.35)

func _linea_facial(color: Color, contorno: Array, radio: float, capa := 0) -> void:
	_cabeza.trazo(color, 0, 0, .35 + capa * 1.55, contorno, radio)

func _silueta(color: Color, contorno: Array, capa := 0) -> void:
	_cabeza.recorte(color, contorno, 0, 0, -.5 + capa * 1.55, 2.3)

func _destello(color: Color, x: float, y: float, r: float, capa: int) -> void:
	var contorno := []
	for j in 10:
		var radio := r if j % 2 == 0 else r * .51
		contorno.append(x + radio * sin(j * PI / 5))
		contorno.append(y + radio * cos(j * PI / 5))
	_silueta(color, contorno, capa)

func _expresion(cara: int) -> void:
	var p := _cabeza
	var inicio := p.xyz.size()
	match cara:
		4: # Estrellitas
			for lado in [-1, 1]:
				_destello(Color("#211930"), lado * 23, 4, 14, 0)
				_destello(Color("#ffcd3d"), lado * 23, 4, 10, 1)
				_ovalo(Color("#fffafb"), lado * 23 - 2, 7, 2.1, 2.1, 2)
			_silueta(Color("#211930"), [-17, -14, 0, -16, 17, -14, 13, -25, 6, -31, -6, -31, -13, -25])
			_ovalo(Color("#f57b9c"), 0, -26, 8, 3.4, 1)
		5: # Carcajada
			for lado in [-1, 1]:
				_linea_facial(Color("#211930"), [lado * 31, 12, lado * 16, 4, lado * 31, -2], 2.8)
				_silueta(Color("#52caff"), [lado * 34, -5, lado * 29, -12, lado * 30, -16, lado * 35, -18, lado * 39, -14, lado * 38, -11])
				_ovalo(Color("#fffafb"), lado * 35, -13, 1.6, 2.3, 1)
			_silueta(Color("#211930"), [-21, -10, 0, -12, 21, -10, 17, -22, 9, -30, 0, -32, -9, -30, -17, -22])
			_silueta(Color("#fffafb"), [-17, -13, 0, -15, 17, -13, 14, -18, 0, -19, -14, -18], 1)
			_ovalo(Color("#f57b9c"), 0, -26, 10, 4, 1)
		6: # Asombro
			for lado in [-1, 1]:
				_linea_facial(Color("#211930"), [lado * 12, 19, lado * 22, 23, lado * 29, 22], 1.9)
				_ovalo(Color("#211930"), lado * 22, 3, 12.5, 13.5)
				_ovalo(Color("#fffafb"), lado * 22, 3, 10, 11, 1)
				_ovalo(Color("#211930"), lado * 20, 3, 5.5, 7.5, 2)
				_ovalo(Color("#fffafb"), lado * 20 - 1.8, 6, 1.7, 2, 3)
			_ovalo(Color("#211930"), 0, -22, 7.5, 10.5)
			_ovalo(Color("#f57b9c"), 0, -27, 3.5, 2.4, 1)
		7: # Sonrojo
			for lado in [-1, 1]:
				_linea_facial(Color("#211930"), [lado * 13, 1, lado * 21, 7, lado * 29, 1], 2.5)
				_ovalo(Color("#ff8490"), lado * 29, -10, 10.5, 5.7)
				_linea_facial(Color("#a8244b"), [lado * 29 - 5, -12, lado * 29 - 2, -8], 1.1, 1)
				_linea_facial(Color("#a8244b"), [lado * 29 + 1, -12, lado * 29 + 4, -8], 1.1, 1)
			_linea_facial(Color("#211930"), [-13, -17, -8, -21, 0, -18, 8, -21, 13, -17], 2.2)
		8: # Decisión
			for lado in [-1, 1]:
				_linea_facial(Color("#211930"), [lado * 10, 6, lado * 21, 12, lado * 33, 17], 3.1)
				_ovalo(Color("#211930"), lado * 22, 2, 5.5, 9)
				_ovalo(Color("#fffafb"), lado * 22 - 1.5, 5, 1.6, 1.8, 1)
				_linea_facial(Color("#a8244b"), [lado * 22, -15, lado * 30, -10], 1.7)
			_linea_facial(Color("#211930"), [-13, -21, -3, -22, 10, -19, 16, -15], 2.5)
		9: # Somnolencia
			for lado in [-1, 1]:
				_linea_facial(Color("#211930"), [lado * 12, 3, lado * 21, -1, lado * 30, 1, lado * 34, 4], 2.4)
				_linea_facial(Color("#211930"), [lado * 13, 14, lado * 18, 16, lado * 25, 15], 1.55)
			_ovalo(Color("#211930"), 0, -21, 6.4, 7.5)
			_linea_facial(Color("#7056df"), [25, 28, 37, 28, 26, 17, 38, 17], 1.8)
		10: # Corazones
			for lado in [-1, 1]:
				_silueta(Color("#a8244b"), [lado * 23, 12, lado * 29, 17, lado * 35, 15, lado * 38, 10, lado * 37, 3, lado * 23, -11, lado * 9, 3, lado * 8, 10, lado * 11, 15, lado * 17, 17])
				_silueta(Color("#ff3f67"), [lado * 23, 8, lado * 29, 14, lado * 34, 12, lado * 35, 7, lado * 33, 3, lado * 23, -7, lado * 13, 3, lado * 11, 8, lado * 14, 13, lado * 17, 14], 1)
				_ovalo(Color("#fffafb"), lado * 23 - 6, 10, 2.6, 2.1, 2)
			_linea_facial(Color("#211930"), [-14, -15, -9, -21, 0, -24, 9, -21, 14, -15], 2.5)
		11: # Reno de Navidad
			for lado in [-1, 1]:
				_ovalo(Color("#211930"), lado * 22, 5, 5.5, 9.7)
				_ovalo(Color("#fffafb"), lado * 22 - 1.5, 9, 2.2, 2.5, 1)
				_ovalo(Color("#fffafb"), lado * 24, -11, 1.9, 1.9)
				_ovalo(Color("#fffafb"), lado * 31, -8, 2.2, 2.2)
				_ovalo(Color("#fffafb"), lado * 34, -14, 1.6, 1.6)
			_ovalo(Color("#a8244b"), 0, -7, 11, 9)
			_ovalo(Color("#fc3441"), 0, -6, 10, 7.5, 1)
			_ovalo(Color("#fffafb"), -3.5, -3, 3, 2.1, 2)
			_linea_facial(Color("#211930"), [-17, -18, -10, -23, 0, -25, 10, -23, 17, -18], 2.2)
	var unidad := .008 if _studio else .01
	var altura := .666 if _studio else .625
	for i in range(inicio, p.xyz.size()):
		var v := p.xyz[i] * unidad
		var fondo := sqrt(.36 - v.x * v.x) if _studio else .60
		p.xyz[i] = v + Vector3(0, altura, fondo + .004)
		if _studio:
			var n := p.normales[i]
			p.normales[i] = Vector3(n.x + n.z * v.x / fondo, n.y, n.z).normalized()

func _cara_studio(cara: int) -> void:
	if cara >= 4 and cara <= 11:
		_expresion(cara)
		return
	var p := _cabeza
	var inicio := p.xyz.size()
	var tinta := Color("#171621")
	for lado in [-1, 1]:
		if cara == 2 or (cara == 1 and lado == 1):
			p.trazo(tinta, lado * .165, .69, 0, [-.0725, 0, 0, .053, .0725, 0], .017)
		else:
			p.esfera(tinta, lado * .165, .704, 0, .042, .086, .018)
	if cara == 2:
		p.recorte(tinta, [-.16, .548, .16, .548, .125, .458, .065, .413, 0, .401, -.065, .413, -.125, .458], 0, 0, 0, .018)
	else:
		p.trazo(tinta, 0, 0, 0, [-.225, .59, -.15, .543, 0, .525, .15, .543, .225, .59], .017)
	# Proyecta los gestos sobre el cilindro de la cabeza, conservando la expresión.
	for i in range(inicio, p.xyz.size()):
		var punto := p.xyz[i]
		var radio := sqrt(.36 - punto.x * punto.x)
		punto.z += radio + .004
		p.xyz[i] = punto
		var n := p.normales[i]
		p.normales[i] = Vector3(n.x + n.z * punto.x / radio, n.y, n.z).normalized()

func _simbolo(nodo: Pieza, color: Color, emblema: int, x: float, y: float, z: float, factor := 1.0) -> void:
	var perfil := []
	if emblema == 0:
		perfil = [-.015, .23, -.18, -.035, -.024, -.035, -.097, -.22, .17, .065, .034, .065, .126, .23]
	elif emblema == 1:
		for i in 10:
			var ang := PI * i / 5
			var radio := .112 if i % 2 else .23
			perfil.append(sin(ang) * radio)
			perfil.append(cos(ang) * radio)
	elif emblema == 2:
		nodo.esfera(color, x, y, z, .148 * factor, .148 * factor, .06 * factor)
		nodo.aro(color, x, y, z + .04 * factor, .25 * factor, .025 * factor, Basis(Vector3.BACK, .55), .33)
	if not perfil.is_empty():
		for i in perfil.size(): perfil[i] *= factor
		nodo.recorte(color, perfil, x, y, z, .03 * factor)

func _tronco() -> void:
	_torso = _pieza(self, "Torso" if _rig == 6 else "UpperTorso", 0, 1.29)
	if _rig == 6:
		_cintura = _torso
		_torso.caja(_traje, 0, .57, 0, 1.19, 1.22, .72, .045)
	else:
		_cintura = _pieza(self, "LowerTorso", 0, 1.29)
		_torso.caja(_traje, 0, .68, 0, 1.19, 1.0, .72, .17)
		_cintura.caja(_traje, 0, .166, 0, 1.14, .441, .685, .112)
	_cintura.caja(_ribete, 0, .087, 0, 1.19, .137, .72, .06)
	_cintura.caja(_pantalon, 0, .166, .365, .32, .127, .056, .028)
	_cintura.caja(NIEVE, 0, .167, .399, .17, .047, .018, .009)
	_torso.cilindro(_piel, 0, 1.22, 0, .32, .29)
	_torso.aro(_ribete, 0, 1.147, 0, .36, .086, Basis(Vector3.RIGHT, PI / 2), .83)

func _vestir(emblema: int, ropa: int) -> void:
	if ropa < 5:
		_simbolo(_torso, _acento, emblema, .31 if ropa else 0.0, .8 if ropa else .64, .375, .52 if ropa else 1.0)
	match ropa:
		1:
			_torso.caja(NIEVE, 0, .639, .367, .068, .92, .024, .01)
			for i in 4:
				_torso.esfera(_pantalon, 0, .37 + i * .19, .39, .023)
		2:
			var inclinacion := Basis(Vector3.BACK, .47)
			_torso.caja(_acento, 0, .65, .372, 1.18, .19, .025, .011, inclinacion)
			_torso.caja(NIEVE, 0, .473, .372, 1.18, .042, .025, .011, inclinacion)
		3:
			_torso.recorte(NIEVE, [-.29, 1.12, .29, 1.12, 0, .43], 0, 0, .362)
			_torso.recorte(_acento, [-.092, 1.08, .092, 1.08, .04, .96, .09, .69, 0, .56, -.09, .69, -.04, .96], 0, 0, .401)
		4:
			for lado in [-1, 1]:
				_torso.trazo(_acento, 0, 0, .384, [lado * .41, .99, lado * .22, .79, lado * .22, .5, lado * .41, .31], .045)
		5: _orbita()
		6: _meta()
		7: _aurora()
		8: _expedicion()

func _orbita() -> void:
	var disco := []
	for i in 40:
		disco.append(.214 * cos(i * TAU / 40))
		disco.append(.685 + .214 * sin(i * TAU / 40))
	_torso.imprimir(Color("#77b8ff"), disco, .369)
	_torso.imprimir(_ribete, [-.184,.79, -.132,.852, .191,.773, .213,.713], .373)
	_torso.imprimir(Color("#487bdd"), [-.178,.571, .191,.626, .157,.541, .074,.485, -.033,.475, -.127,.515], .373)
	# La mitad superior del anillo pasa por detrás del disco.
	for mitad in 2:
		var cinta := []
		for i in 50:
			var a := mitad * PI + (i if i < 25 else 49 - i) * PI / 24
			var borde := .022 if i < 25 else -.022
			var p := Vector2((.364 + borde) * cos(a), (.102 + borde) * sin(a)).rotated(.38)
			cinta.append(p.x)
			cinta.append(p.y + .685)
		_torso.imprimir(Color("#ff8368"), cinta, .365 if mitad == 0 else .377)
	for estrella in [Vector3(-.337,.858,.053), Vector3(.321,.511,.04), Vector3(-.212,.942,.024), Vector3(.255,.925,.027)]:
		var perfil := []
		for i in 8:
			var r: float = estrella.z * (1.0 if i % 2 == 0 else .33)
			perfil.append(estrella.x + cos(i * PI / 4) * r)
			perfil.append(estrella.y + sin(i * PI / 4) * r * 1.25)
		_torso.imprimir(Color("#fff4da"), perfil, .367)

func _meta() -> void:
	_torso.imprimir(_ribete, [-.425,.458, .425,.853, .425,.997, -.425,.602], .366)
	_torso.imprimir(_ribete, [-.425,.373, .425,.768, .425,.806, -.425,.411], .366)
	var negro := Color("#1d2435")
	_torso.franja(negro, -.216, .837, .370, .403, .253)
	for fila in 3:
		for col in 5:
			if (col + fila) % 2 == 0:
				_torso.franja(_ribete, -.216 + .075 * (col - 2), .837 + .075 * (fila - 1), .374, .075, .075)

func _aurora() -> void:
	var hilo := Color("#f6f3ff")
	var borde := Color("#6449b3")
	# La capucha cubre la nuca y las esquinas de los hombros.
	_torso.caja(_ribete, 0, .961, -.394, .94, .579, .38, .183)
	_torso.aro(_traje, 0, 1.154, -.07, .421, .113, Basis(Vector3.RIGHT, PI / 2), .922)
	_torso.caja(_ribete, 0, .283, 0, 1.21, .116, .761, .056)
	_torso.recorte(_ribete, [-.352,.345, -.352,.476, -.214,.633, .214,.633, .352,.476, .352,.345], 0, 0, .348, .099)
	_torso.caja(borde, 0, .361, .443, .665, .025, .018, .009)
	for i in [-1, 1]:
		_torso.trazo(borde, 0, 0, .449, [i*.338,.463, i*.276,.532, i*.206,.612], .019)
		_torso.cilindro(borde, i*.147, 1.063, .402, .045, .046, .045, Basis(Vector3.RIGHT, PI / 2))
		var largo := .731 if i < 0 else .816
		_torso.trazo(hilo, 0, 0, .432, [i*.147,1.062, i*.123,.922, i*.145,largo], .022)
		_torso.cilindro(borde, i*.145, largo, .432, .028, .067)

func _expedicion() -> void:
	var base := Color("#176462")
	var tela := Color("#21827b")
	var cinta := Color("#123e45")
	var hebilla := Color("#ffb44d")
	_torso.caja(base, 0, .702, -.359, 1.174, .939, .161, .08)
	for i in [-1, 1]:
		_torso.caja(base, i*.278, .687, .351, .525, .914, .158, .076)
		for j in 3:
			_torso.caja(tela, i*.281, .387 + j*.273, .411, .487, .268, .107, .05)
		_torso.caja(cinta, i*.35, 1.019, .403, .112, .338, .152, .047)
		_torso.caja(cinta, i*.35, 1.153, 0, .112, .11, .858, .042)
		_torso.caja(hebilla, i*.35, .909, .486, .142, .091, .038, .018)
		_torso.caja(cinta, i*.35, .909, .505, .077, .036, .011, .005)
		_torso.caja(base, i*.281, .513, .485, .36, .275, .164, .047)
		_torso.caja(tela, i*.281, .614, .558, .375, .12, .065, .03)
		_torso.caja(hebilla, i*.281, .553, .591, .058, .083, .021, .01)
	_torso.caja(cinta, 0, .676, .437, .063, .833, .061, .027)
	_torso.caja(hebilla, 0, 1.007, .471, .067, .112, .038, .015)

func _extremidades(lado: int, ropa: int) -> void:
	var bloque := _rig == 6
	var prefijo := "Left" if lado < 0 else "Right"
	var brazo := _pieza(_torso, prefijo + (" Arm" if bloque else "UpperArm"), lado * (.872 if bloque else .794), .969)
	var muslo := _pieza(self, prefijo + (" Leg" if bloque else "UpperLeg"), lado * .317, 1.39)
	_brazos.append(brazo)
	_muslos.append(muslo)
	var manga := _acento if ropa == 1 else _traje
	var corta := ropa in [5, 6, 8]
	var extra := .025 if ropa == 7 else 0.0
	var zapato := muslo
	if bloque:
		if corta:
			brazo.caja(manga, 0, -.06, 0, .56, .55, .635, .045)
			brazo.caja(_piel, 0, -.57, 0, .55, .48, .62, .04)
			if ropa != 8: brazo.caja(_ribete, 0, -.31, 0, .566, .08, .64, .02)
		else:
			brazo.caja(manga, 0, -.249, 0, .56 + extra, .926, .635 + extra, .043)
			brazo.caja(_ribete, 0, -.716, 0, .566 + extra, .15, .64 + extra, .026)
		brazo.caja(_piel, 0, -.947, 0, .549, .367, .618, .045)
		muslo.caja(_pantalon, 0, -.463, 0, .6, 1.04, .628, .039)
	else:
		var codo := _pieza(brazo, prefijo + "LowerArm", 0, -.46)
		var mano := _pieza(codo, prefijo + "Hand", 0, -.32)
		var rodilla := _pieza(muslo, prefijo + "LowerLeg", 0, -.54)
		zapato = _pieza(rodilla, prefijo + "Foot", 0, -.481)
		_antebrazos.append(codo)
		_manos.append(mano)
		_piernas.append(rodilla)
		_pies.append(zapato)
		brazo.caja(manga, 0, -.128, 0, .46 + extra, .672, .635 + extra, .16)
		codo.caja(_piel if corta else _traje, 0, -.125, 0, .445 + extra, .425, .589 + extra, .12)
		if not corta: codo.caja(_ribete, 0, -.254, 0, .458 + extra, .159, .605 + extra, .069)
		elif ropa != 8: brazo.caja(_ribete, 0, -.344, 0, .46, .08, .635, .035)
		mano.caja(_piel, 0, -.159, .018, .394, .39, .5, .147)
		mano.esfera(_piel, lado * -.133, -.126, .234, .121, .134, .1)
		muslo.caja(_pantalon, 0, -.25, 0, .575, .661, .606, .123)
		rodilla.caja(_pantalon, 0, -.174, 0, .548, .563, .6, .096)
	var alto := -1.021 if bloque else 0.0
	zapato.caja(_acento, 0, alto - .016, .085, .581, .358, .838, .04 if bloque else .113)
	zapato.caja(NIEVE, 0, alto - .28, .093, .627, .17, .881, .028 if bloque else .07)
	zapato.caja(TINTA, 0, alto - .18, .091, .604, .083, .85, .034)
	for y in [-.029, .071]:
		zapato.caja(NIEVE, 0, alto + y, .5, .29, .035, .022, .01)
	zapato.caja(NIEVE, lado * .295, alto - .029, .09, .026, .084, .313, .012, Basis(Vector3.RIGHT, .3))

# El corte se describe en unidades de pierna y se adapta a cada segmento.
# Las costuras se separan en la rodilla. Los bolsillos siguen solo al muslo.
func _vestir_piernas(pantalon: int) -> void:
	var bloque := _rig == 6
	var superior := Vector3.ONE if bloque else Vector3(.993, .91, .973)
	var inferior := Vector3(.963, .95, .973)
	if not _studio:
		superior = Vector3(.6, .51, .628) if bloque else Vector3(.575, .48, .606)
		inferior = Vector3(.548, .4, .6)
	for j in 2:
		var lado := 2 * j - 1
		var p := _muslos[j]
		if pantalon == 1:
			_mezclilla(p, lado, superior, bloque)
			if not bloque: _mezclilla(_piernas[j], lado, inferior, false)
			continue
		var inicio := p.xyz.size()
		for y in [-.29, -.746]:
			p.caja(Color("#303f3a"), 0, y, 0, 1.016, .107, 1.018, .047)
		p.caja(_pantalon, lado*.5, -.55, .075, .235, .51, .675, .075)
		p.caja(Color("#7e8774"), lado*.545, -.37, .07, .21, .20, .715, .043)
		p.caja(Color("#d9b161"), lado*.652, -.435, .07, .047, .114, .142, .023)
		p.entallar(inicio, superior)

func _mezclilla(p: Pieza, lado: int, talla: Vector3, bloque: bool) -> void:
	var inicio := p.xyz.size()
	var alto := 1.9 if bloque else .91
	p.franja(Color("#6b95bc"), .3 * lado, -alto*.5, .507, .104, alto)
	for j in (12 if bloque else 5):
		p.franja(Color("#f6c980"), .214 * lado, -.18 - .14 * j, .5095, .025, .068)
	p.entallar(inicio, talla)

func _rostro(cara: int) -> void:
	_cabeza = _pieza(_torso, "Head", 0, 1.253)
	var p := _cabeza
	p.caja(_piel, 0, .632, 0, 1.404, 1.259, 1.2, .136 if _rig == 6 else .31)
	for lado in [-1, 1]:
		p.esfera(_piel, lado * .704, .537, 0, .121, .149, .115)
	if cara >= 4 and cara <= 11:
		_expresion(cara)
		return
	for lado in [-1, 1]:
		if cara == 2 or (cara == 1 and lado == 1):
			p.trazo(TINTA, lado * .292, .57, .615, [-.11, 0, 0, .071, .11, 0], .029)
		else:
			p.caja(TINTA, lado * .285, .605, .612, .112, .225, .054, .05)
			p.esfera(NIEVE, lado * .285 - .017, .661, .642, .024)
	if cara == 2:
		p.recorte(TINTA, [-.161, .357, .161, .357, .113, .259, .04, .22, -.058, .22, -.115, .254], 0, 0, .607)
		p.esfera(Color("#fb799b"), 0, .251, .64, .075, .028, .02)
	else:
		p.trazo(TINTA, 0, .328, .609, [-.146, .035, -.078, -.017, .015, -.029, .103, 0, .154, .045], .026)

func _gafas(cara: int, gafas: int) -> void:
	if not gafas and cara != 3: return
	var p := _cabeza
	var alto := (.686 if _studio else .648) if gafas == 1 else .67
	var patilla := .59 if _studio and gafas == 1 else .69
	for lado in [-1, 1]:
		p.caja(TINTA, patilla * lado, alto, .29, .042, .067, .79, .02)
	match gafas:
		1:
			var x := .224 if _studio else .266
			var radio := .19 if _studio else .226
			var ancho := patilla - x - radio
			for lado in [-1, 1]:
				p.aro(TINTA, lado * x, alto, .689, radio, .021 if _studio else .024)
				p.caja(TINTA, lado * (patilla - ancho*.5), alto, .68, ancho+.024, .042, .047, .017)
			p.caja(TINTA, 0, alto+.035, .69, .092, .041, .046, .019)
		3:
			p.caja(TINTA, 0, .696, .675, 1.39, .115, .067, .024)
			for lado in [-1, 1]:
				p.caja(TINTA, lado * .322, .578, .674, .502, .242, .076, .03)
				for j in 2:
					p.caja(NIEVE, lado * .34 + j * .067, .648 - j * .075, .72, .071, .071, .025, .006)
		_:
			p.caja(TINTA, 0, .606, .674, 1.37, .411, .136, .111)
			p.caja(_acento if gafas else Color("#423e63"), 0, .606, .747, 1.205, .249, .031, .023, Basis.IDENTITY, true)
			for x in [-.43, -.32]:
				p.caja(NIEVE, x, .61, .775, .041, .205, .027, .014, Basis(Vector3.BACK, -.53))

func _tocado(clasico: int, gorra: int) -> void:
	var p := _cabeza
	match clasico:
		1:
			p.cilindro(_acento, 0, 1.13, 0, .782, .161, .758)
			for i in 9:
				var giro := Basis(Vector3.UP, i * TAU / 9)
				var pos := Vector3(0, 1.13, 0) + giro.z * .713
				p.recorte(_acento, [-.256, .045, 0, .381 if i else .454, .256, .045], pos.x, pos.y, pos.z, .042, giro)
				pos = Vector3(0, 1.216, 0) + giro.z * .77
				p.gema(_traje if i else NIEVE, pos.x, pos.y, pos.z, .072, .105, giro)
		2:
			p.caja(_acento, 0, 1.123, -.05, 1.53, .478, 1.34, .208)
			for i in range(-2, 3):
				p.caja(_acento, .25 * i, 1.109 - .032 * i, .497, .396, .519, .345, .109, Basis(Vector3.BACK, -.58))
			for i in [-1, 1]:
				p.caja(_acento, i * .679, .924, .021, .177, .522, .94, .082)
		3:
			var mano := _brazos[1] if _rig == 6 else _manos[1]
			var base := -.929 if _rig == 6 else -.149
			if _studio: base = -1.25 if _rig == 6 else -.13
			var z := .51 if _studio else .33
			mano.cilindro(_acento, 0, base + .5, z, .053, 2.47)
			mano.gema(_acento, 0, base + 1.854, z, .247, .361)
			mano.gema(NIEVE, 0, base + 1.86, z + .173, .106, .15)
	match gorra:
		1, 5, 6:
			p.caja(Color("#f43c53") if gorra == 5 else _traje, 0, 1.176, 0, 1.556, .482, 1.36, .223)
			p.caja(_pantalon if gorra == 5 else _acento, 0, 1.01, 0, 1.59, .196, 1.42, .095)
			if gorra == 1:
				p.caja(_acento, 0, 1.016, .646, 1.362, .108, .814, .052)
				_simbolo(p, NIEVE, 0, 0, 1.223, .691, .54)
			elif gorra == 6:
				p.esfera(_acento, 0, 1.5, 0, .19)
			else:
				p.cilindro(_pantalon, 0, 1.431, 0, .381, .088)
				p.cilindro(Color("#fa3045"), 0, 1.507, 0, .313, .12)
				p.caja(NIEVE, -.175, 1.204, .682, .49, .06, .038)
		2:
			for i in [-1, 1]:
				var giro := Basis(Vector3.BACK, -.27 * i)
				p.recorte(_traje, [-.279, 0, 0, .491, .279, 0], i * .454, 1.134, -.196, .39, giro)
				p.recorte(_acento, [-.166, .064, 0, .346, .166, .064], i * .454, 1.134, .203, .03, giro)
		3:
			p.trazo(_acento, 0, 0, 0, [-.776, .552, -.771, 1.1, -.468, 1.364, .471, 1.364, .772, 1.1, .779, .56], .071)
			for i in [-1, 1]:
				p.caja(_pantalon, i * .753, .618, 0, .287, .672, .596, .138)
				p.cilindro(_acento, i * .904, .62, 0, .226, .089, .226, Basis(Vector3.BACK, PI / 2))
		4:
			_halo = _pieza(p, "Halo", 0, 1.521)
			_halo.aro(_acento, 0, 0, 0, .841, .057, Basis(Vector3.RIGHT, 1.42))

func _mochila(tipo: int) -> void:
	if tipo == 3:
		_torso.caja(_acento, 0, .57, -.547, 1.21, 1.104, .549, .193)
		_torso.caja(_pantalon, 0, .446, -.825, .916, .556, .138, .059)
		for i in [-1, 1]:
			_torso.caja(_pantalon, i * .462, .681, 0, .121, 1.12, .806, .057)
	elif tipo in [1, 2, 4]:
		_espalda = _pieza(_torso, "Espalda", 0, .571, -.503)
		for i in [-1, 1]:
			match tipo:
				1:
					_espalda.cilindro(_pantalon, i * .664, 0, 0, .241, 1.22)
					_espalda.cilindro(_acento, i * .664, .133, 0, .25, .51)
					_espalda.gema(Color("#ff9941"), i * .664, -.673, 0, .186, .359)
				2:
					for j in 3:
						var giro := Basis(Vector3.BACK, (.72 - .24 * j) * i)
						var pos: Vector3 = Vector3(i * .17, .1 - .19 * j, 0) + giro.x * ((.77 - .094 * j) * i)
						_espalda.caja(_acento if j == 1 else NIEVE, pos.x, pos.y, 0, 1.649 - .192 * j, .281, .164, .082, giro)
				4:
					for j in 3:
						var tono := Color("#98ffff") if j == 2 else Color("#6ea4ff")
						_espalda.gema(tono, i * (.51 + j * .3), .578 - .19 * j, 0, .192, .794, Basis(Vector3.BACK, (-.29 - j * .21) * i))

# Ciclos de motion.js, en segundos. Cada eje conserva la convención XYZ de Three.
func animar(t: float) -> void:
	if _torso == null: return
	var u := fposmod(t / float(CICLOS[_mov]), 1.0)
	var f := TAU * u
	var caminar := _mov == 1
	var bailar := _mov == 3
	var saludo := 0.0
	if _mov == 2:
		saludo = smoothstep(.035, .225, u) * (1.0 - smoothstep(.725, .95, u))
	var respiracion := sin(f - .4)
	var altura := .055 * cos(2 * f) if caminar else (.054 - .068 * cos(2 * f) if bailar else .022 * respiracion)
	var lateral := .105 * sin(f) if bailar else (.04 * sin(f) if caminar else .014 * respiracion)
	var inclinacion := .16 * sin(f) if bailar else (.045 * sin(f) if caminar else -.057 * saludo + .018 * sin(f - .3))
	var giro := .15 * cos(f) if caminar else (.25 * cos(f) if bailar else -.14 * saludo + .05 * respiracion)
	var gesto := -.13 * sin(f - .5) if bailar else .11 * saludo + .043 * sin(f - .55)
	_torso.position = Vector3(lateral, _base * _escala + altura, 0)
	_torso.rotation = Vector3(.01, giro, inclinacion)
	if _rig == 15:
		if _studio:
			_cintura.position = _torso.position
			_cintura.rotation = Vector3(.01, -.3 * giro, inclinacion)
		else:
			_cintura.position = Vector3(lateral * .5, 1.29 + .65 * altura, 0)
			_cintura.rotation.y = -.3 * giro
	_cabeza.rotation = Vector3(.036 * sin(f), -.45 * giro, gesto)
	if _espalda: _espalda.rotation.z = gesto * .5
	if _halo: _halo.position.y = 1.521 + .044 * sin(f)
	for j in 2:
		var lado := 2 * j - 1
		var pie := maxf(0.0, lado * sin(f))
		var paso := .55 * lado * cos(f) if caminar else (-.13 * pie if bailar else -.015)
		var flexion := .64 * pie * pie if caminar else (.24 * pie if bailar else .03)
		var levantar := .155 * pie * pie if caminar else (.14 * pie * pie if bailar else 0.0)
		var vaiven := -.56 * lado * cos(f - .16) if caminar else (-.45 + .38 * lado * sin(f) if bailar else -.08 + .04 * lado * sin(f - .18))
		var hombro := .17 + .022 * sin(f - .3 * lado)
		if bailar: hombro += .91 + .84 * lado * sin(f)
		if j: hombro += saludo * (1.97 + .17 * sin(f * 3))
		var codo := saludo * (.64 + .42 * sin(f * 3 - .4)) if j else 0.0
		if _studio:
			# Acerca el hombro cuando la cara superior del brazo gira contra el pecho.
			var alcance := 1.5 - minf(.15, .08 * hombro * hombro) if _rig == 6 else 1.4721 - minf(.42, .17 * hombro * hombro)
			_brazos[j].position.x = lado * alcance
		if _rig == 6:
			_brazos[j].rotation = Vector3(vaiven, 0, lado * (hombro + .42 * codo))
			_muslos[j].rotation.x = paso
			if _studio:
				_muslos[j].position.y = (2.0 * cos(paso) + .5 * absf(sin(paso))) * _escala + .004 + levantar
			else:
				_muslos[j].position.y = 1.386 * cos(paso) + .093 * sin(paso) + .4405 * absf(sin(paso)) + .004 + levantar
		else:
			_brazos[j].rotation = Vector3(vaiven, 0, lado * hombro)
			_antebrazos[j].rotation = Vector3(-.098, 0, lado * codo)
			_manos[j].rotation.z = .14 * lado * codo
			var muslo := paso - .46 * flexion
			var pierna := muslo + flexion
			_muslos[j].rotation.x = muslo
			_piernas[j].rotation.x = flexion
			_pies[j].rotation.x = -pierna
			if _studio:
				_muslos[j].position.y = (.262 + .9207 * cos(muslo) + 1.0098 * cos(pierna)) * _escala + .004 + levantar
			else:
				_muslos[j].position.y = .369 + .54 * cos(muslo) + .481 * cos(pierna) + levantar
