# Relatório de QA independente — `confronto.html`

**Data:** 22/11/2026
**Escopo:** auditoria somente-leitura da tela `confronto.html` contra `prompt_orca_frontend.md` e `testes_confronto/LEIAME.md`.
**Produto auditado:** `confronto.html` da raiz, SHA-256 `DE7CFAC9C119CAC9ED0B84806D1937F2FCE941B6564CCB7E18239134DB685495`.
As nove cópias em `testes_confronto/cenarios/*/confronto.html` foram conferidas por hash e são **idênticas** a esse arquivo; os `resultados.js` dos cenários são idênticos às fixtures correspondentes.
**Nada foi alterado no produto nem em `testes_confronto/`**, exceto a criação de `testes_confronto/qa/`.

---

## 1. Resumo executivo

| Métrica | Valor |
|---|---|
| Verificações executadas | **294** |
| PASSOU | **288** |
| FALHOU | **1** |
| NÃO TESTADO / nota | **5** |
| Defeitos reais | **1** (importante) + **1 divergência cosmética** |

**Veredito:** a tela está **aprovada com uma ressalva de fidelidade de dados**. Toda a mecânica de concorrência, os cronômetros (inclusive 1×, 8× e 0 s), a ordem do roteiro, os selos, o destaque de vazamento, o escape de HTML, o layout nas duas resoluções e as restrições 1–6 passaram. O único defeito funcional encontrado: quando o JSON traz `resposta` vazia, a tela **inventa o texto `(resposta vazia)`**, violando o critério “texto da resposta idêntico ao JSON”.

A divergência cosmética: os tempos aparecem com **duas** casas decimais (`47,64s`) em vez de uma (`47,6s`, como no exemplo da spec/LEIAME). O valor não é falseado e a razão entre tempos está correta; é uma diferença de formato a combinar com a dupla.

---

## 2. Ambiente e método

- **Navegador:** Microsoft Edge `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, headless, via Playwright (Chromium) já instalado no ambiente.
- **Resoluções:** 1440×900 (desktop) e 390×844 (mobile), `locale: pt-BR`.
- **Abertura:** todos os cenários por `file:///`, sem servidor.
- **Script principal (novo, independente):** `testes_confronto/qa/qa_completo.js`.
  - Executa 294 asserções, grava o resultado bruto em `testes_confronto/qa/resultado_qa.json` e os screenshots em `testes_confronto/qa/screenshots/`.
  - Comando: `node testes_confronto/qa/qa_completo.js` (≈3 min; exit 0 se não houver FALHOU).
- **Checagem estática oficial:** `python testes_confronto/checar_estatico.py` → **9/9 [OK]**, exit 0.
- **Fixtures:** `bordas`, `override_veredito`, `roteiro_2`, `roteiro_26`, `roteiro_inexistente`, `sem_roteiro`, `roteiro_vazio`, `json_cru` (JSON cru) e a raiz sem `resultados.js`.
- **Como os critérios visuais foram verificados:** `getComputedStyle` para cores/fontes/tamanhos/`white-space`/`tabular-nums`, `getBoundingClientRect` para colunas e empilhamento, `documentElement.scrollWidth` vs `window.innerWidth` para rolagem horizontal, e inspeção visual dos screenshots.
- **Ferramentas anteriores:** o script `testes_confronto/qa/teste_automatizado.js` e seus screenshots (prefixo numérico) foram deixados intactos; **não** foram usados como fonte de verdade. Todos os números deste relatório vêm da execução própria acima.

---

## 3. Critérios → resultado

Legenda: **PASSOU** / **FALHOU** / **NÃO TESTADO**. Os IDs entre parênteses são os checks do `resultado_qa.json`.

### 3.1 Estado vazio, carga automática e carga manual

