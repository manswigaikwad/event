import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Image as ImageIcon, UploadCloud } from 'lucide-react';
import api from '../../lib/api';

export default function UploadEventImages() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [draggingIndex, setDraggingIndex] = useState(null);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  // Compress an image in-browser using canvas
  const compressImage = (file, { maxW = 1600, maxH = 1200, quality = 0.8 } = {}) => new Promise((resolve, reject) => {
    try {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const scale = Math.min(1, maxW / width, maxH / height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('Compression failed'));
          const compressedFile = new File([blob], file.name.replace(/\.(heic|heif)$/i, '.jpg'), {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        }, 'image/jpeg', quality);
      };
      img.onerror = () => reject(new Error('Invalid image'));
      const url = URL.createObjectURL(file);
      img.src = url;
    } catch (e) {
      reject(e);
    }
  });

  const validateAndAppend = async (incoming) => {
    const MAX_FILES = 10;
    const MAX_MB = 5; // per file
    const selected = Array.from(incoming || []);

    const curCount = files.length;
    const valid = [];
    const errors = [];
    for (const f of selected) {
      if (!f.type.startsWith('image/')) {
        errors.push(`${f.name}: not an image`);
        continue;
      }
      let fileToUse = f;
      // Convert HEIC/HEIF or very large images to compressed JPEG
      const isHeic = /heic|heif/i.test(f.name) || /^image\/(heic|heif)$/i.test(f.type);
      if (isHeic || f.size > MAX_MB * 1024 * 1024) {
        try {
          fileToUse = await compressImage(f);
        } catch (e) {
          errors.push(`${f.name}: compression failed`);
          continue;
        }
      }
      if (fileToUse.size > MAX_MB * 1024 * 1024) {
        errors.push(`${f.name}: still exceeds ${MAX_MB}MB after compression`);
        continue;
      }
      valid.push(fileToUse);
    }
    // Apply max count across existing + new
    const remaining = Math.max(0, MAX_FILES - curCount);
    if (valid.length > remaining) {
      errors.push(`You can add ${remaining} more image(s)`);
      valid.splice(remaining);
    }

    const nextFiles = [...files, ...valid];
    const nextPreviews = [
      ...previews,
      ...valid.map((f) => URL.createObjectURL(f))
    ];
    if (errors.length) setError(errors.join('\n'));
    setFiles(nextFiles);
    setPreviews(nextPreviews);
    if (nextFiles.length === valid.length) setFeaturedIndex(0); // first add
  };

  const onFileChange = (e) => {
    validateAndAppend(e.target.files);
  };

  const onDropZone = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer?.files?.length) {
      validateAndAppend(e.dataTransfer.files);
    }
  };

  const onDragOverZone = (e) => {
    e.preventDefault();
  };

  const removeAt = (idx) => {
    const nextFiles = files.filter((_, i) => i !== idx);
    const url = previews[idx];
    URL.revokeObjectURL(url);
    const nextPreviews = previews.filter((_, i) => i !== idx);
    setFiles(nextFiles);
    setPreviews(nextPreviews);
    if (idx === featuredIndex) setFeaturedIndex(0);
    if (idx < featuredIndex) setFeaturedIndex(Math.max(0, featuredIndex - 1));
  };

  const onDragStartThumb = (idx) => setDraggingIndex(idx);
  const onDropThumb = (idx) => {
    if (draggingIndex === null || draggingIndex === idx) return;
    const f = [...files];
    const p = [...previews];
    const [mf] = f.splice(draggingIndex, 1);
    const [mp] = p.splice(draggingIndex, 1);
    f.splice(idx, 0, mf);
    p.splice(idx, 0, mp);
    setFiles(f);
    setPreviews(p);
    // Adjust featured index to new position if needed
    if (featuredIndex === draggingIndex) setFeaturedIndex(idx);
    else if (draggingIndex < featuredIndex && idx >= featuredIndex) setFeaturedIndex(featuredIndex - 1);
    else if (draggingIndex > featuredIndex && idx <= featuredIndex) setFeaturedIndex(featuredIndex + 1);
    setDraggingIndex(null);
  };

  const onUpload = async () => {
    if (!files.length) {
      setMessage('Please choose one or more images.');
      return;
    }
    setUploading(true);
    setMessage('');
    setError('');
    setProgress(0);
    try {
      const form = new FormData();
      // Ensure featured goes first
      const ordered = [files[featuredIndex], ...files.filter((_, i) => i !== featuredIndex)];
      ordered.forEach((f) => form.append('images', f));
      await api.post(`/events/${id}/images`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            const pct = Math.round((evt.loaded / evt.total) * 100);
            setProgress(pct);
          }
        },
      });
      setMessage('Images uploaded successfully.');
      navigate(`/events/${id}`);
    } catch (err) {
      const status = err?.response?.status;
      const msg = err?.response?.data?.message || err?.message || 'Failed to upload images';
      if (status === 403) {
        setError('Access denied. You can only upload images for events you organized.');
      } else if (status === 404) {
        setError('Event not found. Please go back to the event page.');
      } else if (status === 400) {
        setError(msg || 'Please select image files and try again.');
      } else if (status === 413) {
        setError('Files too large. Please choose images under 10MB each.');
      } else {
        setError(msg);
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4">
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">Upload Event Images</h1>
          </div>

          <div className="mb-4 text-gray-600">Add a featured image and a few gallery images to make your event stand out.</div>

          <div
            className="border border-dashed border-gray-300 rounded-xl p-6 text-center"
            onDrop={onDropZone}
            onDragOver={onDragOverZone}
          >
            <input id="file-input" type="file" accept="image/*" multiple onChange={onFileChange} className="hidden" />
            <label htmlFor="file-input" className="cursor-pointer inline-flex items-center gap-2 btn btn-ghost">
              <UploadCloud className="w-5 h-5" /> Choose Images
            </label>
            {files.length > 0 && (
              <div className="mt-3 text-sm text-gray-600">{files.length} file(s) selected</div>
            )}
          </div>

          {previews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
              {previews.map((src, i) => (
                <div
                  key={i}
                  className={`relative rounded-xl overflow-hidden border ${i === featuredIndex ? 'ring-2 ring-primary-500' : ''}`}
                  draggable
                  onDragStart={() => onDragStartThumb(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDropThumb(i)}
                >
                  <img src={src} alt={`preview-${i}`} className="w-full h-28 object-cover" />
                  <label className="absolute bottom-1 left-1 bg-white/90 text-xs px-2 py-0.5 rounded cursor-pointer select-none flex items-center gap-1">
                    <input
                      type="radio"
                      name="featured"
                      className="mr-1"
                      checked={i === featuredIndex}
                      onChange={() => setFeaturedIndex(i)}
                    />
                    Featured
                  </label>
                  <button
                    type="button"
                    className="absolute top-1 right-1 bg-white/90 text-xs px-2 py-0.5 rounded"
                    onClick={() => removeAt(i)}
                    aria-label="Remove image"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && <div className="mt-4 text-sm text-danger-600 whitespace-pre-line">{error}</div>}
          {message && <div className="mt-2 text-sm text-gray-700">{message}</div>}
          {uploading && (
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div className="bg-primary-600 h-2 rounded-full transition-all" style={{ width: `${progress}%` }}></div>
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <button className="btn btn-primary" onClick={onUpload} disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload & Continue'}
            </button>
            <Link className="btn btn-ghost" to={`/events/${id}`}>Skip for now</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
