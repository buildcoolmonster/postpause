"use client";

import React, { useState, useRef } from "react";
import {
  FiCrop,
  FiX,
  FiRotateCw,
  FiRotateCcw,
  FiZoomIn,
  FiZoomOut,
  FiDownload,
  FiSend,
  FiSave,
  FiSliders,
  FiSun,
  FiMaximize2,
  FiMinimize2,
} from "react-icons/fi";
import { toast } from "react-hot-toast";

const ASPECT_PRESETS = [
  { id: "free", label: "Freeform", ratio: null, boxW: 24, boxH: 18 },
  { id: "1:1", label: "Square", ratio: 1 / 1, boxW: 20, boxH: 20 },
  { id: "9:16", label: "9:16", ratio: 9 / 16, boxW: 13, boxH: 22 },
  { id: "16:9", label: "16:9", ratio: 16 / 9, boxW: 26, boxH: 15 },
  { id: "4:5", label: "4:5", ratio: 4 / 5, boxW: 17, boxH: 21 },
  { id: "3:1", label: "3:1", ratio: 3 / 1, boxW: 28, boxH: 10 },
];

const FILTER_PRESETS = [
  { id: "none", label: "Original", filter: () => "none" },
  { id: "vivid", label: "Vivid", filter: (s) => `saturate(${1 + 0.65 * s}) contrast(${1 + 0.12 * s})` },
  { id: "warm", label: "Warm", filter: (s) => `sepia(${0.35 * s}) saturate(${1 + 0.25 * s}) brightness(${1 + 0.04 * s})` },
  { id: "cool", label: "Cool", filter: (s) => `hue-rotate(${-18 * s}deg) saturate(${1 + 0.1 * s}) brightness(${1 + 0.03 * s})` },
  { id: "noir", label: "Noir", filter: (s) => `grayscale(${s}) contrast(${1 + 0.25 * s})` },
  { id: "fade", label: "Fade", filter: (s) => `contrast(${1 - 0.18 * s}) brightness(${1 + 0.08 * s}) saturate(${1 - 0.25 * s})` },
  { id: "sepia", label: "Vintage", filter: (s) => `sepia(${0.85 * s}) contrast(${1 + 0.05 * s})` },
  { id: "crisp", label: "Crisp", filter: (s) => `contrast(${1 + 0.3 * s}) brightness(${1 + 0.02 * s}) saturate(${1 + 0.15 * s})` },
];

const TOOLS = [
  { id: "transform", label: "Transform", Icon: FiCrop },
  { id: "filter", label: "Filter", Icon: FiSun },
  { id: "adjust", label: "Adjust", Icon: FiSliders },
];

function FlipHIcon({ className = "size-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3v18" />
      <path d="M8 7 3 12l5 5V7Z" />
      <path d="m16 7 5 5-5 5V7Z" />
    </svg>
  );
}

function FlipVIcon({ className = "size-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 12h18" />
      <path d="M7 8 12 3l5 5H7Z" />
      <path d="m7 16 5 5 5-5H7Z" />
    </svg>
  );
}

export default function ImageCropperModal(props) {
  if (!props.isOpen || !props.imageUrl) return null;
  return <ImageEditorInner key={props.imageUrl} {...props} />;
}

