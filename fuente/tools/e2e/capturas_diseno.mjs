// Capturas de diseño con datos de prueba (emulador). Nunca guarda nombres, correos o códigos reales.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'fs';
const FSP = process.env.E2E_FS_PORT || '8260', AUP = process.env.E2E_AUTH_PORT || '9360';
const BASE = `http://127.0.0.1:${process.env.E2E_HTTP_PORT || '8960'}/index.html`;
const PRE = (process.env.CAP_PREFIJO || 'antes').replace(/_?$/, '');
const OUT = (process.env.OUT || '/workspace/capturas-diseno/').replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`;
const VISTAS = [
  { w: 1440, h: 900, tag: 'd' },
  { w: 390, h: 844, tag: 'm390' },
  { w: 360, h: 740, tag: 'm360' },
];

await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function contexto(nombre, viewport) {
  const movil = viewport.width < 600;
  const ctx = await b.newContext({ viewport, hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  await ctx.addInitScript(() => { window.__dialogosNativos = true; try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ } });
  const pg = await ctx.newPage();
  pg.on('dialog', (d) => d.accept());
  return { ctx, pg, movil };
}

const gate = (pg) => pg.waitForSelector('#gate-body:not([hidden])', { timeout: 20000 });
async function loginGoogle(pg, email) {
  await gate(pg); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]); await pop.waitForLoadState();
  const ex = pop.locator(`text=${email}`); if (await ex.count()) await ex.first().click();
  else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
async function loginAlumno(pg, codigo, numero, pin) {
  await gate(pg); await pg.fill('#gate-code', codigo); await pg.selectOption('#gate-num', String(numero)); await pg.fill('#gate-pin', pin); await pg.click('#gate-alumno .gate-go');
}

async function redactar(pg) {
  await pg.evaluate(() => {
    const reEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
    const walk = (n) => {
      if (n.nodeType === 3) {
        const t = n.nodeValue;
        if (!t) return;
        n.nodeValue = t
          .replace(reEmail, 'cuenta@ejemplo.es')
          .replace(/\bC[oó]digo\s+[A-Za-z0-9-]{3,12}\b/gi, 'Código ····')
          .replace(/\b[A-ZÁÉÍÓÚÑ]{3,12}-\d{2,4}\b/g, '····')
          .replace(/\b[A-Za-z0-9]{4,10}\b(?=\s*·|\s*$)/, (m) => (m.length >= 5 && /[0-9]/.test(m) ? 'XXXX' : m));
      } else if (n.nodeType === 1 && !['SCRIPT', 'STYLE'].includes(n.tagName)) {
        if (n.classList && (n.classList.contains('pn-code') || n.classList.contains('as-cod') || n.classList.contains('pn-who') || n.classList.contains('pchip-who'))) {
          if (n.classList.contains('pn-code') || n.classList.contains('as-cod')) n.textContent = '····';
          else n.textContent = (n.textContent || '').replace(reEmail, 'cuenta@ejemplo.es');
        }
        for (const c of [...n.childNodes]) walk(c);
      }
    };
    walk(document.body);
    document.querySelectorAll('.pn-code, .as-cod, code').forEach((el) => {
      const v = (el.textContent || '').trim();
      if (/^[A-Za-z0-9-]{4,14}$/.test(v) || /[A-Z]{3,12}-\d/.test(v)) el.textContent = '····';
    });
  });
}

async function overflows(pg) {
  return pg.evaluate(() => {
    const sel = ['.as-tabs a', '.as-tabs', '.pn-nav a', '.pn-nav', '.pn-pill', '.pn-pills', '.pchip', '.pchip-who', '.pchip-b', '.bib-chip', '.ap-chip', '.pi-chip', '.ia-chip', '.en-chip', '.ex-cl-chip', '.top-nav-a', '.top-nav', '.scr-ttl', '.scr-top', '.asigbar', '.asb-top', '.asb-tabs', '.pn-n', '.as-n', '.as-tt', '.gate-tabs button', '.ccp-pill', '.cc-tab', '.crumbs'];
    const seen = new Set();
    const out = [];
    for (const s of sel) {
      for (const el of document.querySelectorAll(s)) {
        if (seen.has(el)) continue; seen.add(el);
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        const style = getComputedStyle(el);
        const ox = el.scrollWidth - el.clientWidth > 2;
        const oy = el.scrollHeight - el.clientHeight > 2;
        const clipped = style.overflow !== 'visible' && (ox || oy);
        const nowrap = style.whiteSpace.includes('nowrap');
        const cut = style.textOverflow === 'ellipsis' && ox;
        const overflowViewport = r.right > innerWidth + 2 || r.left < -2;
        if (ox || oy || cut || overflowViewport) {
          out.push({
            sel: el.id ? `#${el.id}` : (el.className && String(el.className).split(' ')[0] ? '.' + String(el.className).trim().split(/\s+/)[0] : el.tagName.toLowerCase()),
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 80),
            w: Math.round(r.width), h: Math.round(r.height),
            sw: el.scrollWidth, sh: el.scrollHeight, cw: el.clientWidth, ch: el.clientHeight,
            nowrap, cut, overflowViewport, ox, oy,
          });
        }
      }
    }
    // stacked sticky headers overlapping
    const bars = [...document.querySelectorAll('header.top, .scr-top, .asigbar, .crumbs, .as-tabs.as-secs, .tema-caja')].map((el) => {
      const r = el.getBoundingClientRect();
      return { cls: el.className, top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), z: getComputedStyle(el).zIndex };
    });
    return { overflows: out, bars };
  });
}

