#!/usr/bin/env python3
"""Assemble les pages du prototype et du site des équipes à partir des fichiers de sources/ (un fichier par partie de l'appli).

  python3 outils/assembler.py             réécrit les 4 pages (prototype, équipes et leurs espaces Bureau)
  python3 outils/assembler.py --verifier  vérifie seulement qu'elles correspondent aux sources (code 1 sinon)
  python3 outils/assembler.py --forcer    réécrit même si une page a été modifiée à la main (la modification est perdue)

Les morceaux sont mis bout à bout dans l'ordre de leur nom, sans aucune transformation.
Les téléphones reçoivent donc toujours une page unique : jamais un mélange d'anciens et de nouveaux fichiers.
"""
import pathlib, subprocess, sys

DEPOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = {
    "prototype/index.html": "sources/prototype",
    "prototype/bureau/index.html": "sources/prototype-bureau",
    "index.html": "sources/equipes",
    "bureau/index.html": "sources/equipes-bureau",
}


def assembler(dossier):
    return b"".join(p.read_bytes() for p in sorted((DEPOT / dossier).iterdir()) if p.suffix in (".html", ".css", ".js"))


def git(*args):
    r = subprocess.run(["git", "-C", str(DEPOT), *args], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def assembler_commit(dossier):
    """Même assemblage, avec les sources du dernier commit (None si elles n'y sont pas encore)."""
    noms = (git("ls-tree", "--name-only", "-z", "HEAD", dossier + "/") or b"").decode().split("\0")
    noms = sorted(n for n in noms if n.endswith((".html", ".css", ".js")))
    return b"".join(git("show", "HEAD:" + n) for n in noms) if noms else None


def modifiee_a_la_main(page, dossier):
    commit = assembler_commit(dossier)
    if commit is None:
        return False
    if git("show", "HEAD:" + page) != commit:
        return True   # une modification directe a déjà été enregistrée dans git
    sources_intactes = not git("status", "--porcelain", "--", dossier)
    return sources_intactes and (DEPOT / page).read_bytes() != commit


def main():
    options = set(sys.argv[1:])
    if options - {"--verifier", "--forcer"}:
        sys.exit(__doc__)
    erreur = False
    for page, dossier in PAGES.items():
        neuf, chemin = assembler(dossier), DEPOT / page
        if "--verifier" in options:
            ok = chemin.read_bytes() == neuf
            print(("OK        " if ok else "DIFFÉRENT ") + page)
            erreur |= not ok
        elif "--forcer" not in options and modifiee_a_la_main(page, dossier):
            print(f"ARRÊT : {page} a été modifiée à la main. Reporter la modification dans {dossier}/, puis relancer avec --forcer.")
            erreur = True
        else:
            chemin.write_bytes(neuf)
            print(f"Assemblée : {page} ({len(neuf)} octets)")
    sys.exit(1 if erreur else 0)


if __name__ == "__main__":
    main()
