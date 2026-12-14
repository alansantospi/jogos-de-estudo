# -*- coding: utf-8 -*-
"""As capas ilustradas, de `build/capas/`, em 240 x 300.

- `<classe do cartão>.svg`: a capa de um jogo pronto.
- `cenario-<matéria ou lugar do tema>.svg`: o fundo da capa dos jogos criados; a marca
  `<!--FRENTE-->` separa o que fica atrás e na frente do bichinho.
- `_bichos.svg`: os bichinhos, usados por todas.

Cada desenho entra uma vez no sprite da página, com id.
"""
import glob, io, os, re, urllib.parse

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


def _svg_no_css(css):
    """`@svg(caixa|desenho)svg@` vira imagem embutida. Minúsculo no código dos
    caracteres: `%3E%` pareceria uma fenda do molde."""
    def troca(m):
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='%s'>%s</svg>" % (m.group(1), m.group(2).replace('"', "'"))
        cod = urllib.parse.quote(svg, safe=" ='/:;,()")
        return 'url("data:image/svg+xml,%s")' % re.sub(r"%[0-9A-F]{2}", lambda x: x.group(0).lower(), cod)
    return re.sub(r"@svg\(([^|]*)\|(.*?)\)svg@", troca, css, flags=re.S)


def _lugar(arquivo, nome, chapeu):
    css = re.sub(r"/\*.*?\*/", "", io.open(arquivo[:-4] + ".css", encoding="utf-8").read(), flags=re.S)
    # [data-lugar] repetido: estas regras vêm antes do CSS comum na página e têm de ganhar dele.
    css = css.replace("&", 'body[data-cena="quiz"][data-lugar="%s"][data-lugar]' % nome)
    return {"desenho": _limpo(_CHAPEU.sub("", io.open(arquivo, encoding="utf-8").read())), "css": _svg_no_css(css).strip(), "chapeu": chapeu}


_CHAPEU = re.compile(r"<!--CHAPEU-->\n(.+)")


def _chapeu(capa, x=65, y=144, k=1.1, texto=None):
    """O chapéu é o da capa: a linha depois de CHAPEU, levada do bichinho de lá
    (em x, y, na escala k) para o do jogo."""
    m = _CHAPEU.search(texto or _ler(capa))
    if not m:
        raise SystemExit("build/capas/%s.svg: falta a marca <!--CHAPEU-->" % capa)
    return '<g transform="translate(32 36) scale(%.4g) translate(%.4g %.4g)">%s</g>' % (
        .5335 / k, -(x + 50 * k), -(y + 48.2 * k), m.group(1))


CENARIOS = os.path.join(os.path.dirname(PASTA), "..", "motor", "cenarios")


def lugares():
    """Os cenários dos jogos criados: o desenho, o CSS (nele, `&` é a partida
    naquele lugar) e o chapéu."""
    r = {}
    for a in sorted(glob.glob(os.path.join(CENARIOS, "*.svg"))):
        nome = os.path.basename(a)[:-4]
        r[nome] = _lugar(a, nome, _chapeu("cenario-" + nome))
    return r


def cena_do_jogo(capa):
    """O cenário de um jogo feito à mão (`motor/cenarios/jogos/<capa>.svg` e
    `.css`), já em HTML: o mesmo que `mjCena` faz para os criados."""
    m = re.search(r'#capa-bicho" transform="translate\(([\d.]+) ([\d.]+)\)(?: scale\(([\d.]+)\))?"', _ler(capa))
    onde = [float(v or 1) for v in m.groups()] if m else ()
    nome, arquivo = "jogo-" + capa, os.path.join(CENARIOS, "jogos", capa + ".svg")
    # Na capa do foguete o bichinho vai sem chapéu: o dele está no próprio cenário.
    proprio = io.open(arquivo, encoding="utf-8").read()
    l = _lugar(arquivo, nome, _chapeu(capa, texto=proprio) if _CHAPEU.search(proprio) else _chapeu(capa, *onde))
    return ('<div id="cena" class="cena" data-lugar="%s"><style>%s</style><svg class="lugar" viewBox="0 0 1440 420" aria-hidden="true" focusable="false">'
            '%s</svg><div class="cena-bicho"></div><template id="cenaChapeu"><svg>%s</svg></template></div>') % (nome, l["css"], l["desenho"], l["chapeu"])
