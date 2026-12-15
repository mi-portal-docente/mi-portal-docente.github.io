// Estilos del escape room (se inyectan una vez; así index.html no cambia). Colores: rojo #DE0714 y azul #506C88.
export const CSS = `
.esc-host{--r:#DE0714;--a:#506C88;--t:#1f2933;--f:#f7f8fa;--ok:#1d7a46;--esp:#b25e00}
.esc{max-width:1200px;margin:0 auto;padding:10px 12px 40px;color:var(--t);font-size:17px}
.esc svg{width:1.1em;height:1.1em;vertical-align:-.18em}
.esc-tabs{display:flex;gap:6px;margin:6px 0 10px}.esc-tabs button{font:inherit;padding:8px 14px;border:2px solid var(--a);background:#fff;color:var(--a);border-radius:10px;cursor:pointer;font-weight:600}.esc-tabs button.on{background:var(--a);color:#fff}
.esc-banda{background:#eef2f6;border-left:5px solid var(--a);padding:10px 12px;border-radius:8px;margin:6px 0}.esc-banda.mal{background:#fdecee;border-color:var(--r)}
.esc-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between}
.esc-top h1{font-size:1.35em;margin:4px 0;color:var(--r)}
.esc-ener{display:flex;align-items:center;gap:6px;color:var(--a)}.esc-ener-b{display:inline-block;width:120px;height:14px;border-radius:7px;background:#e2e7ee;position:relative;overflow:hidden}.esc-ener-b::after{content:"";position:absolute;inset:0;width:var(--v);background:linear-gradient(90deg,#f0b429,#1d7a46);transition:width .4s}
.esc-btns{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.esc-nube{color:var(--ok)}.esc-nube.mal{color:var(--r)}
.esc-b{font:inherit;font-size:.95em;display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:10px;border:2px solid var(--a);background:#fff;color:var(--a);cursor:pointer;font-weight:600;min-height:44px}
.esc-b:hover{background:#eef2f6}.esc-b.pri{background:var(--r);border-color:var(--r);color:#fff}.esc-b.pri:hover{filter:brightness(.93)}.esc-b:disabled{opacity:.5;cursor:default}
.esc-b:focus-visible,.esc-obj:focus-visible,.esc-op:focus-visible,.esc-gb:focus-visible{outline:3px solid #f0b429;outline-offset:2px}
.esc-mapa{display:flex;gap:4px;list-style:none;padding:0;margin:10px 0;overflow-x:auto}.esc-mapa li{flex:1;min-width:120px}
.esc-mapa button{width:100%;font:inherit;font-size:.85em;display:flex;align-items:center;gap:6px;padding:8px;border-radius:10px;border:2px solid #d5dbe3;background:#fff;color:#6b7785;cursor:pointer;text-align:left}
.esc-mapa .act button{border-color:var(--r);color:var(--r);font-weight:700;background:#fff5f5}.esc-mapa .sup button{border-color:var(--ok);color:var(--ok)}.esc-mapa .acc button{color:var(--a)}.esc-mapa .cer button{opacity:.7;cursor:not-allowed}
.esc-main{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:12px;align-items:start}
@media (max-width:860px){.esc-main{grid-template-columns:minmax(0,1fr)}.esc{font-size:16px}}
.esc,.esc-main,.esc-salaw{min-width:0;max-width:100%;box-sizing:border-box}
@media (max-width:560px){.esc{padding:6px 6px 30px}.esc-mapa li{min-width:0}.esc-mapa button span{display:none}.esc-mapa button{justify-content:center;padding:10px 4px}.esc-top h1{font-size:1.05em}.esc-ener-b{width:70px}.esc-btns .esc-b{padding:6px 8px;font-size:.85em}.esc-et{font-size:.6em;max-width:80px}.esc-obj{padding:4px;min-width:40px;min-height:40px}.esc-obj svg{width:22px;height:22px}.esc-av{width:34px;height:34px}}
.esc-intro h2{margin:2px 0;font-size:1.2em}.esc-intro p{margin:2px 0 8px}
.esc-sala{position:relative;width:100%;aspect-ratio:16/10;background:var(--suelo);border-radius:14px;border:6px solid var(--pared);overflow:hidden;touch-action:manipulation;cursor:pointer;
  background-image:linear-gradient(rgba(0,0,0,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.035) 1px,transparent 1px);background-size:8% 12.8%}
@media (max-width:560px){.esc-sala{aspect-ratio:3/4}}
.esc-sala:focus-visible{outline:3px solid #f0b429}
.esc-sala.mapa{background-color:#dfe8d9}.esc-calle{position:absolute;background:#c9ced4}.esc-calle.h{left:0;right:0;top:46%;height:9%}.esc-calle.v{top:0;bottom:0;left:46%;width:8%}.esc-mar{position:absolute;right:0;bottom:0;width:100%;height:7%;background:#a9c7dc}
.esc-obj{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;background:#fff;border:2px solid var(--a);color:var(--a);border-radius:12px;padding:8px;cursor:pointer;font:inherit;min-width:46px;min-height:46px;box-shadow:0 2px 0 rgba(0,0,0,.08)}
.esc-obj svg{width:28px;height:28px}.esc-obj.visto{border-color:#9fb0c2;color:#6f8399}.esc-obj.cerca{border-color:var(--r);color:var(--r);box-shadow:0 0 0 4px rgba(222,7,20,.15)}
.esc-et{font-size:.7em;font-weight:600;background:rgba(255,255,255,.92);padding:0 4px;border-radius:4px;white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis}
.esc-obj.emp{border-color:#6b7785;color:#3b4a5a}.esc-obj.deco{border:none;background:transparent;color:#a89f92;box-shadow:none;cursor:default}
.esc-obj.mueble{color:var(--a)}.esc-obj.oculto{background:transparent;border:2px dashed transparent;color:rgba(60,70,80,.55);box-shadow:none}.esc-obj.oculto:hover,.esc-obj.oculto.cerca{border-color:#9fb0c2}
.esc-obj.hecho{border-color:var(--ok);color:var(--ok);background:#effaf3}.esc-ok{position:absolute;top:-8px;right:-8px;background:var(--ok);color:#fff;border-radius:50%;width:20px;height:20px;display:grid;place-items:center}.esc-ok svg{width:14px;height:14px}
.esc-obj.puerta{border-color:var(--r);color:var(--r);background:#fff5f5}.esc-obj.puerta.abierta{border-color:var(--ok);color:var(--ok);background:#effaf3}
.esc-av{position:absolute;transform:translate(-50%,-50%);width:40px;height:40px;border-radius:50%;background:var(--r);color:#fff;display:grid;place-items:center;box-shadow:0 3px 0 rgba(0,0,0,.18);pointer-events:none;z-index:3}.esc-av svg{width:24px;height:24px}
.esc-usar{position:absolute;transform:translate(-50%,0);z-index:4;font:inherit;font-size:.8em;padding:4px 10px;border-radius:8px;border:none;background:var(--r);color:#fff;cursor:pointer}
.esc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.esc-gb{font:inherit;display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px 10px;border-radius:14px;border:2px solid var(--a);background:#fff;color:var(--a);cursor:pointer;min-height:100px;font-weight:600}
.esc-gb svg{width:34px;height:34px}.esc-gb.visto{border-color:#9fb0c2}.esc-gb.hecho{border-color:var(--ok);color:var(--ok)}
.esc-lado{display:flex;flex-direction:column;gap:10px}
.esc-caja{background:#fff;border:1px solid #dde3ea;border-radius:14px;padding:12px}.esc-caja h3{margin:0 0 8px;font-size:1.05em;color:var(--a)}
.esc-reto{list-style:none;padding:0;margin:0 0 8px;display:flex;flex-direction:column;gap:6px}.esc-reto li{display:flex;gap:8px;align-items:flex-start}.esc-reto li.ok{color:var(--ok)}
.esc-inv{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:4px}.esc-inv button{font:inherit;font-size:.85em;width:100%;text-align:left;display:flex;gap:6px;align-items:center;padding:6px 8px;border-radius:8px;border:1px solid #e2e7ee;background:#f9fafb;cursor:pointer;color:var(--t)}
.esc-muted{color:#5f6b78;font-size:.9em;margin:4px 0}
.esc-est{display:inline-flex;gap:6px;align-items:center;padding:6px 10px;border-radius:8px;background:#eef2f6;margin:4px 0;font-weight:600}.esc-est.ok{background:#e6f5ec;color:var(--ok)}.esc-est.mal{background:#fdecee;color:var(--r)}.esc-est.esp{background:#fff3e0;color:var(--esp)}
.esc-modal{position:fixed;inset:0;z-index:10040;display:grid;place-items:center;padding:10px}.esc-modal[hidden]{display:none}
.esc-mfondo{position:absolute;inset:0;background:rgba(20,30,40,.5)}
.esc-mcaja{position:relative;background:#fff;border-radius:16px;max-width:560px;width:100%;max-height:min(92vh,100%);overflow:auto;padding:18px 18px 14px;font-size:17px;color:var(--t);box-shadow:0 12px 40px rgba(0,0,0,.25)}.esc-mcaja.ancho{max-width:860px}
.esc-mcaja h2{margin:0 0 8px;font-size:1.25em;color:var(--r);padding-right:40px}.esc-mcaja svg{width:1.1em;height:1.1em;vertical-align:-.18em}
.esc-mx{position:absolute;top:10px;right:10px;border:none;background:#f1f3f6;border-radius:50%;width:40px;height:40px;cursor:pointer;display:grid;place-items:center}
.esc-big{font-size:1.1em;line-height:1.45}.esc-pista{background:#fffbea;border-left:5px solid #f0b429;padding:10px 12px;border-radius:8px}
.esc-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px;align-items:center}
.esc-ctrl{padding-left:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.esc-cv{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.esc-cvb{border:1px solid #dde3ea;border-radius:12px;padding:8px 10px;margin:6px 0;display:flex;flex-wrap:wrap;gap:6px}.esc-cvb legend{font-weight:700;color:var(--a);padding:0 4px}
.esc-op{font:inherit;font-size:.92em;text-align:left;padding:8px 10px;border-radius:10px;border:2px solid #cfd6df;background:#fff;cursor:pointer;color:var(--t);min-height:44px}.esc-op.on{border-color:var(--a);background:#e8eef5;font-weight:700}
.esc-logos{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.esc-logos .esc-op svg{width:28px;height:28px}
.esc-lab{display:block;font-weight:700;margin:10px 0 4px}
.esc textarea,.esc-mcaja textarea,.esc-mcaja input{font:inherit;width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:2px solid #cfd6df;font-size:17px}
.esc-mcaja textarea:focus,.esc-mcaja input:focus{border-color:var(--a);outline:none}
.esc-cfila{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.esc-cuenta{font-weight:700;color:var(--r);font-size:.9em}.esc-cuenta.ok{color:var(--ok)}
.esc-aviso{background:#fdecee;color:var(--r);padding:6px 10px;border-radius:8px;font-weight:600;margin:4px 0}
.esc-msg{min-height:1em;font-weight:600;color:var(--r);margin:6px 0}
.esc-dl dt{font-weight:700;color:var(--a);margin-top:6px}.esc-dl dd{margin:0 0 4px}
.esc-cvv{margin:4px 0 8px;padding-left:18px;font-size:.92em}
.esc-pers{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.esc-chip{font:inherit;display:inline-flex;gap:4px;align-items:center;padding:8px 12px;border-radius:20px;border:2px solid var(--a);background:#fff;color:var(--a);cursor:grab;font-weight:600;min-height:40px}.esc-chip.on{background:var(--a);color:#fff}.esc-chip.mal{border-color:var(--r);color:var(--r)}.esc-chip.pq{padding:3px 8px;min-height:30px;font-size:.85em;margin:2px}
.esc-tabla-w{overflow-x:auto}.esc-tabla{border-collapse:collapse;width:100%;min-width:520px}.esc-tabla th,.esc-tabla td{border:1px solid #dde3ea;padding:4px;text-align:center}.esc-celda{height:64px;vertical-align:top;cursor:pointer;background:#fbfcfd}.esc-celda.mal{background:#fdecee;border-color:var(--r)}
.esc-reglas{list-style:none;padding:0;margin:4px 0;display:flex;flex-direction:column;gap:4px}.esc-reglas li.ok{color:var(--ok)}.esc-reglas li.mal{color:var(--r);font-weight:600}
.esc-avisos{list-style:none;padding:0;color:var(--r);font-weight:600}
.esc-fact{width:100%;border-collapse:collapse;margin:6px 0}.esc-fact td{border-bottom:1px solid #e2e7ee;padding:10px 6px}.esc-fact tr{cursor:pointer}.esc-fact tr:hover{background:#f4f6f9}.esc-fact tr.tot td{font-weight:700}.esc-fact tr.mal td{background:#fdecee;color:var(--r);text-decoration:line-through}.esc-fact .n{text-align:right;white-space:nowrap}
.esc-toast{position:fixed;left:50%;bottom:20px;transform:translate(-50%,40px);opacity:0;background:#1f2933;color:#fff;padding:12px 16px;border-radius:12px;z-index:2100;transition:.25s;max-width:92vw;font-size:16px;pointer-events:none}.esc-toast.on{opacity:1;transform:translate(-50%,0)}
.esc-toast svg{width:1.1em;height:1.1em;vertical-align:-.18em}
.esc-cargando{padding:30px;text-align:center}
.escp{display:flex;flex-direction:column;gap:12px}.escp-cab{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}.escp-cab select{font:inherit;padding:6px;border-radius:8px}
.escp-pin{display:flex;flex-wrap:wrap;gap:8px}.escp-pin input{font:inherit;padding:8px;border-radius:8px;border:2px solid #cfd6df;width:140px}
.escp-t{border-collapse:collapse;width:100%}.escp-t th,.escp-t td{padding:8px;border-bottom:1px solid #e2e7ee;text-align:left}.escp-t tr{cursor:pointer}.escp-t tr.llama{background:#fff3e0}.escp-t tr.sel{outline:2px solid var(--a)}
.escp-pu span{display:inline-block;width:22px;height:22px;border-radius:50%;background:#e2e7ee;text-align:center;line-height:22px;font-size:.8em;margin-right:2px}.escp-pu span.ok{background:var(--ok);color:#fff}
.escp-flag{color:var(--r);font-weight:700;font-size:.9em}.escp-preg{background:#eef2f6;padding:10px;border-radius:8px}.escp-ev{border-left:4px solid #dde3ea;padding:4px 10px;margin:8px 0}.escp-ev p{margin:4px 0;white-space:pre-wrap}
.escp #escpRep{font:inherit;padding:8px;border-radius:8px;border:2px solid #cfd6df;min-width:240px;flex:1}
.escp-rank{font-size:1.05em}
`;
export const CSS2 = `
.esc-salaw #escSala{max-width:max(320px,calc((100vh - 310px) * 1.6));margin:0 auto}
.esc{width:100%;box-sizing:border-box}
.esc{--glass:rgba(255,255,255,.72);--sombra:0 8px 28px rgba(31,41,51,.10),0 1px 0 rgba(255,255,255,.6) inset}
.esc-host{background:radial-gradient(1200px 500px at 10% -10%,#fde8ea 0,transparent 60%),radial-gradient(900px 500px at 100% 0,#e3ebf3 0,transparent 60%)}
.esc-caja,.esc-obj-banda,.esc-mapa button{background:var(--glass);-webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);box-shadow:var(--sombra);border:1px solid rgba(255,255,255,.7)}
.esc-main{grid-template-columns:minmax(0,1fr) 272px}@media (max-width:860px){.esc-main{grid-template-columns:minmax(0,1fr)}}
.esc-b.ic{width:44px;padding:0;justify-content:center;border-radius:50%}
.esc-top{margin-bottom:4px}.esc-btns{gap:8px}
.esc-mapa{gap:6px}.esc-mapa button{border-radius:14px;padding:6px 8px;border-width:2px}.esc-mapa b{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#e8edf3;flex:none}
.esc-mapa .act b{background:var(--r);color:#fff}.esc-mapa .sup b{background:var(--ok);color:#fff}
.esc-obj-banda{display:flex;align-items:center;gap:14px;padding:10px 14px;border-radius:18px;margin:6px 0 10px;border-left:6px solid var(--r);animation:escEntra .35s ease}
.esc-obj-banda.esp{border-left-color:var(--esp)}
.esc-ob-n{display:flex;flex-direction:column;align-items:center;line-height:1;color:var(--a);min-width:44px}.esc-ob-n b{font-size:1.9em;color:var(--r)}.esc-ob-n small{font-size:.7em;text-transform:uppercase;letter-spacing:.04em}
.esc-ob-t{flex:1;min-width:0}.esc-ob-t p{margin:4px 0 0;font-size:1.25em;font-weight:800;color:var(--t)}.esc-ob-t p svg{color:var(--r)}
.esc-ob-dots{display:flex;align-items:center;gap:0}.esc-ob-dots span{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:.72em;font-weight:700;background:#e3e8ee;color:#6b7785}.esc-ob-dots span.on{background:var(--r);color:#fff;box-shadow:0 0 0 4px rgba(222,7,20,.18)}.esc-ob-dots span.ok{background:var(--ok);color:#fff}.esc-ob-dots span svg{width:13px;height:13px}.esc-ob-dots i{width:18px;height:3px;background:#dfe5ec}
.esc-ob-ir{font-size:1.05em;padding:10px 18px;animation:escLatido 1.8s ease-in-out infinite}
@keyframes escLatido{0%,100%{box-shadow:0 0 0 0 rgba(222,7,20,.35)}50%{box-shadow:0 0 0 10px rgba(222,7,20,0)}}
@keyframes escEntra{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.esc-sala.arte{aspect-ratio:16/10;border:none;border-radius:18px;background:var(--suelo);box-shadow:0 14px 40px rgba(31,41,51,.18)}
.esc-sala.arte>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
@media (max-width:560px){.esc-sala.arte{aspect-ratio:16/10}}
.esc-hs{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:none;padding:0;cursor:pointer;font:inherit;color:var(--a);z-index:2;min-width:0;min-height:0;box-shadow:none}
.esc-hs-c{width:50px;height:50px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border:2px solid rgba(80,108,136,.55);box-shadow:0 4px 12px rgba(31,41,51,.18);transition:transform .15s}
.esc-hs-c svg{width:26px;height:26px}.esc-hs:hover .esc-hs-c,.esc-hs.cerca .esc-hs-c{transform:scale(1.1)}
.esc-hs .esc-et{max-width:none;white-space:nowrap;font-size:.72em;font-weight:700;color:#1f2933;background:rgba(255,255,255,.9);padding:1px 7px;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.1)}
.esc-hs.objetivo{z-index:3}.esc-hs.objetivo .esc-hs-c{background:#fff;border-color:var(--r);color:var(--r);animation:escBrillo 1.6s ease-in-out infinite}
.esc-hs.objetivo .esc-et{background:var(--r);color:#fff}
@keyframes escBrillo{0%,100%{box-shadow:0 0 0 0 rgba(222,7,20,.55),0 4px 12px rgba(31,41,51,.18)}50%{box-shadow:0 0 0 14px rgba(222,7,20,0),0 4px 12px rgba(31,41,51,.18)}}
.esc-flecha{position:absolute;top:-30px;left:50%;transform:translateX(-50%);color:var(--r);animation:escBota 1s ease-in-out infinite}.esc-flecha svg{width:28px;height:28px;stroke-width:3}
@keyframes escBota{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,6px)}}
.esc-bpista{position:absolute;top:-4px;right:-6px;width:22px;height:22px;border-radius:50%;background:#f0b429;color:#fff;display:grid;place-items:center;box-shadow:0 2px 6px rgba(0,0,0,.2)}.esc-bpista svg{width:13px;height:13px}
.esc-hs .esc-ok{top:-4px;right:-6px}.esc-ok.no{background:var(--r)}
.esc-hs.visto:not(.objetivo) .esc-hs-c{opacity:.8}.esc-hs.hecho .esc-hs-c{border-color:var(--ok);color:var(--ok)}
.esc-hs.puerta .esc-hs-c{border-color:rgba(222,7,20,.5)}.esc-hs.puerta.abierta .esc-hs-c{border-color:var(--ok);color:var(--ok)}
.esc-hs.oculto .esc-hs-c{width:40px;height:40px;background:rgba(255,255,255,.25);border:2px dashed rgba(80,108,136,.35);color:rgba(60,70,80,.6);box-shadow:none}
.esc-hs.deco .esc-hs-c{background:rgba(255,255,255,.6)}.esc-hs.deco{cursor:default}
.esc-hs.demo{position:relative;transform:none;display:inline-flex;margin:0 14px}
.esc-av{background:none;box-shadow:none;width:44px;height:52px;border-radius:0;transition:none}.esc-av svg{width:44px;height:52px}
.esc-av.anda svg{animation:escAnda .38s ease-in-out infinite}.esc-av.izq svg{transform:scaleX(-1)}
@keyframes escAnda{0%,100%{translate:0 0}50%{translate:0 -3px}}
.esc-leyenda{display:flex;gap:14px;justify-content:center;font-size:.8em;color:#5f6b78;margin:6px 0 0}.esc-leyenda span{display:inline-flex;gap:5px;align-items:center}
.esc-l-obj{width:14px;height:14px;border-radius:50%;border:2px solid var(--r);box-shadow:0 0 0 3px rgba(222,7,20,.2)}.esc-l-pista,.esc-l-ok{width:16px;height:16px;border-radius:50%;display:grid;place-items:center;color:#fff;background:#f0b429}.esc-l-ok{background:var(--ok)}.esc-l-pista svg,.esc-l-ok svg{width:10px;height:10px}
.ea-coche{animation:escCoche 14s linear infinite}.ea-coche.dos{animation:escCoche2 18s linear infinite}
@keyframes escCoche{from{transform:translateX(-10px)}to{transform:translateX(170px)}}@keyframes escCoche2{from{transform:translateY(-10px)}to{transform:translateY(90px)}}
@media (prefers-reduced-motion:reduce){.ea-coche,.esc-hs.objetivo .esc-hs-c,.esc-flecha,.esc-ob-ir{animation:none}}
.esc-gb{position:relative}.esc-gb.objetivo{border-color:var(--r);color:var(--r);box-shadow:0 0 0 4px rgba(222,7,20,.15);animation:escBrillo 1.6s ease-in-out infinite}.esc-gb-ya{position:absolute;top:6px;left:6px;background:var(--r);color:#fff;font-style:normal;font-size:.7em;padding:1px 6px;border-radius:8px}.esc-gb .esc-bpista{top:6px;right:6px}
.esc-tuto{text-align:center}.esc-tuto h2{padding:0}.esc-tico{width:76px;height:76px;border-radius:50%;background:#fde8ea;color:var(--r);display:grid;place-items:center;margin:6px auto}.esc-tico svg{width:40px;height:40px}
.esc-tpuntos{display:flex;gap:6px;justify-content:center}.esc-tpuntos span{width:9px;height:9px;border-radius:50%;background:#d5dce6}.esc-tpuntos span.on{background:var(--r);width:24px;border-radius:5px}
.esc-tdemo{display:flex;justify-content:center;gap:8px;margin:18px 0 6px;align-items:center}.esc-tdemo kbd{width:42px;height:42px;border-radius:10px;background:#fff;border:2px solid #cfd6df;border-bottom-width:4px;display:grid;place-items:center;color:var(--a)}
.esc-tuto .esc-acts{justify-content:space-between}
.esc-pcard{display:flex;gap:14px;align-items:flex-start;background:#fffbea;border-radius:14px;padding:14px;border:1px solid #f6e2a0}.esc-pico{flex:none;width:52px;height:52px;border-radius:50%;background:#f0b429;color:#fff;display:grid;place-items:center}.esc-pico svg{width:28px;height:28px}
.esc-pcard small{color:#9a6b00;font-weight:700}.esc-pcard p{margin:4px 0 0;font-size:1.15em;line-height:1.4}
.esc-wpuntos{display:flex;align-items:center;justify-content:center;gap:0;margin:6px 0 12px;flex-wrap:wrap}.esc-wpuntos button{width:32px;height:32px;border-radius:50%;border:none;background:#e3e8ee;color:#6b7785;font:inherit;font-weight:700;cursor:pointer;display:grid;place-items:center}.esc-wpuntos button.on{background:var(--r);color:#fff;box-shadow:0 0 0 4px rgba(222,7,20,.18)}.esc-wpuntos button.ok{background:var(--ok);color:#fff}.esc-wpuntos i{width:14px;height:3px;background:#dfe5ec}
.esc-wpuntos.chico small{font-size:.75em;margin:0 6px 0 4px;color:#5f6b78}.esc-wpuntos.chico button{cursor:default}
.esc-wpreg{display:flex;flex-direction:column;align-items:center;gap:2px;margin:4px 0 12px;color:var(--a)}.esc-wpreg svg{width:40px;height:40px}.esc-wpreg b{font-size:1.35em;color:var(--t)}.esc-wpreg small{color:#5f6b78}
.esc-wops{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.esc-wop{font:inherit;font-size:1.02em;display:flex;gap:10px;align-items:center;text-align:left;padding:14px;border-radius:14px;border:2px solid #d5dce6;background:#fff;cursor:pointer;min-height:64px;color:var(--t);transition:transform .1s,border-color .1s}.esc-wop:hover{border-color:var(--a);transform:translateY(-1px)}
.esc-wop.on{border-color:var(--a);background:#e8eef5;font-weight:700}.esc-wradio{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid #b5c0cc;display:grid;place-items:center;color:#fff}.esc-wop.on .esc-wradio{background:var(--a);border-color:var(--a)}.esc-wradio svg{width:14px;height:14px}
.esc-cvhoja{background:#fff;border:1px solid #e2e7ee;border-radius:12px;padding:14px;box-shadow:0 6px 20px rgba(0,0,0,.06);border-top:6px solid var(--r)}
.esc-cvcab{display:flex;gap:12px;align-items:center;margin-bottom:8px}.esc-cvcab b{display:block;font-size:1.2em}.esc-cvcab small{color:#5f6b78}.esc-cvfoto{width:52px;height:52px;border-radius:50%;background:#e8eef5;color:var(--a);display:grid;place-items:center}.esc-cvfoto svg{width:30px;height:30px}
.esc-cvsec h4{margin:8px 0 2px;color:var(--a);font-size:.95em;display:flex;gap:6px;align-items:center}.esc-cvsec p{margin:0}.esc-cvcam{margin-left:auto;font:inherit;font-size:.8em;border:none;background:none;color:var(--a);cursor:pointer;text-decoration:underline}
.esc-cvmini{display:inline-flex;gap:6px;align-items:center;font-size:1.05em}.esc-chipok{background:#e6f5ec;color:var(--ok);padding:2px 8px;border-radius:10px;font-size:.85em;font-weight:700}.esc-chipno{background:#fdecee;color:var(--r);padding:2px 8px;border-radius:10px;font-size:.85em;font-weight:700}
.esc-paso{display:flex;gap:12px;margin:10px 0}.esc-pn{flex:none;width:34px;height:34px;border-radius:50%;background:var(--a);color:#fff;font-weight:800;display:grid;place-items:center}.esc-pc{flex:1;min-width:0}.esc-pc .esc-lab{margin-top:4px}
.esc-chks{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.esc-chk{display:inline-flex;gap:4px;align-items:center;font-size:.82em;padding:3px 9px;border-radius:12px;background:#eef2f6;color:#5f6b78;font-weight:600}.esc-chk.ok{background:#e6f5ec;color:var(--ok)}.esc-chk.no{background:#fff3e0;color:var(--esp)}
.esc-det summary{cursor:pointer;color:var(--a);font-size:.9em;margin-top:8px}.esc-det input{margin-top:6px}
.esc-b.grande{font-size:1.1em;padding:12px 22px}
.esc-oferta{display:grid;grid-template-columns:1fr auto;gap:12px;background:#f4f7fa;border-radius:14px;padding:12px;align-items:center}.esc-oferta p{margin:4px 0 0;font-size:1.05em}.esc-oferta small{color:#5f6b78}.esc-busca{background:#fff;border-radius:12px;padding:10px;border:2px solid var(--a);max-width:220px}.esc-busca b{display:block;color:var(--a)}
@media (max-width:560px){.esc-oferta{grid-template-columns:1fr}.esc-busca{max-width:none}}
.esc-resp{display:flex;gap:12px;align-items:center;border-radius:14px;padding:12px;margin-top:10px;animation:escEntra .3s}.esc-resp>span svg{width:40px;height:40px}.esc-resp b{font-size:1.25em}.esc-resp p{margin:2px 0 0}.esc-resp.ok{background:#e6f5ec;color:var(--ok)}.esc-resp.no{background:#fdecee;color:var(--r)}.esc-resp p{color:var(--t)}
.esc-inv.mochila span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.esc-caja h3 small{color:#8795a6;font-weight:600;margin-left:auto}.esc-caja h3{display:flex;gap:6px;align-items:center}
@media (max-width:560px){.esc-hs-c{width:34px;height:34px}.esc-hs-c svg{width:18px;height:18px}.esc-hs .esc-et{font-size:.56em;padding:0 4px}.esc-flecha{top:-22px}.esc-flecha svg{width:20px;height:20px}.esc-bpista{width:16px;height:16px;top:-5px;right:-6px}.esc-bpista svg{width:10px;height:10px}.esc-av,.esc-av svg{width:30px;height:36px}
  .esc-obj-banda{gap:8px;padding:8px 10px}.esc-ob-t p{font-size:1.02em}.esc-ob-n b{font-size:1.4em}.esc-ob-ir{padding:8px 12px}.esc-ob-dots span{width:18px;height:18px}.esc-ob-dots i{width:8px}.esc-hs.oculto .esc-hs-c{width:30px;height:30px}.esc-b.ic{width:40px;min-height:40px}}

.esc-sala.arte .esc-hs.oculto .esc-hs-c{width:34px;height:34px;background:rgba(255,255,255,.62);backdrop-filter:blur(2px);border:2px solid #fff;color:var(--a);box-shadow:0 2px 8px rgba(30,40,55,.22);animation:escSosp 2.4s ease-in-out infinite}
.esc-sala.arte .esc-hs.oculto:hover .esc-hs-c{background:#fff;transform:scale(1.12)}
.esc-sala.arte .esc-hs.bien .esc-hs-c{width:30px;height:30px;background:rgba(255,255,255,.8);border:2px solid #9fd3b2;color:var(--ok);box-shadow:none;opacity:.85}
@keyframes escSosp{0%,100%{box-shadow:0 2px 8px rgba(30,40,55,.22),0 0 0 0 rgba(80,108,136,.35)}50%{box-shadow:0 2px 8px rgba(30,40,55,.22),0 0 0 7px rgba(80,108,136,0)}}
.esc-rotulo{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:5px;color:#fff;font-weight:800;font-size:clamp(.62rem,1.3vw,.95rem);pointer-events:none;white-space:nowrap;z-index:1;text-shadow:0 1px 2px rgba(0,0,0,.25)}
.esc-rotulo svg{width:1.3em;height:1.3em}
.esc-tap{position:relative;width:96px;height:72px;display:grid;place-items:center;color:var(--a)}
.esc-tap svg{width:40px;height:40px;animation:escTapM 1.6s ease-in-out infinite;position:relative;z-index:1}
.esc-tap i{position:absolute;left:50%;top:20%;width:18px;height:18px;margin-left:-9px;border-radius:50%;border:3px solid var(--r);animation:escTapR 1.6s ease-out infinite}
@keyframes escTapM{0%,100%{transform:translateY(8px)}40%{transform:translateY(0)}}
@keyframes escTapR{0%,35%{transform:scale(.4);opacity:0}45%{opacity:1}100%{transform:scale(2.6);opacity:0}}
.esc-preg{display:flex;align-items:center;gap:8px;font-weight:700;margin:12px 0 10px}
.esc-preg svg{color:var(--r)}
.esc-wop.mal{border-color:var(--r);background:#fdecee}
.esc-pasoq{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-weight:600;margin:8px 0}
.esc-pasoq b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--a);color:#fff;font-size:.8em}
.esc-reto.corto li{font-weight:600}
.esc-retoc{margin:4px 0 8px;font-size:.88em}
.esc-retoc summary{cursor:pointer;color:var(--a);display:flex;align-items:center;gap:5px;list-style:none}
.esc-retoc summary::-webkit-details-marker{display:none}
.esc-retoc .esc-reto{margin-top:6px;opacity:.9}

.esc-chip.pq svg{width:12px;height:12px;margin-left:3px;opacity:.55}
.esc-hs-c{position:relative}
.esc-hs-c::after{content:'';position:absolute;left:50%;top:50%;width:48px;height:48px;transform:translate(-50%,-50%);border-radius:50%}
.esc-sala.arte .esc-hs.persona .esc-hs-c{background:rgba(255,255,255,.06);-webkit-backdrop-filter:none;backdrop-filter:none;border-width:3px;box-shadow:0 0 0 2px rgba(255,255,255,.8)}
.esc-sala.arte .esc-hs.persona .esc-hs-c svg{opacity:0}
.esc-sala.arte .esc-hs.persona.objetivo .esc-hs-c{background:rgba(222,7,20,.06)}
@media (max-width:560px){
.esc-hs-c{width:38px;height:38px}
.esc-hs-c svg{width:20px;height:20px}
.esc-sala.arte .esc-hs.oculto .esc-hs-c{width:38px;height:38px}
.esc-sala.arte .esc-hs.bien .esc-hs-c{width:34px;height:34px}
}
.esc-mapa .sup.act button{border-color:var(--ok);color:var(--ok);font-weight:700;background:#effaf3;box-shadow:0 0 0 3px rgba(29,122,70,.22)}
.esc-corto{display:none}
@media (max-width:560px){
.esc-b.ic{width:44px;height:44px;min-width:44px;min-height:44px}
.esc-mapa button{min-height:44px}
.esc-chip{min-height:44px}
.esc-tabla{table-layout:fixed;width:100%;min-width:0}
.esc-tabla th:first-child{width:40px}
.esc-tabla th,.esc-tabla td{padding:2px}
.esc-largo{display:none}.esc-corto{display:inline}
.esc-tabla td.esc-celda{height:96px;vertical-align:top;min-width:0}
.esc-chip.pq{display:flex;width:100%;min-height:44px;justify-content:center;align-items:center;margin:0 0 3px;font-size:.72em;padding:0 2px}
.esc-chip.pq svg{display:none}
}
.esc-wpuntos button:disabled{opacity:1;cursor:default}
@media (max-width:560px){
.esc-wpuntos:not(.chico) button{width:44px;height:44px}
.esc-wpuntos:not(.chico) i{width:5px}
.esc-mx{width:44px;height:44px}
}
@media (max-width:560px){
.esc-host .crumbs{flex-wrap:wrap;min-width:0;max-width:100%}
.esc-host .crumbs .prof,.crumbs .prof{flex-wrap:wrap;min-width:0;max-width:100%;white-space:normal}
.esc-host .pchip{flex-wrap:wrap;max-width:100%;min-width:0}
.esc-host .pchip-who{white-space:normal;min-width:0;overflow-wrap:anywhere}
}
.esc-hs.der .esc-et,.esc-hs.izq .esc-et{position:absolute;top:calc(100% + 3px)}
.esc-hs.der .esc-et{right:-4px}
.esc-hs.izq .esc-et{left:-4px}

/* 03/12 · trabajo escrito obligatorio, ofertas y formación */
.esc-info{background:#eaf0f6;color:#34495e;padding:8px 10px;border-radius:10px;font-weight:600;margin:6px 0;font-size:.92em}
.esc-pista{margin:0 0 4px}
.esc-ejemplo{margin:2px 0 6px;font-size:.88em;color:#5f6b78;background:#f4f6f9;border-left:3px solid #c9d3df;padding:5px 9px;border-radius:6px}
.esc-ejemplo small{font-weight:700;color:#7a8794}
.esc-chkmsg{margin:4px 0 0;width:100%;color:var(--esp);font-weight:600;font-size:.9em}
.esc-chks .esc-chkmsg{flex-basis:100%}
.esc-prog{display:flex;align-items:center;gap:10px;margin:4px 0 8px}
.esc-prog-b{flex:1;height:10px;border-radius:6px;background:#e3e8ee;overflow:hidden}
.esc-prog-b i{display:block;height:100%;background:linear-gradient(90deg,var(--a),var(--ok));border-radius:6px;transition:width .3s}
.esc-prog small{font-weight:700;color:#5f6b78;white-space:nowrap}
.esc-wops.fila{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
.esc-wops.fila .esc-wop{min-height:48px;padding:10px}
.esc-wop.mal{border-color:var(--r);background:#fdecee}
.esc-cvsec.falta h4{color:var(--esp)}
.esc-faltan{margin:6px 0 0;padding-left:20px;text-align:left;font-weight:500}
.esc-ficha{border:2px solid #d5dce6;border-radius:14px;padding:6px 12px 10px;margin:8px 0;background:rgba(255,255,255,.7)}
.esc-ficha.ok{border-color:#9fd3b3;background:#f3fbf6}
.esc-ficha legend{font-weight:800;color:var(--a);padding:0 6px}
.esc-ficha-g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.esc-ficha-g .esc-lab{margin-top:2px}
.esc-ofertas{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin:8px 0}
.esc-of-item{display:flex;flex-direction:column;gap:8px;background:rgba(255,255,255,.72);border:1px solid #e1e6ec;border-radius:16px;padding:10px;box-shadow:0 4px 14px rgba(31,41,51,.06)}
.esc-of-item>.esc-b{align-self:flex-end}
.esc-oferta2{display:flex;flex-direction:column;gap:6px}
.esc-oferta2.imp{opacity:.85}
.esc-of-cab{display:flex;gap:10px;align-items:center}
.esc-of-cab b{display:block;line-height:1.2}
.esc-of-cab small{color:#5f6b78}
.esc-of-ico{flex:none;width:42px;height:42px;border-radius:12px;background:#eaf0f6;color:var(--a);display:grid;place-items:center}
.esc-of-est{margin-left:auto;font-size:1.3em}
.esc-of-est.ok{color:var(--ok)}.esc-of-est.no{color:var(--r)}
.esc-of-datos{display:flex;flex-wrap:wrap;gap:6px}
.esc-of-datos span{display:inline-flex;gap:5px;align-items:center;font-size:.86em;padding:4px 9px;border-radius:10px;background:#f1f4f7;color:#34495e;font-weight:600}
.esc-of-datos .esc-of-sueldo{background:#e6f5ec;color:var(--ok);font-weight:800}
.esc-of-nivel{margin:0;font-size:.85em;font-weight:800;color:var(--r);text-transform:uppercase;letter-spacing:.02em}
.esc-of-req{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.esc-of-req small{font-weight:800;color:#7a8794}
.esc-of-req ul{list-style:none;margin:2px 0 0;padding:0;font-size:.9em}
.esc-of-req li{display:flex;gap:6px;align-items:flex-start;padding:2px 0}
.esc-of-req li.ok{color:var(--ok)}
.esc-of-req li.no{color:var(--r)}
.esc-cursos{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin:8px 0}
.esc-curso{font:inherit;display:flex;gap:10px;align-items:flex-start;text-align:left;padding:12px;border-radius:14px;border:2px solid #d5dce6;background:#fff;cursor:pointer;color:var(--t)}
.esc-curso b{display:block}
.esc-curso small{display:block;color:#5f6b78;font-size:.82em}
.esc-curso.ok{border-color:#9fd3b3;background:#f3fbf6}
.esc-curso.ok .esc-of-ico{background:#e6f5ec;color:var(--ok)}
.esc-preg2{border-radius:12px;padding:4px 8px;margin:6px 0}
.esc-preg2.mal{background:#fdecee}
.esc-preg2 p{margin:4px 0}
.esc-iesc{list-style:none;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0;margin:12px 0}
.esc-iesc li{display:flex;flex-direction:column;align-items:center;gap:4px;width:92px;font-size:.82em;font-weight:700;color:#34495e}
.esc-iesc b{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:rgba(255,255,255,.8);border:1px solid #dfe5ec;color:var(--r);box-shadow:0 4px 12px rgba(31,41,51,.08)}
.esc-iesc small{display:block;font-weight:600;color:#6b7785;font-size:.9em}
.esc-iesc b svg{width:26px;height:26px}
.esc-ilista{list-style:none;padding:0;margin:10px auto;max-width:480px;text-align:left}
.esc-ilista li{display:flex;gap:12px;align-items:center;padding:8px 10px;margin:6px 0;border-radius:12px;background:rgba(255,255,255,.75);border:1px solid #e3e8ee;font-weight:600}
.esc-ilista b{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:#eaf0f6;color:var(--a)}
.esc-mt-h{margin:14px 0 4px;color:var(--a);font-size:1em}
.esc-lado-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
@media (max-width:600px){
.esc-ficha-g{grid-template-columns:1fr}
.esc-of-req{grid-template-columns:1fr}
.esc-ofertas,.esc-cursos{grid-template-columns:1fr}
.esc-iesc li{width:70px}
}

.esc-mapa li .esc-ses{display:block;font-size:.68em;font-weight:700;color:var(--esp)}
.escp-ses{list-style:none;padding:0;margin:8px 0;display:grid;gap:6px}
.escp-ses li{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:12px;background:#f4f6f9;border:1px solid #e1e6ec}
.escp-ses li.ab{background:#f3fbf6;border-color:#9fd3b3}

.escp-pasos{margin:8px 0 4px 20px;padding:0;font-size:.92em;line-height:1.5}.escp-pasos li{margin:2px 0}
`;

