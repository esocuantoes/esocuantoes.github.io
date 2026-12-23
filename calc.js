/* Cálculo de la pensión de jubilación (España) con las reglas de 2027.
   Fuentes: Ley General de la Seguridad Social (BOE-A-2015-11724), arts. 57, 60, 205 a 210 y
   disposiciones transitorias 7.ª, 9.ª, 34.ª y 40.ª; Real Decreto-ley 46/2026 (BOE-A-2026-26373).
   Las fechas son {y, m, d}. No guarda ni envía nada. */
(function (root) {
  'use strict';

  const CIFRAS = {
    maxima: 3481.00,            // al mes, 14 pagas (RDL 46/2026)
    baseMaxima: 5340.96,        // calculada: 5.101,20 € de 2026 + 3,5 % + 1,2 puntos (DT 38.ª)
    hijo: 38.20,                // complemento por hijo, al mes, máximo 4
    limiteIngresos: { sola: 9773, conyugeCargo: 11399, conyugeNoCargo: 9773 },
    minima: {                   // al año (anexo I)
      mayor65: { sola: 14266.00, conyugeCargo: 20088.60, conyugeNoCargo: 13542.20 },
      menor65: { sola: 13347.60, conyugeCargo: 20088.60, conyugeNoCargo: 12615.40 },
    },
  };

  // Reducción (%) por meses de adelanto (fila = mes 1, 2, 3…) y tramo cotizado (columna).
  const INVOLUNTARIA = [[0.63,0.58,0.54,0.5],[1.25,1.17,1.08,1.0],[1.88,1.75,1.63,1.5],[2.5,2.33,2.17,2.0],[3.13,2.92,2.71,2.5],[3.75,3.5,3.25,3.0],[4.19,4.0,3.81,3.62],[4.4,4.2,4.0,3.8],[4.63,4.42,4.21,4.0],[4.89,4.67,4.44,4.22],[5.18,4.94,4.71,4.47],[5.5,5.25,5.0,4.75],[5.87,5.6,5.33,5.07],[6.29,6.0,5.71,5.43],[6.77,6.46,6.15,5.85],[7.33,7.0,6.67,6.33],[8.0,7.64,7.27,6.91],[8.8,8.4,8.0,7.6],[9.78,9.33,8.89,8.4],[11.0,10.5,10.0,9.2],[12.57,12.0,11.38,10.0],[13.75,12.83,11.92,11.0],[14.38,13.42,12.46,11.5],[15.0,14.0,13.0,12.0],[15.63,14.58,13.54,12.5],[16.25,15.17,14.08,13.0],[16.88,15.75,14.63,13.5],[17.5,16.33,15.17,14.0],[18.13,16.92,15.71,14.5],[18.75,17.5,16.25,15.0],[19.38,18.08,16.79,15.5],[20.0,18.67,17.33,16.0],[20.63,19.25,17.88,16.5],[21.25,19.83,18.42,17.0],[21.88,20.42,18.96,17.5],[22.5,21.0,19.5,18.0],[23.13,21.58,20.04,18.5],[23.75,22.17,20.58,19.0],[24.38,22.75,21.13,19.5],[25.0,23.33,21.67,20.0],[25.63,23.92,22.21,20.5],[26.25,24.5,22.75,21.0],[26.88,25.08,23.29,21.5],[27.5,25.67,23.83,22.0],[28.13,26.25,24.38,22.5],[28.75,26.83,24.92,23.0],[29.38,27.42,25.46,23.5],[30.0,28.0,26.0,24.0]];
  const VOLUNTARIA = [[3.26,3.11,2.96,2.81],[3.38,3.23,3.08,2.92],[3.52,3.36,3.2,3.04],[3.67,3.5,3.33,3.17],[3.83,3.65,3.48,3.3],[4.0,3.82,3.64,3.45],[4.19,4.0,3.81,3.62],[4.4,4.2,4.0,3.8],[4.63,4.42,4.21,4.0],[4.89,4.67,4.44,4.22],[5.18,4.94,4.71,4.47],[5.5,5.25,5.0,4.75],[5.87,5.6,5.33,5.07],[6.29,6.0,5.71,5.43],[6.77,6.46,6.15,5.85],[7.33,7.0,6.67,6.33],[8.0,7.64,7.27,6.91],[8.8,8.4,8.0,7.6],[9.78,9.33,8.89,8.4],[11.0,10.5,10.0,9.2],[12.57,12.0,11.43,10.0],[14.67,14.0,13.33,11.0],[17.6,16.5,15.0,12.0],[21.0,19.0,17.0,13.0]];
  // Pensión por encima de la máxima: [tramo][mes - 1][año 2027…2033] (DT 34.ª).
  const SOBRE_MAXIMA = [[[1.6,1.88,2.16,2.43,2.71,2.98,3.26],[1.65,1.94,2.23,2.52,2.8,3.09,3.38],[1.71,2.01,2.31,2.61,2.92,3.22,3.52],[2.07,2.34,2.6,2.87,3.14,3.4,3.67],[2.13,2.42,2.7,2.98,3.26,3.55,3.83],[2.2,2.5,2.8,3.1,3.4,3.7,4.0],[2.58,2.85,3.11,3.38,3.65,3.92,4.19],[2.66,2.95,3.24,3.53,3.82,4.11,4.4],[2.75,3.07,3.38,3.69,4.0,4.32,4.63],[3.16,3.45,3.73,4.02,4.31,4.6,4.89],[3.27,3.59,3.91,4.23,4.54,4.86,5.18],[3.4,3.75,4.1,4.45,4.8,5.15,5.5],[3.85,4.19,4.52,4.86,5.2,5.53,5.87],[4.02,4.4,4.77,5.15,5.53,5.91,6.29],[4.21,4.64,5.06,5.49,5.92,6.34,6.77],[4.73,5.17,5.6,6.03,6.46,6.9,7.33],[5.0,5.5,6.0,6.5,7.0,7.5,8.0],[5.32,5.9,6.48,7.06,7.64,8.22,8.8],[6.01,6.64,7.27,7.9,8.52,9.15,9.78],[6.5,7.25,8.0,8.75,9.5,10.25,11.0],[7.13,8.04,8.94,9.85,10.76,11.66,12.57],[8.27,9.34,10.4,11.47,12.54,13.6,14.67],[9.44,10.8,12.16,13.52,14.88,16.24,17.6],[10.8,12.5,14.2,15.9,17.6,19.3,21.0]],[[1.54,1.81,2.07,2.33,2.59,2.85,3.11],[1.59,1.87,2.14,2.41,2.68,2.96,3.23],[1.64,1.93,2.22,2.5,2.79,3.07,3.36],[2.0,2.25,2.5,2.75,3.0,3.25,3.5],[2.06,2.33,2.59,2.86,3.12,3.39,3.65],[2.13,2.41,2.69,2.97,3.26,3.54,3.82],[2.5,2.75,3.0,3.25,3.5,3.75,4.0],[2.58,2.85,3.12,3.39,3.66,3.93,4.2],[2.67,2.96,3.25,3.54,3.84,4.13,4.42],[3.07,3.34,3.6,3.87,4.14,4.4,4.67],[3.18,3.47,3.76,4.06,4.35,4.65,4.94],[3.3,3.63,3.95,4.28,4.6,4.93,5.25],[3.74,4.05,4.36,4.67,4.98,5.29,5.6],[3.9,4.25,4.6,4.95,5.3,5.65,6.0],[4.08,4.48,4.88,5.27,5.67,6.06,6.46],[4.6,5.0,5.4,5.8,6.2,6.6,7.0],[4.86,5.32,5.78,6.25,6.71,7.18,7.64],[5.16,5.7,6.24,6.78,7.32,7.86,8.4],[5.83,6.42,7.0,7.58,8.16,8.75,9.33],[6.3,7.0,7.7,8.4,9.1,9.8,10.5],[6.9,7.75,8.6,9.45,10.3,11.15,12.0],[8.0,9.0,10.0,11.0,12.0,13.0,14.0],[9.0,10.25,11.5,12.75,14.0,15.25,16.5],[10.0,11.5,13.0,14.5,16.0,17.5,19.0]],[[1.48,1.73,1.98,2.22,2.47,2.71,2.96],[1.53,1.79,2.05,2.31,2.56,2.82,3.08],[1.58,1.85,2.12,2.39,2.66,2.93,3.2],[1.93,2.17,2.4,2.63,2.86,3.1,3.33],[1.99,2.24,2.49,2.74,2.98,3.23,3.48],[2.06,2.32,2.58,2.85,3.11,3.38,3.64],[2.42,2.66,2.89,3.12,3.35,3.58,3.81],[2.5,2.75,3.0,3.25,3.5,3.75,4.0],[2.58,2.86,3.13,3.4,3.67,3.94,4.21],[2.98,3.22,3.46,3.71,3.95,4.2,4.44],[3.08,3.36,3.63,3.9,4.17,4.44,4.71],[3.2,3.5,3.8,4.1,4.4,4.7,5.0],[3.63,3.92,4.2,4.48,4.76,5.05,5.33],[3.78,4.11,4.43,4.75,5.07,5.39,5.71],[3.96,4.33,4.69,5.06,5.42,5.79,6.15],[4.47,4.84,5.2,5.57,5.94,6.3,6.67],[4.71,5.14,5.56,5.99,6.42,6.84,7.27],[5.0,5.5,6.0,6.5,7.0,7.5,8.0],[5.66,6.2,6.73,7.27,7.81,8.35,8.89],[6.1,6.75,7.4,8.05,8.7,9.35,10.0],[6.67,7.47,8.26,9.05,9.84,10.64,11.43],[7.73,8.67,9.6,10.53,11.46,12.4,13.33],[8.4,9.5,10.6,11.7,12.8,13.9,15.0],[9.2,10.5,11.8,13.1,14.4,15.7,17.0]],[[1.42,1.66,1.89,2.12,2.35,2.58,2.81],[1.47,1.71,1.95,2.19,2.44,2.68,2.92],[1.52,1.77,2.02,2.28,2.53,2.79,3.04],[1.87,2.09,2.3,2.52,2.74,2.95,3.17],[1.92,2.15,2.38,2.61,2.84,3.07,3.3],[1.98,2.23,2.47,2.72,2.96,3.21,3.45],[2.35,2.56,2.77,2.98,3.2,3.41,3.62],[2.42,2.65,2.88,3.11,3.34,3.57,3.8],[2.5,2.75,3.0,3.25,3.5,3.75,4.0],[2.89,3.11,3.33,3.55,3.78,4.0,4.22],[2.99,3.24,3.48,3.73,3.98,4.22,4.47],[3.1,3.38,3.65,3.93,4.2,4.48,4.75],[3.53,3.79,4.04,4.3,4.56,4.81,5.07],[3.67,3.97,4.26,4.55,4.84,5.14,5.43],[3.84,4.18,4.51,4.85,5.18,5.52,5.85],[4.33,4.67,5.0,5.33,5.66,6.0,6.33],[4.56,4.96,5.35,5.74,6.13,6.52,6.91],[4.84,5.3,5.76,6.22,6.68,7.14,7.6],[5.46,5.95,6.44,6.93,7.42,7.91,8.4],[5.78,6.35,6.92,7.49,8.06,8.63,9.2],[6.1,6.75,7.4,8.05,8.7,9.35,10.0],[6.8,7.5,8.2,8.9,9.6,10.3,11.0],[7.2,8.0,8.8,9.6,10.4,11.2,12.0],[7.6,8.5,9.4,10.3,11.2,12.1,13.0]]];

  // Edad ordinaria por año (DT 7.ª): [meses cotizados para los 65, edad en meses si no llega].
  const EDAD = {
    2019: [441, 788], 2020: [444, 790], 2021: [447, 792], 2022: [450, 794],
    2023: [453, 796], 2024: [456, 798], 2025: [459, 800], 2026: [459, 802],
  };
  const edadDe = (y) => EDAD[Math.max(2019, y)] || [462, 804];

  const r2 = (n) => Math.round((n + 1e-9) * 100) / 100;
  const diasMes = (y, m) => new Date(y, m, 0).getDate();
  const cmp = (a, b) => (a.y - b.y) || (a.m - b.m) || (a.d - b.d);
  function sumaMeses(f, n) {
    const t = f.y * 12 + (f.m - 1) + n;
    const y = Math.floor(t / 12);
    const m = t - y * 12 + 1;
    return { y, m, d: Math.min(f.d, diasMes(y, m)) };
  }
  // Meses completos entre dos fechas (negativo si b es anterior a a).
  function meses(a, b) {
    if (cmp(b, a) < 0) return -meses(b, a);
    let n = (b.y - a.y) * 12 + (b.m - a.m);
    if (cmp(sumaMeses(a, n), b) > 0) n -= 1;
    return n;
  }
  // Meses o fracción de mes.
  function mesesArriba(a, b) {
    const n = meses(a, b);
    return cmp(sumaMeses(a, n), b) < 0 ? n + 1 : n;
  }

  // Porcentaje de la base por meses cotizados (art. 210.1, escala desde 2027).
  function porcentaje(cot) {
    if (cot < 180) return 0;
    const extra = cot - 180;
    const p = 50 + Math.min(extra, 248) * 0.19 + Math.max(0, extra - 248) * 0.18;
    return Math.min(100, r2(p));
  }

  // 304 mejores bases entre 354,67 (2027). La proporción es la misma, 6/7, en toda la escala.
  const baseReguladora = (baseMedia) => r2((Math.min(baseMedia, CIFRAS.baseMaxima) * 304) / 354.67);
  const baseDeSueldo = (brutoAnual) => Math.min(brutoAnual / 12, CIFRAS.baseMaxima);

  const tramo = (cot) => (cot < 462 ? 0 : cot < 498 ? 1 : cot < 534 ? 2 : 3);

  // Primera fecha, desde los 65, en la que se cumple la edad ordinaria.
  function fechaOrdinaria(nac, cotEn) {
    for (let k = 780; k <= 804; k++) {
      const f = sumaMeses(nac, k);
      const [req, tope] = edadDe(f.y);
      if (cotEn(f) >= req || k >= tope) return f;
    }
    return sumaMeses(nac, 804);
  }

  /* datos: { nac, hoy, cotizado (meses hoy), sigue (bool), br, hijos, situacion, despido (bool) } */
  function preparar(d) {
    const cotEn = (f) => {
      const n = meses(d.hoy, f);
      if (n >= 0) return d.cotizado + (d.sigue ? n : 0);
      return Math.max(0, d.cotizado + (d.sigue ? n : 0));
    };
    const legal = fechaOrdinaria(d.nac, cotEn);
    const inicio = cmp(d.hoy, { y: 2027, m: 1, d: 1 }) < 0 ? { y: 2027, m: 1, d: 1 } : d.hoy;
    return { cotEn, legal, inicio };
  }

  // Además de 15 años, la ley pide 2 cotizados dentro de los 15 anteriores a jubilarse (art. 205.1.b).
  // La calculadora no sabe cuándo cotizó cada uno: devuelve desde qué fecha cuentan, para avisar.
  const inicioCarencia = (f) => sumaMeses(f, -180);

  // Pensión si la persona se jubila en la fecha f. Devuelve { ok:false, motivo } si no puede.
  function calcular(d, f, prep) {
    const { cotEn, legal } = prep || preparar(d);
    const cot = cotEn(f);
    const edad = meses(d.nac, f);
    const res = { fecha: f, edad, cot, legal, ok: true, tipo: 'ordinaria', reduccion: 0, adelanto: 0, extra: 0, pagoExtra: 0, tope: false };
    if (cot < 180) return { ...res, ok: false, motivo: 'minimo15' };
    res.porcentaje = porcentaje(cot);
    const bruta = (d.br * res.porcentaje) / 100;
    let p = bruta;

    if (cmp(f, legal) < 0) {
      // Edad legal que habría tenido si siguiera cotizando desde la fecha en que se jubila.
      const ref = fechaOrdinaria(d.nac, (x) => (cmp(x, f) >= 0 ? cot + meses(f, x) : cotEn(x)));
      if (cmp(f, ref) >= 0) return { ...res, ok: false, motivo: 'edad' };
      const m = mesesArriba(f, ref);
      const t = tramo(cot);
      res.adelanto = m;
      res.ref = ref;
      if (d.despido) {
        if (m > 48) return { ...res, ok: false, motivo: 'edad' };
        if (cot < 396) return { ...res, ok: false, motivo: 'anticipada33' };
        res.tipo = 'involuntaria';
        res.reduccion = INVOLUNTARIA[m - 1][t];
        const tope = CIFRAS.maxima * (1 - 0.005 * Math.ceil(m / 3));
        p = bruta * (1 - res.reduccion / 100);
        if (p > tope) { p = tope; res.tope = true; }
      } else {
        if (m > 24) return { ...res, ok: false, motivo: 'edad' };
        if (cot < 420) return { ...res, ok: false, motivo: 'anticipada35' };
        res.tipo = 'voluntaria';
        if (bruta > CIFRAS.maxima) {
          res.tope = true;
          res.reduccion = SOBRE_MAXIMA[t][m - 1][Math.min(6, Math.max(0, f.y - 2027))];
          p = CIFRAS.maxima * (1 - res.reduccion / 100);
        } else {
          res.reduccion = VOLUNTARIA[m - 1][t];
          p = bruta * (1 - res.reduccion / 100);
        }
        if (p * 14 <= CIFRAS.minima.mayor65[d.situacion]) {
          return { ...res, ok: false, motivo: 'bajoMinima', pension: r2(p) };
        }
      }
    } else {
      // Demora: 4 % por año completo; desde el segundo, 2 % por más de seis meses (art. 210.2).
      const n = cotEn(legal) >= 180 ? Math.min(meses(legal, f), cot - cotEn(legal)) : 0;
      const anos = Math.floor(n / 12);
      res.extra = anos * 4 + (anos >= 2 && n % 12 > 6 ? 2 : 0);
      if (res.extra) res.tipo = 'demorada';
      p = (d.br * (res.porcentaje + res.extra)) / 100;
      if (p > CIFRAS.maxima) {
        const usado = Math.max(0, (CIFRAS.maxima / d.br) * 100 - res.porcentaje);
        const libre = res.extra ? Math.min(res.extra, Math.ceil(r2(res.extra - usado))) : 0;
        const margen = (CIFRAS.baseMaxima * 12) / 14 - CIFRAS.maxima;
        res.pagoExtra = r2(Math.min((CIFRAS.maxima * libre) / 100, margen));
        p = CIFRAS.maxima;
        res.tope = true;
      }
    }
    res.pension = r2(p);
    res.hijos = r2(Math.min(4, d.hijos || 0) * CIFRAS.hijo);
    res.total = r2(res.pension + res.hijos + res.pagoExtra);
    const min = CIFRAS.minima[edad >= 780 ? 'mayor65' : 'menor65'][d.situacion];
    res.minima = r2(min / 14);
    res.bajoMinima = res.pension < res.minima;
    return res;
  }

  // Primera fecha en la que puede jubilarse, probando mes a mes desde los 61 años.
  function primera(d, prep) {
    for (let k = 732; k <= 1000; k++) {
      let f = sumaMeses(d.nac, k);
      if (cmp(f, prep.inicio) < 0) {
        if (cmp(sumaMeses(d.nac, k + 1), prep.inicio) <= 0) continue;
        f = prep.inicio;
      }
      const r = calcular(d, f, prep);
      if (r.ok) return r;
    }
    return null;
  }

  // Resultado completo: la jubilación a su edad y las alternativas antes y después.
  function estudio(d) {
    const prep = preparar(d);
    let base = cmp(prep.legal, prep.inicio) < 0 ? prep.inicio : prep.legal;
    if (prep.cotEn(base) < 180 && d.sigue) base = sumaMeses(d.hoy, 180 - d.cotizado);
    const principal = calcular(d, base, prep);
    const filas = [];
    const pon = (r) => {
      if (r && r.ok && !filas.some((x) => cmp(x.fecha, r.fecha) === 0)) filas.push(r);
    };
    const antes = primera(d, prep);
    pon(antes);
    for (const k of [-36, -24, -12, 0, 12, 24, 36]) {
      const f = k ? sumaMeses(base, k) : base;
      if (cmp(f, prep.inicio) < 0) continue;
      if (k > 0 && !d.sigue) continue;
      pon(calcular(d, f, prep));
    }
    filas.sort((a, b) => cmp(a.fecha, b.fecha));
    return { principal, filas, prep, yaTocaba: cmp(prep.legal, prep.inicio) < 0 };
  }

  const api = { CIFRAS, INVOLUNTARIA, VOLUNTARIA, SOBRE_MAXIMA, sumaMeses, meses, mesesArriba, cmp, porcentaje, baseReguladora, baseDeSueldo, tramo, fechaOrdinaria, inicioCarencia, preparar, calcular, primera, estudio };
  root.Pension = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
