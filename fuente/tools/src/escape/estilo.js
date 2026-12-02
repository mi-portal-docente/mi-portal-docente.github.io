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
.esc-modal{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:10px}.esc-modal[hidden]{display:none}
.esc-mfondo{position:absolute;inset:0;background:rgba(20,30,40,.5)}
.esc-mcaja{position:relative;background:#fff;border-radius:16px;max-width:560px;width:100%;max-height:92vh;overflow:auto;padding:18px 18px 14px;font-size:17px;color:var(--t);box-shadow:0 12px 40px rgba(0,0,0,.25)}.esc-mcaja.ancho{max-width:860px}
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
