// E5 · estilo propio (vidrio iOS, rojo #DE0714 y azul #506C88, letra grande). Se añade una vez al <head>.
export const CSS_E5 = `
.e5{font-size:17px}
.e5-cab{display:flex;align-items:center;gap:10px;margin:0 0 6px}.e5-cab h2{margin:0}
.e5-cab .e5-tico{flex:none;width:46px;height:46px;border-radius:14px;background:linear-gradient(135deg,#DE0714,#b70511);color:#fff;display:grid;place-items:center}.e5-cab .e5-tico svg{width:26px;height:26px}
.e5-n{display:block;font-size:.8em;font-weight:700;color:#506C88;letter-spacing:.02em}
.e5-dots{display:flex;gap:6px;margin:8px 0 10px}.e5-dots span{flex:1;height:7px;border-radius:4px;background:#e3e8ee}.e5-dots span.ok{background:#1d7a46}.e5-dots span.on{background:#DE0714}
.e5-explica{display:flex;gap:10px;align-items:flex-start;background:rgba(80,108,136,.09);border:1px solid rgba(80,108,136,.22);border-radius:14px;padding:10px 12px;margin:6px 0;font-size:1.02em;line-height:1.4}
.e5-explica svg{flex:none;width:22px;height:22px;color:#506C88;margin-top:2px}
.e5-premio{font-size:.9em;color:#5f6b78;margin:4px 0 8px}.e5-premio svg{color:#DE0714}
.e5-sec{background:rgba(255,255,255,.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid #e3e8ee;border-radius:16px;padding:10px 12px 12px;margin:10px 0;box-shadow:0 2px 10px rgba(31,41,55,.05)}
.e5-sec>h3{margin:0 0 4px;font-size:1.02em;color:#1f2933;display:flex;align-items:center;gap:6px}.e5-sec>h3 svg{color:#DE0714}
.e5-sec .esc-lab{margin-top:8px}
.e5-g2{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media (max-width:640px){.e5-g2{grid-template-columns:1fr}}
.e5-opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:6px 0}
.e5-opt{font:inherit;display:flex;align-items:center;gap:8px;text-align:left;padding:10px;border-radius:12px;border:2px solid #cfd6df;background:#fff;cursor:pointer;min-height:52px;color:#1f2933}
.e5-opt svg{flex:none;width:26px;height:26px;color:#506C88}.e5-opt small{display:block;color:#5f6b78;font-size:.8em;font-weight:400}.e5-opt b{display:block;font-size:.95em}
.e5-opt.on{border-color:#DE0714;background:#fdeced}.e5-opt.on svg{color:#DE0714}
.e5-img{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:8px}
.e5-img .e5-prev{width:96px;height:96px;border-radius:14px;border:2px dashed #c9d3df;display:grid;place-items:center;overflow:hidden;background:#f7f8fa;color:#9aa5b1}
.e5-img .e5-prev img{width:100%;height:100%;object-fit:contain;background:#fff}.e5-img .e5-prev svg{width:34px;height:34px}
.e5-img label.esc-b input{display:none}.e5-img p{margin:0;flex:1;min-width:180px;font-size:.88em;color:#5f6b78}
.e5-inv{display:flex;gap:12px;align-items:flex-start;border-radius:16px;padding:12px;margin:10px 0;animation:escEntra .3s}
.e5-inv.no{background:#fff4e5;border:2px solid #f0b429}.e5-inv.ok{background:#e8f5ee;border:2px solid #1d7a46}
.e5-inv>span{flex:none;width:46px;height:46px;border-radius:50%;background:#2f3b4a;color:#fff;display:grid;place-items:center}.e5-inv>span svg{width:24px;height:24px}
.e5-inv b{font-size:1.08em}.e5-inv ul{margin:6px 0 0;padding-left:18px}.e5-inv li{margin:3px 0}
.e5-plan{list-style:none;margin:8px 0;padding:0;display:grid;gap:8px}
.e5-plan li{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;border:1px solid #e3e8ee;background:rgba(255,255,255,.85)}
.e5-plan li .e5-pn{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#e3e8ee;color:#5f6b78;font-weight:800}
.e5-plan li.ok .e5-pn{background:#1d7a46;color:#fff}.e5-plan li.on{border:2px solid #DE0714;background:#fff}.e5-plan li.on .e5-pn{background:#DE0714;color:#fff}
.e5-plan li.cer{opacity:.6}.e5-plan li span.t{flex:1;min-width:0;font-weight:700}.e5-plan li span.t small{display:block;font-weight:400;color:#5f6b78;font-size:.82em}
.e5-marca{display:flex;align-items:center;gap:12px;margin:4px 0 8px}.e5-marca img{width:56px;height:56px;object-fit:contain;border-radius:12px;background:#fff;border:1px solid #e3e8ee}
.e5-marca b{font-size:1.2em;display:block}.e5-marca i{color:#5f6b78}
.e5-tipos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0}
.e5-tipo{font:inherit;border:2px solid #cfd6df;border-radius:14px;background:#fff;padding:8px;cursor:pointer;text-align:center;color:#1f2933;min-height:44px}
.e5-tipo svg.dib{width:100%;height:70px}.e5-tipo b{display:block}.e5-tipo small{color:#5f6b78}.e5-tipo.on{border-color:#DE0714;background:#fdeced}
.e5-org{position:relative;width:100%;aspect-ratio:16/10;border-radius:14px;background:repeating-linear-gradient(0deg,#f7f8fa 0 23px,#eef1f5 23px 24px),#f7f8fa;border:2px solid #cfd6df;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
.e5-org.unir{border-color:#DE0714}
@media (max-width:640px){.e5-org{aspect-ratio:4/5}.e5-nodo{font-size:.7em;min-width:74px;width:22%}}
.e5-bandeja{position:absolute;left:0;right:0;bottom:0;height:22%;background:rgba(80,108,136,.12);border-top:2px dashed #9aa5b1;display:flex;align-items:flex-start;justify-content:center;font-size:.72em;color:#506C88;font-weight:700;padding-top:2px;pointer-events:none}
.e5-org svg.fl{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.e5-nodo{position:absolute;transform:translate(-50%,-50%);width:17%;min-width:82px;min-height:44px;padding:4px 6px;border-radius:10px;border:2px solid #506C88;background:#fff;font:inherit;font-size:.78em;font-weight:700;color:#1f2933;cursor:grab;touch-action:none;box-shadow:0 2px 6px rgba(0,0,0,.12);line-height:1.15;overflow:hidden;text-overflow:ellipsis}
.e5-nodo.dir{background:#DE0714;border-color:#DE0714;color:#fff}.e5-nodo.vacio{color:#9aa5b1;border-style:dashed}.e5-nodo.dir.vacio{color:#fff}
.e5-nodo.sel{outline:4px solid #f0b429}.e5-nodo.arr{cursor:grabbing;z-index:3;box-shadow:0 8px 18px rgba(0,0,0,.25)}
.e5-orgbar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.e5-orgbar .esc-b.on{background:#DE0714;border-color:#DE0714;color:#fff}
.e5-nodos{display:grid;gap:6px;margin-top:8px}
.e5-nodos .e5-nf{display:grid;grid-template-columns:minmax(120px,1fr) 2fr;gap:6px;align-items:start;padding:6px;border-radius:12px;background:#f7f8fa}
.e5-nodos .e5-nf .esc-lab{margin:0 0 2px;font-size:.85em}@media (max-width:640px){.e5-nodos .e5-nf{grid-template-columns:1fr}}
.e5-esq{display:flex;align-items:center;gap:4px;margin:8px 0}
.e5-hueco{flex:1;min-height:88px;border-radius:14px;border:2px dashed #9aa5b1;background:#f7f8fa;display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;font-size:.85em;color:#5f6b78;cursor:pointer;padding:4px;text-align:center}
.e5-hueco.lleno{border-style:solid;border-color:#506C88;background:#fff;color:#1f2933;font-weight:700}.e5-hueco svg{width:30px;height:30px;color:#506C88}.e5-hueco.sobre{border-color:#DE0714;background:#fdeced}
.e5-esq>i{flex:none;color:#DE0714}.e5-esq>i svg{width:22px;height:22px}
.e5-piezas{display:flex;flex-wrap:wrap;gap:6px}
.e5-pieza{font:inherit;display:inline-flex;align-items:center;gap:6px;padding:8px 10px;min-height:44px;border-radius:12px;border:2px solid #cfd6df;background:#fff;cursor:grab;touch-action:none;color:#1f2933;font-weight:600}
.e5-pieza svg{width:22px;height:22px;color:#506C88}.e5-pieza.sel{border-color:#DE0714;outline:3px solid #f0b429}.e5-pieza.usada{opacity:.35}
.e5-fant{position:fixed;z-index:10090;pointer-events:none;transform:translate(-50%,-50%);opacity:.9}
.e5-tabla{width:100%;border-collapse:collapse;margin-top:6px;font-size:.95em}.e5-tabla th{font-size:.8em;color:#5f6b78;text-align:left;padding:4px}
.e5-tabla td{padding:3px}.e5-tabla td input{padding:8px!important;font-size:16px!important}.e5-tabla td.num{text-align:right;white-space:nowrap;font-weight:700}
.e5-tabla tfoot td{border-top:2px solid #1f2933;font-weight:800;font-size:1.1em;padding-top:8px}
.e5-tabla .c-u{width:70px}.e5-tabla .c-p{width:96px}.e5-tabla .c-s{width:86px}
@media (max-width:560px){.e5-tabla .c-u{width:52px}.e5-tabla .c-p{width:70px}.e5-tabla .c-s{width:64px}.e5-tabla{font-size:.88em}}
.e5-ods{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px;margin:6px 0}
.e5-od{font:inherit;border:none;border-radius:12px;color:#fff;padding:6px;min-height:76px;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;font-size:.78em;line-height:1.15;position:relative;text-shadow:0 1px 2px rgba(0,0,0,.35)}
.e5-od b{font-size:1.6em;line-height:1}.e5-od svg{position:absolute;right:6px;top:6px;width:22px;height:22px;opacity:.95}
.e5-od.on{outline:4px solid #1f2933;outline-offset:2px;transform:scale(1.03)}.e5-ods.elegido .e5-od:not(.on){filter:saturate(.55) brightness(.92)}
.e5-pref{font-weight:700;margin:8px 0 2px;color:#1f2933}
.e5-mail{border:1px solid #cfd6df;border-radius:14px;overflow:hidden;background:#fff}
.e5-mail .e5-mh{background:#f4f6f9;padding:8px 12px;font-size:.9em;color:#5f6b78;border-bottom:1px solid #e3e8ee}.e5-mail .e5-mh b{color:#1f2933}
.e5-mail .e5-mb{padding:4px 12px 10px}
.e5-dep{border:1px solid #e3e8ee;border-radius:14px;padding:8px 10px;margin:8px 0;background:#fff}
.e5-dep select{font:inherit;font-size:16px;padding:8px;border-radius:10px;border:2px solid #cfd6df;width:100%;min-height:44px;background:#fff}
.e5-ficha dt{font-weight:800;color:#506C88;margin-top:8px}.e5-ficha dd{margin:0 0 4px}
.e5-ficha .e5-fimg{display:flex;gap:10px;flex-wrap:wrap}.e5-ficha .e5-fimg img{max-width:120px;max-height:120px;border-radius:12px;border:1px solid #e3e8ee;background:#fff}
.esc-rotulo img.e5-logo{height:1.7em;width:auto;max-width:2.6em;border-radius:4px;background:#fff}
.e5-prodsala{position:absolute;transform:translate(-50%,-50%);width:6.5%;aspect-ratio:1;border-radius:6px;object-fit:contain;background:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.25);pointer-events:none;z-index:1}
.e5-odssala{position:absolute;transform:translate(-50%,-50%);color:#fff;font-weight:800;font-size:clamp(.55rem,1.1vw,.85rem);pointer-events:none;z-index:1;text-shadow:0 1px 2px rgba(0,0,0,.4)}
.e5-antigua{font-size:.88em;color:#5f6b78;background:#f4f6f9;border-radius:12px;padding:8px 10px;margin:6px 0}
`;
export function ponerCSSE5() { if (typeof document === 'undefined' || document.getElementById('escCSSE5')) return; const s = document.createElement('style'); s.id = 'escCSSE5'; s.textContent = CSS_E5; document.head.appendChild(s); }
