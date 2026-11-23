#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Checagem estatica minima de ../confronto.html (ou de um HTML indicado) e das
folhas de estilo locais que ele liga por <link rel="stylesheet" href="...">.

Falha (exit 1) se houver:
  * chamada de rede no HTML (fetch, XHR, WebSocket, EventSource, sendBeacon,
    eval, new Function);
  * src=/href= externo no HTML, ou url()/@import externo nos CSS, fora de
    fonts.googleapis.com / fonts.gstatic.com (referencias relativas, como o
    <script src="resultados.js">, sao permitidas);
  * <link rel="stylesheet"> local apontando para arquivo inexistente;
  * <style> no HTML (o CSS mora em arquivos externos);
  * cor literal (#hex, rgb(, rgba(, hsl(, hsla() fora da folha de paleta.
    Folha de paleta = CSS local cujo conteudo (sem comentarios) e apenas
    blocos :root { ... }; dentro dela, cor literal so como valor de custom
    property (--nome: ...). Nenhum nome de arquivo e fixado. No HTML, o
    conteudo de <script type="application/json"> (dados) e '#abc' igual a um
    id do proprio HTML (seletor/ancora) nao contam como cor;
  * font-size abaixo de 15px no HTML ou nos CSS (rem/em avaliados com base de
    16px; o que nao for possivel avaliar e apenas reportado);
  * ausencia de white-space:pre-wrap;
  * ausencia de @media com 820px;
  * ausencia de Space Grotesk, Inter, JetBrains Mono ou tabular-nums.

As checagens de conteudo (font-size, pre-wrap, @media, fontes, tabular-nums)
valem para o HTML e para os CSS ligados; o relatorio indica arquivo e linha.
Um HTML antigo, com <style> inline, continua sendo avaliado nessas checagens,
mas falha na checagem de <style>.

Uso:
    python testes_confronto/checar_estatico.py
    python testes_confronto/checar_estatico.py caminho/para/outro.html

Exit 0 = nenhuma violacao; 1 = pelo menos uma; 2 = HTML nao encontrado.
"""
import argparse
import os
import re
import sys
from datetime import datetime
from urllib.parse import unquote, urlsplit

AQUI = os.path.dirname(os.path.abspath(__file__))
PADRAO = os.path.join(os.path.dirname(AQUI), "confronto.html")

PROIBIDOS = [
    "fetch(",
    "XMLHttpRequest",
    "WebSocket",
    "EventSource",
    "sendBeacon",
    "eval(",
    "new Function",
]

HOSTS_FONTES = {"fonts.googleapis.com", "fonts.gstatic.com"}

RE_ATTR = re.compile(
    r"""\b(src|href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", re.I)
RE_FONT_SIZE = re.compile(r"(?<![-\w])font-size\s*:\s*([^;{}\n\"']+)", re.I)
RE_PRE_WRAP = re.compile(r"white-space\s*:\s*pre-wrap", re.I)
RE_MEDIA_820 = re.compile(r"@media[^{;]*\b820px\b", re.I)

RE_COMENT_HTML = re.compile(r"<!--.*?-->", re.S)
RE_COMENT_CSS = re.compile(r"/\*.*?\*/", re.S)
RE_LINK = re.compile(r"<link\b[^>]*>", re.I)
RE_STYLE = re.compile(r"<style\b", re.I)
RE_JSON_BLOCO = re.compile(
    r"(<script\b[^>]*\btype\s*=\s*[\"']?application/(?:ld\+)?json[^>]*>)(.*?)(</script>)",
    re.I | re.S)
RE_CSS_URL = re.compile(
    r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')""",
    re.I)
RE_COR = re.compile(
    r"(?<![&\w])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![\w-])"
    r"|(?<![-\w])(?:rgba?|hsla?)\s*\(",
    re.I)
RE_ROOT_BLOCO = re.compile(r":root\s*\{([^{}]*)\}", re.I)
RE_ID = re.compile(r"""\bid\s*=\s*["']?([^"'\s>]+)""", re.I)

FONTES = [
    ("Space Grotesk (títulos)", re.compile(r"space\s+grotesk", re.I)),
    ("Inter (corpo)", re.compile(r"\binter\b", re.I)),
    ("JetBrains Mono (cronômetros)", re.compile(r"jetbrains\s+mono", re.I)),
    ("font-variant-numeric: tabular-nums", re.compile(r"tabular-nums", re.I)),
]


def linha_de(texto, pos):
    return texto.count("\n", 0, pos) + 1


def apagar(texto, rx, grupo=0):
    """Troca o trecho casado por espacos, mantendo as quebras de linha
    (as posicoes e os numeros de linha continuam validos)."""
    def branco(m):
        ini, fim = m.span(grupo)
        a, b = m.span(0)
        trecho = m.group(0)
        meio = re.sub(r"[^\n]", " ", texto[ini:fim])
        return trecho[:ini - a] + meio + trecho[fim - a:]
    return rx.sub(branco, texto)


def valor_attr(tag, nome):
    m = re.search(
        r"""\b%s\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""" % re.escape(nome),
        tag, re.I)
    if not m:
        return None
    return next(g for g in m.groups() if g is not None)


def eh_local(valor):
    v = (valor or "").strip()
    if not v or v.startswith(("#", "//")) or v.lower().startswith("data:"):
        return False
    return not urlsplit(v).scheme


def stylesheets_locais(html):
    """[(linha, href)] dos <link rel="stylesheet"> locais, fora de comentarios."""
    sem_coment = apagar(html, RE_COMENT_HTML)
    achados = []
    for m in RE_LINK.finditer(sem_coment):
        tag = m.group(0)
        rel = (valor_attr(tag, "rel") or "").lower().split()
        href = valor_attr(tag, "href")
        if "stylesheet" in rel and eh_local(href):
            achados.append((linha_de(html, m.start()), href.strip()))
    return achados


def ref_externa(valor):
    """Devolve o host/URL que viola a regra, ou None se for local/permitida."""
    v = (valor or "").strip()
    if not v or v.startswith("#") or v.lower().startswith("data:"):
        return None
    if v.startswith("//"):
        host = v[2:].split("/")[0].split("?")[0].lower()
        return None if host in HOSTS_FONTES else (host or v)

    partes = urlsplit(v)
    if not partes.scheme:          # relativo: resultados.js, cores.css etc.
        return None
    if partes.scheme in ("http", "https"):
        host = (partes.hostname or "").lower()
        return None if host in HOSTS_FONTES else (host or v)
    return v                      # esquema absoluto inesperado (ftp:, file:...)


def avaliar_font_size(valor):
    """(px, None) quando avaliavel; (None, motivo) quando nao."""
    v = re.sub(r"!important\s*$", "", valor.strip(), flags=re.I).strip()
    m = re.fullmatch(r"([0-9]*\.?[0-9]+)\s*(px|rem|em|pt)", v, re.I)
    if not m:
        return None, v
    n, unidade = float(m.group(1)), m.group(2).lower()
    if unidade == "px":
        return n, None
    if unidade == "pt":
        return n * 96.0 / 72.0, None
    return n * 16.0, None          # rem/em com base de 16px


def eh_paleta(css_sem_coment):
    """True se o CSS for so blocos :root { ... } (e @charset opcional)."""
    resto = RE_ROOT_BLOCO.sub("", css_sem_coment)
    resto = re.sub(r"@charset\s+[\"'][^\"']*[\"']\s*;", "", resto, flags=re.I)
    return bool(RE_ROOT_BLOCO.search(css_sem_coment)) and not resto.strip()


def cores_fora_de_custom_property(css_sem_coment):
    """Posicoes de cores literais da paleta que NAO sao valor de --custom-property."""
    ruins = []
    for bloco in RE_ROOT_BLOCO.finditer(css_sem_coment):
        corpo, base = bloco.group(1), bloco.start(1)
        pos = 0
        for decl in corpo.split(";"):
            nome = decl.split(":", 1)[0].strip()
            for c in RE_COR.finditer(decl):
                if not nome.startswith("--"):
                    ruins.append((base + pos + c.start(), c.group(0)))
            pos += len(decl) + 1
    return ruins


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except AttributeError:
        pass

    ap = argparse.ArgumentParser(description="checagem estatica do confronto.html")
    ap.add_argument("html", nargs="?", default=PADRAO)
    args = ap.parse_args()

    if not os.path.isfile(args.html):
        print(f"[!] HTML nao encontrado: {args.html}")
        return 2

    with open(args.html, encoding="utf-8", errors="replace") as f:
        html = f.read()
    base_html = os.path.dirname(os.path.abspath(args.html))
    nome_html = os.path.basename(args.html)

    mtime = datetime.fromtimestamp(os.path.getmtime(args.html))
    print("=" * 78)
    print(f" checar_estatico · {os.path.abspath(args.html)}")
    print(f" {os.path.getsize(args.html)} bytes · {len(html)} caracteres · "
          f"modificado {mtime:%d/%m/%Y %H:%M:%S}")

    # folhas de estilo locais ligadas por <link>
    links = stylesheets_locais(html)
    css = []            # (rotulo, texto_sem_comentarios, linha_do_link)
    faltando = []       # (linha_do_link, href)
    for linha, href in links:
        rel = unquote(urlsplit(href).path)
        caminho = os.path.normpath(os.path.join(base_html, rel))
        if not os.path.isfile(caminho):
            faltando.append((linha, href))
            continue
        with open(caminho, encoding="utf-8", errors="replace") as f:
            css.append((rel, apagar(f.read(), RE_COMENT_CSS), linha))
    if links:
        print(" CSS ligados: " + ", ".join(h for _, h in links))
    else:
        print(" CSS ligados: nenhum <link rel=\"stylesheet\"> local")
    print("=" * 78)

    # fontes de texto para as checagens de conteudo: HTML + CSS
    fontes_texto = [(nome_html, html)] + [(r, t) for r, t, _ in css]

    falhas = 0

    def resultado(condicao, rotulo):
        nonlocal falhas
        if condicao:
            print(f"[OK]    {rotulo}")
        else:
            falhas += 1
            print(f"[FALHA] {rotulo}")
        return condicao

    def onde(rx):
        """Lista 'arquivo:linha' do primeiro casamento em cada fonte."""
        lugares = []
        for rotulo, texto in fontes_texto:
            m = rx.search(texto)
            if m:
                lugares.append(f"{rotulo}:{linha_de(texto, m.start())}")
        return lugares

    def presenca(rx, rotulo):
        lugares = onde(rx)
        if resultado(bool(lugares), rotulo):
            print(f"          em {', '.join(lugares)}")

    # 1. chamadas de rede
    achados = []
    for agulha in PROIBIDOS:
        for m in re.finditer(re.escape(agulha), html, re.I):
            achados.append((linha_de(html, m.start()), agulha))
    if not resultado(not achados,
                     "nenhuma chamada de rede (fetch/XHR/WebSocket/EventSource/"
                     "sendBeacon/eval/new Function)"):
        for linha, agulha in achados:
            print(f"          {nome_html}:{linha}: {agulha}")

    # 2. src/href externos (HTML) e url()/@import externos (CSS)
    externos = []
    for m in RE_ATTR.finditer(html):
        valor = next((g for g in m.groups()[1:] if g is not None), "")
        infrator = ref_externa(valor)
        if infrator:
            externos.append((nome_html, linha_de(html, m.start()),
                             f"{m.group(1).lower()}=\"{valor}\"", infrator))
    for rotulo, texto, _ in css:
        for m in RE_CSS_URL.finditer(texto):
            valor = next((g for g in m.groups() if g is not None), "")
            infrator = ref_externa(valor)
            if infrator:
                externos.append((rotulo, linha_de(texto, m.start()),
                                 m.group(0), infrator))
    if not resultado(
            not externos,
            "src=/href=/url()/@import apenas locais ou "
            "fonts.googleapis.com/fonts.gstatic.com"):
        for arq, linha, trecho, infrator in externos:
            print(f"          {arq}:{linha}: {trecho} (host: {infrator})")

    # 3. todo <link rel="stylesheet"> local existe
    if not resultado(not faltando,
                     "todo href local de <link rel=\"stylesheet\"> existe"):
        for linha, href in faltando:
            print(f"          {nome_html}:{linha}: href=\"{href}\" não encontrado "
                  f"(procurado em {base_html})")

    # 4. nenhum <style> no HTML
    estilos = [linha_de(html, m.start())
               for m in RE_STYLE.finditer(apagar(html, RE_COMENT_HTML))]
    if not resultado(not estilos,
                     "nenhum <style> no HTML (CSS só em arquivos externos)"):
        for linha in estilos:
            print(f"          {nome_html}:{linha}: <style>")

    # 5. cores literais só na folha de paleta (:root com custom properties)
    cores = []
    html_cor = apagar(apagar(html, RE_COMENT_HTML), RE_JSON_BLOCO, grupo=2)
    # '#abc' que e id de elemento do proprio HTML e seletor/ancora, nao cor
    ids = set(RE_ID.findall(html_cor))
    for m in RE_COR.finditer(html_cor):
        if m.group(0).startswith("#") and m.group(0)[1:] in ids:
            continue
        cores.append((nome_html, linha_de(html, m.start()), m.group(0)))
    paletas = []
    for rotulo, texto, _ in css:
        if eh_paleta(texto):
            paletas.append(rotulo)
            for pos, cor in cores_fora_de_custom_property(texto):
                cores.append((rotulo, linha_de(texto, pos),
                              f"{cor} (na paleta, mas fora de --custom-property)"))
        else:
            for m in RE_COR.finditer(texto):
                cores.append((rotulo, linha_de(texto, m.start()), m.group(0)))
    rotulo = ("cores literais (#hex/rgb/rgba/hsl/hsla) só na folha de paleta "
              "(CSS apenas com :root { --var: ... })")
    if not resultado(not cores, rotulo):
        for arq, linha, cor in cores:
            print(f"          {arq}:{linha}: {cor}")
    print(f"          (folha(s) de paleta: {', '.join(paletas) or 'nenhuma'})")

    # 6. font-size minimo
    abaixo, nao_avaliados, total = [], [], 0
    for arq, texto in fontes_texto:
        for m in RE_FONT_SIZE.finditer(texto):
            valor = m.group(1)
            px, motivo = avaliar_font_size(valor)
            linha = linha_de(texto, m.start())
            total += 1
            if px is None:
                nao_avaliados.append((arq, linha, valor.strip(), motivo))
            elif px < 15 - 1e-9:
                abaixo.append((arq, linha, valor.strip(), px))
    rotulo = "font-size: todos os valores avaliados têm 15px ou mais"
    if not resultado(not abaixo, rotulo):
        for arq, linha, valor, px in abaixo:
            print(f"          {arq}:{linha}: font-size:{valor} = {px:.1f}px")
    for arq, linha, valor, motivo in nao_avaliados:
        print(f"          AVISO {arq}:{linha}: font-size:{valor} "
              f"não avaliável ({motivo})")
    print(f"          ({total} declaração(ões) de font-size encontradas)")

    # 7. pre-wrap
    presenca(RE_PRE_WRAP,
             "pergunta preserva quebras de linha (white-space:pre-wrap)")

    # 8. @media 820px
    presenca(RE_MEDIA_820, "layout empilha abaixo de 820px (@media com 820px)")

    # 9. fontes
    for nome, rx in FONTES:
        presenca(rx, f"usa {nome}")

    print("-" * 78)
    if falhas:
        print(f"[FALHA] {falhas} verificacao(oes) nao passaram.")
        return 1
    print("[OK] todas as verificacoes passaram.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
