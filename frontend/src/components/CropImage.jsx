import { useState } from 'react';
import { getCropImage, CROP_PLACEHOLDER } from '../utils/cropImageRegistry';

/**
 * Reusable Crop Image Component
 * Automatically resolves crop names (English & Tamil), displays verified photos,
 * falls back cleanly on network/rendering error, and provides accessible alt text.
 */
export default function CropImage({
  cropName,
  src,
  alt,
  className = '',
  style = {},
  lang = 'en',
  showAttribution = false,
  ...rest
}) {
  const [hasError, setHasError] = useState(false);
  const metadata = getCropImage(cropName, lang);

  const finalSrc = hasError
    ? CROP_PLACEHOLDER.imageSrc
    : (src || metadata.imageSrc);

  const finalAlt = alt || metadata.alt;

  const handleError = () => {
    if (!hasError) {
      setHasError(true);
    }
  };

  return (
    <div
      className={`crop-image-container ${className}`}
      style={{ position: 'relative', display: 'inline-block', overflow: 'hidden', ...style }}
    >
      <img
        src={finalSrc}
        alt={finalAlt}
        onError={handleError}
        loading="lazy"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          borderRadius: 'inherit'
        }}
        {...rest}
      />
      {showAttribution && metadata.attribution && !metadata.isPlaceholder && !hasError && (
        <span
          title={`${metadata.attribution} (${metadata.license})`}
          style={{
            position: 'absolute',
            bottom: '4px',
            right: '4px',
            fontSize: '9px',
            padding: '1px 5px',
            background: 'rgba(0, 0, 0, 0.65)',
            color: '#fff',
            borderRadius: '4px',
            pointerEvents: 'none',
            letterSpacing: '0.2px'
          }}
        >
          📷 {metadata.license}
        </span>
      )}
    </div>
  );
}
