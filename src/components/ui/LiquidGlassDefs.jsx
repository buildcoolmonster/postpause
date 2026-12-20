/**
 * Global zero-JS SVG optical refraction filter definitions for Liquid Glass UI.
 * Uses sRGB color interpolation to avoid linearRGB luminance shifts.
 * Applied progressively on floating surfaces in Chromium; Safari/Firefox
 * gracefully fall back to high-saturation CSS backdrop blur.
 */
export default function LiquidGlassDefs() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      className="pointer-events-none fixed top-0 left-0 h-0 w-0 overflow-hidden"
    >
      <defs>
        <filter
          id="liquid-glass-refraction"
          x="-10%"
          y="-10%"
          width="120%"
          height="120%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.018"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2.5" result="smoothNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="smoothNoise"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
