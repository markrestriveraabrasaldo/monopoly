import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** Renders a QR code in the browser; the encoded text never leaves the page. */
export function Qr({ text, label, size = 240 }: { text: string; label: string; size?: number }) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    QRCode.toString(text, { type: "svg", margin: 1, width: size, errorCorrectionLevel: "M" }).then(
      (s) => live && setSvg(s),
      () => live && setSvg(null),
    );
    return () => {
      live = false;
    };
  }, [text, size]);
  return <div className="qr" role="img" aria-label={label} data-qr-text={text} dangerouslySetInnerHTML={svg ? { __html: svg } : undefined} />;
}
