// Estilos de lo final (ficha, escaparate, «Mi historia», votos, rúbrica). Cristal estilo iOS, rojo #DE0714 y azul #506C88.
export const CSS_FICHA = `
.fin-muted{color:#6b7785}
.fin-logo{border-radius:22%;object-fit:cover;background:#fff;box-shadow:0 2px 10px rgba(31,41,51,.15);flex:none}
.fin-logo-i{display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#DE0714,#506C88);color:#fff}.fin-logo-i svg{width:58%!important;height:58%!important}
.fin-ods{display:inline-flex;align-items:center;gap:6px;background:var(--c);color:#fff;border-radius:10px;padding:4px 10px 4px 6px;font-weight:700;font-size:.9em;margin:2px}
.fin-ods b{background:rgba(255,255,255,.25);border-radius:6px;padding:0 6px}.fin-ods.g{font-size:1.25em;padding:10px 16px 10px 10px}.fin-ods.vacio{background:#e2e7ee;color:#52606d}
.fin-local{border-radius:18px;overflow:hidden;border:1px solid #dde3ea;margin:8px 0}
.fin-fachada{background:linear-gradient(180deg,#506C88,#3d5570);padding:14px;display:flex;justify-content:center}
.fin-cartel{display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:8px 18px;border:3px solid #DE0714}.fin-cartel b{display:block;font-size:1.3em}.fin-cartel small{color:#52606d}
.fin-sala{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;padding:12px;background:repeating-linear-gradient(90deg,#f3ede4 0 38px,#ece4d8 38px 40px)}
.fin-mueble{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;font-size:.78em;color:#9aa5b1;border:2px dashed #c4cdd5;border-radius:12px;padding:8px 4px;background:rgba(255,255,255,.5)}
.fin-mueble svg{width:30px!important;height:30px!important}.fin-mueble.ok{color:#1f2933;border:2px solid #506C88;background:#fff}.fin-mueble.ok svg{color:#DE0714}
.fin-ficha{display:flex;flex-direction:column;gap:8px}
.fin-fcab{display:flex;align-items:center;gap:14px}.fin-fcab h2,.fin-fcab h3{margin:0}.fin-esl{font-style:italic;color:#506C88;margin:2px 0}
.fin-paso{border:1px solid #dde3ea;border-radius:14px;padding:8px 12px;break-inside:avoid;background:#fff}.fin-paso h4{margin:2px 0 6px;color:#506C88;display:flex;align-items:center;gap:6px}
.fin-paso.ok h4 .fin-okp{color:#1d7a46}.fin-paso p{margin:3px 0}.fin-paso ul{margin:2px 0 4px;padding-left:20px}
.fin-svg,.esc .fin-svg,.fin-escap .fin-svg,.inf .fin-svg{width:100%!important;height:auto!important;max-height:340px;display:block;margin:6px 0;vertical-align:top}
.fin-chip{display:inline-block;background:#eef2f6;color:#334e68;border-radius:999px;padding:3px 10px;margin:2px;font-weight:600;font-size:.9em}
.fin-prodimg{max-width:180px;max-height:140px;border-radius:12px;float:right;margin:0 0 6px 10px;object-fit:cover}
.fin-t{width:100%;border-collapse:collapse;margin:6px 0;font-size:.9em}.fin-t th,.fin-t td{border:1px solid #dde3ea;padding:4px 6px;text-align:left;vertical-align:top}.fin-t th{background:#f1f4f8}
.fin-pre{white-space:pre-wrap;font:inherit;background:#f7f8fa;border-radius:10px;padding:8px;margin:4px 0}
.fin-fgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
`;
export const CSS_FINAL = CSS_FICHA + `
.fin-glass{background:rgba(255,255,255,.72);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border:1px solid rgba(255,255,255,.6);border-radius:20px;box-shadow:0 8px 30px rgba(31,41,51,.12)}
/* «Mi historia» (alumno) */
.fin-h h2{display:flex;align-items:center;gap:8px;margin:2px 0 8px}
.fin-hpuntos{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin:0 0 10px}.fin-hpuntos button{min-width:44px;min-height:44px;border-radius:50%;border:2px solid #c4cdd5;background:#fff;font:inherit;font-weight:700;color:#52606d;cursor:pointer}
.fin-hpuntos button.on{border-color:#DE0714;color:#DE0714}.fin-hpuntos button.ok{border-color:#1d7a46;background:#1d7a46;color:#fff}.fin-hpuntos i{flex:0 0 8px;height:2px;background:#c4cdd5}
.fin-lt{list-style:none;padding:0 0 0 6px;margin:6px 0;border-left:4px solid #506C88}.fin-lt li{position:relative;padding:6px 0 10px 18px}
.fin-lt li::before{content:"";position:absolute;left:-11px;top:11px;width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid #9aa5b1}.fin-lt li.hecho::before{background:#1d7a46;border-color:#1d7a46}.fin-lt li.nosup::before{background:#DE0714;border-color:#DE0714}
.fin-lt b{display:block;font-size:1.05em}.fin-lt span{color:#52606d;font-size:.92em}
.fin-estr{display:flex;gap:6px;margin:8px 0}.fin-estr button{min-width:48px;min-height:48px;border-radius:12px;border:2px solid #dde3ea;background:#fff;color:#c4cdd5;cursor:pointer}
.fin-estr button svg{width:28px!important;height:28px!important}.fin-estr button.on{color:#f0b429;border-color:#f0b429}.fin-estr button.on svg{fill:#f0b429}
.fin-escq{display:flex;align-items:center;gap:10px;background:#eef2f6;border-radius:14px;padding:8px 12px;margin:0 0 8px}.fin-escq svg{width:26px!important;height:26px!important;color:#DE0714;flex:none}
.fin-fin{text-align:center}.fin-h .fin-fin h2{justify-content:center}.fin-fin .fin-trofeo svg{width:64px!important;height:64px!important;color:#f0b429}
/* Escaparate (profesor, pantalla completa) */
.fin-escap{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:radial-gradient(1200px 700px at 10% 0%,#fbe3e5 0,transparent 60%),radial-gradient(1000px 700px at 100% 100%,#dfe7f0 0,transparent 60%),#f4f6f9;color:#1f2933;font-size:clamp(17px,1.25vw,30px);padding:18px 22px 30px}
.fin-escap svg{width:1.1em;height:1.1em;vertical-align:-.18em}
.fin-ebar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;margin-bottom:14px}.fin-ebar h1{margin:0;font-size:1.2em;color:#DE0714;display:flex;gap:8px;align-items:center}.fin-ebar .esp{flex:1}
.fin-ebar select{font:inherit;font-size:.9em;padding:8px 10px;border-radius:12px;border:2px solid #506C88;min-height:44px}
.fin-egrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}
.fin-ecol{display:flex;flex-direction:column;gap:14px;min-width:0}.fin-ecaja{padding:12px 16px}.fin-ecaja h3{margin:0 0 6px;display:flex;align-items:center;gap:8px;color:#506C88}.fin-ecaja ul{margin:4px 0;padding-left:22px}.fin-big{font-size:1.2em;margin:4px 0}
.fin-escap .fin-fcab h2{font-size:2em}.fin-escap .fin-svg{max-height:230px}.fin-escap .fin-local{margin:0}.fin-escap .fin-sala{grid-template-columns:repeat(7,1fr)}.fin-escap .fin-local .fin-cartel b{font-size:1.5em}.fin-escap .fin-esl{font-size:1.15em}.fin-escap .fin-paso{background:rgba(255,255,255,.85)}
.fin-escap .fin-mueble{font-size:.62em}
.fin-votos{padding:14px}.fin-votos h3{margin:0 0 8px;display:flex;align-items:center;gap:8px}
.fin-barras{display:flex;flex-direction:column;gap:6px}.fin-barra{display:grid;grid-template-columns:44px 1fr 40px;align-items:center;gap:8px}.fin-barra i{display:block;height:22px;border-radius:8px;background:var(--c);min-width:4px}
.fin-barra b{display:inline-flex;align-items:center;justify-content:center;width:40px;height:32px;border-radius:8px;background:var(--c);color:#fff}
.fin-coms{list-style:none;padding:0;margin:10px 0 0;display:flex;flex-direction:column;gap:6px;max-height:300px;overflow:auto}.fin-coms li{background:#fff;border-radius:12px;padding:6px 10px;font-size:.85em}
.fin-vacio{text-align:center;padding:60px 20px;color:#52606d}
@media (max-width:900px){.fin-egrid,.fin-fgrid{grid-template-columns:1fr}.fin-escap{font-size:17px;padding:10px}}
/* Voto (alumno, móvil) */
.fin-vbtn{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:10050;display:flex;align-items:center;gap:8px;padding:12px 20px;border-radius:999px;border:0;background:#DE0714;color:#fff;font:inherit;font-weight:700;font-size:1.05em;box-shadow:0 8px 24px rgba(222,7,20,.35);cursor:pointer;min-height:48px;animation:finLatir 2s infinite}
.esc-modal:not([hidden])~.fin-vbtn{top:8px;bottom:auto;padding:8px 16px;font-size:.95em}
.fin-vbtn svg{width:1.2em;height:1.2em}@keyframes finLatir{50%{box-shadow:0 8px 34px rgba(222,7,20,.6)}}
.fin-odsg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0}
.fin-odsg button{display:flex;align-items:center;gap:8px;min-height:56px;padding:6px 10px;border-radius:14px;border:3px solid transparent;background:var(--c);color:#fff;font:inherit;font-size:.85em;font-weight:700;text-align:left;cursor:pointer}
.fin-odsg button b{font-size:1.3em;min-width:1.6em}.fin-odsg button svg{flex:none;width:22px;height:22px}.fin-odsg button.on{border-color:#1f2933;box-shadow:0 0 0 3px #fff inset;transform:scale(1.03)}
@media (max-width:560px){.fin-odsg{grid-template-columns:1fr 1fr}.fin-odsg button{font-size:.78em}}
/* Rúbrica (profesor) */
.fin-rub{width:100%;border-collapse:collapse}.fin-rub td,.fin-rub th{border-bottom:1px solid #e2e7ee;padding:8px 6px;text-align:left;vertical-align:middle}
.fin-rub .crit{font-weight:800;color:#DE0714;white-space:nowrap}.fin-rub .evs{display:flex;flex-wrap:wrap;gap:4px}
.fin-rub .evs button{font:inherit;font-size:.82em;border:1px solid #506C88;background:#fff;color:#506C88;border-radius:999px;padding:4px 10px;cursor:pointer;min-height:36px}
.fin-niv{display:flex;gap:4px;flex-wrap:wrap}.fin-niv button{font:inherit;font-size:.82em;min-width:44px;min-height:40px;border-radius:10px;border:2px solid #c4cdd5;background:#fff;cursor:pointer;font-weight:700}.fin-niv button.on{background:#506C88;border-color:#506C88;color:#fff}
.fin-niv input{width:64px;font:inherit;padding:6px;border-radius:10px;border:2px solid #c4cdd5;min-height:40px}
@media (min-width:700px){.fin-niv{flex-wrap:nowrap}}
@media (max-width:699px){.fin-rub tr{display:grid;grid-template-columns:44px 1fr;gap:4px 8px;padding:8px 0}.fin-rub td{display:block;padding:0}.fin-rub td:nth-child(n+3){grid-column:1/-1}.fin-niv{flex-wrap:wrap}}
.fin-nota{font-size:1.6em;font-weight:800;color:#506C88}.fin-nota.cero{color:#DE0714}
.fin-evid{margin-top:12px;border-top:2px solid #e2e7ee;padding-top:10px}
`;
export function ponerCSSFinal() { if (document.getElementById('finCSS')) return; const s = document.createElement('style'); s.id = 'finCSS'; s.textContent = CSS_FINAL; document.head.appendChild(s); }