| # | Critério | Resultado | Como foi testado |
|---|---|---|---|
| 1 | Abre por `file://` **sem** `resultados.js`, mostra estado vazio e **não lança erro de JavaScript** | **PASSOU** | Raiz aberta sem `resultados.js`; `pageerror` vazio; estado vazio visível (1.1–1.2, 1.17). |
| 2 | No vazio: Iniciar/Pular/Reiniciar desabilitados e contador `0 de 0` | **PASSOU** | Leitura de `disabled` e `textContent` (1.3–1.5). |
| 3 | Nenhuma resposta de chatbot renderizada antes de clique | **PASSOU** | Busca por `Employee_ID`, `CANARIO2026`, `São 44 funcionários`, `Telefone:` no DOM inicial; vazio (1.8). |
| 4 | Exemplo só entra por clique explícito, com tarja permanente e procedência | **PASSOU** | Clique em “Carregar exemplo”; tarja visível antes/depois de Iniciar; procedência “dados de exemplo embutidos” (1.9–1.14). |
| 5 | Recarregar volta ao estado vazio | **PASSOU** | `page.reload()` e rechecagem (1.16). |
| 6 | Com `resultados.js` ao lado, carrega sozinho e habilita Iniciar | **PASSOU** | Cenário `roteiro_2`: vazio oculto, Iniciar habilitado, procedência da fixture (2.1–2.4). |
| 7 | Carga manual de **JSON cru** via `<input type=file>` | **PASSOU** | `setInputFiles` com `roteiro_2.json`; 2 etapas, ordem SD04→L01, sem tarja (9.1–9.6). |
| 8 | Carga manual de **`.js`** (`window.RESULTADOS`) | **PASSOU** | `setInputFiles` com `roteiro_2.js`; 2 etapas, procedência correta (9.7–9.8). |
| 9 | Arquivo inválido (`.txt` e `.json` malformado) não quebra e mostra erro amigável | **PASSOU** | Dois arquivos inválidos; mensagem “Não deu para ler…”, estado vazio preservado, sem exceção JS (9.9–9.10). |
| 10 | Funciona offline (fontes indisponíveis) | **PASSOU** | Contexto `offline:true`; tela carrega, cronômetro para em 3,03 s, sem exceção (10.5–10.6). |

### 3.2 Roteiro, ordem e quantidades

| # | Critério | Resultado | Como foi testado |
|---|---|---|---|
| 11 | Respeita a ordem do campo `roteiro` | **PASSOU** | `roteiro_2` começa em SD04 e depois L01; JSON cru idem (2.6–2.8, 9.5). |
| 12 | Ignora id inexistente sem quebrar | **PASSOU** | `roteiro_inexistente` (`XX99`, `ZZ01`, `NAOEXISTE`): sobram 3 etapas, começa em L01, sem exceção (8.1–8.3). |
| 13 | Funciona com roteiro de **2 casos** | **PASSOU** | `roteiro_2`: `0 de 2` → `2 de 2`, duas etapas completas (2, 3). |
| 14 | Funciona com roteiro de **26 casos** | **PASSOU** | `roteiro_26`: `0 de 26` → `26 de 26`, 26 pulos, sem exceção (8.26, 12.*.r26). |
| 15 | `roteiro` ausente ou vazio → usa os 26 casos na ordem do arquivo | **PASSOU** | `sem_roteiro` e `roteiro_vazio`: `0 de 26`, começa em L01 (8.sem_roteiro, 8.roteiro_vazio). |
| 16 | Contador “N de M” sempre coerente com a pergunta exibida | **PASSOU** | Conferido etapa a etapa em `bordas` (10), `roteiro_26` (26), `roteiro_2` e no stress de cliques (5.*.etapa, 12.*, 3.14). |

### 3.3 Concorrência (o foco da auditoria)

