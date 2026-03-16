import { useEffect, useRef, useState } from "react";

const TEMPLATE_OPTIONS = {
  "futurista-cuadrado": {
    label: "Futurista Cuadrado",
    path: "/plantillas/futurista-cuadrado.png",
    photoArea: { x: 0.14, y: 0.14, w: 0.72, h: 0.55 },
    inset: 0.01,
    radius: 8,
  },
  "futurista-horizontal": {
    label: "Futurista Horizontal",
    path: "/plantillas/futurista-horizontal.png",
    photoArea: { x: 0.15, y: 0.26, w: 0.70, h: 0.34 },
    inset: 0.01,
    radius: 8,
  },
  "futurista-vertical": {
    label: "Futurista Vertical",
    path: "/plantillas/futurista-vertical.png",
    photoArea: { x: 0.19, y: 0.15, w: 0.62, h: 0.60 },
    inset: 0.012,
    radius: 8,
  },
  "galaxia-horizontal": {
    label: "Galaxia Horizontal",
    path: "/plantillas/galaxia-horizontal.png",
    photoArea: { x: 0.15, y: 0.26, w: 0.70, h: 0.34 },
    inset: 0.01,
    radius: 8,
  },
  "galaxia-vertical": {
    label: "Galaxia Vertical",
    path: "/plantillas/galaxia-vertical.png",
    photoArea: { x: 0.18, y: 0.15, w: 0.64, h: 0.60 },
    inset: 0.012,
    radius: 8,
  },
  "simple-horizontal": {
    label: "Simple Horizontal",
    path: "/plantillas/simple-horizontal.png",
    photoArea: { x: 0.07, y: 0.18, w: 0.86, h: 0.60 },
    inset: 0.008,
    radius: 4,
  },
  "simple-vertical": {
    label: "Simple Vertical",
    path: "/plantillas/simple-vertical.png",
    photoArea: { x: 0.08, y: 0.14, w: 0.84, h: 0.62 },
    inset: 0.008,
    radius: 4,
  },
};

