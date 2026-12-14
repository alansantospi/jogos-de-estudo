# -*- coding: utf-8 -*-
"""O que deixa o jogo mais divertido e é igual nos dois motores: o mascote,
os dias seguidos e as figurinhas. Mora em motor/ (conquistas.js,
diversao.js, diversao.css) e entra no lugar de <!--%DIVERSAO%--> nos
moldes. A página inicial usa só conquistas.js, para desenhar o álbum."""
import io, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARCA = "<!--%DIVERSAO%-->"


def _ler(nome):
    return io.open(os.path.join(RAIZ, "motor", nome), encoding="utf-8").read()


def conquistas_js():
    return _ler("conquistas.js")


def bicho_js():
    """O desenho do bichinho e a escolha dele: nos jogos e no álbum."""
    return _ler("bicho.js")


def bicho_css():
    """O bichinho, a figurinha e as formas do fundo: o visual que os jogos e a página inicial dividem."""
    return _ler("bicho.css") + _ler("figurinha.css") + _ler("formas.css")


def tempo_js():
    """haQuanto: datas em palavras ("há 3 dias") na página inicial e na de criar."""
    return _ler("tempo.js")


def icones():
    """Os desenhos que as figurinhas e os avisos usam: o sprite de cada
    página precisa deles, e o `href` montado em JS não aparece para a busca
    por `href="#i-…"` que escolhe o sprite."""
    return set(re.findall(r'ic: "([a-z-]+)"', conquistas_js())) | {"fogo", "estrela"}


def envio_js():
    """A partida sobe para a conta assim que termina (DADOS.md): leva a URL e
    a chave pública da conta, recortadas de build/_conta.js."""
    conta = io.open(os.path.join(RAIZ, "build", "_conta.js"), encoding="utf-8").read()
    m = re.search(r"^const CONTA = \{.*?^\};", conta, re.S | re.M)
    if not m:
        raise SystemExit("build/_conta.js: não achei a declaração const CONTA = {...};")
    # Com nome próprio: jogar.html já declara CONTA e escreve o jogo na mesma janela.
    return _ler("envio.js").replace("/*%CONTA%*/", "const CONTA_ENVIO = (function(){ " + m.group(0) + " return CONTA; })();")


def embutir(molde):
    if molde.count(MARCA) != 1:
        raise SystemExit("molde sem %s (ou com mais de um)" % MARCA)
    bloco = ("<style>" + bicho_css() + _ler("diversao.css") + _ler("cenario.css") + "</style>\n<script>"
             + conquistas_js() + "\n" + bicho_js() + "\n" + _ler("diversao.js") + "\n" + _ler("cenario.js") + "\n"
             + _ler("progresso.js") + "\n" + envio_js() + "</script>")
    return molde.replace(MARCA, bloco)
