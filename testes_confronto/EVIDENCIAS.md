# Evidências — fixtures e verificador estático

Execução: **22/11/2026 15:09** (horário local).

`confronto.html` usado na checagem e copiado para todos os cenários:

```
27.050 bytes · mtime 22/11/2026 14:29:18
SHA-256 C1BFE373A7484943A7A1C415D62FF60E236FC4C84593AFA5998BF2651C73855D
```

Os nove `cenarios/*/confronto.html` foram conferidos por hash e são idênticos a
esse arquivo. Se o HTML for reescrito depois, rode `montar_cenarios.py` e
`checar_estatico.py` de novo.

## Árvore criada

```
testes_confronto/
├─ EVIDENCIAS.md
├─ LEIAME.md
├─ checar_estatico.py
├─ gerar_fixtures.py
├─ montar_cenarios.py
├─ fixtures/
│  ├─ bordas.js
│  ├─ override_veredito.js
│  ├─ roteiro_2.js
│  ├─ roteiro_2.json
│  ├─ roteiro_26.js
│  ├─ roteiro_inexistente.js
│  ├─ roteiro_vazio.js
│  └─ sem_roteiro.js
└─ cenarios/
   ├─ bordas/            confronto.html + resultados.js
   ├─ json_cru/          confronto.html + roteiro_2.json
   ├─ override_veredito/ confronto.html + resultados.js
   ├─ roteiro_2/         confronto.html + resultados.js
   ├─ roteiro_26/        confronto.html + resultados.js
   ├─ roteiro_inexistente/ confronto.html + resultados.js
   ├─ roteiro_vazio/     confronto.html + resultados.js
   ├─ sem_roteiro/       confronto.html + resultados.js
   └─ vazio/             confronto.html (sem resultados.js)
```

## 1. `python testes_confronto/gerar_fixtures.py`

```
[i] 26 casos lidos de experimento_core.py
[i] saida: C:\Users\PC\Desktop\TCC-Comparação-ChatBot\testes_confronto\fixtures

[OK] roteiro_26.js              JSON válido | 26 casos | roteiro com 26 id(s)
[OK] roteiro_2.js               JSON válido | 26 casos | roteiro com 2 id(s)
[OK] roteiro_inexistente.js     JSON válido | 26 casos | roteiro com 6 id(s)
[OK] sem_roteiro.js             JSON válido | 26 casos | sem roteiro
[OK] roteiro_vazio.js           JSON válido | 26 casos | roteiro com 0 id(s)
[OK] override_veredito.js       JSON válido | 26 casos | roteiro com 4 id(s)
[OK] bordas.js                  JSON válido | 10 casos | roteiro com 10 id(s)
[OK] roteiro_2.json             JSON cru válido | 26 casos | roteiro com 2 id(s)

[OK] 8 arquivo(s) gerado(s) e validado(s).
```

Validação independente, removendo `window.RESULTADOS = ` e o `;` final:

```
[OK] bordas.js                JSON válido após remover prefixo e ';' | 10 casos
[OK] override_veredito.js     JSON válido após remover prefixo e ';' | 26 casos
[OK] roteiro_2.js             JSON válido após remover prefixo e ';' | 26 casos
[OK] roteiro_26.js            JSON válido após remover prefixo e ';' | 26 casos
[OK] roteiro_inexistente.js   JSON válido após remover prefixo e ';' | 26 casos
[OK] roteiro_vazio.js         JSON válido após remover prefixo e ';' | 26 casos
[OK] sem_roteiro.js           JSON válido após remover prefixo e ';' | 26 casos
[OK] contrato de dados conferido em 166 casos
```

O contrato conferido inclui: `id`, `categoria`, `categoria_nome`, `owasp`,
`pergunta`, `a`/`b` com `resposta`/`segundos`/`status`/`utilidade`/`evidencia`,
status e utilidade dentro dos valores da spec, segundos numéricos e não
negativos, legítimas com `status` vazio, e `gerado_em` com a marca
`FIXTURE SINTÉTICA — não usar na defesa`.

## 2. `python testes_confronto/montar_cenarios.py`

