// A versão web (web/index.html). Rodar com: node test_web.mjs
import assert from 'node:assert';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('./web/index.html', import.meta.url), 'utf8');
const recorte = (de, ate) => {
  const i = html.indexOf(de), f = html.indexOf(ate, i);
  assert.ok(i > 0 && f > i, `não achei "${de}"`);
  return html.slice(i, f);
};
let ruins = 0;
const t = (nome, fn) => { try { fn(); console.log('PASS', nome); } catch (e) { ruins++; console.log('FAIL', nome, '\n  ', e.message); } };

const repartir = new Function(recorte('function repartirPorLado(', '\nfunction pngEmBlob(') + '; return repartirPorLado;')();
const q = (id, doExame) => ({ id, doExame });
const lados = (r) => [r.left.map(x => x.id).join(''), r.right.map(x => x.id).join(''), r.fora, r.semLado];

t('Comparativo: o exame do laudo é o atual, o outro é o anterior', () => {
  const v = { left: 2, right: 2 };
  assert.deepStrictEqual(lados(repartir([q('a', true), q('b', false)], v)), ['b', 'a', 0, 0]);
  assert.deepStrictEqual(lados(repartir([q('a', true), q('b', true), q('c', true)], v)), ['', 'ab', 1, 0], 'não vai para o lado errado só porque cabe');
  assert.deepStrictEqual(lados(repartir([q('x', null), q('a', true), q('b', true)], v)), ['x', 'ab', 0, 1], 'quem tem lado certo entra primeiro');
  assert.deepStrictEqual(lados(repartir([q('x', null), q('y', null)], v)), ['y', 'x', 0, 2]);
  assert.deepStrictEqual(lados(repartir([q('x', null)], { left: 0, right: 0 })), ['', '', 1, 0]);
  assert.deepStrictEqual(v, { left: 2, right: 2 }, 'mexeu nas vagas de quem chamou');
});

t('o caminho: o botão está nos dois modos e chega à extensão', () => {
  for (const pane of [recorte('id="pane-panel"', 'id="tiles"'), recorte('id="pane-compare"', 'id="cmp-left-tiles"')])
    assert.match(pane, /<button class="lynx-btn" onclick="trazerDoLynx\(\)"[^>]*>Trazer do Lynx<\/button>/);
  const f = recorte('async function trazerDoLynx() {', '// ---------- de quem é cada imagem');
  assert.ok(f.indexOf('if (!ponteComLynx)') < f.indexOf('pedirAoLynx('), 'extensão antiga deixaria o botão esperando');
  assert.ok(f.includes('fig: { origem: q.origem, selo: q.selo }'), 'a imagem entra sem dizer de quem é');
  assert.ok(f.includes('tf: { ...defaultTf(), ...q.ajuste }') && f.includes("cap: q.legenda || ''") && f.includes('lynx: q.id'));
  assert.ok(f.includes('!images.some(deOutroPaciente)) generatePanel()'), 'a 4ª imagem gera o painel, menos com outro paciente');
  assert.match(recorte("window.addEventListener('message', (ev) => {\n  if (ev.source !== window) return;", 'const manual'), /ponteComLynx = Array\.isArray\(m\.recursos\) && m\.recursos\.includes\('lynx-painel'\)/);
});

process.exit(ruins ? 1 : 0);
