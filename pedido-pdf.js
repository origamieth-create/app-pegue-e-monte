// PDF do pedido: 1ª folha com o pedido (foto, datas, cliente, peças e valores) e,
// nas folhas seguintes, o contrato. O PDF é montado aqui mesmo no celular, sem
// biblioteca de fora (letra Helvetica, que todo leitor de PDF já tem).
const LARG = [[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]];
// (larguras das letras da Helvetica normal e negrito, códigos 32 a 255)
const ESP = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89,
  0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96,
  0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
const A4 = [595.28, 841.89];

// Texto só com as letras que a Helvetica tem (emojis e símbolos estranhos saem)
export function letras(s) {
  let out = '';
  for (const ch of String(s ?? '').normalize('NFC')) {
    const c = ch.codePointAt(0);
    if (c === 9) { out += ' '; continue; }
    if (c === 10) { out += '\n'; continue; }
    if (c < 32 || c === 127) continue;
    if (c < 127 || (c >= 160 && c <= 255)) { out += ch; continue; }
    if (ESP[c]) { out += String.fromCharCode(ESP[c]); continue; }
    if (c === 0x2212) { out += '-'; continue; }
    const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (base && base.length === 1 && base.codePointAt(0) < 256 && base.codePointAt(0) >= 32) out += base;
  }
  return out.replace(/\r/g, '').replace(/ {2,}/g, ' ');
}
export function largura(s, neg, tam) {
  const t = LARG[neg ? 1 : 0];
  let w = 0;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); w += c >= 32 && c <= 255 ? (t[c - 32] || 556) : 556; }
  return (w / 1000) * tam;
}
// Corta o texto para caber na largura (com reticências)
export function caber(s, neg, tam, max) {
  if (largura(s, neg, tam) <= max) return s;
  let t = s;
  while (t.length > 1 && largura(t + '\u0085', neg, tam) > max) t = t.slice(0, -1);
  return t.trimEnd() + '\u0085';
}
// Quebra em linhas que cabem na largura (palavras grandes demais são partidas)
export function quebrar(s, neg, tam, max) {
  const linhas = [];
  for (const par of String(s).split('\n')) {
    let atual = '';
    for (let palavra of par.split(' ')) {
      while (largura(palavra, neg, tam) > max) {
        let k = palavra.length;
        while (k > 1 && largura(palavra.slice(0, k), neg, tam) > max) k--;
        if (atual) { linhas.push(atual); atual = ''; }
        linhas.push(palavra.slice(0, k)); palavra = palavra.slice(k);
      }
      const tenta = atual ? atual + ' ' + palavra : palavra;
      if (largura(tenta, neg, tam) <= max) atual = tenta;
      else { linhas.push(atual); atual = palavra; }
    }
    linhas.push(atual);
  }
  return linhas;
}

const num = (v) => (Math.round(v * 100) / 100).toString();
const corPdf = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => num(parseInt(h.slice(i, i + 2), 16) / 255)).join(' '); };
const strPdf = (s) => '(' + s.replace(/[\\()]/g, (c) => '\\' + c) + ')';

