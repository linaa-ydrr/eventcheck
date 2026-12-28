import { Camera, CameraOff } from 'lucide-react';
import QrScanner from 'qr-scanner';
import { useEffect, useRef, useState } from 'react';
import Button from '../ui/Button';
import { PageLoader } from '../ui/Spinner';

/** Caméra du téléphone. Appelle onDecode avec le texte du QR code. */
export default function QrCamera({ onDecode }) {
  const [state, setState] = useState('idle');
  const videoRef = useRef(null);
  const onDecodeRef = useRef(onDecode);
  const isActive = state === 'starting' || state === 'running';

  useEffect(() => {
    onDecodeRef.current = onDecode;
  }, [onDecode]);

  useEffect(() => {
    if (!isActive) return undefined;
    let isMounted = true;
    const scanner = new QrScanner(videoRef.current, (result) => onDecodeRef.current(result.data), {
      preferredCamera: 'environment',
      maxScansPerSecond: 8,
      highlightScanRegion: true,
      returnDetailedScanResult: true,
    });
    scanner
      .start()
      .then(() => isMounted && setState('running'))
      .catch(() => isMounted && setState('error'));
    return () => {
      isMounted = false;
      scanner.destroy();
    };
  }, [isActive]);

  if (!isActive) {
    const Icon = state === 'error' ? CameraOff : Camera;
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-2xl bg-ink p-6 text-center text-white">
        <Icon aria-hidden className="size-14" strokeWidth={1.5} />
        <p role={state === 'error' ? 'alert' : undefined}>
          {state === 'error'
            ? 'Caméra inaccessible. Autorisez-la dans votre navigateur, ou saisissez le code du billet plus bas.'
            : 'Placez le QR code du participant devant la caméra du téléphone.'}
        </p>
        <Button variant="sun" onClick={() => setState('starting')}>
          {state === 'error' ? 'Réessayer' : 'Activer la caméra'}
        </Button>
      </div>
    );
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-ink text-white">
      <video ref={videoRef} muted playsInline className="size-full object-cover" />
      {state === 'starting' && (
        <div className="absolute inset-0 grid place-items-center bg-ink [&_*]:text-white">
          <PageLoader label="Ouverture de la caméra…" />
        </div>
      )}
    </div>
  );
}