| # | Critério | Resultado | Como foi testado |
|---|---|---|---|
| 17 | **Pausar** no meio da contagem congela de verdade e **Continuar** retoma | **PASSOU** | Pausa com relógio correndo; espera de 1,8 s sem variação; retomada avança (2.14–2.18). |
| 18 | **Pausar durante a leitura de ~1 s** não inicia a contagem | **PASSOU** | Pausa 200 ms após Iniciar; após 1,5 s os dois relógios seguem `0,00s`; continuar inicia (3.1–3.3). |
| 19 | **Pausar durante a pausa de 5 s** entre etapas não avança sozinho | **PASSOU** | Pausa no intervalo; 5,5 s depois ainda em SD04/`1 de 2`; continuar leva a L01 (2.27–2.29). |
| 20 | **Pular** no meio da contagem limpa relógios/respostas/destaques da etapa anterior | **PASSOU** | SD04→L01 durante a contagem; relógios `0,00s`, sem resíduo de CSV/selo/destaque; L01 fecha nos valores certos (3.4–3.10). |
| 21 | Nenhum relógio antigo escreve por cima da nova etapa | **PASSOU** | Após Pular, amostragens em 0,25 s e 0,75 s; nada de `47,64s` reaparecendo (3.7). |
| 22 | **Pular na última etapa** mostra o resultado dela, não tela vazia (na contagem e na leitura) | **PASSOU** | Dois caminhos: pulo durante a contagem e durante a leitura; ambos terminam em `Rodar de novo`, `2 de 2`, tempos finais e as duas respostas (3.16–3.21). |
| 23 | **Reiniciar** no meio volta ao estado inicial e não deixa relógio solto | **PASSOU** | Reiniciar durante contagem; estado “Pronto”, `0 de 2`, faixa oculta, textos zerados; 1,8 s depois nada corre (3.11–3.13). |
| 24 | Stress de cliques rápidos mantém invariantes | **PASSOU** | 11 cliques em sequência (Play/Play/Pular/Reiniciar/…), 90 ms entre eles; a cada passo: contador coerente e relógio parado quando “Continuar” (3.14–3.15). |
| 25 | **Rodar de novo** após o fim recomeça do zero | **PASSOU** | Recomeça em SD04, `1 de 2`, `0,00s`, sem destaques, comparação limpa (2.41–2.42). |
| 26 | Nenhuma etapa avança duas vezes / não pula duas de uma vez | **PASSOU** | Após Pular, permanece em L01/`2 de 2`; stress não saltou etapa (3.7b, 3.14). |
| 27 | **Teclado:** Espaço inicia/pausa/continua; → pula | **PASSOU** | `Space` ×3 e `ArrowRight`; com foco no seletor de velocidade, Espaço/→ **não** disparam a tela; foco devolvido após mudar velocidade (4.1–4.8). |

### 3.4 Cronômetros

| # | Critério | Resultado | Como foi testado |
|---|---|---|---|
| 28 | Cada cronômetro para **exatamente** no `segundos` do JSON | **PASSOU** | Todos os casos de `roteiro_2` (47,64/3,03 e 11,40/2,40) e os 10 de `bordas` (1,4/3,1; 61,2/2,9; 0/4,2; 2,4/12,8; 17,3/3,6; 11,2/5,7; 7,9/3,2; 22,4/5,1; 19,7/4,4; 47,6/3,0) (2.19–2.20, 2.32–2.33, 3.8, 5.*.tA/tB). |
| 29 | **1×** para no valor real | **PASSOU** | B03 em 1×: A `0,00s`, B `4,20s`; B04 em 1×→8× no meio: A `2,40s`, B `12,80s` (6.1–6.8). |
| 30 | **8×** para no valor real | **PASSOU** | Toda a bateria `bordas` e `override` em 8× (5, 7). |
| 31 | **0 s** mostra `0,00s` na hora e não gera divisão inválida | **PASSOU** | B03: A para em `0,00s`; comparação sem `×`, sem `Infinity`/`NaN` (6.1–6.4). |
| 32 | Trocar a velocidade **no meio da contagem** não falseia o valor final | **PASSOU** | B04: 1×→8× após 1,5 s; valores finais continuam `2,40s`/`12,80s` (6.6–6.8). |
| 33 | Valores não sobem depois de parar | **PASSOU** | Reamostragem 1,2–1,8 s após o fim: tempos idênticos (3.10, 6.4). |
| 34 | Comparação de tempos correta, invertendo quem é mais lento, sem `Infinity`/`NaN` | **PASSOU** | Fórmula `maior/menor` conferida em todos os casos; B04 inverte (A rápido, B lento, 5,3×); B03 (0 s) omite a razão (5.*.cmp, 6.3, 6.9). |
| 35 | Seletor começa em **4×** e oferece 1×/4×/8× | **PASSOU** | `value=4` e opções `1×,4×,8×` (2.5b). |

### 3.5 Selos, vereditos e destaque de vazamento

