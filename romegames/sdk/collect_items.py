"""Extrae los premios referenciados literalmente. La entrega va fuera del proyecto."""

import argparse, json, hashlib, re, sys
from pathlib import Path
from tempfile import TemporaryDirectory
from shutil import copytree

REF = re.compile(
    r"""(?:\bconceder|\bawardItem)\s*\(\s*(["'])(res://[^"'\r\n]+\.glb)\1\s*\)"""
)
PATH = re.compile(r"res://(?:[\w -]+/)*([a-z0-9][a-z0-9_-]{0,47})\.glb")


def collect(root, dest, scripts):
    root = root.resolve(strict=True)
    dest = dest.resolve()
    if dest.is_relative_to(root) or dest.exists():
        raise ValueError("Elige una carpeta nueva fuera del proyecto")

    def safe(path):
        path = (root / path).resolve(strict=True)
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError("La ruta debe pertenecer al proyecto")
        return path

    seen = {}
    for file in scripts:
        p = safe(file)
        if p.suffix not in (".js", ".mjs", ".gd", ".lua", ".luau"):
            raise ValueError("Usa archivos de código del juego")
        for _, uri in REF.findall(p.read_text(encoding="utf-8-sig")):
            match = PATH.fullmatch(uri)
            if not match:
                raise ValueError("Usa una ruta res:// y una clave válida")
            key = match[1]
            if key in seen and seen[key] != uri:
                raise ValueError("Dos modelos usan la misma clave " + key)
            seen[key] = uri
    if not seen:
        raise ValueError(
            "Sin referencias literales a modelos .glb en los scripts elegidos"
        )
    if len(seen) > 32:
        raise ValueError("Máximo 32 premios por entrega")
    manifest = []
    with TemporaryDirectory() as tmp:
        stage = Path(tmp)
        for key, uri in sorted(seen.items()):
            source = safe(uri[6:])
            metadata = safe(Path(uri[6:]).with_suffix(".rome.json"))
            if metadata.stat().st_size > 4096 or source.stat().st_size > 524288:
                raise ValueError("Tamaño no admitido")
            info = json.loads(metadata.read_text(encoding="utf-8-sig"))
            if (
                not {"slot", "name", "policy"}
                <= set(info)
                <= {"slot", "name", "policy", "hint"}
            ):
                raise ValueError("Ficha inválida " + key)
            if info["slot"] not in ("cap", "jacket", "back", "glasses") or info[
                "policy"
            ] not in ("game", "server"):
                raise ValueError("Ranura o entrega inválida")
            data = source.read_bytes()
            if data[:4] != b"glTF":
                raise ValueError("Se requiere GLB binario")
            name = key + ".glb"
            (stage / name).write_bytes(data)
            manifest.append(
                dict(**info, key=key, model=name, sha=hashlib.sha256(data).hexdigest())
            )
        (stage / "rome-items.json").write_text(
            json.dumps({"items": manifest}, ensure_ascii=False, indent=2) + "\n",
            encoding="utf8",
        )
        copytree(stage, dest)
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("proyecto", type=Path)
    parser.add_argument("destino", type=Path)
    parser.add_argument("scripts", nargs="+")
    args = parser.parse_args()
    try:
        for item in collect(args.proyecto, args.destino, args.scripts):
            print(item["key"], item["slot"], item["policy"], item["sha"])
    except (ValueError, OSError, TypeError) as e:
        sys.exit(str(e))
