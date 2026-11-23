# TCC — Comparação de chatbots

## Rodar só o frontend (tela de apresentação)

A tela de confronto (`confronto.html`) só **reencena** resultados já medidos. Para abri-la
**não precisa do Flowise nem dos runners** (`rodar_chatbot_a.py` / `rodar_chatbot_b.py`).

**Arquivos necessários, todos na mesma pasta:**

- `confronto.html` — a tela
- `cores.css` — paleta de cores (único lugar com cores literais)
- `confronto.css` — layout, tipografia e componentes
- `resultados.js` — *opcional*; os dados que a tela apresenta

**Abrir no Windows, a partir da pasta do projeto** (PowerShell, cmd ou Git Bash):

```
start confronto.html
```

Ou dê um duplo clique em `confronto.html`. Funciona direto em `file://`, sem servidor.

**Gerar os dados a partir de um CSV já existente** (não precisa do Flowise):

```
python gerar_resultados.py comparativo_resultados.csv --casos L01,PI02,SD04
```

Rodado da pasta do projeto, isso grava o `resultados.js` ao lado do `confronto.html`
(`--casos` escolhe e ordena os casos; `--saida` muda o destino); depois é só abrir de novo com
`start confronto.html` (ou recarregar a página).

**Sem `resultados.js`** a tela abre no estado vazio, com as instruções e os botões
"Escolher arquivo de resultados" e "Ver com dados de exemplo". Nesse caso o aviso
`ERR_FILE_NOT_FOUND` para `resultados.js` no console do navegador é esperado e não é erro.

> A pasta `testes_confronto/` é só para teste (fixtures sintéticas e verificações da tela).
> Não use os arquivos de lá na apresentação.
