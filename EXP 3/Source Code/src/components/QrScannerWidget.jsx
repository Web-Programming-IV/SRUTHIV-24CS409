import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { FaCamera, FaStop, FaQrcode } from 'react-icons/fa';

export default function QrScannerWidget({ onScanToken, disabled = false }) {
  const [scanning, setScanning] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);
  const regionId = 'qrbus-html5-reader';

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch (_err) {
        // ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    try {
      const qr = new Html5Qrcode(regionId);
      scannerRef.current = qr;
      setScanning(true);
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        (decodedText) => {
          onScanToken(decodedText);
          stopCamera();
        },
        () => {}
      );
    } catch (err) {
      setScanning(false);
      setCameraError(
        err?.message || 'Camera unavailable or permission denied. Use manual QR token input below.'
      );
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    onScanToken(manualToken.trim());
    setManualToken('');
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        {!scanning ? (
          <button
            type="button"
            className="btn btn-teal"
            disabled={disabled}
            onClick={startCamera}
          >
            <FaCamera /> Start Camera QR Scanner
          </button>
        ) : (
          <button type="button" className="btn btn-danger" onClick={stopCamera}>
            <FaStop /> Stop Camera
          </button>
        )}
      </div>

      {cameraError && <div className="alert-banner alert-warning">{cameraError}</div>}

      <div
        id={regionId}
        style={{
          width: '100%',
          maxWidth: 340,
          minHeight: scanning ? 240 : 0,
          borderRadius: 12,
          overflow: 'hidden',
          marginBottom: scanning ? 14 : 0,
        }}
      />

      <form onSubmit={handleManualSubmit} style={{ marginTop: 10 }}>
        <label className="form-label">
          <FaQrcode style={{ marginRight: 6 }} />
          Or Paste Signed Student QR Token (for testing / USB scanner)
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="form-input"
            placeholder="Paste student's signed QR token..."
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            disabled={disabled}
          />
          <button type="submit" className="btn btn-primary" disabled={disabled || !manualToken.trim()}>
            Verify Scan
          </button>
        </div>
      </form>
    </div>
  );
}