async function alinearTabs(pg) {
  await pg.evaluate(() => {
    const mover = (nav) => {
      if (!nav) return;
      const on = nav.querySelector('a.on, a[aria-current="page"], a[aria-selected="true"]');
      if (on) {
        const max = Math.max(0, nav.scrollWidth - nav.clientWidth);
        const dest = on.offsetLeft + on.offsetWidth - nav.clientWidth + 12;
        nav.scrollLeft = Math.max(0, Math.min(max, dest));
      }
      for (let i = 0; i < 6; i++) {
        const links = [...nav.querySelectorAll('a')];
        const parcial = links.find((el) => {
          const left = el.offsetLeft - nav.scrollLeft;
          return left < -2 && left + el.offsetWidth > 8;
        });
        if (!parcial) break;
        nav.scrollLeft = parcial.offsetLeft + parcial.offsetWidth + 2;
      }
    };
    mover(document.querySelector('.as-tabs.as-secs'));
    mover(document.querySelector('.asb-tabs'));
    mover(document.querySelector('.pn-nav'));
  });
}

async function foto(pg, name) {
  await alinearTabs(pg);
  await redactar(pg);
  await pg.waitForTimeout(200);
  await alinearTabs(pg);
  await pg.waitForTimeout(80);
  const path = OUT + `${PRE}_${name}.png`;
  await pg.screenshot({ path, fullPage: false });
  const info = await overflows(pg);
  return { path, ...info };
}