function App() {
  const canvasRef = useRef(null);

  const [template, setTemplate] = useState("simple-vertical");
  const [photoSrc, setPhotoSrc] = useState(null);
  const [logoSrc, setLogoSrc] = useState(null);

  const [opacity, setOpacity] = useState(0.35);
  const [size, setSize] = useState(22);
  const [margin, setMargin] = useState(20);
  const [position, setPosition] = useState("bottom-right");

  const [fitMode, setFitMode] = useState("cover"); // cover = rellena, contain = encaja
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  const readFile = (file, setter) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => setter(e.target.result);
    reader.readAsDataURL(file);
  };

  const loadImageSafe = (src) =>
    new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const roundedRectPath = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const getPhotoRect = (canvas, templateConfig) => {
    const baseRect = {
      x: canvas.width * templateConfig.photoArea.x,
      y: canvas.height * templateConfig.photoArea.y,
      w: canvas.width * templateConfig.photoArea.w,
      h: canvas.height * templateConfig.photoArea.h,
    };

    const insetPx = Math.min(canvas.width, canvas.height) * templateConfig.inset;

    return {
      x: baseRect.x + insetPx,
      y: baseRect.y + insetPx,
      w: baseRect.w - insetPx * 2,
      h: baseRect.h - insetPx * 2,
    };
  };

  const drawImageWithTransform = (ctx, img, rect) => {
    const baseScale =
      fitMode === "cover"
        ? Math.max(rect.w / img.width, rect.h / img.height)
        : Math.min(rect.w / img.width, rect.h / img.height);

    const finalScale = baseScale * zoom;
    const drawW = img.width * finalScale;
    const drawH = img.height * finalScale;

    const moveX = (offsetX / 100) * rect.w * 0.5;
    const moveY = (offsetY / 100) * rect.h * 0.5;

    const drawX = rect.x + (rect.w - drawW) / 2 + moveX;
    const drawY = rect.y + (rect.h - drawH) / 2 + moveY;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  };

  const drawWatermark = (ctx, canvas, logo) => {
    if (!logo) return;

    const logoWidth = canvas.width * (size / 100);
    const logoHeight = logoWidth * (logo.height / logo.width);

    let x = 0;
    let y = 0;

    switch (position) {
      case "top-left":
        x = margin;
        y = margin;
        break;
      case "top-right":
        x = canvas.width - logoWidth - margin;
        y = margin;
        break;
      case "bottom-left":
        x = margin;
        y = canvas.height - logoHeight - margin;
        break;
      case "center":
        x = (canvas.width - logoWidth) / 2;
        y = (canvas.height - logoHeight) / 2;
        break;
      case "bottom-right":
      default:
        x = canvas.width - logoWidth - margin;
        y = canvas.height - logoHeight - margin;
        break;
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(logo, x, y, logoWidth, logoHeight);
    ctx.restore();
  };

  const drawCanvas = async () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const selectedTemplate = TEMPLATE_OPTIONS[template];

    const [templateImg, photoImg, watermarkImg] = await Promise.all([
      loadImageSafe(selectedTemplate.path),
      loadImageSafe(photoSrc),
      loadImageSafe(logoSrc),
    ]);

    if (!templateImg) {
      canvas.width = 1000;
      canvas.height = 600;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px Arial";
      ctx.textAlign = "center";
      ctx.fillText(
        "No se pudo cargar la plantilla",
        canvas.width / 2,
        canvas.height / 2
      );
      return;
    }

    canvas.width = templateImg.width;
    canvas.height = templateImg.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1) dibuja la plantilla
    ctx.drawImage(templateImg, 0, 0, canvas.width, canvas.height);

    // 2) inserta la imagen SOLO dentro del área segura
    if (photoImg) {
      const rect = getPhotoRect(canvas, selectedTemplate);

      ctx.save();
      roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, selectedTemplate.radius);
      ctx.clip();

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      drawImageWithTransform(ctx, photoImg, rect);

      ctx.restore();
    }

    // 3) marca de agua móvil opcional
    drawWatermark(ctx, canvas, watermarkImg);
  };

  useEffect(() => {
    drawCanvas();
  }, [
    template,
    photoSrc,
    logoSrc,
    opacity,
    size,
    margin,
    position,
    fitMode,
    zoom,
    offsetX,
    offsetY,
  ]);

  const downloadImage = () => {
    const canvas = canvasRef.current;
    const link = document.createElement("a");
    link.download = `publicacion-${template}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="app">
      <aside className="panel">
        <div className="panel-header">
          <h1>Marca de Agua</h1>
          <p>
            Elige una plantilla, sube tu imagen y ajusta su encuadre.
          </p>
        </div>

        <div className="control-group">
          <label>Plantilla</label>
          <select value={template} onChange={(e) => setTemplate(e.target.value)}>
            {Object.entries(TEMPLATE_OPTIONS).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label>Imagen principal</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => readFile(e.target.files[0], setPhotoSrc)}
          />
        </div>

        <div className="control-group">
          <label>Logo / marca de agua móvil</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => readFile(e.target.files[0], setLogoSrc)}
          />
        </div>

        <div className="control-group">
          <label>Modo de ajuste</label>
          <select value={fitMode} onChange={(e) => setFitMode(e.target.value)}>
            <option value="cover">Rellenar</option>
            <option value="contain">Encajar</option>
          </select>
        </div>

        <div className="control-group">
          <label>Zoom: {zoom.toFixed(2)}x</label>
          <input
            type="range"
            min="0.5"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Mover horizontal: {offsetX}</label>
          <input
            type="range"
            min="-100"
            max="100"
            step="1"
            value={offsetX}
            onChange={(e) => setOffsetX(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Mover vertical: {offsetY}</label>
          <input
            type="range"
            min="-100"
            max="100"
            step="1"
            value={offsetY}
            onChange={(e) => setOffsetY(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Opacidad: {opacity}</label>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Tamaño: {size}%</label>
          <input
            type="range"
            min="10"
            max="60"
            step="1"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Margen: {margin}px</label>
          <input
            type="range"
            min="0"
            max="120"
            step="2"
            value={margin}
            onChange={(e) => setMargin(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Posición</label>
          <select value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="bottom-right">Abajo derecha</option>
            <option value="bottom-left">Abajo izquierda</option>
            <option value="top-right">Arriba derecha</option>
            <option value="top-left">Arriba izquierda</option>
            <option value="center">Centro</option>
          </select>
        </div>

        <button className="download-btn" onClick={downloadImage}>
          Descargar imagen
        </button>
      </aside>

      <main className="preview-area">
        <div className="preview-card">
          <div className="preview-top">
            <h2>Vista previa</h2>
            <span>{TEMPLATE_OPTIONS[template].label}</span>
          </div>

          <div className="canvas-wrap">
            <canvas ref={canvasRef}></canvas>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;