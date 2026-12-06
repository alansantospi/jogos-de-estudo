# -*- coding: utf-8 -*-
"""Monta a página inicial: perfis, histórico e conta.

O índice é o único lugar que enxerga as quatro matérias, então é ali que
moram o seletor de aluno e o histórico. Ele lê o localStorage dos quatro
jogos — mesma origem — em vez de manter uma cópia própria.
"""
import io, json, re, sys
sys.path.insert(0, "build")
import icons, diversao

USADOS = ["livro", "terra", "prensa", "nota", "regua", "letras", "globo", "comida", "lupa", "mais",
          "controle", "relogio", "pessoa", "som", "mudo", "tema", "sol", "lua", "expandir", "encolher", "check", "porta", "remendo"]
# O álbum e o aviso de dias seguidos: os desenhos das figurinhas.
USADOS += sorted(diversao.icones() - set(USADOS))

SPRITE = {
 "livro": '<path d="M4 5.5A2 2 0 0 1 6 4h6v15H6a2 2 0 0 0-2 1.5z"/><path d="M20 5.5A2 2 0 0 0 18 4h-6v15h6a2 2 0 0 1 2 1.5z"/>',
 "terra": '<circle cx="12" cy="12" r="8.5"/><path d="M4 9.5c3 1.5 5 .5 7 1.5s1.5 3.5 3 4 3-1 4.5-.5"/>',
 "prensa": '<path d="M5 4h14v6H5z"/><path d="M7 10v3h10v-3"/><path d="M4 16h16"/><path d="M8 20h8"/><path d="M12 16v4"/>',
 "nota": '<path d="M9 18V5l10-2v13"/><ellipse cx="6.5" cy="18" rx="2.5" ry="2"/><ellipse cx="16.5" cy="16" rx="2.5" ry="2"/>',
 "letras": '<path d="M3 18 7.5 6l4.5 12M4.5 14h6"/><path d="M15 18V9h3a2.5 2.5 0 0 1 0 5h-3"/>',
 "globo": '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5a13 13 0 0 1 0 17a13 13 0 0 1 0-17z"/>',
 "comida": '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',
 "mais": icons._P["mais"],
 # A barra de baixo, no celular: os mesmos desenhos da tela de criar.
 "controle": icons._P["controle"], "relogio": icons._P["relogio"], "pessoa": icons._P["pessoa"],
 "lupa": '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
 "regua": '<rect x="2" y="7" width="20" height="10" rx="1.5" transform="rotate(-8 12 12)"/><path d="M6.5 9v3M10.5 8.5v4M14.5 8v3M18.5 7.5v4"/>',
}

html = io.open("build/_inicio.html", encoding="utf-8").read()
tokens = io.open("build/_inicio_tokens.css", encoding="utf-8").read()
extra = io.open("build/_inicio_extra.css", encoding="utf-8").read()
js = io.open("build/_inicio.js", encoding="utf-8").read()
conta = io.open("build/_conta.js", encoding="utf-8").read()
provas = io.open("build/_provas.js", encoding="utf-8").read()
missoes = json.load(io.open("build/missoes.json", encoding="utf-8"))

for n in USADOS:
    SPRITE.setdefault(n, icons._P[n])

sprite = "".join('<symbol id="i-%s" viewBox="0 0 24 24">%s</symbol>' % (n, SPRITE[n]) for n in USADOS)

def _selos(tokens):
    """O selo de matéria leva texto branco no claro e o fundo escuro no escuro
    (`_inicio_extra.css`). Mede cada matéria nos dois temas: o branco sobre a
    cor clareada do escuro já passou despercebido, com 1,6:1."""
    import contraste
    corte = tokens.index("@media (prefers-color-scheme:dark)")
    par = lambda bloco: dict(re.findall(r"--([a-z-]+):(oklch\([^)]*\))", bloco))
    claro, escuro = par(tokens[:corte]), par(tokens[corte:])
    fundo = contraste.parse(escuro["fundo"])
    ruins = []
    for nome in sorted(escuro):
        if nome in ("fundo", "carta", "risco", "texto", "texto-2") or nome.startswith("alt-"):
            continue
        for tema, texto, cor in (("claro", (1.0, 1.0, 1.0), claro.get(nome)), ("escuro", fundo, escuro[nome])):
            r = contraste.razao(texto, contraste.parse(cor)) if cor else 99
            if r < 4.5:
                ruins.append("%s no %s: %.2f:1" % (nome, tema, r))
    if ruins:
        raise SystemExit("selo de matéria abaixo de 4,5:1 — " + "; ".join(ruins))

_selos(tokens)

def _tema(css):
    """O tema escolhido vale por cima do sistema, como nos jogos: cada bloco
    `@media (prefers-color-scheme:dark){…}` vira o mesmo, valendo só sem
    "claro" escolhido, mais uma cópia que vale com "escuro" escolhido."""
    def prefixar(corpo, pre):
        saida, i = [], 0
        while True:
            a = corpo.find("{", i)
            if a < 0: break
            f = corpo.index("}", a)
            sels = [x.strip() for x in corpo[i:a].split(",")]
            # :root ganha o peso do prefixo (vence o claro); o resto fica com o
            # peso de antes, dentro de :where, para não passar por cima do que
            # já vencia (o branco dos desenhos nos cartões).
            sels = [pre + x[5:] if x.startswith(":root") else ":where(" + pre + ") " + x for x in sels if x]
            saida.append(",".join(sels) + corpo[a:f + 1])
            i = f + 1
        return "".join(saida)
    marca, saida, i = "@media (prefers-color-scheme:dark){", [], 0
    while True:
        a = css.find(marca, i)
        if a < 0:
            saida.append(css[i:]); break
        n, j = 1, a + len(marca)
        while n:
            n += {"{": 1, "}": -1}.get(css[j], 0); j += 1
        corpo = css[a + len(marca):j - 1]
        saida.append(css[i:a] + marca + prefixar(corpo, ':root:not([data-tema="claro"])') + "}"
                     + prefixar(corpo, ':root[data-tema="escuro"]'))
        i = j
    return "".join(saida) + ':root[data-tema="escuro"]{color-scheme:dark}:root[data-tema="claro"]{color-scheme:light}'

html = html.replace("/*TOKENS*/", _tema(tokens + extra) + diversao.bicho_css())
html = html.replace("/*SPRITE*/", sprite)
html = html.replace("/*MISSOES*/", "const MISSOES = " + json.dumps(missoes, ensure_ascii=False) + ";")
# As cores dos jogos criados: as mesmas com que `_montar_jogo.js` os monta.
montar = io.open("build/_montar_jogo.js", encoding="utf-8").read()
cores = re.search(r"/\*CORES>\*/.*?/\*<CORES\*/", montar, re.S)
if not cores:
    raise SystemExit("build/_montar_jogo.js: não achei o bloco /*CORES>*/ ... /*<CORES*/")
html = html.replace("/*JS*/", cores.group(0) + "\n" + diversao.conquistas_js() + diversao.tempo_js() + diversao.bicho_js() + provas + js + conta)

io.open("index.html", "w", encoding="utf-8").write(html)
print("  %-24s perfis, historico e conta (%d KB)" % ("index", len(html) // 1024))