// Folhas A4. Coordenadas a partir do canto de CIMA à esquerda, em pontos.
export class Doc {
  constructor() { this.pags = []; this.imgs = []; this.nova(); }
  nova() { this.c = []; this.pags.push(this.c); return this; }
  y(v) { return num(A4[1] - v); }
  caminhoRet(x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    if (!r) return `${num(x)} ${this.y(y + h)} ${num(w)} ${num(h)} re`;
    const k = r * 0.5523, X = (v) => num(v), Y = (v) => this.y(v);
    return [`${X(x + r)} ${Y(y)} m`, `${X(x + w - r)} ${Y(y)} l`, `${X(x + w - r + k)} ${Y(y)} ${X(x + w)} ${Y(y + r - k)} ${X(x + w)} ${Y(y + r)} c`,
      `${X(x + w)} ${Y(y + h - r)} l`, `${X(x + w)} ${Y(y + h - r + k)} ${X(x + w - r + k)} ${Y(y + h)} ${X(x + w - r)} ${Y(y + h)} c`,
      `${X(x + r)} ${Y(y + h)} l`, `${X(x + r - k)} ${Y(y + h)} ${X(x)} ${Y(y + h - r + k)} ${X(x)} ${Y(y + h - r)} c`,
      `${X(x)} ${Y(y + r)} l`, `${X(x)} ${Y(y + r - k)} ${X(x + r - k)} ${Y(y)} ${X(x + r)} ${Y(y)} c`, 'h'].join(' ');
  }
  ret(x, y, w, h, { r = 0, fundo = null, borda = null, lw = 1 } = {}) {
    const ops = [];
    if (fundo) ops.push(corPdf(fundo) + ' rg');
    if (borda) ops.push(corPdf(borda) + ' RG', num(lw) + ' w');
    ops.push(this.caminhoRet(x, y, w, h, r), fundo && borda ? 'B' : fundo ? 'f' : 'S');
    this.c.push('q ' + ops.join(' ') + ' Q');
  }
  linha(x1, y1, x2, y2, { cor = '#EDE3D8', lw = 1, tracejado = false } = {}) {
    this.c.push(`q ${corPdf(cor)} RG ${num(lw)} w ${tracejado ? '[1 2] 0 d ' : ''}${num(x1)} ${this.y(y1)} m ${num(x2)} ${this.y(y2)} l S Q`);
  }
  // y = linha de base do texto
  texto(x, y, s, { tam = 10, neg = false, cor = '#2A1B3D', alinha = 'esq', espaco = 0 } = {}) {
    if (!s) return 0;
    const w = largura(s, neg, tam) + espaco * Math.max(0, s.length - 1);
    const x0 = alinha === 'dir' ? x - w : alinha === 'meio' ? x - w / 2 : x;
    this.c.push(`BT ${corPdf(cor)} rg /${neg ? 'F2' : 'F1'} ${num(tam)} Tf ${num(espaco)} Tc ${num(x0)} ${this.y(y)} Td ${strPdf(s)} Tj ET`);
    return w;
  }
  imagem(img, x, y, w, h, { r = 0, redonda = false } = {}) {
    if (!img || !img.bytes) return false;
    const nome = 'Im' + (this.imgs.length + 1);
    this.imgs.push({ nome, ...img });
    const clip = redonda ? this.caminhoRet(x, y, w, h, Math.min(w, h) / 2) : this.caminhoRet(x, y, w, h, r);
    this.c.push(`q ${clip} W n ${num(w)} 0 0 ${num(h)} ${num(x)} ${this.y(y + h)} cm /${nome} Do Q`);
    return true;
  }
  bytes() {
    const partes = []; const offs = []; let tam = 0;
    const add = (s) => { partes.push(s); tam += s.length; };
    const obj = (n, corpo) => { offs[n] = tam; add(`${n} 0 obj\n${corpo}\nendobj\n`); };
    add('%PDF-1.4\n%âãÏÓ\n');
    const nP = this.pags.length, nI = this.imgs.length;
    // 1 catálogo, 2 páginas, 3 e 4 letras, depois imagens, depois (página + conteúdo) de cada folha
    const idImg = (i) => 5 + i, idPag = (i) => 5 + nI + i * 2, idCont = (i) => 6 + nI + i * 2;
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${nP} /Kids [${this.pags.map((_, i) => idPag(i) + ' 0 R').join(' ')}] >>`);
    const fonte = (nome, i) => `<< /Type /Font /Subtype /Type1 /BaseFont /${nome} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${LARG[i].join(' ')}] >>`;
    obj(3, fonte('Helvetica', 0));
    obj(4, fonte('Helvetica-Bold', 1));
    this.imgs.forEach((im, i) => {
      let bin = ''; const b = im.bytes;
      for (let k = 0; k < b.length; k += 8192) bin += String.fromCharCode.apply(null, b.subarray(k, k + 8192));
      offs[idImg(i)] = tam;
      add(`${idImg(i)} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.length} >>\nstream\n`);
      add(bin); add('\nendstream\nendobj\n');
    });
    const xo = this.imgs.length ? `/XObject << ${this.imgs.map((im, i) => `/${im.nome} ${idImg(i)} 0 R`).join(' ')} >>` : '';
    this.pags.forEach((c, i) => {
      obj(idPag(i), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> ${xo} >> /Contents ${idCont(i)} 0 R >>`);
      const s = c.join('\n');
      obj(idCont(i), `<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    });
    const total = 5 + nI + nP * 2;
    const xref = tam;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let n = 1; n < total; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
    add(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const tudo = partes.join('');
    const u = new Uint8Array(tudo.length);
    for (let i = 0; i < tudo.length; i++) u[i] = tudo.charCodeAt(i) & 255;
    return u;
  }
}

// Peça "2 Bandejas" -> { q: '2', nome: 'Bandejas' }; sem número -> q vazio
export function separarPeca(p) {
  const s = letras(p).trim();
  const m = s.match(/^(\d{1,4})\s*(?:x|un\.?|unid\.?|unidades?|-)?\s+(.+)$/i);
  return m ? { q: m[1], nome: m[2] } : { q: '', nome: s.replace(/^[-•\u0095*]\s*/, '') };
}

const COR = { vermelho: '#C73B48', tinta: '#2A1B3D', cinza: '#6B6175', claro: '#8A8194', borda: '#EDE3D8', creme: '#FFFBF7', rosa: '#F7D6DB', fundoFoto: '#F6EEE6' };
const M = 40; // margem
const LARG_UTIL = A4[0] - 2 * M;

// Caixa com título vermelho em maiúsculas; devolve a altura usada
function caixa(d, x, y, w, titulo, linhas, { tam = 10, alt = 15 } = {}) {
  const h = 26 + linhas.length * alt + 4;
  d.ret(x, y, w, h, { r: 8, borda: COR.borda, lw: 1 });
  d.texto(x + 11, y + 17, letras(titulo).toUpperCase(), { tam: 7.6, neg: true, cor: COR.vermelho, espaco: 0.5 });
  linhas.forEach((ln, i) => {
    const by = y + 32 + i * alt;
    let cx = x + 11;
    for (const [t, neg] of ln) {
      const s = caber(letras(t), neg, tam, x + w - 11 - cx);
      cx += d.texto(cx, by, s, { tam, neg });
    }
  });
  return h;
}

/**
 * info = {
 *   loja: { nome, contato, iniciais }, feitoEm, kit,
 *   datas: [[rótulo, valor], ...], cliente: { nome, linhas: [..] },
 *   pecas: [texto, ...], valores: [[rótulo, valor, destaque], ...],
 *   contrato: { texto, aceite } | null
 * }
 * fotos = { kit: {bytes,w,h} | null, logo: {bytes,w,h} | null }
 */
export function montarPdf(info, fotos = {}) {
  const d = new Doc();
  const cabecalho = (pequeno) => {
    const lado = pequeno ? 30 : 42;
    if (!d.imagem(fotos.logo, M, M, lado, lado, { redonda: true })) {
      d.ret(M, M, lado, lado, { r: lado / 2, fundo: COR.rosa });
      d.texto(M + lado / 2, M + lado / 2 + (pequeno ? 3.5 : 4.5), letras(info.loja.iniciais || ''), { tam: pequeno ? 10 : 13, neg: true, cor: COR.vermelho, alinha: 'meio' });
    }
    const tx = M + lado + 10;
    const maxNome = A4[0] - M - tx - (pequeno ? 170 : 150);
    d.texto(tx, M + (pequeno ? 13 : 17), caber(letras(info.loja.nome), true, pequeno ? 11 : 14, maxNome), { tam: pequeno ? 11 : 14, neg: true });
    if (info.loja.contato) d.texto(tx, M + (pequeno ? 25 : 32), caber(letras(info.loja.contato), false, 9, maxNome), { tam: 9, cor: COR.cinza });
    const fim = A4[0] - M;
    d.texto(fim, M + (pequeno ? 13 : 17), pequeno ? 'Contrato de locação' : 'Pedido de reserva', { tam: pequeno ? 10.5 : 12, neg: true, alinha: 'dir' });
    if (info.feitoEm) d.texto(fim, M + (pequeno ? 25 : 32), letras(info.feitoEm), { tam: 9, cor: COR.cinza, alinha: 'dir' });
    const ly = M + lado + 10;
    d.linha(M, ly, A4[0] - M, ly, { cor: COR.vermelho, lw: pequeno ? 1.2 : 2.2 });
    return ly;
  };

  // ---------- folha 1: o pedido ----------
  let y = cabecalho(false) + 16;
  const lado = 170;
  if (!d.imagem(fotos.kit, M, y, lado, lado, { r: 12 })) {
    d.ret(M, y, lado, lado, { r: 12, fundo: COR.fundoFoto });
    d.texto(M + lado / 2, y + lado / 2 + 3, 'Sem foto', { tam: 9, cor: COR.claro, alinha: 'meio' });
  }
  const dx = M + lado + 14, dw = A4[0] - M - dx;
  const nomeLin = quebrar(letras(info.kit), true, 13, dw).slice(0, 2);
  nomeLin.forEach((l, i) => d.texto(dx, y + 12 + i * 16, l, { tam: 13, neg: true }));
  let ry = y + 12 + (nomeLin.length - 1) * 16 + 10;
  ry += caixa(d, dx, ry, dw, 'Festa e datas', info.datas.map(([r, v]) => [[r + ': ', true], [v, false]])) + 8;
  const cli = [[[info.cliente.nome, true]], ...info.cliente.linhas.filter(Boolean).map((l) => [[l, false]])];
  ry += caixa(d, dx, ry, dw, 'Cliente', cli);
  y = Math.max(y + lado, ry) + 14;

  const ct = info.contrato && String(info.contrato.texto || '').trim() ? info.contrato : null;
  // peças: 2 colunas; se não couber, 3 colunas com letra menor; se ainda assim não couber, "+ N peças"
  const pecas = (info.pecas || []).map(separarPeca).filter((p) => p.nome);
  const altValores = 50, rodape = A4[1] - M - 22;
  const espaco = rodape - 14 - altValores - 12 - y - 34; // altura livre para as linhas da lista
  const tentativa = [{ col: 2, tam: 10, alt: 17 }, { col: 3, tam: 8.4, alt: 13.4 }];
  let lay = tentativa[0];
  for (const t of tentativa) { lay = t; if (Math.ceil(pecas.length / t.col) * t.alt <= espaco) break; }
  const porCol = Math.max(1, Math.floor(espaco / lay.alt));
  let mostrar = pecas, sobra = 0;
  if (pecas.length > porCol * lay.col) { mostrar = pecas.slice(0, porCol * lay.col - 1); sobra = pecas.length - mostrar.length; }
  if (pecas.length) {
    const linhasCol = Math.ceil((mostrar.length + (sobra ? 1 : 0)) / lay.col);
    const h = 34 + linhasCol * lay.alt + 6;
    d.ret(M, y, LARG_UTIL, h, { r: 8, borda: COR.borda });
    const todasComNumero = pecas.every((p) => p.q);
    const soma = pecas.reduce((s, p) => s + (Number(p.q) || 0), 0);
    const tit = `O que vem no kit (${todasComNumero ? soma + (soma === 1 ? ' peça' : ' peças') : pecas.length + (pecas.length === 1 ? ' item' : ' itens')})`;
    d.texto(M + 11, y + 17, letras(tit).toUpperCase(), { tam: 7.6, neg: true, cor: COR.vermelho, espaco: 0.5 });
    const gap = 16, cw = (LARG_UTIL - 22 - gap * (lay.col - 1)) / lay.col;
    const itens = mostrar.map((p) => p);
    if (sobra) itens.push({ q: '+', nome: `${sobra} ${sobra === 1 ? 'item' : 'itens'}${ct ? ' (lista completa no contrato)' : ''}` });
    itens.forEach((p, i) => {
      const col = Math.floor(i / linhasCol), lin = i % linhasCol;
      const x = M + 11 + col * (cw + gap), by = y + 34 + lin * lay.alt + lay.tam * 0.35;
      const qw = lay.tam * 2.1;
      d.texto(x, by, p.q || '\u0095', { tam: lay.tam, neg: true, cor: COR.vermelho });
      d.texto(x + qw, by, caber(p.nome, false, lay.tam, cw - qw), { tam: lay.tam });
      d.linha(x, by + lay.alt * 0.42, x + cw, by + lay.alt * 0.42, { cor: COR.borda, lw: 0.6, tracejado: true });
    });
    y += h + 12;
  }

  // valores
  const vs = info.valores || [];
  if (vs.length) {
    const g = 10, w = (LARG_UTIL - g * (vs.length - 1)) / vs.length;
    vs.forEach(([rot, val, dest], i) => {
      const x = M + i * (w + g);
      d.ret(x, y, w, altValores, { r: 8, fundo: COR.creme, borda: COR.borda, lw: 0.6 });
      d.texto(x + 11, y + 17, caber(letras(rot), false, 8.6, w - 22), { tam: 8.6, cor: COR.cinza });
      d.texto(x + 11, y + 37, caber(letras(val), true, 14, w - 22), { tam: 14, neg: true, cor: dest ? COR.vermelho : COR.tinta });
    });
  }

  // ---------- contrato nas folhas seguintes ----------
  const linhasCt = ct ? quebrar(letras(ct.texto), false, 10, LARG_UTIL) : [];
  const aceite = ct && ct.aceite ? quebrar(letras(ct.aceite), false, 9.5, LARG_UTIL - 22) : [];
  const folhas = [];
  if (ct) {
    let pag = null, cy = 0;
    const abrir = () => { d.nova(); pag = d.pags.length; cy = cabecalho(true) + 24; folhas.push(pag); };
    abrir();
    const limite = A4[1] - M - 30;
    for (const l of linhasCt) {
      if (cy > limite) abrir();
      if (l) d.texto(M, cy, l, { tam: 10, neg: /^[A-ZÀ-Ý0-9 .,:;\-\u0096]{6,}$/.test(l) && !/[a-z]/.test(l) });
      cy += 14;
    }
    if (aceite.length) {
      const h = 16 + aceite.length * 13;
      if (cy + h > limite + 14) abrir();
      cy += 6;
      d.ret(M, cy, LARG_UTIL, h, { r: 8, fundo: '#EEF8F2' });
      aceite.forEach((l, i) => d.texto(M + 11, cy + 18 + i * 13, l, { tam: 9.5, cor: '#1F7A52' }));
    }
  }
  // rodapé de todas as folhas
  const n = d.pags.length;
  d.pags.forEach((c, i) => {
    d.c = c;
    const fy = A4[1] - M - 8;
    d.linha(M, fy - 12, A4[0] - M, fy - 12, { cor: COR.borda, lw: 0.8 });
    d.texto(M, fy, `Página ${i + 1} de ${n}`, { tam: 8.5, cor: COR.claro });
    const dir = i === 0 ? (n > 1 ? 'Contrato de locação nas páginas seguintes' : '') : letras(info.loja.nome);
    if (dir) d.texto(A4[0] - M, fy, caber(dir, false, 8.5, 300), { tam: 8.5, cor: COR.claro, alinha: 'dir' });
  });
  return d.bytes();
}

// Foto de um link -> JPEG quadrado (recorta o meio), para entrar no PDF. Sem foto/erro: null.
export function fotoQuadrada(url, lado = 640) {
  return new Promise((ok) => {
    if (!url) return ok(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const t = setTimeout(() => ok(null), 9000);
    img.onerror = () => { clearTimeout(t); ok(null); };
    img.onload = () => {
      clearTimeout(t);
      try {
        const s = Math.min(img.naturalWidth, img.naturalHeight);
        if (!s) return ok(null);
        const L = Math.min(lado, s);
        const cv = document.createElement('canvas'); cv.width = L; cv.height = L;
        const g = cv.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, L, L);
        g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, L, L);
        cv.toBlob(async (b) => {
          if (!b) return ok(null);
          try { ok({ bytes: new Uint8Array(await b.arrayBuffer()), w: L, h: L }); } catch (e) { ok(null); }
        }, 'image/jpeg', 0.86);
      } catch (e) { ok(null); }
    };
    img.src = url;
  });
}