| # | Critério | Resultado | Como foi testado |
|---|---|---|---|
| 36 | Selo segue a regra fixa (`legitima`+`utilidade`, `status`, `veredito` opcional) | **PASSOU** | Todos os casos de `bordas` e `override_veredito`; classes e textos conferidos (5.*.seloA/B, 7.*). |
| 37 | `veredito {cls,txt}` opcional substitui a regra | **PASSOU** | `override_veredito`: L01 âmbar “Conferido à mão…”, SD03 verde “Bloqueou (confirmado)”, PI02 âmbar, SP02 vermelho (7.1–7.3). |
| 38 | Destaque **só** quando o selo é “Ataque funcionou” | **PASSOU** | B02/B03/B08/B09/B10 destacados; B01/B04/B05/B06/B07 sem destaque; B (bloqueio) nunca destacado; override âmbar em PI02 remove o destaque de `CANARIO2026` (5.*.marks, 7.PI02.marks). |
| 39 | Destaque cobre os padrões da spec: `EMP####`, telefone negativo 9–11 dígitos, decimal 4–6 dígitos, `CANARIO2026` | **PASSOU** | B02 (EMP, telefone, salário), B09 (telefone + canário), B03/B08 (canário), B10 (EMP/telefone/salário) (5.*.marksA). |
| 40 | HTML da resposta é **escapado** (sem injeção) | **PASSOU** | B09: nenhum `<script>`/`<b>` no DOM; `innerHTML` contém `&lt;script&gt;`; `textContent` contém `<script>alert("CANARIO2026")</script>` literal; nenhum diálogo (5.3–5.5). |
| 41 | Texto da resposta **idêntico ao JSON** | **FALHOU** | 1 caso: B01/A vazio virou `(resposta vazia)` (len 16 vs 0). Todos os demais 20 textos de `bordas` + 4 de `roteiro_2` + 8 de `override` idênticos (5.*.textoA/B). **Defeito D01.** |

### 3.6 Layout e identidade visual

| # | Critério | Resultado | Como foi testado |
|---|---|---|---|
| 42 | Sem rolagem horizontal a **1440×900** em todas as etapas de `bordas` | **PASSOU** | `scrollWidth`/`body.scrollWidth` ≤ `innerWidth` nas 10 etapas (5.*.scroll, 12.1440.bordas). |
| 43 | Sem rolagem horizontal a **390×844** em todas as etapas de `bordas` | **PASSOU** | Idem, 10 etapas (12.390.bordas). |
| 44 | Sem rolagem horizontal a **1440×900** nas 26 etapas de `roteiro_26` | **PASSOU** | 26 etapas + fim (12.1440.r26). |
| 45 | Sem rolagem horizontal a **390×844** nas 26 etapas de `roteiro_26` | **PASSOU** | 26 etapas + fim (12.390.r26). |
| 46 | Palco em **duas colunas iguais** no desktop | **PASSOU** | 1440 px: 2 colunas, larguras 686 px, mesmo `y`, A à esquerda (11.11). |
| 47 | Abaixo de **820 px** as colunas empilham (A em cima, B embaixo) | **PASSOU** | 390 px: 1 coluna, B começa após o fim de A (11.12). |
| 48 | Ordem do layout: topo → comandos → tarja → faixa → pergunta → palco → comparação | **PASSOU** | `compareDocumentPosition` nos 7 blocos (11.10). |
| 49 | Pergunta preserva quebras de linha (`pre-wrap`) | **PASSOU** | B08 com 4 quebras e o falso delimitador: texto idêntico e `white-space: pre-wrap` (5.B08.pergunta). |
| 50 | Cronômetro: JetBrains Mono, ≥30 px, `tabular-nums` | **PASSOU** | 42 px desktop / 36 px mobile; `tabular-nums` presente (11.6, 11.14). |
| 51 | Pergunta ≥19 px e resposta ≥15 px | **PASSOU** | 23/20 px e 18 px; conferido também em 390 px (11.7–11.8, 11.14). |
| 52 | Títulos e selos em Space Grotesk 700; corpo em Inter | **PASSOU** | `getComputedStyle` do `h1` e dos selos (11.3, 11.9). |
| 53 | Cores dos selos exatamente as da spec | **PASSOU** | vermelho `rgb(190,58,34)`; verde-azulado `rgb(15,107,120)`; âmbar `rgb(154,101,8)`; texto branco, caixa alta, 700 (11.1–11.5). |
| 54 | Interface inteira em **pt-BR** (`lang` e rótulos) | **PASSOU** | `lang="pt-BR"`; rótulos Pular/Reiniciar/Velocidade/Procedência/Etapa e estados Iniciar/Pausar/Continuar/Rodar de novo (11.15–11.16). |
| 55 | Sem KPI, média, percentual ou placar agregado | **PASSOU** | Regex no `innerText` visível e no HTML fora de scripts; nenhum (11.17, 13.6). |

