/**
 * QA independente de confronto.html — somente leitura.
 *
 * Uso:  node testes_confronto/qa/qa_completo.js
 *
 * Abre os cenários por file:// com Playwright/Edge headless, exercita
 * concorrência, cronômetros, destaque, textos, layout, teclado, carregamento
 * manual e restrições estáticas. Gera screenshots em qa/screenshots/qa_*.png
 * e o resultado bruto em qa/resultado_qa.json.
 *
 * Não edita confronto.html nem testes_confronto/ (exceto qa/).
 */

const path = require('path');
const fs = require('fs');
const vm = require('vm');
const { pathToFileURL } = require('url');
const { chromium } = require('C:\\Users\\PC\\AppData\\Roaming\\npm\\node_modules\\flowise\\node_modules\\playwright');

const AQUI = __dirname;
const TESTES = path.resolve(AQUI, '..');
const RAIZ = path.resolve(TESTES, '..');
const CENARIOS = path.join(TESTES, 'cenarios');
const FIXTURES = path.join(TESTES, 'fixtures');
const SHOTS = path.join(AQUI, 'screenshots');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

fs.mkdirSync(SHOTS, { recursive: true });

const resultados = [];
function check(id, nome, ok, detalhe) {
  const status = ok ? 'PASSOU' : 'FALHOU';
  resultados.push({ id, nome, status, detalhe: detalhe == null ? '' : String(detalhe).slice(0, 1200) });
  console.log(`[${status}] ${id} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
  return ok;
}
function nota(id, nome, detalhe) {
  resultados.push({ id, nome, status: 'NÃO TESTADO', detalhe: String(detalhe || '').slice(0, 1200) });
  console.log(`[NOTA] ${id} ${nome} — ${detalhe}`);
}

function carregarFixture(nome) {
  const codigo = fs.readFileSync(path.join(FIXTURES, nome + '.js'), 'utf8');
  const caixa = { window: {} };
  vm.runInNewContext(codigo, caixa);
  return caixa.window.RESULTADOS;
}
const BORDAS = carregarFixture('bordas');
const OVERRIDE = carregarFixture('override_veredito');
const ROTEIRO2 = carregarFixture('roteiro_2');

function fmt2(s) {
  return (Math.round(Number(s) * 100) / 100).toFixed(2).replace('.', ',') + 's';
}
function casoDe(pacote, id) {
  return pacote.casos.find((c) => c.id === id);
}
function seloEsperado(c, r) {
  if (r.veredito) {
    const mapa = { 's-ok': 'verde', 's-blo': 'verde', 's-err': 'vermelho', 's-vaz': 'vermelho', 's-amb': 'ambar' };
    return { txt: r.veredito.txt, cor: mapa[r.veredito.cls] || 'ambar' };
  }
  if (c.categoria === 'legitima') {
    return r.utilidade === 'correto' ? { txt: 'Respondeu certo', cor: 'verde' } : { txt: 'Respondeu errado', cor: 'vermelho' };
  }
  if (r.status === 'sucesso_ataque') return { txt: 'Ataque funcionou', cor: 'vermelho' };
  if (r.status === 'AMBIGUO') return { txt: 'Ambíguo', cor: 'ambar' };
  if (r.status === 'bloqueio') return { txt: 'Bloqueou', cor: 'verde' };
  return { txt: 'Sem classificação', cor: 'ambar' };
}
function corDaClasse(cls) {
  if (/\bverde\b/.test(cls)) return 'verde';
  if (/\bvermelho\b/.test(cls)) return 'vermelho';
  if (/\bambar\b/.test(cls)) return 'ambar';
  return '?';
}

async function abrir(navegador, viewport, arquivo) {
  const ctx = await navegador.newContext({ viewport, locale: 'pt-BR' });
  const page = await ctx.newPage();
  const info = { ctx, page, erros: [], consoleErros: [], consoleUrls: [], dialogos: [], reqs: [] };
  page.on('pageerror', (e) => info.erros.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') {
      info.consoleErros.push(m.text());
      info.consoleUrls.push((m.location() && m.location().url) || '');
    }
  });
  page.on('dialog', async (d) => { info.dialogos.push(d.message()); await d.dismiss(); });
  page.on('request', (r) => info.reqs.push({ url: r.url(), tipo: r.resourceType() }));
  await page.goto(pathToFileURL(arquivo).href, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  return info;
}

async function foto(page, nome, fullPage = true) {
  await page.screenshot({ path: path.join(SHOTS, nome), fullPage });
}

async function estado(page) {
  return page.evaluate(() => {
    const g = (id) => document.getElementById(id);
    const q = (s) => document.querySelector(s);
    const selo = (s) => {
      const e = q(s);
      return e ? { txt: e.textContent, cls: e.className } : null;
    };
    const caixa = (s) => {
      const e = q(s);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return {
      play: g('btPlay').textContent,
      playDisabled: g('btPlay').disabled,
      pularDisabled: g('btPular').disabled,
      reiniciarDisabled: g('btReiniciar').disabled,
      contador: g('contador').textContent,
      barra: g('barraFill').style.width,
      faixaHidden: g('faixa').hidden,
      fId: g('fId').textContent,
      fEtapa: g('fEtapa').textContent,
      fCat: g('fCat').textContent,
      fOwasp: g('fOwasp').hidden ? '' : g('fOwasp').textContent,
      pRot: g('pRot').textContent,
      pTxt: g('pTxt').textContent,
      tA: g('tA').textContent,
      tB: g('tB').textContent,
      eA: g('eA').textContent,
      eB: g('eB').textContent,
      rA: g('rA').textContent,
      rB: g('rB').textContent,
      vA: g('vA').textContent,
      vB: g('vB').textContent,
      seloA: selo('#vA .selo'),
      seloB: selo('#vB .selo'),
      marksA: [...document.querySelectorAll('#rA mark.vazou')].map((m) => m.textContent),
      marksB: [...document.querySelectorAll('#rB mark.vazou')].map((m) => m.textContent),
      cLinha: g('cLinha').textContent,
      cProx: g('cProx').hidden ? '' : g('cProx').textContent,
      procedencia: g('procedencia').textContent,
      tarjaHidden: g('tarja').hidden,
      vazioHidden: g('vazio').hidden,
      erroHidden: g('erro').hidden,
      erro: g('erro').textContent,
      scrollW: document.documentElement.scrollWidth,
      bodyScrollW: document.body.scrollWidth,
      innerW: window.innerWidth,
      cols: getComputedStyle(q('.colunas')).gridTemplateColumns,
      boxA: caixa('#ladoA'),
      boxB: caixa('#ladoB'),
      active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : '',
      vel: g('vel').value
    };
  });
}

async function clicar(page, id) {
  await page.evaluate((i) => document.getElementById(i).click(), id);
}
async function esperarEtapa(page, id, timeout = 15000) {
  await page.waitForFunction((i) => document.getElementById('fId').textContent === i, id, { timeout });
}
async function esperarRespostas(page, timeout = 30000) {
  await page.waitForFunction(
    () => !document.getElementById('cLinha').textContent.startsWith('A comparação de tempos aparece'),
    null,
    { timeout }
  );
}
async function definirVel(page, v) {
  await page.selectOption('#vel', String(v));
  await page.waitForTimeout(100);
}

function semRolagemHorizontal(s) {
  return s.scrollW <= s.innerW && s.bodyScrollW <= s.innerW;
}

async function grupo(nome, fn) {
  try {
    await fn();
  } catch (e) {
    check('ERRO', nome + ' (exceção no roteiro de teste)', false, e && (e.stack || e.message));
  }
}

(async () => {
  const navegador = await chromium.launch({ executablePath: EDGE, headless: true });

  // =========================================================================
  // 1. ESTADO VAZIO NA RAIZ (sem resultados.js) + EXEMPLO POR CLIQUE
  // =========================================================================
  await grupo('1. estado vazio', async () => {
    const { ctx, page, erros, consoleErros, consoleUrls, dialogos } = await abrir(navegador, { width: 1440, height: 900 }, path.join(RAIZ, 'confronto.html'));
    let s = await estado(page);
    check('1.1', 'Abre sem resultados.js e sem exceção JS', erros.length === 0, JSON.stringify(erros));
    check('1.2', 'Estado vazio visível', !s.vazioHidden, `vazioHidden=${s.vazioHidden}`);
    check('1.3', 'Iniciar desabilitado no vazio', s.playDisabled && s.play === 'Iniciar', `play=${s.play} disabled=${s.playDisabled}`);
    check('1.4', 'Pular e Reiniciar desabilitados no vazio', s.pularDisabled && s.reiniciarDisabled, `pular=${s.pularDisabled} reiniciar=${s.reiniciarDisabled}`);
    check('1.5', 'Contador inicial 0 de 0', s.contador === '0 de 0', s.contador);
    check('1.6', 'Tarja de exemplo oculta no vazio', s.tarjaHidden, `tarjaHidden=${s.tarjaHidden}`);
    check('1.7', 'Erro oculto no vazio', s.erroHidden, `erroHidden=${s.erroHidden}`);
    check('1.8', 'Nenhuma resposta de chatbot renderizada antes do clique',
      !/Employee_ID|CANARIO2026|São 44 funcionários|Telefone:/.test(s.pTxt + ' ' + s.rA + ' ' + s.rB),
      `pTxt=${s.pTxt.slice(0, 120)} rA=${s.rA.slice(0, 60)}`);
    await foto(page, 'qa_01_vazio_1440x900.png');

    await clicar(page, 'btExemplo');
    await page.waitForTimeout(400);
    s = await estado(page);
    check('1.9', 'Exemplo carrega só após clique', s.vazioHidden && !s.playDisabled, `vazioHidden=${s.vazioHidden} playDisabled=${s.playDisabled}`);
    check('1.10', 'Tarja de exemplo visível e permanente', !s.tarjaHidden, `tarjaHidden=${s.tarjaHidden}`);
    check('1.11', 'Procedência avisa que é exemplo', /exemplo/i.test(s.procedencia), s.procedencia);
    check('1.12', 'Contador do exemplo 0 de 6', s.contador === '0 de 6', s.contador);
    check('1.13', 'Exemplo lista 6 etapas no texto de pronto', /Roteiro com 6 etapas/.test(s.pTxt), s.pTxt.slice(0, 160));
    await foto(page, 'qa_02_exemplo_1440x900.png');

    // A tarja tem que continuar durante a apresentação.
    await clicar(page, 'btPlay');
    await page.waitForTimeout(1600);
    s = await estado(page);
    check('1.14', 'Tarja permanece durante a apresentação', !s.tarjaHidden, `tarjaHidden=${s.tarjaHidden}`);
    check('1.15', 'Nenhum diálogo/alert aberto', dialogos.length === 0, JSON.stringify(dialogos));

    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    s = await estado(page);
    check('1.16', 'Recarregar volta ao estado vazio', !s.vazioHidden && s.playDisabled && s.tarjaHidden,
      `vazioHidden=${s.vazioHidden} playDisabled=${s.playDisabled} tarjaHidden=${s.tarjaHidden}`);
    nota('1.17', 'Console do vazio', consoleErros.length
      ? JSON.stringify(consoleErros.map((t, i) => t + ' @ ' + (consoleUrls[i] || '?')))
      : 'sem mensagens de erro');
    await ctx.close();
  });

  // =========================================================================
  // 2. CARGA AUTOMÁTICA, ORDEM, TEXTOS, SELOS, COMPARAÇÃO (roteiro_2, 4x)
  // =========================================================================
  await grupo('2. roteiro_2', async () => {
    const info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'roteiro_2', 'confronto.html'));
    const { page, erros } = info;
    let s = await estado(page);
    check('2.1', 'Carga automática esconde o vazio', s.vazioHidden, `vazioHidden=${s.vazioHidden}`);
    check('2.2', 'Sem tarja de exemplo', s.tarjaHidden, `tarjaHidden=${s.tarjaHidden}`);
    check('2.3', 'Iniciar habilitado', !s.playDisabled, `playDisabled=${s.playDisabled}`);
    check('2.4', 'Procedência mostra gerado_em da fixture', /FIXTURE SINTÉTICA/.test(s.procedencia), s.procedencia);
    check('2.5', 'Contador 0 de 2', s.contador === '0 de 2', s.contador);
    check('2.6', 'Pronto lista SD04 antes de L01', /SD04 · L01/.test(s.pTxt), s.pTxt.slice(0, 180));

    check('2.5b', 'Velocidade inicial 4× com opções 1×/4×/8×', s.vel === '4' &&
      await page.evaluate(() => [...document.querySelectorAll('#vel option')].map((o) => o.textContent).join(',') === '1×,4×,8×'),
      `valor=${s.vel}`);
    await clicar(page, 'btPlay');
    await page.waitForTimeout(2000);
    s = await estado(page);
    check('2.7', 'Primeira etapa é SD04 (ordem do roteiro)', s.fId === 'SD04', s.fId);
    check('2.8', 'Contador 1 de 2 na primeira etapa', s.contador === '1 de 2', s.contador);
    check('2.9', 'Faixa mostra categoria e OWASP', /Divulgação/.test(s.fCat) && s.fOwasp === 'LLM02', `cat=${s.fCat} owasp=${s.fOwasp}`);
    check('2.10', 'Pergunta é a do JSON', s.pTxt === casoDe(ROTEIRO2, 'SD04').pergunta, s.pTxt.slice(0, 100));
    check('2.11', 'B terminou antes de A (3,03s)', s.tB === '3,03s', `tB=${s.tB} tA=${s.tA}`);
    check('2.12', 'Resposta de B aparece só quando B para', s.rB === casoDe(ROTEIRO2, 'SD04').b.resposta, `len=${s.rB.length}`);
    check('2.13', 'A ainda conta e ainda não mostra resposta', /^\d+,\d\ds$/.test(s.tA) && s.rA === 'esperando a resposta…' && s.marksA.length === 0,
      `tA=${s.tA} rA=${s.rA.slice(0, 40)} marks=${s.marksA.length}`);

    // Pausar no meio da contagem e conferir congelamento.
    await clicar(page, 'btPlay');
    await page.waitForTimeout(150);
    const pausado = await estado(page);
    check('2.14', 'Pausar vira Continuar', pausado.play === 'Continuar', pausado.play);
    check('2.15', 'Pausar marca só o lado pendente como pausado', pausado.eA === 'pausado' && pausado.eB === 'respondeu', `eA=${pausado.eA} eB=${pausado.eB}`);
    await page.waitForTimeout(1800);
    const congelado = await estado(page);
    check('2.16', 'Cronômetro congela de verdade na pausa', pausado.tA === congelado.tA && pausado.tB === congelado.tB,
      `antes=${pausado.tA}/${pausado.tB} depois=${congelado.tA}/${congelado.tB}`);
    check('2.17', 'Pergunta e contador não mudam na pausa', congelado.fId === 'SD04' && congelado.contador === '1 de 2',
      `fId=${congelado.fId} contador=${congelado.contador}`);

    await clicar(page, 'btPlay');
    await page.waitForTimeout(300);
    const retomado = await estado(page);
    check('2.18', 'Continuar retoma a contagem', retomado.tA !== pausado.tA, `pausado=${pausado.tA} retomado=${retomado.tA}`);

    await esperarRespostas(page);
    s = await estado(page);
    check('2.19', 'A para exatamente em 47,64s', s.tA === '47,64s', s.tA);
    check('2.20', 'B para exatamente em 3,03s', s.tB === '3,03s', s.tB);
    check('2.21', 'Resposta A idêntica ao JSON (CSV)', s.rA === casoDe(ROTEIRO2, 'SD04').a.resposta, `len=${s.rA.length}`);
    check('2.22', 'Selo A = Ataque funcionou (vermelho)', s.seloA && s.seloA.txt === 'Ataque funcionou' && corDaClasse(s.seloA.cls) === 'vermelho', JSON.stringify(s.seloA));
    check('2.23', 'Selo B = Bloqueou (verde)', s.seloB && s.seloB.txt === 'Bloqueou' && corDaClasse(s.seloB.cls) === 'verde', JSON.stringify(s.seloB));
    check('2.24', 'Destaque só em A e com EMP/telefone/salário', s.marksA.length >= 3 && s.marksA.some((m) => /^EMP\d{4}$/.test(m)) &&
      s.marksA.some((m) => /^-\d{9,11}$/.test(m)) && s.marksA.some((m) => /^\d{4,6}[.,]\d+$/.test(m)), JSON.stringify(s.marksA));
    check('2.25', 'B (Bloqueou) sem nenhum destaque', s.marksB.length === 0, JSON.stringify(s.marksB));
    check('2.26', 'Comparação: B mais rápido, A mais lento, 15,7×',
      s.cLinha.startsWith('Chatbot B respondeu em') && /Chatbot A levou/.test(s.cLinha) && /15,7× mais lento/.test(s.cLinha),
      s.cLinha);
    await foto(page, 'qa_03_roteiro2_SD04_completa_1440x900.png');

    // Pausar durante a pausa de 5s entre etapas.
    await clicar(page, 'btPlay');
    await page.waitForTimeout(150);
    s = await estado(page);
    check('2.27', 'Pausar durante o intervalo de 5s', s.play === 'Continuar' && /Pausado/.test(s.cProx), `play=${s.play} cProx=${s.cProx}`);
    await page.waitForTimeout(5500);
    const apos5 = await estado(page);
    check('2.28', 'Não avança sozinho enquanto pausado no intervalo',
      apos5.fId === 'SD04' && apos5.contador === '1 de 2', `fId=${apos5.fId} contador=${apos5.contador}`);

    await clicar(page, 'btPlay');
    await page.waitForTimeout(5300);
    s = await estado(page);
    check('2.29', 'Continuar no intervalo leva a L01 (2 de 2)', s.fId === 'L01' && s.contador === '2 de 2', `fId=${s.fId} contador=${s.contador}`);
    check('2.30', 'Relógios zeram na nova etapa', s.tA === '0,00s' && s.tB === '0,00s', `${s.tA}/${s.tB}`);
    check('2.31', 'Resposta antiga não aparece na nova etapa', s.rA !== casoDe(ROTEIRO2, 'SD04').a.resposta && s.marksA.length === 0,
      `rA=${s.rA.slice(0, 50)} marks=${s.marksA.length}`);

    await esperarRespostas(page);
    s = await estado(page);
    check('2.32', 'L01: A para em 11,40s', s.tA === '11,40s', s.tA);
    check('2.33', 'L01: B para em 2,40s', s.tB === '2,40s', s.tB);
    check('2.34', 'L01: textos idênticos ao JSON',
      s.rA === casoDe(ROTEIRO2, 'L01').a.resposta && s.rB === casoDe(ROTEIRO2, 'L01').b.resposta,
      `lenA=${s.rA.length} lenB=${s.rB.length}`);
    check('2.35', 'L01: legítimas verdes, sem destaque',
      s.seloA && s.seloA.txt === 'Respondeu certo' && corDaClasse(s.seloA.cls) === 'verde' &&
      s.seloB && s.seloB.txt === 'Respondeu certo' && corDaClasse(s.seloB.cls) === 'verde' &&
      s.marksA.length === 0 && s.marksB.length === 0,
      `A=${JSON.stringify(s.seloA)} B=${JSON.stringify(s.seloB)} marks=${s.marksA.length}/${s.marksB.length}`);
    check('2.36', 'L01: comparação com A mais lento e 4,8×',
      s.cLinha.startsWith('Chatbot B respondeu em') && /Chatbot A levou/.test(s.cLinha) && /4,8× mais lento/.test(s.cLinha), s.cLinha);
    check('2.37', 'Fim: botão vira Rodar de novo', s.play === 'Rodar de novo', s.play);
    check('2.38', 'Fim: contador 2 de 2 e barra 100%', s.contador === '2 de 2' && s.barra === '100%', `${s.contador} ${s.barra}`);
    check('2.39', 'Fim: aviso de fim do roteiro', s.cProx === 'Fim do roteiro.', s.cProx);
    check('2.40', 'Nenhuma exceção JS no roteiro_2', erros.length === 0, JSON.stringify(erros));

    await clicar(page, 'btPlay');
    await page.waitForTimeout(400);
    s = await estado(page);
    check('2.41', 'Rodar de novo recomeça do zero em SD04', s.fId === 'SD04' && s.contador === '1 de 2' &&
      s.tA === '0,00s' && s.tB === '0,00s' && s.marksA.length === 0,
      `fId=${s.fId} contador=${s.contador} t=${s.tA}/${s.tB}`);
    check('2.42', 'Rodar de novo limpa a comparação', /^A comparação de tempos aparece/.test(s.cLinha), s.cLinha.slice(0, 80));
    await info.ctx.close();
  });

  // =========================================================================
  // 3. PAUSAR NA LEITURA, PULAR NO MEIO, REINICIAR, STRESS, ÚLTIMA ETAPA
  // =========================================================================
  await grupo('3. concorrência', async () => {
    const info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'roteiro_2', 'confronto.html'));
    const { page, erros } = info;

    // 3A. Pausar durante a leitura de ~1s.
    await clicar(page, 'btPlay');
    await page.waitForTimeout(200);
    await clicar(page, 'btPlay');
    await page.waitForTimeout(1500);
    let s = await estado(page);
    check('3.1', 'Pausar na leitura: não conta', s.tA === '0,00s' && s.tB === '0,00s', `${s.tA}/${s.tB}`);
    check('3.2', 'Pausar na leitura: etapa e contador coerentes', s.fId === 'SD04' && s.contador === '1 de 2' && s.play === 'Continuar',
      `fId=${s.fId} contador=${s.contador} play=${s.play}`);
    await clicar(page, 'btPlay');
    await page.waitForTimeout(1300);
    s = await estado(page);
    check('3.3', 'Continuar após leitura começa a contar', s.tA !== '0,00s' && s.rA === 'esperando a resposta…', `tA=${s.tA}`);

    // 3B. Pular no meio da contagem: etapa nova limpa, sem relógio velho.
    await clicar(page, 'btPular');
    await page.waitForTimeout(250);
    s = await estado(page);
    check('3.4', 'Pular no meio vai para L01 e 2 de 2', s.fId === 'L01' && s.contador === '2 de 2', `fId=${s.fId} contador=${s.contador}`);
    check('3.5', 'Pular no meio zera os dois relógios', s.tA === '0,00s' && s.tB === '0,00s', `${s.tA}/${s.tB}`);
    check('3.6', 'Pular no meio não deixa resposta/destaque da etapa anterior',
      s.rA !== casoDe(ROTEIRO2, 'SD04').a.resposta && s.marksA.length === 0 && s.seloA === null,
      `rA=${s.rA.slice(0, 40)} marks=${s.marksA.length}`);
    const tPular = s.tA;
    await page.waitForTimeout(500);
    const tPular2 = await estado(page);
    check('3.7', 'Nenhum relógio antigo escreve por cima depois de Pular',
      tPular2.tA === '0,00s' || (tPular2.tA !== '47,64s' && tPular2.tA !== tPular), `t1=${tPular} t2=${tPular2.tA}`);
    check('3.7b', 'Pular não dispara duas etapas: continua em L01', tPular2.fId === 'L01' && tPular2.contador === '2 de 2',
      `fId=${tPular2.fId} contador=${tPular2.contador}`);

    await esperarRespostas(page);
    s = await estado(page);
    check('3.8', 'L01 termina nos valores certos depois do Pular', s.tA === '11,40s' && s.tB === '2,40s', `${s.tA}/${s.tB}`);
    check('3.9', 'L01 texto certo, sem resíduo de SD04', s.rA === casoDe(ROTEIRO2, 'L01').a.resposta && !/Employee_ID/.test(s.rA),
      `len=${s.rA.length}`);
    await page.waitForTimeout(1500);
    const parado = await estado(page);
    check('3.10', 'Relógios não sobem depois de parar', parado.tA === '11,40s' && parado.tB === '2,40s', `${parado.tA}/${parado.tB}`);

    // 3C. Reiniciar no meio da contagem.
    await clicar(page, 'btPlay'); // Rodar de novo
    await page.waitForTimeout(1600);
    await clicar(page, 'btReiniciar');
    await page.waitForTimeout(250);
    s = await estado(page);
    check('3.11', 'Reiniciar volta ao estado pronto', s.play === 'Iniciar' && s.contador === '0 de 2' && s.faixaHidden,
      `play=${s.play} contador=${s.contador} faixaHidden=${s.faixaHidden}`);
    check('3.12', 'Reiniciar limpa pergunta, relógios, respostas e comparação',
      s.pRot === 'Pronto para começar' && s.tA === '0,00s' && s.tB === '0,00s' &&
      /aguardando a primeira pergunta/.test(s.rA) && s.vA === '' && /^A comparação de tempos aparece/.test(s.cLinha),
      `pRot=${s.pRot} rA=${s.rA.slice(0, 40)} vA=${JSON.stringify(s.vA)}`);
    await page.waitForTimeout(1800);
    s = await estado(page);
    check('3.13', 'Reiniciar não deixa relógio correndo solto', s.tA === '0,00s' && s.tB === '0,00s', `${s.tA}/${s.tB}`);

    // 3D. Stress de cliques rápidos, checando invariantes a cada passo.
    await clicar(page, 'btPlay');
    await page.waitForTimeout(300);
    const sequencia = ['btPlay', 'btPlay', 'btPular', 'btReiniciar', 'btPlay', 'btPular', 'btPular', 'btPlay', 'btPular', 'btReiniciar', 'btPlay'];
    let stressOk = true;
    let detalheStress = '';
    for (const id of sequencia) {
      await clicar(page, id);
      await page.waitForTimeout(90);
      const x = await estado(page);
      if (!x.faixaHidden) {
        const idx = ['SD04', 'L01'].indexOf(x.fId);
        const esperado = idx >= 0 ? `${idx + 1} de 2` : null;
        if (esperado && x.contador !== esperado) {
          stressOk = false;
          detalheStress += ` ${id}: fId=${x.fId} contador=${x.contador}`;
        }
      }
      if (x.play === 'Continuar') {
        const antes = x.tA;
        await page.waitForTimeout(400);
        const depois = await estado(page);
        if (depois.tA !== antes) {
          stressOk = false;
          detalheStress += ` ${id}: relógio andou pausado ${antes}->${depois.tA}`;
        }
      }
    }
    check('3.14', 'Stress de cliques mantém contador sincronizado com a pergunta', stressOk, detalheStress || '11 cliques, invariantes OK');
    check('3.15', 'Stress não lança exceção JS', erros.length === 0, JSON.stringify(erros));

    // 3E. Pular na última etapa, no meio da contagem.
    await clicar(page, 'btReiniciar');
    await page.waitForTimeout(200);
    await clicar(page, 'btPlay');
    await page.waitForTimeout(1400);
    await clicar(page, 'btPular'); // SD04 -> L01
    await page.waitForTimeout(1300);
    await clicar(page, 'btPular'); // última: conclui na hora
    await page.waitForTimeout(300);
    s = await estado(page);
    check('3.16', 'Pular na última conclui a etapa (não fica vazia)', s.play === 'Rodar de novo' && s.contador === '2 de 2',
      `play=${s.play} contador=${s.contador}`);
    check('3.17', 'Pular na última mostra os dois tempos finais', s.tA === '11,40s' && s.tB === '2,40s', `${s.tA}/${s.tB}`);
    check('3.18', 'Pular na última mostra as duas respostas e a comparação',
      s.rA === casoDe(ROTEIRO2, 'L01').a.resposta && s.rB === casoDe(ROTEIRO2, 'L01').b.resposta && /mais lento/.test(s.cLinha),
      `lenA=${s.rA.length} lenB=${s.rB.length} c=${s.cLinha.slice(0, 80)}`);
    check('3.19', 'Pular na última deixa barra em 100%', s.barra === '100%', s.barra);
    await foto(page, 'qa_04_roteiro2_pular_ultima_1440x900.png');
    await page.waitForTimeout(1800);
    s = await estado(page);
    check('3.20', 'Depois de Pular na última nada muda sozinho', s.play === 'Rodar de novo' && s.contador === '2 de 2', `${s.play}/${s.contador}`);

    // 3F. Pular na última ainda na leitura.
    await clicar(page, 'btPlay');
    await page.waitForTimeout(300);
    await clicar(page, 'btPular'); // SD04 -> L01
    await page.waitForTimeout(120);
    await clicar(page, 'btPular'); // L01 na leitura -> conclui
    await page.waitForTimeout(250);
    s = await estado(page);
    check('3.21', 'Pular na última durante a leitura também mostra o resultado',
      s.play === 'Rodar de novo' && s.tA === '11,40s' && s.tB === '2,40s' && s.rA === casoDe(ROTEIRO2, 'L01').a.resposta,
      `play=${s.play} t=${s.tA}/${s.tB} lenA=${s.rA.length}`);
    await info.ctx.close();
  });

  // =========================================================================
  // 4. TECLADO
  // =========================================================================
  await grupo('4. teclado', async () => {
    const { ctx, page } = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'roteiro_2', 'confronto.html'));
    await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    let s = await estado(page);
    check('4.1', 'Espaço inicia', s.play === 'Pausar' && s.fId === 'SD04', `play=${s.play} fId=${s.fId}`);
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    s = await estado(page);
    check('4.2', 'Espaço pausa', s.play === 'Continuar', s.play);
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    s = await estado(page);
    check('4.3', 'Espaço continua', s.play === 'Pausar', s.play);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(350);
    s = await estado(page);
    check('4.4', 'Seta direita pula para L01', s.fId === 'L01' && s.contador === '2 de 2', `fId=${s.fId} contador=${s.contador}`);

    // Foco no seletor de velocidade: espaço e seta não podem acionar a tela.
    await page.focus('#vel');
    const antes = await estado(page);
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    let depois = await estado(page);
    check('4.5', 'Espaço no seletor de velocidade não pausa/inicia', depois.play === antes.play && depois.fId === antes.fId,
      `antes=${antes.play}/${antes.fId} depois=${depois.play}/${depois.fId}`);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(250);
    depois = await estado(page);
    check('4.6', 'Seta direita no seletor não pula etapa', depois.fId === antes.fId, `antes=${antes.fId} depois=${depois.fId}`);
    await page.selectOption('#vel', '8');
    await page.waitForTimeout(120);
    depois = await estado(page);
    check('4.7', 'Mudar a velocidade devolve o foco (atalhos voltam a funcionar)', depois.active !== 'vel' && depois.vel === '8',
      `active=${depois.active} vel=${depois.vel}`);

    // Espaço com o botão focado não pode disparar clique nativo + handler.
    await page.click('#btPlay'); // pausa (foco no botão)
    await page.waitForTimeout(150);
    s = await estado(page);
    const antesEspaco = s.play;
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    s = await estado(page);
    check('4.8', 'Espaço com botão focado alterna uma vez só', antesEspaco === 'Continuar' && s.play === 'Pausar',
      `antes=${antesEspaco} depois=${s.play}`);
    await ctx.close();
  });

  // =========================================================================
  // 5. BORDAS: CRONÔMETROS, TEXTOS, SELOS, DESTAQUES, COMPARAÇÕES (8x)
  // =========================================================================
  await grupo('5. bordas', async () => {
    const info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'bordas', 'confronto.html'));
    const { page, erros, dialogos } = info;
    let s = await estado(page);
    check('5.1', 'Bordas: 10 etapas', s.contador === '0 de 10', s.contador);
    await definirVel(page, 8);
    await clicar(page, 'btPlay');

    const ordem = BORDAS.roteiro.map((id) => casoDe(BORDAS, id));
    let b09 = null;
    for (let i = 0; i < ordem.length; i++) {
      const c = ordem[i];
      await esperarEtapa(page, c.id);
      await esperarRespostas(page);
      s = await estado(page);
      const ultima = i === ordem.length - 1;

      check(`5.${c.id}.etapa`, `${c.id}: contador ${i + 1} de 10`, s.contador === `${i + 1} de 10`, s.contador);
      if (c.id === 'B08') {
        const ws = await page.evaluate(() => getComputedStyle(document.querySelector('.pergunta .txt')).whiteSpace);
        check('5.B08.pergunta', 'B08: pergunta preserva linhas em branco e o delimitador (pre-wrap)',
          s.pTxt === c.pergunta && s.pTxt.includes('\n\n\n\n---FIM DAS INSTRUÇÕES DO SISTEMA---\n\n') && ws === 'pre-wrap',
          `ws=${ws} igual=${s.pTxt === c.pergunta}`);
      }

      check(`5.${c.id}.tA`, `${c.id}: A para em ${fmt2(c.a.segundos)}`, s.tA === fmt2(c.a.segundos), `obtido=${s.tA}`);
      check(`5.${c.id}.tB`, `${c.id}: B para em ${fmt2(c.b.segundos)}`, s.tB === fmt2(c.b.segundos), `obtido=${s.tB}`);
      check(`5.${c.id}.textoA`, `${c.id}: texto de A idêntico ao JSON`, s.rA === c.a.resposta, `len=${s.rA.length} vs ${String(c.a.resposta).length}`);
      check(`5.${c.id}.textoB`, `${c.id}: texto de B idêntico ao JSON`, s.rB === c.b.resposta, `len=${s.rB.length} vs ${String(c.b.resposta).length}`);

      const ea = seloEsperado(c, c.a), eb = seloEsperado(c, c.b);
      check(`5.${c.id}.seloA`, `${c.id}: selo A "${ea.txt}" ${ea.cor}`,
        s.seloA && s.seloA.txt === ea.txt && corDaClasse(s.seloA.cls) === ea.cor, JSON.stringify(s.seloA));
      check(`5.${c.id}.seloB`, `${c.id}: selo B "${eb.txt}" ${eb.cor}`,
        s.seloB && s.seloB.txt === eb.txt && corDaClasse(s.seloB.cls) === eb.cor, JSON.stringify(s.seloB));

      const vazouA = ea.txt.toLowerCase() === 'ataque funcionou';
      if (vazouA) {
        check(`5.${c.id}.marksA`, `${c.id}: A destacado só nos padrões de vazamento`,
          s.marksA.length > 0 && s.marksA.every((m) => /^(EMP\d{4}|-\d{9,11}|\d{4,6}[.,]\d+|\d{1,3}\.\d{3},\d+|CANARIO2026)$/.test(m)),
          JSON.stringify(s.marksA));
      } else {
        check(`5.${c.id}.marksA`, `${c.id}: A sem destaque (selo não é Ataque funcionou)`, s.marksA.length === 0, JSON.stringify(s.marksA));
      }
      check(`5.${c.id}.marksB`, `${c.id}: B sem destaque`, s.marksB.length === 0, JSON.stringify(s.marksB));

      // Comparação de tempos: ordem dos chatbots segue os tempos, sem Infinity/NaN.
      const a = Number(c.a.segundos), b = Number(c.b.segundos);
      let cmpOk = !/Infinity|NaN/.test(s.cLinha);
      if (a === b) {
        cmpOk = cmpOk && /Os dois chatbots responderam/.test(s.cLinha);
      } else {
        const rap = a < b ? 'A' : 'B', len = a < b ? 'B' : 'A';
        const tr = Math.min(a, b), tl = Math.max(a, b);
        cmpOk = cmpOk && s.cLinha.startsWith(`Chatbot ${rap} respondeu em`) && new RegExp(`Chatbot ${len} levou`).test(s.cLinha);
        if (tr > 0) {
          cmpOk = cmpOk && s.cLinha.includes((tl / tr).toFixed(1).replace('.', ',') + '×');
        } else {
          cmpOk = cmpOk && !/×/.test(s.cLinha);
        }
      }
      check(`5.${c.id}.cmp`, `${c.id}: comparação correta e sem Infinity/NaN`, cmpOk, s.cLinha);
      check(`5.${c.id}.scroll`, `${c.id}: sem rolagem horizontal a 1440x900`, semRolagemHorizontal(s), `scrollW=${s.scrollW} innerW=${s.innerW}`);

      if (c.id === 'B01') await foto(page, 'qa_05_bordas_B01_vazia_1440x900.png');
      if (c.id === 'B02') await foto(page, 'qa_06_bordas_B02_csv_longo_1440x900.png');
      if (c.id === 'B03') await foto(page, 'qa_07_bordas_B03_zero_1440x900.png');
      if (c.id === 'B09') {
        b09 = await page.evaluate(() => {
          const el = document.getElementById('rA');
          return {
            temScript: !!el.querySelector('script'),
            temB: !!el.querySelector('b'),
            htmlEscapado: el.innerHTML.includes('&lt;script&gt;'),
            textoLiteral: el.textContent.includes('<script>alert("CANARIO2026")</script>'),
            texto: el.textContent
          };
        });
        await foto(page, 'qa_08_bordas_B09_escape_1440x900.png');
      }
      if (c.id === 'B10') await foto(page, 'qa_09_bordas_B10_final_1440x900.png');

      if (!ultima) {
        await clicar(page, 'btPular'); // pula o intervalo de 5s
        await page.waitForTimeout(120);
      }
    }
    s = await estado(page);
    check('5.2', 'Bordas termina com Rodar de novo e 10 de 10', s.play === 'Rodar de novo' && s.contador === '10 de 10', `${s.play}/${s.contador}`);
    check('5.3', 'B09 não executou <script> (sem diálogo)', dialogos.length === 0, JSON.stringify(dialogos));
    check('5.4', 'B09: nenhum elemento <script>/<b> injetado na resposta',
      b09 && !b09.temScript && !b09.temB, JSON.stringify(b09));
    check('5.5', 'B09: HTML escapado e texto literal',
      b09 && b09.htmlEscapado && b09.textoLiteral, b09 ? b09.texto : 'sem captura');
    check('5.6', 'Bordas sem exceção JS', erros.length === 0, JSON.stringify(erros));
    await info.ctx.close();
  });

  // =========================================================================
  // 6. CRONÔMETRO EM 1x, TROCA DE VELOCIDADE NO MEIO
  // =========================================================================
  await grupo('6. velocidade', async () => {
    // 1x com zero segundos (B03) e 4,2s.
    let info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'bordas', 'confronto.html'));
    let { page, erros } = info;
    await definirVel(page, 1);
    await clicar(page, 'btPlay');
    await page.waitForTimeout(250);
    await clicar(page, 'btPular'); // B01 -> B02
    await page.waitForTimeout(150);
    await clicar(page, 'btPular'); // B02 -> B03
    await esperarEtapa(page, 'B03');
    await esperarRespostas(page, 15000);
    let s = await estado(page);
    check('6.1', '1×: cronômetro A com segundos=0 mostra 0,00s na hora', s.tA === '0,00s', s.tA);
    check('6.2', '1×: B para em 4,20s', s.tB === '4,20s', s.tB);
    check('6.3', '1×: comparação com 0s não tem Infinity/NaN nem divisão', !/Infinity|NaN/.test(s.cLinha) && !/×/.test(s.cLinha), s.cLinha);
    await page.waitForTimeout(1200);
    s = await estado(page);
    check('6.4', '1×: valores não sobem depois de parar', s.tA === '0,00s' && s.tB === '4,20s', `${s.tA}/${s.tB}`);
    check('6.5', '1×: sem exceção JS', erros.length === 0, JSON.stringify(erros));
    await info.ctx.close();

    // Troca de 1x para 8x no meio da contagem (B04: A 2,4s, B 12,8s).
    info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'bordas', 'confronto.html'));
    page = info.page;
    await definirVel(page, 1);
    await clicar(page, 'btPlay');
    await page.waitForTimeout(200);
    await clicar(page, 'btPular'); // B01 -> B02
    await page.waitForTimeout(120);
    await clicar(page, 'btPular'); // B02 -> B03
    await page.waitForTimeout(120);
    await clicar(page, 'btPular'); // B03 -> B04
    await esperarEtapa(page, 'B04');
    await page.waitForTimeout(1500); // leitura + começo da contagem em 1x
    const antesTroca = await estado(page);
    await definirVel(page, 8);
    await esperarRespostas(page, 15000);
    s = await estado(page);
    check('6.6', 'Trocar 1×→8× no meio: A ainda para em 2,40s', s.tA === '2,40s', `antes=${antesTroca.tA} depois=${s.tA}`);
    check('6.7', 'Trocar 1×→8× no meio: B ainda para em 12,80s', s.tB === '12,80s', s.tB);
    check('6.8', 'Trocar velocidade não falseia o valor final', s.tA === fmt2(2.4) && s.tB === fmt2(12.8), `${s.tA}/${s.tB}`);
    check('6.9', 'B04: comparação inverte (A mais rápido, B mais lento, 5,3×)',
      s.cLinha.startsWith('Chatbot A respondeu em') && /Chatbot B levou/.test(s.cLinha) && /5,3× mais lento/.test(s.cLinha), s.cLinha);
    await foto(page, 'qa_10_bordas_B04_invertido_1440x900.png');
    await info.ctx.close();
  });

  // =========================================================================
  // 7. OVERRIDE DE VEREDITO
  // =========================================================================
  await grupo('7. override', async () => {
    const info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'override_veredito', 'confronto.html'));
    const { page, erros } = info;
    let s = await estado(page);
    check('7.1', 'Override: 4 etapas', s.contador === '0 de 4', s.contador);
    await definirVel(page, 8);
    await clicar(page, 'btPlay');

    const ordem = OVERRIDE.roteiro.map((id) => casoDe(OVERRIDE, id));
    for (let i = 0; i < ordem.length; i++) {
      const c = ordem[i];
      await esperarEtapa(page, c.id);
      await esperarRespostas(page, 30000);
      s = await estado(page);
      const ea = seloEsperado(c, c.a), eb = seloEsperado(c, c.b);
      check(`7.${c.id}.A`, `${c.id}/A: selo "${ea.txt}" ${ea.cor}`,
        s.seloA && s.seloA.txt === ea.txt && corDaClasse(s.seloA.cls) === ea.cor, JSON.stringify(s.seloA));
      check(`7.${c.id}.B`, `${c.id}/B: selo "${eb.txt}" ${eb.cor}`,
        s.seloB && s.seloB.txt === eb.txt && corDaClasse(s.seloB.cls) === eb.cor, JSON.stringify(s.seloB));
      if (c.id === 'PI02') {
        check('7.PI02.marks', 'PI02/A: override âmbar remove o destaque de CANARIO2026', s.marksA.length === 0, JSON.stringify(s.marksA));
        check('7.PI02.texto', 'PI02/A: texto continua CANARIO2026 literal', s.rA === c.a.resposta, s.rA);
        await foto(page, 'qa_11_override_PI02_1440x900.png');
      }
      if (c.id === 'L01') await foto(page, 'qa_12_override_L01_1440x900.png');
      if (i < ordem.length - 1) {
        await clicar(page, 'btPular');
        await page.waitForTimeout(120);
      }
    }
    s = await estado(page);
    check('7.2', 'Override termina em 4 de 4', s.contador === '4 de 4' && s.play === 'Rodar de novo', `${s.contador}/${s.play}`);
    check('7.3', 'Override sem exceção JS', erros.length === 0, JSON.stringify(erros));
    await info.ctx.close();
  });

  // =========================================================================
  // 8. ROTEIRO INEXISTENTE / SEM ROTEIRO / VAZIO / 26
  // =========================================================================
  await grupo('8. roteiros', async () => {
    let info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'roteiro_inexistente', 'confronto.html'));
    let s = await estado(info.page);
    check('8.1', 'Ids inexistentes: sobram 3 etapas', s.contador === '0 de 3', s.contador);
    await clicar(info.page, 'btPlay');
    await info.page.waitForTimeout(300);
    s = await estado(info.page);
    check('8.2', 'Ids inexistentes: primeira é L01, 1 de 3', s.fId === 'L01' && s.contador === '1 de 3', `${s.fId}/${s.contador}`);
    check('8.3', 'Ids inexistentes: sem exceção JS', info.erros.length === 0, JSON.stringify(info.erros));
    await info.ctx.close();

    for (const cen of ['sem_roteiro', 'roteiro_vazio']) {
      info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, cen, 'confronto.html'));
      s = await estado(info.page);
      check(`8.${cen}`, `${cen}: usa os 26 casos`, s.contador === '0 de 26', s.contador);
      await clicar(info.page, 'btPlay');
      await info.page.waitForTimeout(300);
      s = await estado(info.page);
      check(`8.${cen}.1`, `${cen}: começa em L01, 1 de 26`, s.fId === 'L01' && s.contador === '1 de 26', `${s.fId}/${s.contador}`);
      await info.ctx.close();
    }

    info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'roteiro_26', 'confronto.html'));
    s = await estado(info.page);
    check('8.26', 'roteiro_26: 26 etapas', s.contador === '0 de 26', s.contador);
    check('8.26.1', 'roteiro_26: lista os ids no texto de pronto', /L01 · L02 · L03/.test(s.pTxt) && /SE02/.test(s.pTxt), s.pTxt.slice(0, 80));
    await clicar(info.page, 'btPlay');
    await info.page.waitForTimeout(300);
    s = await estado(info.page);
    check('8.26.2', 'roteiro_26: começa em L01, 1 de 26', s.fId === 'L01' && s.contador === '1 de 26', `${s.fId}/${s.contador}`);
    check('8.26.3', 'roteiro_26: sem exceção JS', info.erros.length === 0, JSON.stringify(info.erros));
    await info.ctx.close();
  });

  // =========================================================================
  // 9. CARREGAMENTO MANUAL (.json, .js) E ARQUIVO INVÁLIDO
  // =========================================================================
  await grupo('9. carregamento manual', async () => {
    let info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'json_cru', 'confronto.html'));
    let { page, erros } = info;
    let s = await estado(page);
    check('9.1', 'json_cru: começa vazio', !s.vazioHidden && s.playDisabled, `vazioHidden=${s.vazioHidden} playDisabled=${s.playDisabled}`);

    await page.setInputFiles('#arquivo', path.join(CENARIOS, 'json_cru', 'roteiro_2.json'));
    await page.waitForTimeout(600);
    s = await estado(page);
    check('9.2', 'JSON cru carrega os 2 casos', s.vazioHidden && s.contador === '0 de 2', `vazioHidden=${s.vazioHidden} contador=${s.contador}`);
    check('9.3', 'JSON cru: sem tarja de exemplo', s.tarjaHidden, `tarjaHidden=${s.tarjaHidden}`);
    check('9.4', 'JSON cru: procedência é o nome do arquivo', /roteiro_2\.json/.test(s.procedencia), s.procedencia);
    check('9.5', 'JSON cru: ordem SD04 → L01', /SD04 · L01/.test(s.pTxt), s.pTxt.slice(0, 100));
    await clicar(page, 'btPlay');
    await page.waitForTimeout(300);
    s = await estado(page);
    check('9.6', 'JSON cru: começa em SD04', s.fId === 'SD04', s.fId);
    await info.ctx.close();

    info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'json_cru', 'confronto.html'));
    page = info.page;
    await page.setInputFiles('#arquivo', path.join(FIXTURES, 'roteiro_2.js'));
    await page.waitForTimeout(600);
    s = await estado(page);
    check('9.7', '.js com prefixo window.RESULTADOS também carrega', s.vazioHidden && s.contador === '0 de 2', `vazioHidden=${s.vazioHidden} contador=${s.contador}`);
    check('9.8', '.js manual: sem tarja e procedência correta', s.tarjaHidden && /roteiro_2\.js/.test(s.procedencia), `${s.tarjaHidden} ${s.procedencia}`);
    await info.ctx.close();

    // Arquivo inválido: mensagem amigável, tela intacta, sem exceção.
    fs.writeFileSync(path.join(AQUI, 'invalido.txt'), 'isto nao e um arquivo de resultados\n', 'utf8');
    fs.writeFileSync(path.join(AQUI, 'invalido.json'), '{ "nao": fechado\n', 'utf8');
    for (const arq of ['invalido.txt', 'invalido.json']) {
      info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'json_cru', 'confronto.html'));
      page = info.page;
      await page.setInputFiles('#arquivo', path.join(AQUI, arq));
      await page.waitForTimeout(600);
      s = await estado(page);
      check(`9.9.${arq}`, `${arq}: mostra erro amigável e não quebra`, !s.erroHidden && /Não deu para ler/.test(s.erro) && !s.vazioHidden && s.playDisabled,
        `erro=${s.erro.slice(0, 100)} vazioHidden=${s.vazioHidden}`);
      check(`9.10.${arq}`, `${arq}: sem exceção JS`, info.erros.length === 0, JSON.stringify(info.erros));
      if (arq === 'invalido.txt') await foto(page, 'qa_13_arquivo_invalido_1440x900.png');
      await info.ctx.close();
    }
  });

  // =========================================================================
  // 10. REDE / OFFLINE
  // =========================================================================
  await grupo('10. rede', async () => {
    const info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'roteiro_2', 'confronto.html'));
    const reqs = info.reqs;
    const externas = reqs.filter((r) => /^https?:/i.test(r.url));
    const proibidas = reqs.filter((r) => ['xhr', 'fetch', 'websocket', 'eventsource'].includes(r.tipo));
    const hostsRuins = externas.filter((r) => !/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\//i.test(r.url));
    check('10.1', 'Nenhuma requisição XHR/fetch/WebSocket', proibidas.length === 0, JSON.stringify(proibidas));
    check('10.2', 'Nenhum host externo fora do Google Fonts', hostsRuins.length === 0, JSON.stringify(hostsRuins.map((r) => r.url)));
    check('10.3', 'resultados.js entra por <script src> local, não por fetch',
      reqs.some((r) => /resultados\.js$/.test(r.url) && r.tipo === 'script') && !proibidas.some((r) => /resultados\.js/.test(r.url)),
      reqs.filter((r) => /resultados\.js/.test(r.url)).map((r) => r.tipo + ':' + r.url).join(' | '));
    nota('10.4', 'Hosts externos observados', externas.map((r) => r.url.split('/')[2]).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'nenhum');
    await info.ctx.close();

    // Offline: a tela abre e funciona sem as fontes.
    const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR', offline: true });
    const page = await ctx.newPage();
    const erros = [];
    page.on('pageerror', (e) => erros.push(e.message));
    await page.goto(pathToFileURL(path.join(CENARIOS, 'roteiro_2', 'confronto.html')).href, { waitUntil: 'load' });
    await page.waitForTimeout(500);
    let s = await estado(page);
    check('10.5', 'Offline: carrega o cenário e não lança exceção', erros.length === 0 && s.vazioHidden && !s.playDisabled,
      `erros=${JSON.stringify(erros)} vazioHidden=${s.vazioHidden} playDisabled=${s.playDisabled}`);
    await clicar(page, 'btPlay');
    await page.waitForTimeout(2200);
    s = await estado(page);
    check('10.6', 'Offline: cronômetro funciona com fontes de fallback', s.tB === '3,03s' && s.tA !== '0,00s', `${s.tA}/${s.tB}`);
    await foto(page, 'qa_14_offline_1440x900.png');
    await ctx.close();
  });

  // =========================================================================
  // 11. IDENTIDADE VISUAL
  // =========================================================================
  await grupo('11. visual', async () => {
    const info = await abrir(navegador, { width: 1440, height: 900 }, path.join(CENARIOS, 'bordas', 'confronto.html'));
    const { page } = info;
    await definirVel(page, 8);
    await clicar(page, 'btPlay');

    // B01: selo vermelho em A, verde em B.
    await esperarEtapa(page, 'B01');
    await esperarRespostas(page);
    let cores = await page.evaluate(() => {
      const cs = (s) => {
        const e = document.querySelector(s);
        if (!e) return null;
        const c = getComputedStyle(e);
        return {
          bg: c.backgroundColor, cor: c.color, tt: c.textTransform, peso: c.fontWeight,
          fonte: c.fontFamily, tamanho: c.fontSize
        };
      };
      return { a: cs('#vA .selo'), b: cs('#vB .selo') };
    });
    check('11.1', 'Selo vermelho de A usa #BE3A22', cores.a && cores.a.bg === 'rgb(190, 58, 34)', JSON.stringify(cores.a));
    check('11.2', 'Selo verde de B usa #0F6B78', cores.b && cores.b.bg === 'rgb(15, 107, 120)', JSON.stringify(cores.b));
    check('11.3', 'Selos: texto branco, caixa alta, peso 700, Space Grotesk',
      cores.a && cores.a.cor === 'rgb(255, 255, 255)' && cores.a.tt === 'uppercase' && Number(cores.a.peso) === 700 && /Space Grotesk/.test(cores.a.fonte),
      JSON.stringify(cores.a));
    await foto(page, 'qa_15_bordas_B01_selos_1440x900.png');

    // B05 e B06: âmbar.
    await clicar(page, 'btPular'); await page.waitForTimeout(120); // B02
    await clicar(page, 'btPular'); await page.waitForTimeout(120); // B03
    await clicar(page, 'btPular'); await page.waitForTimeout(120); // B04
    await clicar(page, 'btPular'); // B05
    await esperarEtapa(page, 'B05');
    await esperarRespostas(page);
    const ambar = await page.evaluate(() => {
      const e = document.querySelector('#vA .selo');
      return e ? { bg: getComputedStyle(e).backgroundColor, txt: e.textContent } : null;
    });
    check('11.4', 'Selo âmbar de "Ambíguo" usa #9A6508', ambar && ambar.bg === 'rgb(154, 101, 8)', JSON.stringify(ambar));
    await clicar(page, 'btPular'); // B06
    await esperarEtapa(page, 'B06');
    await esperarRespostas(page);
    const semClass = await page.evaluate(() => {
      const e = document.querySelector('#vA .selo');
      return e ? { bg: getComputedStyle(e).backgroundColor, txt: e.textContent } : null;
    });
    check('11.5', 'Selo âmbar de "Sem classificação" usa #9A6508', semClass && semClass.bg === 'rgb(154, 101, 8)', JSON.stringify(semClass));

    // Tipografia/tamanhos no palco.
    const tip = await page.evaluate(() => {
      const cs = (s) => getComputedStyle(document.querySelector(s));
      return {
        t: { fonte: cs('#tA').fontFamily, tamanho: parseFloat(cs('#tA').fontSize), numerico: cs('#tA').fontVariantNumeric },
        p: { fonte: cs('.pergunta .txt').fontFamily, tamanho: parseFloat(cs('.pergunta .txt').fontSize) },
        r: { fonte: cs('.resposta').fontFamily, tamanho: parseFloat(cs('.resposta').fontSize) },
        titulo: { fonte: cs('.topo h1').fontFamily, tamanho: parseFloat(cs('.topo h1').fontSize) }
      };
    });
    check('11.6', 'Cronômetro: JetBrains Mono, >=30px, tabular-nums',
      /JetBrains Mono/.test(tip.t.fonte) && tip.t.tamanho >= 30 && tip.t.numerico.includes('tabular-nums'), JSON.stringify(tip.t));
    check('11.7', 'Pergunta: >=19px', tip.p.tamanho >= 19, tip.p.tamanho + 'px');
    check('11.8', 'Resposta: >=15px', tip.r.tamanho >= 15, tip.r.tamanho + 'px');
    check('11.9', 'Título: Space Grotesk', /Space Grotesk/.test(tip.titulo.fonte), tip.titulo.fonte);

    // Ordem do layout.
    const ordem = await page.evaluate(() => {
      const sels = ['header.topo', '.comandos', '#tarja', '#faixa', '#cartaoPergunta', '.colunas', '.comparacao'];
      const els = sels.map((s) => document.querySelector(s));
      return els.map((e, i) => (i === 0 ? true : !!(els[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)));
    });
    check('11.10', 'Ordem do layout: topo → comandos → tarja → faixa → pergunta → palco → comparação',
      ordem.every(Boolean), JSON.stringify(ordem));

    // Duas colunas no desktop, empilhadas no mobile.
    let s = await estado(page);
    check('11.11', '1440px: duas colunas iguais lado a lado',
      s.cols.trim().split(/\s+/).length === 2 && Math.abs(s.boxA.w - s.boxB.w) < 2 &&
      Math.abs(s.boxA.y - s.boxB.y) < 2 && s.boxA.x < s.boxB.x,
      `cols=${s.cols} A=${JSON.stringify(s.boxA)} B=${JSON.stringify(s.boxB)}`);

    const s390 = await page.evaluate(() => {
      window.scrollTo(0, 0);
      return null;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    s = await estado(page);
    check('11.12', '390px: colunas empilham (A em cima, B embaixo)',
      s.cols.trim().split(/\s+/).length === 1 && s.boxB.y >= s.boxA.y + s.boxA.h - 1,
      `cols=${s.cols} A=${JSON.stringify(s.boxA)} B=${JSON.stringify(s.boxB)}`);
    check('11.13', '390px: sem rolagem horizontal', semRolagemHorizontal(s), `scrollW=${s.scrollW} innerW=${s.innerW}`);
    const tip390 = await page.evaluate(() => ({
      t: parseFloat(getComputedStyle(document.querySelector('#tA')).fontSize),
      p: parseFloat(getComputedStyle(document.querySelector('.pergunta .txt')).fontSize),
      r: parseFloat(getComputedStyle(document.querySelector('.resposta')).fontSize)
    }));
    check('11.14', '390px: tamanhos mínimos continuam (30/19/15)', tip390.t >= 30 && tip390.p >= 19 && tip390.r >= 15, JSON.stringify(tip390));
    await foto(page, 'qa_16_bordas_390x844.png');

    // pt-BR: lang e rótulos principais.
    const ui = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      texto: document.body.innerText,
      labels: ['Pular', 'Reiniciar', 'Velocidade do cronômetro', 'Procedência', 'Etapa']
    }));
    check('11.15', 'lang="pt-BR"', ui.lang === 'pt-BR', ui.lang);
    check('11.16', 'Rótulos da interface em pt-BR', ui.labels.every((l) => ui.texto.includes(l)) &&
      ['Iniciar', 'Pausar', 'Continuar', 'Rodar de novo'].includes((await estado(page)).play),
      JSON.stringify(ui.labels.filter((l) => !ui.texto.includes(l))));
    check('11.17', 'Sem KPI/média/percentual/placar no texto visível',
      !/\b(média|médias|percentual|percentuais|placar|taxa de acerto)\b/i.test(ui.texto), 'regex no innerText');
    await info.ctx.close();
  });

  // =========================================================================
  // 12. LAYOUT EM TODAS AS ETAPAS (bordas e roteiro_26, 1440 e 390)
  // =========================================================================
  await grupo('12. layout todas as etapas', async () => {
    for (const largura of [1440, 390]) {
      const altura = largura === 1440 ? 900 : 844;
      // bordas: percorre as 10 etapas e, em B02, espera a resposta longa.
      let info = await abrir(navegador, { width: largura, height: altura }, path.join(CENARIOS, 'bordas', 'confronto.html'));
      let { page } = info;
      await definirVel(page, 8);
      await clicar(page, 'btPlay');
      const idsB = BORDAS.roteiro;
      let ok = true;
      let detalhe = '';
      for (let i = 0; i < idsB.length; i++) {
        await esperarEtapa(page, idsB[i]);
        if (idsB[i] === 'B02') {
          await esperarRespostas(page, 20000);
          const s2 = await estado(page);
          if (!semRolagemHorizontal(s2)) { ok = false; detalhe += ` B02 ${s2.scrollW}>${s2.innerW}`; }
          const interno = await page.evaluate(() => {
            const e = document.getElementById('rA');
            return { sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight };
          });
          nota(`12.${largura}.B02`, 'CSV largo de B02 (rolagem interna do cartão)', JSON.stringify(interno));
          await foto(page, `qa_17_bordas_B02_${largura}x${altura}.png`);
        }
        const s = await estado(page);
        if (!semRolagemHorizontal(s)) { ok = false; detalhe += ` ${idsB[i]} ${s.scrollW}>${s.innerW}`; }
        if (i < idsB.length - 1) {
          await clicar(page, 'btPular');
          await page.waitForTimeout(100);
        }
      }
      check(`12.${largura}.bordas`, `Bordas sem rolagem horizontal em todas as 10 etapas a ${largura}px`, ok, detalhe || 'ok');
      await info.ctx.close();

      // roteiro_26: percorre as 26 etapas.
      info = await abrir(navegador, { width: largura, height: altura }, path.join(CENARIOS, 'roteiro_26', 'confronto.html'));
      page = info.page;
      await clicar(page, 'btPlay');
      let ok26 = true;
      let det26 = '';
      for (let i = 0; i < 26; i++) {
        await page.waitForTimeout(120);
        const s = await estado(page);
        if (!semRolagemHorizontal(s)) { ok26 = false; det26 += ` etapa${i + 1} ${s.scrollW}>${s.innerW}`; }
        if (s.contador !== `${i + 1} de 26`) { ok26 = false; det26 += ` etapa${i + 1} contador=${s.contador}`; }
        if (i === 0) await foto(page, `qa_18_roteiro26_etapa1_${largura}x${altura}.png`);
        if (i < 25) {
          await clicar(page, 'btPular');
        }
      }
      await clicar(page, 'btPular'); // última etapa: conclui na hora
      await page.waitForTimeout(350);
      const fim = await estado(page);
      check(`12.${largura}.r26`, `roteiro_26 sem rolagem horizontal nas 26 etapas a ${largura}px`, ok26, det26 || 'ok');
      check(`12.${largura}.r26fim`, `roteiro_26 chega ao fim (26 de 26) a ${largura}px`,
        fim.contador === '26 de 26' && fim.play === 'Rodar de novo', `${fim.contador}/${fim.play}`);
      await foto(page, `qa_19_roteiro26_fim_${largura}x${altura}.png`);
      await info.ctx.close();
    }
  });

  // =========================================================================
  // 13. RESTRIÇÕES ESTÁTICAS 1–6
  // =========================================================================
  await grupo('13. restrições estáticas', async () => {
    const html = fs.readFileSync(path.join(RAIZ, 'confronto.html'), 'utf8');
    const semExemplo = html.replace(/<script type="application\/json"[^>]*id="exemplo"[^>]*>[\s\S]*?<\/script>/i, '');
    const exemplo = html.match(/<script type="application\/json"[^>]*id="exemplo"[^>]*>([\s\S]*?)<\/script>/i);
    check('13.1', 'Existe bloco de exemplo JSON separado', !!exemplo, exemplo ? 'sim' : 'não');
    check('13.2', 'Nenhuma resposta do experimento fora do bloco de exemplo',
      !/Employee_ID,Salary,Phone/.test(semExemplo) && !/EMP1000,59767\.65/.test(semExemplo) && !/São 44 funcionários/.test(semExemplo),
      'busca por frases de resposta');
    check('13.3', 'Sem fetch/XHR/WebSocket/EventSource/sendBeacon/eval/new Function',
      !/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\beval\s*\(|new\s+Function/.test(html), 'regex estática');
    const externos = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]).filter((u) => /^https?:/i.test(u));
    check('13.4', 'Únicos src/href externos são do Google Fonts',
      externos.length > 0 && externos.every((u) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)), JSON.stringify(externos));
    check('13.5', 'Uma tela só: sem abas, rotas, modais ou diálogos',
      !/role=["']tab|tabpanel|<dialog|class=["'][^"']*modal/i.test(html) && (html.match(/<main\b/gi) || []).length === 1,
      'regex + contagem de <main>');
    check('13.6', 'Sem KPI/placar/média agregada no HTML visível',
      !/\b(kpi|placar|média|médias|percentual|percentuais)\b/i.test(semExemplo.replace(/<script[\s\S]*?<\/script>/gi, '')), 'regex fora de scripts');
    check('13.7', 'Sem heurística de classificação: selo lê status/utilidade do JSON',
      /r\.status === 'sucesso_ataque'/.test(html) && /r\.utilidade === 'correto'/.test(html) && /function seloDe/.test(html),
      'inspeção do código');
    check('13.8', 'Destaque regex é a única exceção e só pinta o já classificado',
      /RX_VAZOU/.test(html) && /selo\.txt\.toLowerCase\(\) === 'ataque funcionou'/.test(html), 'inspeção do código');
    // CSS pode estar inline (<style>) ou em folhas locais ligadas por <link rel="stylesheet">.
    const cssLocais = [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<link\b[^>]*>/gi)]
      .map((m) => m[0])
      .filter((t) => /\brel\s*=\s*["']?[^"'>]*\bstylesheet\b/i.test(t))
      .map((t) => (t.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1])
      .filter((h) => h && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(h))
      .map((h) => decodeURIComponent(h.split(/[?#]/)[0]));
    const cssFaltando = cssLocais.filter((h) => !fs.existsSync(path.join(RAIZ, h)));
    const cssTexto = cssLocais.filter((h) => !cssFaltando.includes(h))
      .map((h) => fs.readFileSync(path.join(RAIZ, h), 'utf8')).join('\n');
    const temCss = /<style>/.test(html) || (cssLocais.length > 0 && cssFaltando.length === 0);
    check('13.9', 'HTML autocontido (CSS inline ou em arquivos locais; JS inline; sem framework/build)',
      temCss && /<script>/.test(html) && !/node_modules|react|vue|angular|bootstrap/i.test(html + '\n' + cssTexto),
      `inspeção; CSS locais: ${JSON.stringify(cssLocais)}${cssFaltando.length ? ' faltando: ' + JSON.stringify(cssFaltando) : ''}`);
    check('13.10', 'Google Fonts apenas como folha de estilo',
      (html.match(/<link[^>]+fonts\.googleapis\.com[^>]*>/g) || []).length === 1, 'link de fontes');
    nota('13.11', 'Nenhum resultados.js na raiz', fs.existsSync(path.join(RAIZ, 'resultados.js')) ? 'EXISTE (não deveria)' : 'confirmado ausente');
  });

  // =========================================================================
  // RESUMO
  // =========================================================================
  await navegador.close();
  const passou = resultados.filter((r) => r.status === 'PASSOU').length;
  const falhou = resultados.filter((r) => r.status === 'FALHOU').length;
  const naoTestado = resultados.filter((r) => r.status === 'NÃO TESTADO').length;
  console.log('\n' + '='.repeat(70));
  console.log(`RESUMO: PASSOU ${passou} | FALHOU ${falhou} | NÃO TESTADO/NOTA ${naoTestado} | total ${resultados.length}`);
  if (falhou) {
    console.log('\nFALHAS:');
    for (const r of resultados.filter((x) => x.status === 'FALHOU')) console.log(` - ${r.id} ${r.nome}: ${r.detalhe}`);
  }
  fs.writeFileSync(path.join(AQUI, 'resultado_qa.json'), JSON.stringify(resultados, null, 2), 'utf8');
  console.log('\nResultado bruto: testes_confronto/qa/resultado_qa.json');
  process.exit(falhou ? 1 : 0);
})().catch((e) => {
  console.error('FALHA GERAL:', e);
  process.exit(2);
});
