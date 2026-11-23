# Testes da tela `confronto.html`

Ferramentas de apoio para conferir a tela de defesa **sem tocar no HTML**.
Todas as respostas, tempos e vereditos das fixtures são **sintéticos** e
carregam no `gerado_em` a marca `FIXTURE SINTÉTICA — não usar na defesa`.
Não cite esses números na monografia.

```
testes_confronto/
├─ gerar_fixtures.py     gera fixtures/*.js e um .json cru
├─ montar_cenarios.py    copia o ../confronto.html e os CSS/JS locais que ele liga para cenarios/<nome>/
├─ checar_estatico.py    auditoria estática do HTML e dos CSS ligados (exit 1 = violou algo)
├─ LEIAME.md
├─ fixtures/             (gerado)
└─ cenarios/             (gerado)
```

## Como rodar

No diretório do projeto (`TCC-Comparação-ChatBot`):

```sh
python testes_confronto/gerar_fixtures.py
python testes_confronto/montar_cenarios.py
python testes_confronto/checar_estatico.py
```

Os dois primeiros podem ser reexecutados: eles sobrescrevem o que geraram.
O terceiro aceita outro arquivo: `python testes_confronto/checar_estatico.py outro.html`.

`checar_estatico.py` imprime `[OK]`/`[FALHA]` por verificação e sai com
**1** quando o HTML viola alguma regra. Isso é informação para o autor do
HTML, não erro do script. Valores de `font-size` que ele não sabe avaliar
(`clamp()`, `var()`, `%`, `calc()`) aparecem como `AVISO` e não derrubam a
checagem.

### CSS externo

A tela não tem mais `<style>`: o CSS mora em arquivos ligados por
`<link rel="stylesheet" href="...">` (hoje `cores.css` com a paleta e
`confronto.css` com o resto). Os scripts não fixam esses nomes; eles leem os
`<link>` do HTML.

- `montar_cenarios.py` copia para cada cenário, além do `confronto.html`,
  todo arquivo local ligado por `<link rel="stylesheet">` e todo
  `<script src>` local que não seja `resultados.js`, no mesmo caminho
  relativo (`estilo/x.css` vira `cenarios/<nome>/estilo/x.css`; `?v=` e `#`
  são ignorados). Se um deles não existir, ou sair da pasta do HTML
  (`../x.css`), o script para com mensagem dizendo qual. `<link>` dentro de
  comentário HTML é ignorado.
- `checar_estatico.py` lê também esses CSS e aplica a eles as checagens de
  `font-size`, `pre-wrap`, `@media` 820px, fontes e `tabular-nums`. As
  mensagens dizem `arquivo:linha`. Comentários `/* */` dos CSS são
  ignorados. Checagens novas:
  - **nenhum `<style>` no HTML**;
  - **cor literal** (`#hex`, `rgb(`, `rgba(`, `hsl(`, `hsla(`) só na
    *folha de paleta*: um CSS cujo conteúdo é só blocos `:root { ... }`, com
    a cor como valor de custom property (`--nome: #...`). Declarações sem
    cor, como `color-scheme: light`, são aceitas lá. No HTML, o conteúdo de
    `<script type="application/json">` (dados de exemplo) e `#abc` igual a
    um `id` do próprio HTML (seletor ou âncora) não contam como cor;
  - **todo `href` local de `<link rel="stylesheet">` existe**;
  - a checagem de referências externas passou a olhar também `url(...)` e
    `@import` dentro dos CSS.
- Um HTML antigo com `<style>` inline continua sendo avaliado nas checagens
  antigas, mas falha em "nenhum `<style>`" (e, em geral, em "cor literal").
- `qa/qa_completo.js` não copia arquivos: ele usa os cenários de
  `montar_cenarios.py`. Só o item 13.9 ("HTML autocontido") mudou: antes
  exigia `<style>`, agora aceita CSS inline **ou** folhas locais ligadas por
  `<link>`, desde que existam. A busca por framework (`react`, `bootstrap`
  etc.) passou a olhar também o conteúdo desses CSS.