async function ir(pg, hash, waitSel, ms = 800) {
  await pg.evaluate((h) => { location.hash = h; }, hash);
  if (waitSel) await pg.waitForSelector(waitSel, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(ms);
}

const informe = [];
function rec(nombre, info) {
  informe.push({ nombre, overflows: (info.overflows || []).length, items: info.overflows, bars: info.bars });
}

try {
  // ---------- profesor: crear grupo una vez en escritorio ----------
  const P0 = await contexto('profe-setup', { width: 1440, height: 900 });
  await P0.pg.goto(BASE); await loginGoogle(P0.pg, 'profe@test.es'); await P0.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P0.pg.goto(BASE + '#panel/cursos'); await P0.pg.waitForSelector('#apCursoForm');
  await P0.pg.check('#apCursoForm [name=asig][value=proy2]'); await P0.pg.click('#apCursoForm button[type=submit]');
  await P0.pg.waitForTimeout(600);
  await P0.pg.goto(BASE + '#panel/grupos'); await P0.pg.waitForSelector('#pnGrupoForm');
  for (const cb of await P0.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'proy2') !== (await cb.isChecked())) await cb.click(); }
  await P0.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB prueba');
  await P0.pg.click('#pnGrupoForm button[type=submit]');
  await P0.pg.waitForTimeout(800);
  const codigo = await P0.pg.evaluate(() => {
    const g = [...document.querySelectorAll('.pn-grupo')].find((x) => /CFGB prueba/.test(x.querySelector('h3')?.textContent || ''));
    return g?.querySelector('.pn-code')?.textContent?.trim() || null;
  });
  console.log('grupo', codigo ? 'ok' : 'NO CODE');
  await P0.ctx.close();

  const pantallasProfe = [
    { id: 'profe_panel_grupos', hash: '#panel/grupos', sel: '.pn-nav, #pnGrupoForm, #pnLista' },
    { id: 'profe_seguimiento_notas', hash: '#panel/notas', sel: '.pn-nav, #pnBody' },
    { id: 'profe_examenes', hash: '#panel/examenes', sel: '.pn-nav, #pnBody' },
    { id: 'profe_progreso', hash: '#panel/progreso', sel: '.pn-nav, #pnBody, .pn-pills' },
    { id: 'profe_escape', hash: '#asig/proy2/actividades/escape', sel: '#escRoot, #escPanel, .esc-tabs, .esc-host' },
    { id: 'profe_asig', hash: '#asig/proy2', sel: '#asig, .as-tabs' },
  ];

  for (const v of VISTAS) {
    const P = await contexto('profe-' + v.tag, { width: v.w, height: v.h });
    await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es');
    await P.pg.waitForSelector('.pn, #pnGrupoForm, .scr-top', { timeout: 30000 });
    for (const p of pantallasProfe) {
      await ir(P.pg, p.hash, p.sel, 900);
      // close intro modal on escape if any
      const fin = P.pg.locator('#escModal:not([hidden]) [data-e="introfin"], #escModal:not([hidden]) [data-e="tutofin"], #escModal:not([hidden]) .esc-mx');
      if (await fin.count()) { await fin.first().click().catch(() => {}); await P.pg.waitForTimeout(300); }
      const info = await foto(P.pg, `${p.id}_${v.tag}`);
      rec(`${p.id}_${v.tag}`, info);
      console.log('foto', `${PRE}_${p.id}_${v.tag}.png`, 'overflows', info.overflows.length);
    }
    await P.ctx.close();
  }

  if (!codigo) { console.log('SIN codigo de grupo: se omiten capturas de alumno'); }
  else {
    const pantallasAlu = [
      { id: 'alumno_asig', hash: '#asig/proy2', sel: '#asig, .as-tabs' },
      { id: 'alumno_lab', hash: '#asig/proy2', sel: '#asig', lab: true },
    ];
    for (const v of VISTAS) {
      const A = await contexto('alu-' + v.tag, { width: v.w, height: v.h });
      await A.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A.pg, codigo, 7, '258000');
      await A.pg.waitForSelector('#asig .as-tabs, #asig', { timeout: 30000 });
      await A.pg.waitForTimeout(800);
      for (const p of pantallasAlu) {
        await ir(A.pg, p.hash, p.sel, 800);
        if (p.lab) {
          const tab = A.pg.locator('.as-tabs [role=tab], .as-tabs a').filter({ hasText: 'Laboratorio' });
          if (await tab.count()) { await tab.first().click(); await A.pg.waitForTimeout(800); }
        }
        const info = await foto(A.pg, `${p.id}_${v.tag}`);
        rec(`${p.id}_${v.tag}`, info);
        console.log('foto', `${PRE}_${p.id}_${v.tag}.png`, 'overflows', info.overflows.length);
      }
      await A.ctx.close();
    }
  }

  writeFileSync(OUT + `${PRE}_overflows.json`, JSON.stringify(informe, null, 2));
  const nOv = informe.reduce((a, x) => a + x.overflows, 0);
  console.log(`\nCapturas ${PRE}: ${informe.length} pantallas, desbordes detectados (suma): ${nOv}`);
} catch (e) {
  console.error(e);
  process.exit(1);
} finally {
  await b.close();
}