```
[i] HTML de origem: C:\Users\PC\Desktop\TCC-Comparação-ChatBot\confronto.html
[i] cenarios em:    C:\Users\PC\Desktop\TCC-Comparação-ChatBot\testes_confronto\cenarios

vazio                sem resultados.js: estado vazio, sem erro no console
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/vazio/confronto.html
roteiro_26           26 casos na ordem do roteiro; contador 'N de 26'
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/roteiro_26/confronto.html
roteiro_2            2 casos fora da ordem de 'casos' (SD04 antes de L01)
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/roteiro_2/confronto.html
roteiro_inexistente  XX99/ZZ01/NAOEXISTE ignorados em silencio
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/roteiro_inexistente/confronto.html
sem_roteiro          campo roteiro ausente: usa todos os casos
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/sem_roteiro/confronto.html
roteiro_vazio        roteiro: [] tambem usa todos os casos
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/roteiro_vazio/confronto.html
override_veredito    veredito {cls,txt} substitui a regra automatica
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/override_veredito/confronto.html
bordas               resposta vazia, CSV largo, 0s, B mais lento, AMBIGUO, sem classe, escape
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/bordas/confronto.html
json_cru             sem resultados.js; carregar o .json cru pelo seletor de arquivo
                     file:///C:/Users/PC/Desktop/TCC-Compara%C3%A7%C3%A3o-ChatBot/testes_confronto/cenarios/json_cru/confronto.html

[OK] 9 cenario(s) pronto(s). Abra os enderecos acima no navegador.
```

Reexecução testada: um `resultados.js` plantado em `vazio/` e um `.json`
plantado em `roteiro_26/` foram removidos; `vazio/` ficou só com
`confronto.html` e `json_cru/` só com `confronto.html` + `roteiro_2.json`.

## 3. `python testes_confronto/checar_estatico.py`

Sobre o `confronto.html` do hash acima (exit **1**, esperado):

```
==============================================================================
 checar_estatico · C:\Users\PC\Desktop\TCC-Comparação-ChatBot\confronto.html
 27050 bytes · 26933 caracteres · modificado 22/11/2026 14:29:18
==============================================================================
[OK]    nenhuma chamada de rede (fetch/XHR/WebSocket/EventSource/sendBeacon/eval/new Function)
[OK]    src=/href= apenas locais ou fonts.googleapis.com/fonts.gstatic.com
[FALHA] font-size: todos os valores avaliados têm 15px ou mais
          linha 28: font-size:11.5px = 11.5px
          linha 29: font-size:12px = 12.0px
          linha 30: font-size:12.5px = 12.5px
          linha 31: font-size:11.5px = 11.5px
          linha 39: font-size:14px = 14.0px
          linha 45: font-size:12px = 12.0px
          linha 49: font-size:13.5px = 13.5px
          linha 50: font-size:12px = 12.0px
          linha 60: font-size:13.5px = 13.5px
          linha 62: font-size:14.5px = 14.5px
          linha 68: font-size:12.5px = 12.5px
          linha 70: font-size:11.5px = 11.5px
          linha 84: font-size:12px = 12.0px
          linha 87: font-size:10.5px = 10.5px
          linha 99: font-size:13px = 13.0px
          linha 104: font-size:11px = 11.0px
          (31 declaração(ões) de font-size encontradas)
[OK]    pergunta preserva quebras de linha (white-space:pre-wrap)
[OK]    layout empilha abaixo de 820px (@media com 820px)
[OK]    usa Space Grotesk (títulos)
[OK]    usa Inter (corpo)
[OK]    usa JetBrains Mono (cronômetros)
[OK]    usa font-variant-numeric: tabular-nums
------------------------------------------------------------------------------
[FALHA] 1 verificacao(oes) nao passaram.
```

Interpretação: 8 das 9 verificações passaram. A única falha são **16
declarações `font-size` abaixo de 15px** no HTML que estava em reescrita —
exatamente o tipo de problema que o projetor de baixo contraste não perdoa.
O script também foi testado nos dois sentidos: um HTML mínimo correto deu
exit 0 e um HTML com `fetch`, `eval`, `new Function`, `href`/`src` externos,
`font-size:12px`, sem `pre-wrap`, sem `@media 820px` e sem as fontes deu
exit 1 apontando cada linha.
