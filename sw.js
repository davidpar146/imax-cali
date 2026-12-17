// Service worker de IMAX CALI (Fase 7). SIN CACHÉ A PROPÓSITO.
// Solo existe para que el celular deje instalar la app (📲 Instalar app). No guarda nada:
// cada vez que se abre la app pide al servidor la versión publicada (revalidando, sin copia vieja),
// así un cambio publicado llega en la siguiente apertura. Las llamadas a Google, las fotos y todo
// lo demás pasan directo, sin tocarse. Sin internet muestra un aviso en vez de una pantalla en blanco.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const SIN_CONEXION = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>IMAX CALI</title>
<meta name="theme-color" content="#2563eb"></head>
<body style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:linear-gradient(135deg,#2563eb,#1d4ed8);min-height:100vh;display:flex;align-items:center;justify-content:center;padding:1rem;box-sizing:border-box;">
<div style="background:white;border-radius:16px;padding:2rem;max-width:380px;width:100%;text-align:center;">
<div style="font-size:3rem;">📵</div>
<h2 style="color:#1f2937;margin:0.5rem 0;">Sin conexión a internet</h2>
<p style="color:#4b5563;line-height:1.45;">IMAX CALI necesita internet para abrir. Lo que quedó guardado en este celular no se pierde: se sube solo cuando vuelvas a abrir la app con señal.</p>
<button onclick="location.reload()" style="margin-top:0.75rem;padding:0.9rem 1.6rem;border:none;border-radius:10px;background:#2563eb;color:white;font-size:1rem;font-weight:700;">🔄 Reintentar</button>
</div></body></html>`;

self.addEventListener('fetch', (event) => {
    const req = event.request;
    // Solo la apertura de la página; todo lo demás (Google, fotos, librerías) no se toca.
    if (req.mode !== 'navigate' || req.method !== 'GET') return;
    event.respondWith((async () => {
        try {
            // 'no-cache': pregunta al servidor si hay versión nueva (no usa la copia guardada sin revisar).
            const resp = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
            // Una redirección la resuelve el navegador como siempre.
            if (resp.redirected) return fetch(req);
            return resp;
        } catch (err) {
            try { return await fetch(req); }
            catch (err2) {
                return new Response(SIN_CONEXION, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
            }
        }
    })());
});
