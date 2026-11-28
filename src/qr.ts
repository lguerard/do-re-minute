// QR code du code ami : affichage (SVG) et lecture avec la caméra (jsQR, chargé à la demande).
import qrcode from 'qrcode-generator';

/** Matrice du QR code (true = module noir). */
export function qrMatrix(text: string): boolean[][] {
  const q = qrcode(0, 'M');
  q.addData(text, 'Byte');
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

/** QR code en SVG (marge de 4 modules, comme le veut la norme). */
export function qrSvg(text: string, label = 'QR code'): string {
  const m = qrMatrix(text);
  const n = m.length, pad = 4, size = n + pad * 2;
  let d = '';
  m.forEach((row, r) => row.forEach((dark, c) => { if (dark) d += `M${c + pad} ${r + pad}h1v1h-1z`; }));
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#1f2a44"/></svg>`;
}

export interface Scanner { stop: () => void }

/**
 * Lit un QR code avec la caméra arrière dans l'élément vidéo donné.
 * onText reçoit chaque texte décodé (le scan s'arrête si onText renvoie true) ; onError si la caméra est refusée ou absente.
 */
export function scanQr(video: HTMLVideoElement, onText: (t: string) => boolean, onError: (msg: string) => void): Scanner {
  let stream: MediaStream | null = null;
  let timer = 0;
  let stopped = false;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    stream?.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  };
  void (async () => {
    try {
      // asynchrone dès le départ : l'appelant a reçu le Scanner avant tout rappel
      await Promise.resolve();
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera');
      const [{ default: jsQR }, s] = await Promise.all([
        import('jsqr'),
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }),
      ]);
      stream = s;
      if (stopped) { stop(); return; }
      video.srcObject = s;
      video.setAttribute('playsinline', '');
      await video.play();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const tick = () => {
        if (stopped || !ctx) return;
        const w = video.videoWidth, h = video.videoHeight;
        if (w && h) {
          // image réduite : plus rapide, suffisant pour un QR qui remplit le cadre
          const k = Math.min(1, 640 / Math.max(w, h));
          canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const res = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
          if (res?.data && onText(res.data)) { stop(); return; }
        }
        timer = window.setTimeout(tick, 250);
      };
      tick();
    } catch (e) {
      stop();
      const name = (e as { name?: string }).name;
      onError(name === 'NotAllowedError' ? 'Caméra refusée 📷🚫' : 'Pas de caméra disponible 📷');
    }
  })();
  return { stop };
}