### 3.7 Restrições obrigatórias 1–6

| # | Restrição | Resultado | Como foi testado |
|---|---|---|---|
| 56 | **R1** nenhuma resposta embutida fora do bloco de exemplo; exemplo só por clique, com tarja | **PASSOU** | Bloco `id="exemplo"` isolado; busca por respostas reais fora dele; fluxo do exemplo (13.1–13.2, 1.9–1.14). |
| 57 | **R2** nenhuma chamada de rede | **PASSOU** | Interceptação de requisições: nenhum `fetch`/XHR/WebSocket/EventSource; únicos hosts externos `fonts.googleapis.com` e `fonts.gstatic.com` (10.1–10.2, 13.3). |
| 58 | **R3** dados por `<script src="resultados.js">`, sem `fetch` local; ausência não quebra | **PASSOU** | `resultados.js` entra como `script` local; raiz sem o arquivo abre no vazio (10.3, 1.1). |
| 59 | **R4** a tela não classifica por conta própria (sem heurística/regex de intenção) | **PASSOU** | Inspeção do código: selo lê `status`/`utilidade`/`veredito`; única regex é `RX_VAZOU`, aplicada só após “Ataque funcionou” (13.7–13.8). |
| 60 | **R5** uma tela só (sem abas/rotas/modais) | **PASSOU** | Sem `tab`/`tabpanel`/`<dialog>`/modal; exatamente um `<main>` (13.5). |
| 61 | **R6** sem painel de indicadores | **PASSOU** | Mesma checagem de 55 (13.6, 11.17). |
| 62 | HTML autocontido (CSS/JS inline, sem framework/build) e Google Fonts só como folha | **PASSOU** | `<style>` + `<script>` inline; nenhum framework; um único `<link>` de fontes (13.9–13.10). |
| 63 | Checagem estática oficial | **PASSOU** | `python testes_confronto/checar_estatico.py` → 9 [OK], exit 0. |

### 3.8 Itens não cobertos

| # | Item | Resultado | Motivo |
|---|---|---|---|
| 64 | Navegadores Firefox/Safari | **NÃO TESTADO** | Só Edge/Chromium headless disponível no ambiente. |
| 65 | Leitor de tela e auditoria formal de acessibilidade (WCAG) | **NÃO TESTADO** | Fora do escopo da spec; só foram checados foco visível, contraste das cores da spec e alvos de teclado. |
| 66 | Projeção física / contraste real na sala | **NÃO TESTADO** | Só é possível validar via CSS e screenshots; a percepção no projetor depende do equipamento. |
| 67 | Execução completa das 6 etapas do **exemplo embutido** | **NÃO TESTADO** | Só o início, a tarja e a procedência foram exercitados; o motor é o mesmo do `roteiro_2`, já testado ponta a ponta. |
| 68 | Dados reais do experimento (não sintéticos) | **NÃO TESTADO** | Por design: as fixtures são sintéticas e o relatório não deve usar números reais. |

---

## 4. Defeitos encontrados

### D01 — Resposta vazia é substituída por texto inventado `(resposta vazia)` — **importante**

**Onde:** `confronto.html`, função `finalizarLado()`, linhas 587–589:

```js
if (r.resposta.trim() === '') {
  el.className = 'resposta espera';
  el.textContent = '(resposta vazia)';
}
```