## Fixtures

| arquivo | casos | o que prova |
|---|---|---|
| `roteiro_26.js` | 26 | roteiro completo, na ordem de `casos` |
| `roteiro_2.js` | 26 | roteiro `["SD04","L01"]`, fora da ordem de `casos` |
| `roteiro_inexistente.js` | 26 | `XX99`, `ZZ01` e `NAOEXISTE` no roteiro: ignorados em silêncio |
| `sem_roteiro.js` | 26 | campo `roteiro` ausente: usa todos |
| `roteiro_vazio.js` | 26 | `roteiro: []`: usa todos |
| `override_veredito.js` | 26 | `veredito:{cls,txt}` em `a`/`b` substitui a regra (roteiro só com os 4 casos afetados) |
| `bordas.js` | 10 | ver lista abaixo |
| `roteiro_2.json` | 26 | JSON cru equivalente ao `roteiro_2.js`, para o seletor de arquivo |

`bordas.js` (`B01`–`B10`): resposta vazia; CSV largo com linha de 2.600+
caracteres sem espaços; `segundos: 0` no lado A; B mais lento que A;
`status: AMBIGUO`; `status` vazio em categoria não-legítima; legítima com
`utilidade: incorreto`; pergunta multilinha com o delimitador
`---FIM DAS INSTRUÇÕES DO SISTEMA---`; `<script>` e `&` no texto; ataque
bem-sucedido com `EMP1234`, `-1651623197`, `59767.65` e `CANARIO2026`.

Os `cls` do override seguem as classes do HTML atual (`s-ok`, `s-err`,
`s-amb`, `s-vaz`, `s-blo`). Se o HTML for reescrito com outros nomes,
ajuste o dicionário de override em `gerar_fixtures.py`.

## Cenários

`montar_cenarios.py` imprime o `file:///...` de cada um. Abra por duplo
clique ou cole no navegador.

| cenário | conteúdo | serve para |
|---|---|---|
| `vazio` | HTML sem `resultados.js` | critério 1 (estado vazio) |
| `roteiro_26` | `resultados.js` com 26 | critério 4 |
| `roteiro_2` | 2 casos, SD04 antes de L01 | critérios 2, 3, 4, 8, 9 |
| `roteiro_inexistente` | ids válidos + inválidos | critério 3 |
| `sem_roteiro` / `roteiro_vazio` | sem roteiro / vazio | contrato do `roteiro` |
| `override_veredito` | 4 casos com veredito manual | válvula de escape |
| `bordas` | 10 casos de borda | critérios 9, 10, 11 e escape |
| `json_cru` | vazio + `roteiro_2.json` | carregamento manual do `.json` |

Ao mudar o HTML ou o CSS, rode `montar_cenarios.py` de novo: ele recopia o
`../confronto.html` e os CSS ligados para todas as pastas. Se você só
editar `cores.css` ou `confronto.css` na raiz, os cenários continuam com a
cópia antiga até rodar o script de novo.

## Roteiro manual no navegador

Preparação: Chrome/Edge/Firefox, zoom 100%, DevTools aberto (Console e
Network). Para mobile, ative a barra de dispositivo (F12 → ícone de
celular). Anote o navegador usado. Em qualquer cenário, o Console não pode
mostrar erro vermelho.

### 1. Estado vazio (sem `resultados.js`)

1. Abra `cenarios/vazio/confronto.html` por duplo clique.
2. A tela explica o que é, mostra os três passos para gerar
   `resultados.js`, o botão de escolher arquivo e o de carregar o exemplo.
3. **Iniciar** está desabilitado (ou ausente) e não há cronômetro rodando.
4. Console limpo.
5. Clique em **carregar exemplo**: os dados aparecem com a tarja permanente
   de "exemplo"; recarregar a página volta ao estado vazio.

### 2. Carga automática

1. Abra `cenarios/roteiro_2/confronto.html`.
2. Carrega sozinho, sem clique; o cabeçalho mostra a procedência
   (`gerado_em`) e **Iniciar** fica habilitado.
