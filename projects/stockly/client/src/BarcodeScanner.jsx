
import { useEffect, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X, Camera } from "lucide-react";

export default function BarcodeScanner({ onScan, onClose }) {
  const [error, setError] = useState("");

  useEffect(() => {
    const scanner = new Html5Qrcode("barcode-reader");
    let active = true;

    scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 250, height: 150 } },
      async (decodedText) => {
        if (!active) return;
        active = false;

        try {
          await scanner.stop();
          scanner.clear();
        } catch (e) {}

        onScan(decodedText);
        onClose();
      },
      () => {}
    ).catch(() => {
      setError("Camera permission allow karein aur dobara try karein.");
    });

    return () => {
      active = false;
      if (scanner.isScanning) {
        scanner.stop().then(() => scanner.clear()).catch(() => {});
      }
    };
  }, []);

  return (
    <div className="scanner-overlay">
      <div className="scanner-modal">
        <div className="scanner-header">
          <h3><Camera size={20} /> Scan Barcode</h3>
          <button onClick={onClose}><X size={20} /></button>
        </div>

        <div id="barcode-reader"></div>

        {error && <p className="scanner-error">{error}</p>}
        <p className="scanner-hint">Barcode ko camera ke saamne rakhein.</p>
      </div>
    </div>
  );
}
