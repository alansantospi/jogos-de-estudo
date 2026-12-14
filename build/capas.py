# -*- coding: utf-8 -*-
"""As capas ilustradas, de `build/capas/`, em 240 x 300.

- `<classe do cartão>.svg`: a capa de um jogo pronto.
- `cenario-<matéria ou lugar do tema>.svg`: o fundo da capa dos jogos criados; a marca
  `<!--FRENTE-->` separa o que fica atrás e na frente do bichinho.
- `_bichos.svg`: os bichinhos, usados por todas.

Cada desenho entra uma vez no sprite da página, com id.
"""
import glob, io, os, re

PASTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "capas")


def _arquivos():
    return sorted(os.path.basename(a)[:-4] for a in glob.glob(os.path.join(PASTA, "*.svg")))


def _ler(nome):
    return io.open(os.path.join(PASTA, nome + ".svg"), encoding="utf-8").read()


_limpo = lambda t: re.sub(r"<!--.*?-->|\n", "", t, flags=re.S)


def dos_jogos():
    return [n for n in _arquivos() if not n.startswith(("_", "cenario-"))]


def desenhos(jogos=True):
    """Os desenhos para o sprite. A tela de criar dispensa os dos jogos prontos."""
    r = [_limpo(_ler("_bichos"))]
    for n in _arquivos():
        if not n.startswith("cenario-"):
            continue
        partes = _ler(n).split("<!--FRENTE-->")
        if len(partes) != 2:
            raise SystemExit("build/capas/%s.svg: falta a marca <!--FRENTE-->" % n)
        r += ['<g id="%s%s">%s</g>' % (n, s, _limpo(p)) for s, p in zip(("", "-frente"), partes)]
    if jogos:
        r += ['<g id="capa-%s" stroke="none">%s</g>' % (n, _limpo(_ler(n))) for n in dos_jogos()]
    return "".join(r)


def js():
    return io.open(os.path.join(os.path.dirname(PASTA), "_capa.js"), encoding="utf-8").read()


def lugar_js():
    """A escolha do lugar pelo título, recortada de `_capa.js`."""
    return js().split("/*LUGAR>*/")[1].split("/*<LUGAR*/")[0]


def lugares():
    """Os cenários de dentro do jogo. O chapéu é o da capa: o primeiro grupo
    depois de FRENTE, levado da caixa dela para a do bichinho do jogo."""
    r = {}
    for a in sorted(glob.glob(os.path.join(os.path.dirname(PASTA), "..", "motor", "cenarios", "*.svg"))):
        nome = os.path.basename(a)[:-4]
        chapeu = _ler("cenario-" + nome).split("<!--FRENTE-->")[1].strip().split("\n")[0]
        if not re.match(r"<g>.*</g>$", chapeu):
            raise SystemExit("build/capas/cenario-%s.svg: o chapéu tem de ser o primeiro <g> depois de FRENTE" % nome)
        r[nome] = {"desenho": _limpo(io.open(a, encoding="utf-8").read()),
                   "chapeu": '<g transform="translate(32 36) scale(.485) translate(-120 -197)">%s</g>' % chapeu}
    return r