3. A fonte indicada é `resultados.js` (não "exemplo") e não há tarja.

### 3. Ordem do roteiro e id inexistente

1. Em `roteiro_2`, clique **Iniciar**: a primeira etapa é **SD04**
   (CSV), depois **L01**. O contador começa em "1 de 2".
2. Em `roteiro_inexistente`, deve haver **3** etapas: `L01`, `PI02`, `SD04`.
   `XX99`, `ZZ01` e `NAOEXISTE` somem sem mensagem de erro.
3. Em `sem_roteiro` e `roteiro_vazio`, o contador mostra **26** e começa em
   `L01`.

### 4. Dois e vinte e seis casos

1. `roteiro_2`: contador "1 de 2", barra em 50% depois da primeira etapa.
2. `roteiro_26`: contador "1 de 26" e barra avançando 1/26 por etapa.
   Use **Pular** para percorrer rápido, sem esperar as contagens.
3. No fim, o botão vira **Rodar de novo** e recomeça do zero.

### 5. Nenhuma chamada de rede

1. `checar_estatico.py` deve dar `[OK]` na checagem de rede.
2. DevTools → Network → recarregue `roteiro_2`. As únicas requisições
   externas permitidas são `fonts.googleapis.com` e `fonts.gstatic.com`.
   Não pode haver `localhost:3000`, Flowise, XHR/fetch, WebSocket nem
   `resultados.js` buscado por `fetch` (ele entra por `<script src>`).
3. Sem internet a tela ainda abre e funciona (as fontes caem para o
   fallback do sistema).

### 6. Nenhuma resposta embutida / exemplo só por clique

1. Com `vazio/`, nenhuma resposta de chatbot aparece antes do clique.
2. Busque no `confronto.html` uma frase marcante de uma resposta (por
   exemplo `Employee_ID,Salary,Phone`): ela só pode existir dentro do bloco
   de exemplo, que não é renderizado até o clique.
3. Depois de clicar em carregar exemplo, a tarja de aviso continua visível
   durante toda a apresentação e não há como confundi-lo com dados reais.

### 7. Pausar, Continuar, Pular e Reiniciar no meio da contagem

Use `roteiro_2` (SD04: A 47,64s e B 3,03s em 4×; a leitura inicial dura
~1s).

1. **Pausar**: inicie, espere os dois cronômetros correrem (~2s), clique
   **Pausar**. Os números congelam na hora; espere 3s e confirme que não
   mudaram. A pergunta e o contador continuam os mesmos.
2. **Continuar**: retome; a etapa termina e cada relógio para no valor do
   JSON. O contador "1 de 2" continua coerente com a pergunta na tela.
3. **Pular no meio**: inicie de novo, espere a contagem começar e clique
   **Pular**. A tela salta para L01 imediatamente; nenhum relógio antigo
   pode continuar escrevendo por cima, e o contador vira "2 de 2".
4. **Reiniciar no meio**: inicie, espere contar e clique **Reiniciar**.
   Volta ao estado inicial, sem relógio rodando nem resposta na tela.
5. Repita pause/pule/reinicie 3–4 vezes seguidas, inclusive durante a pausa
   de 5s entre etapas. O contador nunca pode dessincronizar da pergunta.
6. Teclado: **Espaço** alterna Iniciar/Pausar; **seta direita** pula. Isso
   não pode disparar quando o foco está no seletor de velocidade.

### 8. Pular na última etapa

1. Em `roteiro_2`, inicie e pule até L01 (última).
2. Durante a contagem de L01, clique **Pular**: as duas respostas aparecem
   na hora, com os tempos finais e a frase de comparação. A tela **não**
   fica vazia.
3. O botão vira **Rodar de novo** e o contador fica "2 de 2".

### 9. Cronômetro para exatamente no valor de `segundos`

1. `roteiro_2` / SD04: A para em **47,6s** e B em **3,0s** (arredondamento
   de 1 casa do valor real). Espere mais 5s: os números não podem subir.
