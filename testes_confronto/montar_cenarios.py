#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Monta os cenarios de teste manual em testes_confronto/cenarios/.

Cada pasta recebe uma copia do ../confronto.html, de todo arquivo local que
ele referencia por <link rel="stylesheet" href="..."> ou <script src="...">
(exceto resultados.js), no mesmo caminho relativo, e, quando for o caso, uma
fixture como resultados.js. A pasta `vazio/` fica sem resultados.js para
testar o estado vazio. Reexecutar sobrescreve os arquivos gerados.

Uso:
    python testes_confronto/montar_cenarios.py
"""
import os
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGEM = os.path.join(os.path.dirname(AQUI), "confronto.html")
FIXTURES = os.path.join(AQUI, "fixtures")
CENARIOS = os.path.join(AQUI, "cenarios")

# nome da pasta, fixture (ou None), o que o cenario prova
PLANO = [
    ("vazio", None,
     "sem resultados.js: estado vazio, sem erro no console"),
    ("roteiro_26", "roteiro_26.js",
     "26 casos na ordem do roteiro; contador 'N de 26'"),
    ("roteiro_2", "roteiro_2.js",
     "2 casos fora da ordem de 'casos' (SD04 antes de L01)"),
    ("roteiro_inexistente", "roteiro_inexistente.js",
     "XX99/ZZ01/NAOEXISTE ignorados em silencio"),
    ("sem_roteiro", "sem_roteiro.js",
     "campo roteiro ausente: usa todos os casos"),
    ("roteiro_vazio", "roteiro_vazio.js",
     "roteiro: [] tambem usa todos os casos"),
    ("override_veredito", "override_veredito.js",
     "veredito {cls,txt} substitui a regra automatica"),
    ("bordas", "bordas.js",
     "resposta vazia, CSV largo, 0s, B mais lento, AMBIGUO, sem classe, escape"),
    ("json_cru", "roteiro_2.json",
     "sem resultados.js; carregar o .json cru pelo seletor de arquivo"),
]


RE_COMENT_HTML = re.compile(r"<!--.*?-->", re.S)
RE_TAG = re.compile(r"<(link|script)\b[^>]*>", re.I)


def valor_attr(tag, nome):
    m = re.search(
        r"""\b%s\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""" % re.escape(nome),
        tag, re.I)
    if not m:
        return None
    return next(g for g in m.groups() if g is not None)


def arquivos_locais(html):
    """Caminhos relativos (sem query/fragmento) dos <link rel="stylesheet">
    e <script src> locais do HTML, fora de comentarios, sem resultados.js."""
    vistos = []
    for m in RE_TAG.finditer(RE_COMENT_HTML.sub("", html)):
        tag, tipo = m.group(0), m.group(1).lower()
        if tipo == "link":
            rel = (valor_attr(tag, "rel") or "").lower().split()
            if "stylesheet" not in rel:
                continue
            ref = valor_attr(tag, "href")
        else:
            ref = valor_attr(tag, "src")
        ref = (ref or "").strip()
        if (not ref or ref.startswith(("#", "//"))
                or ref.lower().startswith("data:") or urlsplit(ref).scheme):
            continue                     # vazio, externo ou embutido
        rel_path = unquote(urlsplit(ref).path)
        if os.path.basename(rel_path) == "resultados.js":
            continue                     # vem da fixture, nunca da raiz
        if rel_path not in vistos:
            vistos.append(rel_path)
    return vistos


def limpar_gerados(pasta):
    """Remove somente os artefatos que este script cria."""
    for arq in os.listdir(pasta):
        caminho = os.path.join(pasta, arq)
        if arq == "resultados.js" or arq.endswith(".json"):
            os.remove(caminho)


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except AttributeError:
        pass

    if not os.path.isfile(ORIGEM):
        sys.exit(f"[!] nao encontrei {ORIGEM} — o worker do HTML ainda nao gravou?")
    for _, fixture, _ in PLANO:
        if fixture and not os.path.isfile(os.path.join(FIXTURES, fixture)):
            sys.exit(f"[!] falta {fixture}; rode antes: python testes_confronto/gerar_fixtures.py")

    raiz = os.path.dirname(ORIGEM)
    with open(ORIGEM, encoding="utf-8", errors="replace") as f:
        ligados = arquivos_locais(f.read())
    for rel in ligados:
        destino_rel = os.path.normpath(rel)
        if os.path.isabs(destino_rel) or destino_rel.split(os.sep)[0] == "..":
            sys.exit(f"[!] {rel!r} sai da pasta do HTML; nao da para manter o "
                     f"caminho relativo dentro de cada cenario")
        if not os.path.isfile(os.path.join(raiz, destino_rel)):
            sys.exit(f"[!] confronto.html referencia {rel!r}, mas "
                     f"{os.path.join(raiz, destino_rel)} nao existe")

    os.makedirs(CENARIOS, exist_ok=True)
    print(f"[i] HTML de origem: {ORIGEM}")
    print(f"[i] cenarios em:    {CENARIOS}")
    print(f"[i] arquivos ligados copiados junto: {', '.join(ligados) or 'nenhum'}")
    print()

    largura = max(len(nome) for nome, _, _ in PLANO)
    for nome, fixture, descricao in PLANO:
        pasta = os.path.join(CENARIOS, nome)
        os.makedirs(pasta, exist_ok=True)
        limpar_gerados(pasta)

        shutil.copy2(ORIGEM, os.path.join(pasta, "confronto.html"))
        for rel in ligados:
            destino = os.path.join(pasta, os.path.normpath(rel))
            os.makedirs(os.path.dirname(destino), exist_ok=True)
            shutil.copy2(os.path.join(raiz, os.path.normpath(rel)), destino)
        if fixture:
            destino = "resultados.js" if fixture.endswith(".js") else fixture
            shutil.copy2(os.path.join(FIXTURES, fixture), os.path.join(pasta, destino))

        uri = Path(os.path.join(pasta, "confronto.html")).resolve().as_uri()
        print(f"{nome:<{largura}}  {descricao}")
        print(f"{'':<{largura}}  {uri}")

    print()
    print(f"[OK] {len(PLANO)} cenario(s) pronto(s). Abra os enderecos acima no navegador.")


if __name__ == "__main__":
    main()
