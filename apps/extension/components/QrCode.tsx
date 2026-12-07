import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import { MINERVA_HEAD_SRC } from "./brand";

interface Props {
  value: string;
  size?: number;
}

/** DOM QR on a bone frame with the Minerva head in the centre. The code uses the highest
 *  error-correction level, so the small centre mark never stops it from scanning. */
export function QrCode({ value, size = 200 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    QRCode.toCanvas(canvas, value, {
      width: size,
      margin: 0,
      errorCorrectionLevel: "H",
      color: { dark: "#0f0d16", light: "#f6f3ff" },
    }).catch(() => {
      /* invalid value — leave the canvas blank rather than throw */
    });
  }, [value, size]);

  const mark = Math.round(size * 0.2);
  return (
    <div className="bg-mv-bone rounded-[28px] p-4 inline-flex">
      <div className="relative" style={{ width: size, height: size }}>
        <canvas ref={ref} width={size} height={size} aria-label="Minerva Account address QR" />
        {value ? (
          <img
            src={MINERVA_HEAD_SRC}
            alt=""
            className="absolute"
            style={{
              width: mark,
              height: mark,
              left: (size - mark) / 2,
              top: (size - mark) / 2,
              borderRadius: Math.round(mark * 0.28),
              border: "4px solid #f6f3ff",
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
