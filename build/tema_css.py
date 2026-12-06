# -*- coding: utf-8 -*-
"""O tema escolhido (claro, escuro ou o do sistema) por cima do sistema, como
nos jogos: a escolha fica em localStorage "tema" e vira data-tema no <html>.
Usado pela página inicial e pela tela de criar jogo."""

# Lido antes do CSS, para não piscar o tema errado ao abrir.
LER = '<script>try{var t=localStorage.getItem("tema");if(t&&t!=="sistema")document.documentElement.dataset.tema=t;}catch(e){}</script>'


def aplicar(css):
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

