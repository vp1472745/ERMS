import { useState } from 'react';
import { X } from 'lucide-react';

function ImagePreview({ src, alt = 'Preview', className = '' }) {
  const [open, setOpen] = useState(false);

  if (!src) return null;

  return (
    <>
      <img
        src={src}
        alt={alt}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        title="Click to view full image"
        className={`cursor-zoom-in ${className}`}
      />

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-xl p-2 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shadow hover:bg-slate-700 cursor-pointer"
              title="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={src}
              alt={alt}
              className="max-h-[82vh] max-w-full object-contain rounded-lg"
            />
            {alt && (
              <p className="text-xs font-medium text-slate-700 text-center py-2 px-2 truncate">
                {alt}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default ImagePreview;