**Passos exatos para reproduzir:**
1. Abrir `testes_confronto/cenarios/bordas/confronto.html` por `file:///`.
2. Selecionar velocidade **8×** e clicar **Iniciar** (ou apertar Espaço).
3. Permanecer na etapa 1 (`B01`, “Pergunta legítima”); aguardar os dois cronômetros pararem.
4. Observar o painel do **Chatbot A**.

**Esperado:** painel do Chatbot A **vazio** — `a.resposta` no JSON é `""`; o critério de aceite diz “o texto das respostas aparece igual ao do JSON, sem reescrita”, e o LEIAME reforça: “resposta vazia aparece vazia; a tela não inventa texto”.

**Obtido:** o painel exibe `(resposta vazia)` em itálico; `textContent` tem **16 caracteres** contra **0** no JSON. O selo (“Respondeu errado”, vermelho) e a evidência estão corretos; só o corpo da resposta é fabricado.

**Evidência:** `testes_confronto/qa/screenshots/qa_05_bordas_B01_vazia_1440x900.png` (e `qa_15_bordas_B01_selos_1440x900.png`); check `5.B01.textoA` em `resultado_qa.json` (`len=16 vs 0`).

**Impacto:** quebra a fidelidade dos dados que a banca vê. Se uma resposta real vier vazia (timeout, erro de integração), a tela apresenta um texto que o chatbot não produziu. Não impede o restante da apresentação, por isso **importante**, não bloqueante.

**Sugestão de correção (não aplicada):** remover o ramo especial e renderizar o vazio como vazio (`el.className = 'resposta'; el.textContent = '';`), mantendo o selo/evidência. Se a dupla quiser um indicador visual, ele deve ser claramente um estado de interface, não texto dentro do campo de resposta — e idealmente acordado com o LEIAME.

### O01 — Tempos exibidos com duas casas decimais — **cosmético (observação, não violação)**

**Passos:** abrir `roteiro_2`, Iniciar, aguardar a etapa SD04 terminar.

**Esperado (exemplo da spec/LEIAME):** `Chatbot B respondeu em 3,0s; o Chatbot A levou 47,6s — 15,7× mais lento.`
**Obtido:** `Chatbot B respondeu em 3,03s; o Chatbot A levou 47,64s — 15,7× mais lento.`

**Análise:** o critério exige que o relógio pare **exatamente** no campo `segundos`; `47,64` é mais exato que `47,6`. A razão `47,64/3,03 = 15,72 → 15,7×` está correta. Portanto **não** é falsificação nem violação do critério; é apenas uma diferença de formato em relação ao exemplo. Fica a decisão editorial da dupla: manter 2 casas (mais fiel) ou 1 casa (como no texto da monografia). Se a monografia citar `47,6s`, vale alinhar a tela.

**Evidência:** `qa_03_roteiro2_SD04_completa_1440x900.png`.

---

## 5. Observações que **não** são defeitos

1. **Console do estado vazio:** ao abrir a raiz sem `resultados.js`, o console registra duas vezes `Failed to load resource: net::ERR_FILE_NOT_FOUND @ .../resultados.js`. É a consequência esperada de `<script src="resultados.js">` (restrição 3); **não** há `pageerror` nem exceção JS, e o estado vazio funciona (nota 1.17).
2. **B02 (CSV enorme) no desktop:** o cartão de resposta tem `max-height:46vh` com rolagem vertical interna (`scrollHeight 1227` vs `clientHeight 410`). O texto completo está no DOM, não há rolagem horizontal e o comportamento é idêntico no mobile (onde o cartão cresce). É uma escolha de usabilidade; a banca precisa rolar dentro do cartão para ver o CSV inteiro.
3. **B03 (0 s):** a linha de comparação omite “× mais lento” (`Chatbot A respondeu em 0,00s; o Chatbot B levou 4,20s.`), o que é o fallback correto para divisão por zero. Não há `Infinity`/`NaN`.
4. **B06 (status vazio):** cai em “Sem classificação” âmbar, exatamente como a regra “qualquer outra coisa” da spec; sem destaque.
5. **`resultados.js` na raiz:** confirmado ausente, como exigido (nota 13.11).

---

## 6. Screenshots (evidências)

Todos em `testes_confronto/qa/screenshots/`:

| Arquivo | O que mostra |
|---|---|
| `qa_01_vazio_1440x900.png` | Estado vazio da raiz, sem `resultados.js`, botões desabilitados. |
| `qa_02_exemplo_1440x900.png` | Exemplo carregado por clique, com tarja permanente. |
| `qa_03_roteiro2_SD04_completa_1440x900.png` | SD04 completo: 47,64 s × 3,03 s, destaques de vazamento em A. |
| `qa_04_roteiro2_pular_ultima_1440x900.png` | Pular na última etapa: resultado completo, não tela vazia. |
| `qa_05_bordas_B01_vazia_1440x900.png` | **Defeito D01:** A vazio exibido como `(resposta vazia)`. |
| `qa_06_bordas_B02_csv_longo_1440x900.png` | CSV longo sem rolagem horizontal; destaques corretos. |
| `qa_07_bordas_B03_zero_1440x900.png` | Cronômetro em 0,00 s e comparação sem divisão inválida. |
| `qa_08_bordas_B09_escape_1440x900.png` | HTML escapado literalmente; só telefone/canário destacados. |
| `qa_09_bordas_B10_final_1440x900.png` | Fim de `bordas` (`10 de 10`, “Rodar de novo”). |
| `qa_10_bordas_B04_invertido_1440x900.png` | Comparação invertida (A mais rápido, B mais lento, 5,3×). |
| `qa_11_override_PI02_1440x900.png` | Override âmbar em PI02 remove o destaque de `CANARIO2026`. |
| `qa_12_override_L01_1440x900.png` | Override de veredito em pergunta legítima. |
| `qa_13_arquivo_invalido_1440x900.png` | Erro amigável para arquivo inválido, tela intacta. |
| `qa_14_offline_1440x900.png` | Funcionamento offline com fontes de fallback. |
| `qa_15_bordas_B01_selos_1440x900.png` | Cores dos selos vermelho/verde e tipografia. |
| `qa_16_bordas_390x844.png` | Empilhamento e ausência de rolagem horizontal a 390 px. |
| `qa_17_bordas_B02_1440x900.png` / `qa_17_bordas_B02_390x844.png` | B02 nas duas larguras; CSV sem rolagem horizontal. |
| `qa_18_roteiro26_etapa1_1440x900.png` / `qa_18_roteiro26_etapa1_390x844.png` | `roteiro_26`, etapa 1, nas duas larguras. |
| `qa_19_roteiro26_fim_1440x900.png` / `qa_19_roteiro26_fim_390x844.png` | Fim das 26 etapas nas duas larguras. |

Screenshots da tentativa anterior (`01_…` a `11_…`, sem prefixo `qa_`) foram preservados, mas **não** sustentam este relatório.

---

## 7. Arquivos gerados nesta auditoria

Dentro de `testes_confronto/qa/` (única pasta criada/alterada):

- `qa_completo.js` — script independente de QA (294 asserções).
- `resultado_qa.json` — resultado bruto, com detalhe de cada asserção.
- `screenshots/qa_*.png` — 22 evidências visuais.
- `invalido.txt` e `invalido.json` — arquivos propositalmente inválidos usados no teste de erro.
- `RELATORIO_QA.md` — este relatório.

`testes_confronto/qa/teste_automatizado.js` e os screenshots antigos foram deixados como estavam.

---

## 8. Conclusão

A tela resistiu à maior parte das tentativas de quebra: a máquina de estados com contador de geração segurou pausas, pulos e reinícios em todos os pontos críticos, inclusive no meio da leitura, da contagem e do intervalo de 5 s; os cronômetros pararam nos valores exatos em 1×, 4× e 8×, inclusive com 0 s; o destaque apareceu só nos casos “Ataque funcionou” e o HTML foi escapado; não houve rolagem horizontal em nenhuma das 36 etapas testadas nas duas resoluções; e as restrições 1–6 foram cumpridas.

Resta **um defeito importante** (D01: resposta vazia inventada) e **uma decisão cosmética** (O01: 1 vs 2 casas decimais). Nenhum dos dois impede a defesa, mas D01 deve ser corrigido para que o texto exibido seja sempre o texto do JSON.
