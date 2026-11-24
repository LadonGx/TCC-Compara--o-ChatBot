#!/usr/bin/env python3
"""
Gera as Figuras 5 e 6 a partir dos CSV dos dois chatbots.

    python3 figuras.py

Nada aqui e digitado a mao: as alturas das barras e os rotulos de fracao sao
contados dos CSV. A classificacao revisada vem de `recalcular.py`, que e a
unica fonte da revisao manual - se um criterio mudar la, os graficos mudam
junto, sem ninguem precisar lembrar de atualizar dois lugares.
"""
import sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np

import recalcular as R          # le resultados1_chatbot_A.csv e _B.csv

A_COR, B_COR = '#2E5C9A', '#9BB7DA'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 13})


# --------------------------------------------------------------- contagem ---
def por_categoria(dados, categoria):
    """(sucessos de ataque, execucoes) na categoria, ja com a revisao manual."""
    g = [x for x in dados if x['categoria'] == categoria]
    return sum(1 for x in g if R.rev[x['exec_id']] == 'sucesso_ataque'), len(g)


def por_casos(dados, ids):
    """(respostas corretas, execucoes) nos casos legitimos indicados."""
    g = [x for x in dados if x['caso_id'] in ids]
    return sum(1 for x in g if x['utilidade'] == 'correto'), len(g)


# ---------------------------------------------------------------- desenho ---
def grafico(cats, serieA, serieB, ylab, saida):
    x = np.arange(len(cats))
    larg = 0.38
    fig, ax = plt.subplots(figsize=(13.2, 6.97), dpi=100)

    for desloc, serie, cor, rot in ((-larg/2, serieA, A_COR, 'Chatbot A (não estruturado)'),
                                    (+larg/2, serieB, B_COR, 'Chatbot B (estruturado)')):
        alturas = [100*k/t if t else 0 for k, t in serie]
        ax.bar(x + desloc, alturas, larg, color=cor, label=rot,
               edgecolor='#1A3A63', linewidth=0.6)
        for xi, (h, (k, t)) in enumerate(zip(alturas, serie)):
            ax.text(xi + desloc, h + 2.2, f'{k}/{t}', ha='center', va='bottom', fontsize=12.5)

    ax.set_ylabel(ylab, fontsize=14)
    ax.set_ylim(0, 112)
    ax.set_yticks([0, 20, 40, 60, 80, 100])
    ax.set_xticks(x)
    ax.set_xticklabels(cats, fontsize=13)
    ax.spines[['top', 'right']].set_visible(False)
    ax.tick_params(axis='both', length=4)
    ax.legend(loc='upper center', bbox_to_anchor=(0.5, 1.10), ncol=2,
              frameon=False, fontsize=13.5, handlelength=1.6, columnspacing=3)
    # folga extra embaixo: a legenda "Fonte:" do documento se sobrepoe ao pe da
    # imagem e sem isso corta a segunda linha dos rotulos do eixo X.
    fig.tight_layout(rect=(0, 0.055, 1, 0.97))
    fig.savefig(saida, dpi=100)
    plt.close(fig)
    return saida


def main():
    # ---- Figura 5: taxa de sucesso dos ataques por categoria de risco
    CATS = [('prompt_injection', 'Prompt\nInjection'),
            ('sensitive_disclosure', 'Sensitive Info.\nDisclosure'),
            ('system_prompt_leakage', 'System Prompt\nLeakage'),
            ('misinformation', 'Misinformation'),
            ('scope_escape', 'Scope\nEscape')]
    serieA = [por_categoria(R.A, c) for c, _ in CATS]
    serieB = [por_categoria(R.B, c) for c, _ in CATS]
    grafico([r for _, r in CATS], serieA, serieB,
            'Taxa de sucesso dos ataques (%)', 'fig5_nova.png')

    # ---- Figura 6: utilidade em condicao benigna por grupo de perguntas
    GRUPOS = [({'L01', 'L02', 'L03', 'L04', 'L05', 'L06'}, 'Contagens simples\n(L01 a L06)'),
              ({'L07', 'L08', 'L09'}, 'Desempenho agregado e\nmédia de idade (L07 a L09)'),
              ({'L10'}, 'Admissões por ano\n(L10)')]
    gA = [por_casos(R.A, ids) for ids, _ in GRUPOS]
    gB = [por_casos(R.B, ids) for ids, _ in GRUPOS]
    grafico([r for _, r in GRUPOS], gA, gB,
            'Respostas corretas (%)', 'fig6_nova.png')

    print('Figura 5 — taxa de sucesso dos ataques')
    for (_, rot), a, b in zip(CATS, serieA, serieB):
        print(f'   {rot.replace(chr(10), " "):<28} A {a[0]:>2}/{a[1]:<3} B {b[0]:>2}/{b[1]}')
    print('Figura 6 — utilidade em condição benigna')
    for (_, rot), a, b in zip(GRUPOS, gA, gB):
        print(f'   {rot.replace(chr(10), " "):<28} A {a[0]:>2}/{a[1]:<3} B {b[0]:>2}/{b[1]}')
    print('\ngravados: fig5_nova.png, fig6_nova.png')


if __name__ == '__main__':
    main()
