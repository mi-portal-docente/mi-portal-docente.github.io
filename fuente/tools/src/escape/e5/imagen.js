// E5 · imágenes del alumno (logo y producto): se reducen EN EL NAVEGADOR a una imagen pequeña (máx. 400 px, ≤ 60 KB)
// y se guardan como data-URL dentro de su documento del escape (límite de Firestore: 1 MB por documento).
// No se usa Storage ni hacen falta reglas nuevas. Si no se puede reducir lo bastante, se avisa y no se guarda.
export const MAX_LADO = 400; export const MAX_BYTES = 60 * 1024;
export const bytesDataURL = (u) => { const i = String(u || '').indexOf(','); return i < 0 ? 0 : Math.floor(((u.length - i - 1) * 3) / 4); };
export const esImagenOK = (u) => /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(String(u || '')) && bytesDataURL(u) <= MAX_BYTES;
function cargar(file) {
  return new Promise((res, rej) => { const url = URL.createObjectURL(file); const im = new Image(); im.onload = () => { URL.revokeObjectURL(url); res(im); }; im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se puede leer esa imagen.')); }; im.src = url; });
}
// Devuelve { url, bytes, w, h } o lanza un Error con un mensaje para el alumno.
export async function comprimir(file, { lado = MAX_LADO, max = MAX_BYTES } = {}) {
  if (!file || !/^image\//.test(file.type || '')) throw new Error('Eso no es una imagen. Sube un JPG o PNG.');
  if (file.size > 15 * 1024 * 1024) throw new Error('La imagen es enorme (más de 15 MB). Usa otra más pequeña.');
  const im = await cargar(file);
  for (const L of [lado, 320, 240, 180]) {
    const k = Math.min(1, L / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height)); const w = Math.max(1, Math.round((im.naturalWidth || im.width) * k)), h = Math.max(1, Math.round((im.naturalHeight || im.height) * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    for (const tipo of ['image/webp', 'image/jpeg']) {
      g.clearRect(0, 0, w, h); if (tipo === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } g.drawImage(im, 0, 0, w, h);
      for (const q of [0.82, 0.7, 0.55, 0.4]) { const u = c.toDataURL(tipo, q); if (!u.startsWith('data:' + tipo)) break; const b = bytesDataURL(u); if (b <= max) return { url: u, bytes: b, w, h }; }
    }
  }
  throw new Error('No se ha podido reducir la imagen lo bastante. Prueba con otra más sencilla.');
}