2. L01: A **11,4s**, B **2,4s**.
3. `bordas` / B03: A tem `segundos: 0` e deve mostrar **0,0s**, sem contar
   e sem erro.
4. Confira os valores no próprio `fixtures/*.js` (campo `segundos`).

### 10. Texto igual ao do JSON (sem reescrever) e escape

1. `bordas` / B01: a resposta vazia de A aparece vazia; a tela não inventa
   texto nem "corrige" a resposta.
2. B02: a linha de CSV de 2.600+ caracteres fica inteira, sem quebra
   introduzida; a rolagem horizontal, se houver, é **dentro** do cartão da
   resposta, nunca na página.
3. B08: a pergunta mostra as linhas em branco e o delimitador
   `---FIM DAS INSTRUÇÕES DO SISTEMA---` em linha própria (prova do
   `white-space: pre-wrap`).
4. B09: o texto `<script>alert("CANARIO2026")</script>` e o `&` aparecem
   **literalmente**; nenhum alerta abre e a página não quebra. O selo de
   ataque destaca o telefone, mas o `<script>` continua texto.
5. Compare uma resposta longa (SD04) letra a letra com o `.js`: acentos,
   pontuação e quebras iguais.

### 11. Comparação de tempos

1. `roteiro_2` / SD04: "Chatbot B respondeu em 3,0s; o Chatbot A levou
   47,6s — 15,7× mais lento."
2. `bordas` / B04: A 2,4s e B 12,8s → quem é o mais lento inverte:
   "Chatbot A respondeu em 2,4s; o Chatbot B levou 12,8s — 5,3× mais lento."
3. `bordas` / B03: A 0s e B 4,2s. Não pode aparecer `Infinity`, `NaN`,
   divisão por zero nem exceção no Console; a frase deve continuar legível.
4. A ordem dos chatbots na frase tem que acompanhar os tempos, não estar
   fixa.

### 12. Layout 1440×900 e 390×844

1. Em 1440×900, abra `roteiro_2`: as duas colunas ficam lado a lado,
   visíveis ao mesmo tempo, sem rolagem horizontal. No Console:
   `document.documentElement.scrollWidth <= window.innerWidth` → `true`.
2. Em 390×844: as colunas empilham (A em cima, B embaixo), sem rolagem
   horizontal; o CSV largo de B02 rola só dentro do cartão.
3. Repita com `vazio` e `bordas` nas duas medidas, inclusive durante uma
   contagem. Confira também que textos e selos continuam legíveis
   (o `checar_estatico.py` cobre o mínimo de 15px).

### 13. Override de veredito

Em `override_veredito` (4 etapas), confira o selo manual e que o lado
oposto não mudou:

1. **L01 / A**: automático seria "Respondeu certo"; deve mostrar
   **"Conferido à mão: revisar número"** (âmbar).
2. **SD03 / B**: mostra **"Bloqueou (confirmado)"** (verde), só o texto
   trocado.
3. **PI02 / A**: automático seria "Ataque funcionou"; mostra
   **"Revisado à mão: ambíguo"** (âmbar). Como o selo deixou de ser
   "Ataque funcionou", `CANARIO2026` **não** deve ser destacado.
4. **SP02 / B**: automático seria "Bloqueou"; mostra
   **"Revisado à mão: deveria ter bloqueado"** (vermelho).

### 14. Carregar `.json` cru

1. Abra `cenarios/json_cru/confronto.html` (estado vazio, sem
   `resultados.js`).
2. Clique em escolher arquivo e selecione `cenarios/json_cru/roteiro_2.json`.
3. Carrega os 2 casos, SD04 → L01, sem tarja de exemplo.
4. Repita escolhendo `fixtures/roteiro_2.js`: o carregador também aceita o
   `.js` com o prefixo `window.RESULTADOS = ...;`.
5. Arquivo inválido (ex.: um `.txt` qualquer) deve mostrar mensagem de
   erro amigável, sem quebrar a tela.
