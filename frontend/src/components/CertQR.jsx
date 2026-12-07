import { useId } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { verifyLink } from "../lib/storage";

/** QR code linking to the verification page, with a download button. */
export default function CertQR({ certId, size = 140 }) {
  const id = "qr-" + useId().replace(/:/g, "");
  const link = verifyLink(certId);

  const download = () => {
    const canvas = document.getElementById(id);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${certId}-qr.png`;
    a.click();
  };

  return (
    <div className="qr">
      <QRCodeCanvas id={id} value={link} size={size} includeMargin />
      <div className="qr-actions">
        <button className="btn small secondary" onClick={download}>Download QR</button>
        <button className="btn small secondary" onClick={() => navigator.clipboard.writeText(link)}>Copy link</button>
      </div>
    </div>
  );
}
