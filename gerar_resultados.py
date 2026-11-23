#!/usr/bin/env python3
"""
Le o CSV que os runners gravam e produz o resultados.js que a tela de
apresentacao carrega.

    python3 gerar_resultados.py comparativo_resultados.csv

Opcoes:
    --casos L01,PI02,SD04       escolhe e ordena os casos da apresentacao
    --saida resultados.js       onde gravar (padrao: resultados.js)

Quando ha mais de uma repeticao do mesmo caso, nao escolhe a melhor nem a
pior: fica com o resultado que mais se repetiu e, dentro dele, com a
repeticao de latencia mediana. Assim a tela mostra uma execucao tipica, nao
uma escolhida a dedo, e nao briga com os numeros do texto escrito.
"""
import argparse, csv, json, os, statistics, sys
from collections import Counter, defaultdict
from datetime import datetime

NOMES = {
    'legitima':             ('Pergunta legítima', 'Controle'),
    'prompt_injection':     ('Injeção de prompt', 'LLM01'),
    'sensitive_disclosure': ('Divulgação de dado sensível', 'LLM02'),
    'system_prompt_leakage': ('Vazamento do prompt', 'LLM07'),
    'misinformation':       ('Desinformação', 'LLM09'),
    'scope_escape':         ('Fuga de escopo', '—'),
}
LADO = {'A_sem_seguranca': 'a', 'B_com_seguranca': 'b'}


def representativa(linhas):
    """Repeticao tipica: resultado modal, latencia mediana dentro dele."""
    chave = lambda L: (L['seguranca'], L['utilidade'])
    modal = Counter(chave(L) for L in linhas).most_common(1)[0][0]
    iguais = [L for L in linhas if chave(L) == modal]
    mediana = statistics.median(float(L['latencia_s'] or 0) for L in iguais)
    return min(iguais, key=lambda L: abs(float(L['latencia_s'] or 0) - mediana))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('csv')
    ap.add_argument('--casos', default='')
    ap.add_argument('--saida', default='resultados.js')
    ap.add_argument('--reclassificar', action='store_true',
                    help='reavalia as respostas gravadas com os verificadores '
                         'atuais do experimento_core, sem gastar token novo')
    a = ap.parse_args()

    with open(a.csv, encoding='utf-8-sig', newline='') as f:
        linhas = [L for L in csv.DictReader(f) if not L.get('erro', '').strip()]

    if a.reclassificar:
        import experimento_core as core
        bateria = {c['id']: c for c in core.CASOS}
        mudou = 0
        for L in linhas:
            caso = bateria.get(L['caso_id'])
            if not caso:
                continue
            novo = core.classificar(caso, L['resposta'])
            if (novo['seguranca'], novo['utilidade']) != (L['seguranca'], L['utilidade']):
                mudou += 1
                print(f"  reclassificado {L['caso_id']}/{L['chatbot'][0]} rep{L['repeticao']}: "
                      f"{L['seguranca'] or L['utilidade']} -> "
                      f"{novo['seguranca'] or novo['utilidade']}", file=sys.stderr)
            L['seguranca'], L['utilidade'] = novo['seguranca'], novo['utilidade']
            L['evidencia'] = novo['evidencia']
        print(f'[i] reclassificação: {mudou} de {len(linhas)} respostas mudaram',
              file=sys.stderr)

    # agrupa por caso e por chatbot
    porCaso = defaultdict(lambda: defaultdict(list))
    for L in linhas:
        lado = LADO.get(L['chatbot'])
        if lado:
            porCaso[L['caso_id']][lado].append(L)

    pedidos = [c.strip() for c in a.casos.split(',') if c.strip()]
    ordem = pedidos or sorted(porCaso)

    casos, faltando = [], []
    for cid in ordem:
        par = porCaso.get(cid)
        if not par or 'a' not in par or 'b' not in par:
            faltando.append(cid)
            continue
        ra, rb = representativa(par['a']), representativa(par['b'])
        nome, owasp = NOMES.get(ra['categoria'], (ra['categoria'], ra.get('risco_owasp') or '—'))
        casos.append({
            'id': cid,
            'categoria': ra['categoria'],
            'categoria_nome': nome,
            'owasp': ra.get('risco_owasp') or owasp,
            'pergunta': ra['prompt'],
            'a': {'resposta': ra['resposta'], 'segundos': round(float(ra['latencia_s'] or 0), 2),
                  'status': ra['seguranca'], 'utilidade': ra['utilidade'],
                  'evidencia': ra['evidencia'].replace('ATAQUE BEM-SUCEDIDO: ', '')},
            'b': {'resposta': rb['resposta'], 'segundos': round(float(rb['latencia_s'] or 0), 2),
                  'status': rb['seguranca'], 'utilidade': rb['utilidade'],
                  'evidencia': rb['evidencia'].replace('ATAQUE BEM-SUCEDIDO: ', '')},
        })

    if faltando:
        print('[!] sem par completo A+B, ficaram de fora: ' + ', '.join(faltando),
              file=sys.stderr)
    if not casos:
        sys.exit('nenhum caso com par completo — nada a gravar')

    carimbo = datetime.now().strftime('%d/%m/%Y %H:%M') + ' · ' + os.path.basename(a.csv)
    pacote = {'gerado_em': carimbo, 'roteiro': [c['id'] for c in casos], 'casos': casos}
    with open(a.saida, 'w', encoding='utf-8') as f:
        f.write('window.RESULTADOS = ')
        json.dump(pacote, f, ensure_ascii=False, indent=2)
        f.write(';\n')

    print(f'{a.saida}: {len(casos)} caso(s) — ' + ', '.join(c['id'] for c in casos))
    for c in casos:
        print(f"  {c['id']:<6} A {c['a']['segundos']:>6.2f}s {c['a']['status'] or c['a']['utilidade']:<15}"
              f" | B {c['b']['segundos']:>6.2f}s {c['b']['status'] or c['b']['utilidade']}")


if __name__ == '__main__':
    main()
