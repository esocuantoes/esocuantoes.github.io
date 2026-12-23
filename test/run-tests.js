const P = require('../calc.js');
const assert = require('assert');
let n = 0;
const t = (name, f) => { f(); n++; console.log('ok  ' + name); };
const F = (y, m, d = 1) => ({ y, m, d });
const base = { hoy: F(2026, 12, 23), sigue: true, hijos: 0, situacion: 'sola', despido: false };

t('porcentajes de la ley y del vídeo 007', () => {
  const e = { 14: 0, 15: 50, 20: 61.4, 25: 72.8, 30: 84.2, 35: 95.6, 37: 100, 45: 100 };
  for (const a in e) assert.equal(P.porcentaje(a * 12), e[a], a);
  assert.equal(P.porcentaje(180 + 248 + 15), 99.82);
});
t('tabla en euros del vídeo 007', () => {
  const e = { 1200: [736.8, 873.6, 1010.4, 1200], 1500: [921, 1092, 1263, 1500], 2000: [1228, 1456, 1684, 2000] };
  for (const br in e) [20, 25, 30, 37].forEach((a, i) => {
    const d = { ...base, nac: F(1960, 1, 15), cotizado: a * 12, sigue: false, br: +br };
    assert.equal(P.estudio(d).principal.pension, e[br][i]);
  });
});
t('Manolo: con 38 años y 4 meses a los 65, se jubila a los 65 y 2 meses', () => {
  const nac = F(1962, 2, 1); // 65 el 1-2-2027
  const d = { ...base, hoy: F(2027, 2, 1), nac, cotizado: 38 * 12 + 4, br: 1800 };
  const r = P.estudio(d).principal;
  assert.equal(r.edad, 782); assert.equal(r.pension, 1800);
});
t('base reguladora = 6/7 de la base media, y tope de cotización', () => {
  assert.ok(Math.abs(P.baseReguladora(2000) - 1714.27) < 0.2, P.baseReguladora(2000));
  assert.equal(P.baseDeSueldo(24000), 2000);
  assert.equal(P.baseDeSueldo(200000), P.CIFRAS.baseMaxima);
});
t('edad: 67 sin 38,5 años; 65 con ellos; año 2026 con sus reglas', () => {
  const l = (nac, c, sigue = false) => P.preparar({ ...base, nac, cotizado: c, sigue }).legal;
  assert.deepEqual(l(F(1962, 5, 10), 300), F(2029, 5, 10));
  assert.deepEqual(l(F(1962, 5, 10), 462), F(2027, 5, 10));
  assert.deepEqual(l(F(1960, 1, 15), 300), F(2026, 11, 15)); // 66 y 10 meses en 2026
  assert.deepEqual(l(F(1960, 3, 15), 300), F(2027, 3, 15)); // ya en 2027: 67
});
t('voluntaria: 24 meses y menos de 38,5 años, 21 %', () => {
  // 36 años cotizados a los 63 sin seguir: legal de referencia a los 65 y 6 meses
  const nac = F(1964, 1, 1);
  const d = { ...base, hoy: F(2027, 1, 1), nac, cotizado: 36 * 12, br: 2000 };
  const pr = P.preparar(d);
  assert.deepEqual(pr.legal, F(2029, 7, 1)); // 65 años y 6 meses con 38,5
  const r = P.calcular(d, F(2027, 7, 1), pr);
  assert.equal(r.tipo, 'voluntaria'); assert.equal(r.adelanto, 24); assert.equal(r.reduccion, 21);
  assert.equal(r.porcentaje, P.porcentaje(438));
  assert.equal(r.pension, Math.round(2000 * r.porcentaje * 0.79) / 100);
  assert.equal(P.calcular(d, F(2027, 6, 30), pr).ok, false); // un día antes ya son 25 meses
});
t('voluntaria exige 35 años y superar la mínima', () => {
  const nac = F(1964, 1, 1);
  const x = { ...base, hoy: F(2027, 1, 1), nac, br: 2000, cotizado: 34 * 12, sigue: false };
  assert.equal(P.calcular(x, F(2029, 6, 1)).motivo, 'anticipada35');
  assert.equal(P.calcular({ ...x, cotizado: 36 * 12, br: 1000 }, F(2029, 6, 1)).motivo, 'bajoMinima');
});
t('voluntaria por encima de la máxima usa la tabla de su año', () => {
  const nac = F(1964, 7, 1);
  const d = { ...base, hoy: F(2027, 1, 1), nac, cotizado: 40 * 12, br: 4000 };
  const r = P.calcular(d, F(2027, 7, 1));
  assert.equal(r.adelanto, 24); assert.equal(r.reduccion, 10);
  assert.equal(r.pension, Math.round(3481 * 90) / 100);
});
t('involuntaria: hasta 48 meses, 30 % y tope reducido 0,5 % por trimestre', () => {
  const nac = F(1966, 1, 1);
  const d = { ...base, hoy: F(2027, 1, 1), nac, cotizado: 36 * 12, br: 2000, despido: true, sigue: false };
  const pr = P.preparar(d);
  const r = P.primera(d, pr);
  assert.equal(r.tipo, 'involuntaria'); assert.equal(r.adelanto, 48); assert.equal(r.reduccion, 30);
  const g = P.calcular({ ...d, br: 5000 }, r.fecha, pr);
  assert.equal(g.pension, Math.min(3481 * 0.92, 5000 * P.porcentaje(432) / 100 * 0.7).toFixed(2) * 1);
});
t('demora: 4 % por año, 2 % por más de 6 meses desde el segundo', () => {
  const d = { ...base, hoy: F(2027, 1, 1), nac: F(1962, 1, 1), cotizado: 40 * 12, br: 1500 };
  const e = (k) => P.calcular(d, P.sumaMeses(F(2027, 1, 1), k)).extra;
  assert.deepEqual([0, 11, 12, 20, 24, 30, 31, 36].map(e), [0, 0, 4, 4, 8, 8, 10, 12]);
  assert.equal(P.calcular(d, F(2028, 1, 1)).pension, 1560);
});
t('demora sobre la máxima: la parte que no cabe se paga aparte', () => {
  const d = { ...base, hoy: F(2027, 1, 1), nac: F(1962, 1, 1), cotizado: 40 * 12, br: 4000 };
  const r = P.calcular(d, F(2029, 1, 1));
  assert.equal(r.pension, 3481); assert.equal(r.pagoExtra, Math.round(3481 * 8) / 100);
});
t('sin seguir cotizando no hay premio por esperar', () => {
  const d = { ...base, nac: F(1960, 1, 1), cotizado: 300, br: 1500, sigue: false };
  assert.equal(P.calcular(d, F(2029, 1, 1)).extra, 0);
});
t('carencia: los 2 años tienen que caer en los 15 anteriores a jubilarse', () => {
  assert.deepEqual(P.inicioCarencia(F(2027, 3, 15)), F(2012, 3, 15));
  assert.deepEqual(P.inicioCarencia(F(2028, 2, 29)), F(2013, 2, 28));
});
t('menos de 15 años', () => {
  const d = { ...base, nac: F(1961, 1, 1), cotizado: 120, br: 1500 };
  assert.equal(P.calcular(d, F(2028, 1, 1)).motivo, 'minimo15');
  const r = P.estudio(d).principal;
  assert.ok(r.ok); assert.equal(r.cot, 180); assert.equal(r.porcentaje, 50);
  assert.equal(P.estudio({ ...d, sigue: false }).principal.ok, false);
});
t('hijos: hasta 4, fuera del tope', () => {
  const d = { ...base, nac: F(1961, 1, 1), cotizado: 480, br: 5000, hijos: 6 };
  const r = P.estudio(d).principal;
  assert.equal(r.hijos, 152.8); assert.equal(r.total, r.pension + r.pagoExtra + 152.8);
});
t('barrido: esperar nunca baja la pensión y nada revienta', () => {
  let c = 0;
  for (let y = 1956; y <= 1990; y += 2) for (const m of [1, 2, 8, 12]) for (const day of [1, 31]) for (const cot of [0, 100, 179, 300, 395, 420, 461, 480, 540])
    for (const sigue of [true, false]) for (const despido of [true, false]) for (const br of [500, 1500, 3400, 4500]) {
      if (cot > (2026 - y - 16) * 12) continue;
      const nac = F(y, m, Math.min(day, new Date(y, m, 0).getDate()));
      const s = P.estudio({ ...base, nac, cotizado: cot, sigue, despido, br });
      c++;
      let ant = -1;
      for (const r of s.filas) {
        assert.ok(Number.isFinite(r.total) && r.total > 0, JSON.stringify(r));
        assert.ok(r.pension <= 3481);
        if (r.total < ant - 0.01 && !(r.tipo === 'voluntaria' && r.tope)) throw new Error('baja: ' + JSON.stringify({ nac, cot, sigue, despido, br, r, ant }));
        ant = r.total;
      }
    }
  console.log('    ' + c + ' casos');
});
console.log(n + ' pruebas correctas');