function ImageEditorInner({
  onClose,
  imageUrl,
  imageName = "image.jpg",
  onSavedToLibrary,
  onApplyToComposer,
}) {
  const [activeTool, setActiveTool] = useState("transform");
  const [selectedPreset, setSelectedPreset] = useState("1:1");
  const [fitMode, setFitMode] = useState("cover"); // "contain" | "cover"
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [straighten, setStraighten] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [filterId, setFilterId] = useState("none");
  const [filterStrength, setFilterStrength] = useState(80);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);

  const frameRef = useRef(null);
  const [naturalSize, setNaturalSize] = useState({ width: 1, height: 1 });

  const currentPreset = ASPECT_PRESETS.find((p) => p.id === selectedPreset) || ASPECT_PRESETS[1];
  const currentFilterPreset = FILTER_PRESETS.find((f) => f.id === filterId) || FILTER_PRESETS[0];

  const computedCssFilter = (() => {
    const parts = [];
    const presetStr = currentFilterPreset.filter(filterStrength / 100);
    if (presetStr && presetStr !== "none") parts.push(presetStr);
    if (brightness !== 100) parts.push(`brightness(${brightness}%)`);
    if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
    if (saturation !== 100) parts.push(`saturate(${saturation}%)`);
    return parts.length > 0 ? parts.join(" ") : "none";
  })();

  const targetDims = (() => {
    if (!currentPreset.ratio) return naturalSize;
    if (currentPreset.ratio >= 1) {
      return { width: 1200, height: Math.round(1200 / currentPreset.ratio) };
    }
    return { width: Math.round(1200 * currentPreset.ratio), height: 1200 };
  })();

  const widerThanFrame = naturalSize.width / naturalSize.height > targetDims.width / targetDims.height;
  const fitWidth = fitMode === "contain" ? widerThanFrame : !widerThanFrame;

  const handleResetAll = () => {
    setZoom(1);
    setRotation(0);
    setStraighten(0);
    setFlipH(false);
    setFlipV(false);
    setOffset({ x: 0, y: 0 });
    setFitMode("cover");
    setFilterId("none");
    setFilterStrength(80);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
  };

  const handleResetTool = () => {
    if (activeTool === "transform") {
      setZoom(1);
      setRotation(0);
      setStraighten(0);
      setFlipH(false);
      setFlipV(false);
      setOffset({ x: 0, y: 0 });
      setFitMode("cover");
    } else if (activeTool === "filter") {
      setFilterId("none");
      setFilterStrength(80);
    } else {
      setBrightness(100);
      setContrast(100);
      setSaturation(100);
    }
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => setIsDragging(false);

  const generateCroppedBlob = async () => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        const { width: targetWidth, height: targetHeight } = targetDims;
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        ctx.save();
        ctx.filter = computedCssFilter;
        const frame = frameRef.current;
        ctx.translate(
          targetWidth * (0.5 + offset.x / frame.clientWidth),
          targetHeight * (0.5 + offset.y / frame.clientHeight)
        );
        ctx.rotate(((rotation + straighten) * Math.PI) / 180);
        ctx.scale(zoom * (flipH ? -1 : 1), zoom * (flipV ? -1 : 1));

        const imgRatio = img.naturalWidth / img.naturalHeight;
        const canvasRatio = targetWidth / targetHeight;
        let drawWidth, drawHeight;

        if (fitMode === "contain") {
          if (imgRatio > canvasRatio) {
            drawWidth = targetWidth;
            drawHeight = targetWidth / imgRatio;
          } else {
            drawHeight = targetHeight;
            drawWidth = targetHeight * imgRatio;
          }
        } else {
          if (imgRatio > canvasRatio) {
            drawHeight = targetHeight;
            drawWidth = targetHeight * imgRatio;
          } else {
            drawWidth = targetWidth;
            drawHeight = targetWidth / imgRatio;
          }
        }

        ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
        ctx.restore();

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Canvas export failed"));
              return;
            }
            const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.92);
            resolve({
              blob,
              dataUrl: croppedDataUrl,
              width: targetWidth,
              height: targetHeight,
            });
          },
          "image/jpeg",
          0.92
        );
      };
      img.onerror = (err) => reject(err);
      img.src = imageUrl;
    });
  };

  const handleDownloadCropped = async () => {
    try {
      const { dataUrl } = await generateCroppedBlob();
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `edited-${selectedPreset.replace(":", "x")}-${imageName || "asset.jpg"}`;
      a.click();
      toast.success("Edited image downloaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export edited image");
    }
  };

  const handleSaveToLibrary = async () => {
    setSaving(true);
    try {
      const { blob, width, height } = await generateCroppedBlob();
      const fileName = `edited-${selectedPreset.replace(":", "x")}-${imageName || "asset.jpg"}`;
      const formData = new FormData();
      formData.append("file", blob, fileName);

      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
      if (!uploadRes.ok) throw new Error("Upload failed");
      const uploadData = await uploadRes.json();

      const mediaRes = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fileName,
          url: uploadData.url,
          type: "image",
          size: blob.size,
          width,
          height,
          aspectRatio: selectedPreset,
          folder: "Thumbnails",
          tags: `edited,${selectedPreset}`,
        }),
      });
      if (!mediaRes.ok) throw new Error("Catalog registration failed");
      const resJson = await mediaRes.json();

      toast.success("Edited asset saved to Media Library!");
      if (onSavedToLibrary) onSavedToLibrary(resJson.asset || { url: uploadData.url });
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save image to library");
    } finally {
      setSaving(false);
    }
  };

  const handleInsertIntoPost = async () => {
    setSaving(true);
    try {
      const { blob, dataUrl } = await generateCroppedBlob();
      const fileName = `edited-${selectedPreset.replace(":", "x")}-${imageName || "asset.jpg"}`;
      const formData = new FormData();
      formData.append("file", blob, fileName);

      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
      let finalUrl = dataUrl;
      if (uploadRes.ok) {
        const uploadData = await uploadRes.json();
        if (uploadData.url) finalUrl = uploadData.url;
      }

      if (onApplyToComposer) onApplyToComposer(finalUrl);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to attach edited image");
    } finally {
      setSaving(false);
    }
  };

  const activeToolLabel = TOOLS.find((t) => t.id === activeTool)?.label || "Transform";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-2 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="liquid-glass-modal glass-enter relative flex h-[92dvh] max-h-[760px] w-full max-w-5xl flex-row overflow-hidden rounded-2xl text-zinc-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. LEFT VERTICAL TOOL RAIL (Pinned on mobile & desktop) */}
        <div className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-[#eceef0] bg-white py-3 dark:border-[#252525] dark:bg-[#161616]">
          {TOOLS.map(({ id, label, Icon }) => {
            const active = activeTool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTool(id)}
                title={label}
                aria-label={label}
                className={`flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                  active
                    ? "bg-[#eef3ff] text-[#3451e5] dark:bg-blue-500/20 dark:text-blue-400"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#222222] dark:hover:text-white"
                }`}
              >
                <Icon className="size-[17px]" />
              </button>
            );
          })}
        </div>

        {/* Right Side: Properties Panel + Main Canvas */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
          {/* 2. PROPERTIES / TOOL PANEL */}
          <aside className="order-2 flex min-h-0 max-h-[36dvh] md:max-h-none w-full shrink-0 flex-col border-t border-[#eceef0] bg-white md:order-1 md:w-[244px] md:border-t-0 md:border-r dark:border-[#252525] dark:bg-[#181818]">
            <div className="flex h-[52px] shrink-0 items-center justify-center border-b border-[#eceef0] px-4 dark:border-[#252525]">
              <h2 className="text-[13.5px] font-semibold text-zinc-900 dark:text-white">
                {activeToolLabel}
              </h2>
            </div>

            <div className="scrollbar-subtle max-h-[240px] flex-1 space-y-4 overflow-y-auto p-4 md:max-h-none">
              <button
                type="button"
                onClick={handleResetTool}
                className="h-8 w-full cursor-pointer rounded-lg border border-[#e5e7eb] bg-white text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-200 dark:hover:bg-[#292929]"
              >
                Reset Settings
              </button>

              {activeTool === "transform" && (
                <>
                  {/* Fit / Fill */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFitMode("contain")}
                      className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        fitMode === "contain"
                          ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300"
                          : "border-[#e5e7eb] bg-white text-zinc-700 hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-300"
                      }`}
                    >
                      <FiMinimize2 className="size-3" />
                      <span>Fit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFitMode("cover")}
                      className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        fitMode === "cover"
                          ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300"
                          : "border-[#e5e7eb] bg-white text-zinc-700 hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-300"
                      }`}
                    >
                      <FiMaximize2 className="size-3" />
                      <span>Fill</span>
                    </button>
                  </div>

                  {/* Size Readout */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-zinc-500">Output Size</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex h-8 items-center justify-between rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] px-2.5 text-[11px] dark:border-[#2e2e2e] dark:bg-[#201f1f]">
                        <span className="text-zinc-400">W</span>
                        <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                          {targetDims.width}
                        </span>
                      </div>
                      <div className="flex h-8 items-center justify-between rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] px-2.5 text-[11px] dark:border-[#2e2e2e] dark:bg-[#201f1f]">
                        <span className="text-zinc-400">H</span>
                        <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                          {targetDims.height}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Aspect Ratio Template Wireframes */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-zinc-500">Templates</p>
                    <div className="grid grid-cols-2 gap-2">
                      {ASPECT_PRESETS.map((preset) => {
                        const active = selectedPreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setSelectedPreset(preset.id)}
                            className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border py-3 transition-all ${
                              active
                                ? "border-[#3451e5] bg-[#eef3ff] text-[#3451e5] dark:border-blue-500 dark:bg-blue-500/15 dark:text-blue-300"
                                : "border-[#eceef0] bg-[#f8f9fb] text-zinc-600 hover:border-[#d1d5db] dark:border-[#2c2c2c] dark:bg-[#201f1f] dark:text-zinc-300"
                            }`}
                          >
                            <span
                              className={`rounded-[3px] border-[1.5px] ${
                                preset.id === "free" ? "border-dashed" : "border-solid"
                              } ${active ? "border-[#3451e5] dark:border-blue-400" : "border-zinc-400 dark:border-zinc-500"}`}
                              style={{ width: preset.boxW, height: preset.boxH }}
                            />
                            <span className="text-[11px] font-medium">{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {activeTool === "filter" && (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">Strength</span>
                      <span className="font-mono text-zinc-500">{filterStrength}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={filterStrength}
                      onChange={(e) => setFilterStrength(Number(e.target.value))}
                      className="w-full cursor-pointer accent-[#3451e5]"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-zinc-500">Filters</p>
                    <div className="grid grid-cols-2 gap-2">
                      {FILTER_PRESETS.map((preset) => {
                        const active = filterId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setFilterId(preset.id)}
                            className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-center transition-all ${
                              active
                                ? "border-[#3451e5] ring-2 ring-[#3451e5]/20"
                                : "border-[#eceef0] hover:border-[#d1d5db] dark:border-[#2c2c2c]"
                            }`}
                          >
                            <div className="aspect-square w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                              <img
                                src={imageUrl}
                                alt={preset.label}
                                className="size-full object-cover"
                                style={{ filter: preset.filter(1) }}
                              />
                            </div>
                            <span
                              className={`py-1 text-[10.5px] font-medium ${
                                active
                                  ? "bg-[#eef3ff] text-[#3451e5] dark:bg-blue-500/20 dark:text-blue-300"
                                  : "bg-white text-zinc-600 dark:bg-[#201f1f] dark:text-zinc-300"
                              }`}
                            >
                              {preset.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {activeTool === "adjust" && (
                <div className="space-y-4">
                  {[
                    { label: "Brightness", val: brightness, set: setBrightness, min: 50, max: 150 },
                    { label: "Contrast", val: contrast, set: setContrast, min: 50, max: 150 },
                    { label: "Saturation", val: saturation, set: setSaturation, min: 0, max: 200 },
                  ].map((item) => (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {item.label}
                        </span>
                        <span className="font-mono text-zinc-500">{item.val}%</span>
                      </div>
                      <input
                        type="range"
                        min={item.min}
                        max={item.max}
                        value={item.val}
                        onChange={(e) => item.set(Number(e.target.value))}
                        className="w-full cursor-pointer accent-[#3451e5]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* 3. MAIN CANVAS + TOP & BOTTOM ACTION BARS */}
          <div className="order-1 flex min-h-0 min-w-0 flex-1 flex-col bg-[#f8f9fb] md:order-2 dark:bg-[#101010]">
            {/* Top Bar */}
            <div className="flex flex-wrap shrink-0 items-center justify-between gap-1 border-b border-[#eceef0] bg-white p-2 lg:px-4 dark:border-[#252525] dark:bg-[#161616]">
              {/* Left: Reset & Download */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[#e5e7eb] bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-400 dark:hover:text-white"
                  title="Reset all changes"
                  aria-label="Reset all changes"
                >
                  <FiRotateCcw className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCropped}
                  className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 sm:flex dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-200"
                  title="Download image"
                >
                  <FiDownload className="size-3.5" />
                  <span className="hidden lg:inline">Download</span>
                </button>
              </div>

              {/* Center: Zoom Controls */}
              <div className="order-last flex w-full justify-center items-center gap-2 text-xs text-zinc-600 sm:order-none sm:w-auto dark:text-zinc-300">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
                  className="flex size-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#222222]"
                  aria-label="Zoom out"
                >
                  <FiZoomOut className="size-3.5" />
                </button>
                <span className="w-11 text-center font-mono text-[11px] font-medium">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                  className="flex size-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#222222]"
                  aria-label="Zoom in"
                >
                  <FiZoomIn className="size-3.5" />
                </button>
              </div>

              {/* Right: Save, Use in Post, Close */}
              <div className="flex items-center gap-1.5">
                {onSavedToLibrary && onApplyToComposer && (
                  <button
                    type="button"
                    aria-label="Save to library"
                    onClick={handleSaveToLibrary}
                    disabled={saving}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50 lg:flex dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-200"
                  >
                    <FiSave className="size-3.5" />
                    <span className="hidden lg:inline">Save</span>
                  </button>
                )}
                {onApplyToComposer ? (
                  <button
                    type="button"
                    onClick={handleInsertIntoPost}
                    disabled={saving}
                    className="liquid-glass-btn-primary flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-50"
                  >
                    <FiSend className="size-3" />
                    <span>{saving ? "Exporting..." : "Use in Post"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveToLibrary}
                    disabled={saving}
                    className="liquid-glass-btn-primary flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-50"
                  >
                    <FiSave className="size-3" />
                    <span>{saving ? "Saving..." : "Export"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close editor"
                  className="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#e5e7eb] bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-[#2e2e2e] dark:bg-[#201f1f] dark:text-zinc-200"
                >
                  <FiX className="size-3.5 sm:hidden" />
                  <span className="hidden sm:inline">Close</span>
                </button>
              </div>
            </div>

            {/* Canvas Viewport */}
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 select-none [container-type:size]">
              <div
                ref={frameRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative flex touch-none cursor-grab items-center justify-center overflow-hidden rounded-lg bg-white shadow-lg active:cursor-grabbing"
                style={{
                  aspectRatio: targetDims.width / targetDims.height,
                  width: `min(100%, 520px, ${100 * targetDims.width / targetDims.height}cqh)`,
                }}
              >
                {/* Rule-of-thirds guides & corner brackets */}
                <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 grid-rows-3 opacity-35">
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-white" />
                  <div className="border-r border-white" />
                  <div />
                </div>
                <span className="pointer-events-none absolute top-0 left-0 z-20 size-4 border-t-2 border-l-2 border-[#3451e5]" />
                <span className="pointer-events-none absolute top-0 right-0 z-20 size-4 border-t-2 border-r-2 border-[#3451e5]" />
                <span className="pointer-events-none absolute bottom-0 left-0 z-20 size-4 border-b-2 border-l-2 border-[#3451e5]" />
                <span className="pointer-events-none absolute right-0 bottom-0 z-20 size-4 border-r-2 border-b-2 border-[#3451e5]" />

                <img
                  onLoad={({ currentTarget }) => setNaturalSize({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })}
                  src={imageUrl}
                  alt="Editing canvas"
                  draggable={false}
                  className="pointer-events-none absolute max-w-none origin-center"
                  style={{
                    ...(fitWidth
                      ? { width: "100%", height: "auto" }
                      : { height: "100%", width: "auto" }),
                    transform: `translate(${offset.x}px, ${offset.y}px) rotate(${
                      rotation + straighten
                    }deg) scale(${zoom * (flipH ? -1 : 1)}, ${zoom * (flipV ? -1 : 1)})`,
                    filter: computedCssFilter,
                  }}
                />
              </div>
            </div>

            {/* Bottom Contextual Transform Bar */}
            {activeTool === "transform" && (
              <div className="flex shrink-0 flex-wrap items-center justify-center gap-0.5 sm:gap-3 border-t border-[#eceef0] bg-white px-1 py-2 dark:border-[#252525] dark:bg-[#161616]">
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  title="Flip Vertical"
                  aria-label="Flip vertical"
                  className={`flex size-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                    flipV
                      ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5]"
                      : "border-transparent text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222222]"
                  }`}
                >
                  <FlipVIcon className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  title="Flip Horizontal"
                  aria-label="Flip horizontal"
                  className={`flex size-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                    flipH
                      ? "border-[#c7d5ff] bg-[#eef3ff] text-[#3451e5]"
                      : "border-transparent text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222222]"
                  }`}
                >
                  <FlipHIcon className="size-4" />
                </button>

                {/* Straighten Angle Slider */}
                <div className="flex items-center gap-2 px-2">
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    step="1"
                    value={straighten}
                    onChange={(e) => setStraighten(Number(e.target.value))}
                    aria-label="Straighten angle"
                    className="w-14 min-[380px]:w-24 cursor-pointer accent-[#3451e5] sm:w-40"
                  />
                  <span className="w-8 font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    {straighten}°
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  title="Rotate 90° CCW"
                  aria-label="Rotate counter-clockwise"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222222]"
                >
                  <FiRotateCcw className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  title="Rotate 90° CW"
                  aria-label="Rotate clockwise"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222222]"
                >
                  <FiRotateCw className="size-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
