"use client";

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';

interface ProductType {
  _id: string;
  name: string;
  price: string;
  desc: string;
  image: string;
  images?: string[];
  imgPosition: string;
}

interface EnquiryItem {
  productId?: string;
  name: string;
  price?: string;
  image?: string;
}

interface EnquiryType {
  _id: string;
  type: 'product' | 'wishlist' | 'custom';
  customerName: string;
  customerContact: string;
  message: string;
  items: EnquiryItem[];
  status: 'new' | 'done';
  createdAt: string;
}

interface CropBox {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width: number; // percentage 0-100
  height: number; // percentage 0-100
  rotation: number; // degrees
}

interface MediaItem {
  id: string;
  url: string;
  originalUrl: string;
  cropState?: CropBox;
  file?: File;
  originalFile?: File;
}

const DEFAULT_CROP: CropBox = { x: 10, y: 10, width: 80, height: 80, rotation: 0 };

// Helper Function for Price formatting
const formatPrice = (price: string) => {
  if (!price || price.trim() === '') return '';
  const lowerPrice = price.toLowerCase();
  if (lowerPrice.includes('rs') || lowerPrice.includes('₹') || lowerPrice.includes('rupee')) {
    return price;
  }
  return `₹ ${price}`;
};

// Helper to crop & rotate image using percentage crop box
const getCroppedImgFromPercent = async (
  imageSrc: string,
  cropBox: CropBox,
  fileName = "cropped-product.jpg"
): Promise<File> => {
  const image = new window.Image();
  image.crossOrigin = "anonymous";
  image.src = imageSrc;

  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });

  const rad = (cropBox.rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const bBoxWidth = image.width * cos + image.height * sin;
  const bBoxHeight = image.width * sin + image.height * cos;

  // Step 1: Draw rotated full image
  const tempCanvas = document.createElement("canvas");
  const tempCtx = tempCanvas.getContext("2d");
  if (!tempCtx) throw new Error("Canvas 2D context not available");

  tempCanvas.width = bBoxWidth;
  tempCanvas.height = bBoxHeight;
  tempCtx.fillStyle = "#fdf7f7";
  tempCtx.fillRect(0, 0, bBoxWidth, bBoxHeight);
  tempCtx.translate(bBoxWidth / 2, bBoxHeight / 2);
  tempCtx.rotate(rad);
  tempCtx.translate(-image.width / 2, -image.height / 2);
  tempCtx.drawImage(image, 0, 0);

  // Step 2: Convert percentage box to pixels on the rotated canvas
  const pixelX = (cropBox.x / 100) * bBoxWidth;
  const pixelY = (cropBox.y / 100) * bBoxHeight;
  const pixelW = Math.max(1, (cropBox.width / 100) * bBoxWidth);
  const pixelH = Math.max(1, (cropBox.height / 100) * bBoxHeight);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context not available");

  canvas.width = pixelW;
  canvas.height = pixelH;
  ctx.fillStyle = "#fdf7f7";
  ctx.fillRect(0, 0, pixelW, pixelH);

  ctx.drawImage(tempCanvas, pixelX, pixelY, pixelW, pixelH, 0, 0, pixelW, pixelH);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas is empty"));
          return;
        }
        resolve(new File([blob], fileName, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.95
    );
  });
};

// Extract saved originals & crop states from imgPosition
const extractSavedMeta = (imgPosition?: string): { originals: string[]; crops: (CropBox | null)[] } => {
  if (!imgPosition || !imgPosition.startsWith("center_1_")) {
    return { originals: [], crops: [] };
  }
  try {
    const parsed = JSON.parse(imgPosition.slice(9));
    if (Array.isArray(parsed)) {
      return { originals: parsed, crops: [] };
    }
    return {
      originals: Array.isArray(parsed.originals) ? parsed.originals : [],
      crops: Array.isArray(parsed.crops) ? parsed.crops : [],
    };
  } catch {
    return { originals: [], crops: [] };
  }
};

type DragMode = 'move' | 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se' | null;

// Mobile Gallery-Style 8-Handle Cropper Component
function GalleryCropper({
  imageUrl,
  initialCrop,
  photoNumber,
  onApply,
  onClose,
}: {
  imageUrl: string;
  initialCrop?: CropBox;
  photoNumber: number;
  onApply: (cropBox: CropBox) => void;
  onClose: () => void;
}) {
  const [box, setBox] = useState<CropBox>(initialCrop || DEFAULT_CROP);
  const [lockSquare, setLockSquare] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const dragState = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startBox: CropBox;
  }>({ mode: null, startX: 0, startY: 0, startBox: DEFAULT_CROP });

  useEffect(() => {
    setBox(initialCrop || DEFAULT_CROP);
  }, [imageUrl, initialCrop]);

  const startDrag = (e: React.PointerEvent, mode: DragMode) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startBox: { ...box },
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const { mode, startX, startY, startBox } = dragState.current;
    if (!mode || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const dx = ((e.clientX - startX) / rect.width) * 100;
    const dy = ((e.clientY - startY) / rect.height) * 100;
    const minSize = 12;

    let { x, y, width, height } = startBox;

    if (mode === 'move') {
      x = Math.min(Math.max(0, x + dx), 100 - width);
      y = Math.min(Math.max(0, y + dy), 100 - height);
    } else {
      if (mode.includes('e')) {
        width = Math.min(Math.max(minSize, width + dx), 100 - x);
      }
      if (mode.includes('s')) {
        height = Math.min(Math.max(minSize, height + dy), 100 - y);
      }
      if (mode.includes('w')) {
        const newX = Math.min(Math.max(0, x + dx), x + width - minSize);
        width = width + (x - newX);
        x = newX;
      }
      if (mode.includes('n')) {
        const newY = Math.min(Math.max(0, y + dy), y + height - minSize);
        height = height + (y - newY);
        y = newY;
      }

      if (lockSquare) {
        const aspect = rect.width / rect.height;
        if (mode === 'n' || mode === 's') {
          width = Math.min(height / aspect, 100 - x);
          height = width * aspect;
        } else {
          height = Math.min(width * aspect, 100 - y);
          width = height / aspect;
        }
      }
    }

    setBox((prev) => ({
      ...prev,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
    }));
  };

  const endDrag = () => {
    dragState.current.mode = null;
  };

  return (
    <div className="flex flex-col gap-3 p-4 bg-white border-2 border-[#a35d58]/40 rounded-xl shadow-md">
      <div className="flex justify-between items-center">
        <div>
          <label className="text-sm text-[#4a2c2a] font-bold">Crop Photo #{photoNumber}</label>
          <p className="text-[10px] text-[#6b4441]">Drag any corner or edge like your phone gallery.</p>
        </div>
        <button type="button" onClick={onClose} className="text-xs text-gray-500 hover:text-red-500 font-bold">
          Close
        </button>
      </div>

      {/* Mode Toggle: Free vs 1:1 Square */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex bg-[#fdf7f7] p-1 rounded-lg border border-[#eed6d3]">
          <button
            type="button"
            onClick={() => setLockSquare(false)}
            className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${!lockSquare ? 'bg-[#4a2c2a] text-white shadow-sm' : 'text-[#6b4441]'
              }`}
          >
            Free Crop
          </button>
          <button
            type="button"
            onClick={() => setLockSquare(true)}
            className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${lockSquare ? 'bg-[#4a2c2a] text-white shadow-sm' : 'text-[#6b4441]'
              }`}
          >
            1:1 Square
          </button>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setBox((prev) => ({ ...prev, rotation: (prev.rotation - 90) % 360 }))}
            className="px-2.5 py-1 bg-[#fdf7f7] border border-[#eed6d3] rounded-md text-[10px] font-bold text-[#4a2c2a] hover:bg-[#fceceb]"
          >
            ↺ 90°
          </button>
          <button
            type="button"
            onClick={() => setBox((prev) => ({ ...prev, rotation: (prev.rotation + 90) % 360 }))}
            className="px-2.5 py-1 bg-[#fdf7f7] border border-[#eed6d3] rounded-md text-[10px] font-bold text-[#4a2c2a] hover:bg-[#fceceb]"
          >
            ↻ 90°
          </button>
        </div>
      </div>

      {/* Interactive Crop Canvas */}
      <div className="w-full bg-[#1a1a1a] rounded-lg overflow-hidden flex items-center justify-center p-2 select-none">
        <div
          ref={containerRef}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="relative inline-block max-w-full max-h-[360px] touch-none"
        >
          <img
            src={imageUrl}
            alt="Crop Target"
            draggable={false}
            className="block max-w-full max-h-[360px] w-auto h-auto pointer-events-none select-none"
            style={{ transform: `rotate(${box.rotation}deg)` }}
          />

          {/* Dimmed Backdrop Outside Crop Box */}
          <div
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              width: `${box.width}%`,
              height: `${box.height}%`,
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.58)',
            }}
            onPointerDown={(e) => startDrag(e, 'move')}
            className="absolute border-2 border-white cursor-move"
          >
            {/* 3x3 Rule of Thirds Grid */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/3 left-0 right-0 h-[1px] bg-white/40" />
              <div className="absolute top-2/3 left-0 right-0 h-[1px] bg-white/40" />
              <div className="absolute left-1/3 top-0 bottom-0 w-[1px] bg-white/40" />
              <div className="absolute left-2/3 top-0 bottom-0 w-[1px] bg-white/40" />
            </div>

            {/* 4 Corner Handles */}
            <div onPointerDown={(e) => startDrag(e, 'nw')} className="absolute -top-2 -left-2 w-5 h-5 border-t-4 border-l-4 border-white cursor-nwse-resize" />
            <div onPointerDown={(e) => startDrag(e, 'ne')} className="absolute -top-2 -right-2 w-5 h-5 border-t-4 border-r-4 border-white cursor-nesw-resize" />
            <div onPointerDown={(e) => startDrag(e, 'sw')} className="absolute -bottom-2 -left-2 w-5 h-5 border-b-4 border-l-4 border-white cursor-nesw-resize" />
            <div onPointerDown={(e) => startDrag(e, 'se')} className="absolute -bottom-2 -right-2 w-5 h-5 border-b-4 border-r-4 border-white cursor-nwse-resize" />

            {/* 4 Side Edge Handles */}
            <div onPointerDown={(e) => startDrag(e, 'n')} className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-3 bg-white/90 rounded-full cursor-ns-resize shadow" />
            <div onPointerDown={(e) => startDrag(e, 's')} className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-3 bg-white/90 rounded-full cursor-ns-resize shadow" />
            <div onPointerDown={(e) => startDrag(e, 'w')} className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-8 bg-white/90 rounded-full cursor-ew-resize shadow" />
            <div onPointerDown={(e) => startDrag(e, 'e')} className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-8 bg-white/90 rounded-full cursor-ew-resize shadow" />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onApply(box)}
        className="w-full py-2.5 bg-[#4a2c2a] text-white text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-[#a35d58] transition-colors shadow-sm"
      >
        ✓ Apply Crop to Photo #{photoNumber}
      </button>
    </div>
  );
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Active Tab: Products vs Enquiries
  const [activeTab, setActiveTab] = useState<'products' | 'enquiries'>('products');

  const [products, setProducts] = useState<ProductType[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryType[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newProduct, setNewProduct] = useState({
    name: '', price: '', desc: '', image: '', imgPosition: 'center',
  });

  // Unified ordered list of all photos
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [cropIndex, setCropIndex] = useState<number | null>(null);

  // Drag & Drop Reorder States
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  useEffect(() => {
    if (sessionStorage.getItem("isAdmin") === "true") {
      setIsAuthenticated(true);
      fetchProducts();
      fetchEnquiries();
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (res.ok) {
        setIsAuthenticated(true);
        sessionStorage.setItem("isAdmin", "true");
        fetchProducts();
        fetchEnquiries();
      } else {
        alert("Wrong Username or Password! Please try again.");
      }
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("isAdmin");
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (Array.isArray(data)) setProducts(data);
      setIsLoading(false);
    } catch (error) {
      console.error("Fetch products error:", error);
      setIsLoading(false);
    }
  };

  const fetchEnquiries = async () => {
    try {
      const res = await fetch('/api/enquiries');
      const data = await res.json();
      if (Array.isArray(data)) setEnquiries(data);
    } catch (error) {
      console.error("Fetch enquiries error:", error);
    }
  };

  const handleToggleEnquiryStatus = async (id: string, currentStatus: 'new' | 'done') => {
    const nextStatus = currentStatus === 'new' ? 'done' : 'new';
    try {
      const res = await fetch(`/api/enquiries?id=${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) fetchEnquiries();
    } catch (error) {
      console.error("Update enquiry status error:", error);
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    if (!window.confirm("Delete this enquiry?")) return;
    try {
      const res = await fetch(`/api/enquiries?id=${id}`, { method: 'DELETE' });
      if (res.ok) fetchEnquiries();
    } catch (error) {
      console.error("Delete enquiry error:", error);
    }
  };

  const handleApplyCrop = async (cropBox: CropBox) => {
    if (cropIndex === null || !mediaItems[cropIndex]) return;
    try {
      const targetItem = mediaItems[cropIndex];
      const croppedFile = await getCroppedImgFromPercent(
        targetItem.originalUrl,
        cropBox,
        `crop-${Date.now()}.jpg`
      );
      const croppedPreviewUrl = URL.createObjectURL(croppedFile);

      setMediaItems((prev) =>
        prev.map((item, idx) =>
          idx === cropIndex
            ? { ...item, url: croppedPreviewUrl, file: croppedFile, cropState: cropBox }
            : item
        )
      );

      setCropIndex(null);
    } catch (error) {
      console.error("Crop failed:", error);
      alert("Could not crop this image. If it is an external URL, try uploading the image file directly.");
    }
  };

  // Modern Drag & Drop Handlers
  const handleDragStart = (idx: number) => {
    setDraggedIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragOverIdx !== idx) setDragOverIdx(idx);
  };

  const handleDrop = (e: React.DragEvent, dropIdx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === dropIdx) {
      setDraggedIdx(null);
      setDragOverIdx(null);
      return;
    }

    setMediaItems((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(draggedIdx, 1);
      updated.splice(dropIdx, 0, moved);
      return updated;
    });

    if (cropIndex === draggedIdx) {
      setCropIndex(dropIdx);
    } else if (cropIndex !== null) {
      if (draggedIdx < cropIndex && dropIdx >= cropIndex) setCropIndex(cropIndex - 1);
      else if (draggedIdx > cropIndex && dropIdx <= cropIndex) setCropIndex(cropIndex + 1);
    }

    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      const startIndex = mediaItems.length;
      const newItems: MediaItem[] = filesArray.map((file, idx) => {
        const objectUrl = URL.createObjectURL(file);
        return {
          id: `file-${Date.now()}-${idx}`,
          url: objectUrl,
          originalUrl: objectUrl,
          file,
          originalFile: file,
        };
      });

      setMediaItems((prev) => [...prev, ...newItems]);
      setCropIndex(startIndex);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmedUrl = newProduct.image.trim();
    if (!trimmedUrl) return;
    const newIndex = mediaItems.length;
    setMediaItems((prev) => [
      ...prev,
      { id: `url-${Date.now()}`, url: trimmedUrl, originalUrl: trimmedUrl },
    ]);
    setNewProduct((prev) => ({ ...prev, image: '' }));
    setCropIndex(newIndex);
  };

  const handleRemoveMediaItem = (indexToRemove: number) => {
    setMediaItems((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    if (cropIndex === indexToRemove) {
      setCropIndex(null);
    } else if (cropIndex !== null && cropIndex > indexToRemove) {
      setCropIndex(cropIndex - 1);
    }
  };

  const handleAddProductClick = () => {
    setEditingProductId(null);
    setNewProduct({ name: '', price: '', desc: '', image: '', imgPosition: 'center' });
    setMediaItems([]);
    setCropIndex(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (product: ProductType) => {
    setEditingProductId(product._id);
    setNewProduct({
      name: product.name,
      price: product.price === ' ' ? '' : product.price,
      desc: product.desc,
      image: '',
      imgPosition: 'center',
    });

    const existingImages = product.images && product.images.length > 0 ? product.images : [product.image];
    const { originals, crops } = extractSavedMeta(product.imgPosition);

    setMediaItems(
      existingImages.filter(Boolean).map((url, idx) => ({
        id: `existing-${idx}-${Date.now()}`,
        url,
        originalUrl: originals[idx] || url,
        cropState: crops[idx] || undefined,
      }))
    );
    setCropIndex(null);
    setIsFormOpen(true);
  };

  const resetForm = () => {
    setIsFormOpen(false);
    setEditingProductId(null);
    setNewProduct({ name: '', price: '', desc: '', image: '', imgPosition: 'center' });
    setMediaItems([]);
    setCropIndex(null);
  };

  const uploadSingleFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
      const uploadData = await uploadRes.json();
      return uploadData.url || null;
    } catch (error) {
      console.error("Photo upload failed:", error);
      return null;
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const uploadedUrls: string[] = [];
    const originalUrls: string[] = [];
    const savedCrops: (CropBox | null)[] = [];

    for (const item of mediaItems) {
      let finalDisplayUrl = item.url;
      let finalOriginalUrl = item.originalUrl;

      if (item.file && item.originalFile && item.file === item.originalFile) {
        const uploaded = await uploadSingleFile(item.file);
        if (uploaded) {
          finalDisplayUrl = uploaded;
          finalOriginalUrl = uploaded;
        }
      } else {
        if (item.file) {
          const uploadedCropped = await uploadSingleFile(item.file);
          if (uploadedCropped) finalDisplayUrl = uploadedCropped;
        }
        if (item.originalFile) {
          const uploadedOrig = await uploadSingleFile(item.originalFile);
          if (uploadedOrig) finalOriginalUrl = uploadedOrig;
        }
      }

      uploadedUrls.push(finalDisplayUrl);
      originalUrls.push(finalOriginalUrl);
      savedCrops.push(item.cropState || null);
    }

    if (newProduct.image.trim() !== '') {
      const trimmed = newProduct.image.trim();
      uploadedUrls.push(trimmed);
      originalUrls.push(trimmed);
      savedCrops.push(null);
    }

    const finalImage = uploadedUrls.length > 0 ? uploadedUrls[0] : '/logo.jpg.jpeg';
    const finalPrice = newProduct.price.trim() === '' ? ' ' : newProduct.price;
    const finalImgPosition = `center_1_${JSON.stringify({ originals: originalUrls, crops: savedCrops })}`;

    try {
      const url = editingProductId ? `/api/products?id=${editingProductId}` : '/api/products';
      const method = editingProductId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newProduct,
          price: finalPrice,
          image: finalImage,
          images: uploadedUrls,
          imgPosition: finalImgPosition,
        }),
      });

      if (res.ok) {
        fetchProducts();
        resetForm();
      }
    } catch (error) {
      console.error("Error saving product:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this product?");
    if (!confirmDelete) return;
    try {
      const res = await fetch(`/api/products?id=${id}`, { method: 'DELETE' });
      if (res.ok) fetchProducts();
    } catch (error) {
      console.error("Error deleting product:", error);
    }
  };

  const newEnquiriesCount = enquiries.filter((e) => e.status === 'new').length;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf7f7] px-4 pt-28">
        <form onSubmit={handleLogin} className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm flex flex-col gap-5 border border-[#f5e1df]">
          <h2 className="text-3xl font-serif text-[#4a2c2a] text-center mb-2">Admin Login</h2>
          <input type="text" placeholder="Username" required value={username} onChange={(e) => setUsername(e.target.value)} className="p-3 border border-[#eed6d3] rounded-lg outline-none focus:border-[#a35d58]" />
          <input type="password" placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)} className="p-3 border border-[#eed6d3] rounded-lg outline-none focus:border-[#a35d58]" />
          <button type="submit" className="py-3 bg-[#a35d58] text-white rounded-lg font-bold hover:bg-[#4a2c2a] transition-colors mt-2">Login</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdf7f7] pb-10 pt-28 sm:pt-32 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">

        {/* Responsive Admin Header */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-[#f5e1df]">
          <h1 className="text-2xl sm:text-3xl font-serif text-[#4a2c2a]">Admin Dashboard</h1>
          <div className="flex flex-wrap justify-center gap-3 w-full sm:w-auto">
            <button onClick={handleAddProductClick} className="flex-1 sm:flex-none px-6 py-2.5 bg-[#a35d58] text-white rounded-full font-bold uppercase tracking-widest text-xs sm:text-sm shadow-md hover:bg-[#4a2c2a] transition-all text-center">
              + Add Product
            </button>
            <button onClick={handleLogout} className="flex-1 sm:flex-none px-6 py-2.5 bg-transparent text-[#4a2c2a] border border-[#4a2c2a] rounded-full font-bold uppercase tracking-widest text-xs sm:text-sm hover:bg-[#fceceb] transition-all text-center">
              Logout
            </button>
          </div>
        </div>

        {/* Tab Switcher: Products vs Enquiries */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => setActiveTab('products')}
            className={`px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-widest transition-all ${
              activeTab === 'products'
                ? 'bg-[#4a2c2a] text-white shadow-md'
                : 'bg-white text-[#6b4441] border border-[#eed6d3] hover:border-[#a35d58]'
            }`}
          >
            Products ({products.length})
          </button>

          <button
            onClick={() => {
              setActiveTab('enquiries');
              fetchEnquiries();
            }}
            className={`px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-widest transition-all flex items-center gap-2 ${
              activeTab === 'enquiries'
                ? 'bg-[#4a2c2a] text-white shadow-md'
                : 'bg-white text-[#6b4441] border border-[#eed6d3] hover:border-[#a35d58]'
            }`}
          >
            <span>Enquiries ({enquiries.length})</span>
            {newEnquiriesCount > 0 && (
              <span className="bg-[#a35d58] text-white text-[10px] px-2 py-0.5 rounded-full">
                {newEnquiriesCount} New
              </span>
            )}
          </button>
        </div>

        {/* Add / Edit Modal Form */}
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6">
            <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-2xl max-w-lg w-full border border-[#f5e1df] max-h-[92vh] overflow-y-auto">

              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-serif text-[#4a2c2a]">{editingProductId ? 'Edit Creation' : 'Add New Creation'}</h3>
                <button onClick={resetForm} className="text-[#a35d58] hover:text-red-500 font-bold text-xl">✕</button>
              </div>

              <form onSubmit={handleSaveProduct} className="flex flex-col gap-5">

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#6b4441] uppercase tracking-wider">Product Name *</label>
                  <input type="text" placeholder="e.g. Daisy Handcrafted Hair Clip" required value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="p-3 border border-[#eed6d3] rounded-lg bg-[#fdf7f7] outline-none focus:border-[#a35d58] text-[#4a2c2a]" />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#6b4441] uppercase tracking-wider">Price (Optional)</label>
                  <input type="text" placeholder="e.g. 299" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} className="p-3 border border-[#eed6d3] rounded-lg bg-[#fdf7f7] outline-none focus:border-[#a35d58] text-[#4a2c2a]" />
                </div>

                {/* Modern Drag & Drop Photo Series Section */}
                <div className="flex flex-col gap-3 p-4 bg-[#fdf7f7] border border-[#eed6d3] rounded-xl">
                  <div className="flex justify-between items-center">
                    <label className="text-sm text-[#4a2c2a] font-bold">Product Photos</label>
                    <span className="text-[10px] text-[#a35d58] font-semibold">Drag to reorder • Tap to crop</span>
                  </div>

                  {mediaItems.length > 0 && (
                    <div className="flex flex-wrap gap-3 mb-1">
                      {mediaItems.map((item, idx) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => handleDragStart(idx)}
                          onDragOver={(e) => handleDragOver(e, idx)}
                          onDrop={(e) => handleDrop(e, idx)}
                          onDragEnd={handleDragEnd}
                          onClick={() => setCropIndex(idx)}
                          className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 shadow-sm cursor-grab active:cursor-grabbing group transition-all duration-200 ${draggedIdx === idx
                            ? 'opacity-40 scale-95 border-dashed border-[#a35d58]'
                            : dragOverIdx === idx
                              ? 'scale-110 border-[#4a2c2a] ring-2 ring-[#a35d58]/50'
                              : cropIndex === idx
                                ? 'border-[#4a2c2a] ring-2 ring-[#a35d58]/40'
                                : 'border-[#a35d58]/40 hover:scale-105'
                            }`}
                        >
                          <img src={item.url} alt={`Photo ${idx + 1}`} draggable={false} className="w-full h-full object-cover pointer-events-none" />
                          <span className="absolute bottom-0 left-0 bg-black/70 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-tr">
                            #{idx + 1}
                          </span>
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[9px] text-white font-bold transition-opacity">
                            CROP
                          </div>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleRemoveMediaItem(idx); }}
                            className="absolute top-0 right-0 bg-red-500 text-white w-5 h-5 flex items-center justify-center text-[10px] font-bold hover:bg-red-700 z-10"
                          >✕</button>
                        </div>
                      ))}
                    </div>
                  )}

                  <input type="file" multiple accept="image/*" onChange={handleFileUpload} className="text-sm text-[#4a2c2a] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:uppercase file:tracking-wider file:bg-[#4a2c2a] file:text-white hover:file:bg-[#a35d58] cursor-pointer" />

                  <div className="text-center text-xs text-[#a35d58] font-bold">OR</div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Paste Image URL here..."
                      value={newProduct.image}
                      onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
                      className="flex-1 p-2.5 border border-[#eed6d3] rounded-lg bg-white text-sm outline-none focus:border-[#a35d58]"
                    />
                    {newProduct.image.trim() !== '' && (
                      <button
                        type="button"
                        onClick={handleAddImageUrl}
                        className="px-3 py-2 bg-[#4a2c2a] text-white text-xs font-bold rounded-lg hover:bg-[#a35d58] transition-colors"
                      >
                        Add & Crop
                      </button>
                    )}
                  </div>
                </div>

                {/* Mobile Gallery-Style Cropper */}
                {cropIndex !== null && mediaItems[cropIndex] && (
                  <GalleryCropper
                    imageUrl={mediaItems[cropIndex].originalUrl}
                    initialCrop={mediaItems[cropIndex].cropState}
                    photoNumber={cropIndex + 1}
                    onApply={handleApplyCrop}
                    onClose={() => setCropIndex(null)}
                  />
                )}

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#6b4441] uppercase tracking-wider">Short Description *</label>
                  <textarea placeholder="Tell your customers about this beautiful creation..." required rows={3} value={newProduct.desc} onChange={(e) => setNewProduct({ ...newProduct, desc: e.target.value })} className="p-3 border border-[#eed6d3] rounded-lg bg-[#fdf7f7] outline-none focus:border-[#a35d58] text-[#4a2c2a] resize-none"></textarea>
                </div>

                <div className="flex gap-4 mt-2">
                  <button type="button" onClick={resetForm} className="flex-1 py-3.5 text-[#4a2c2a] bg-[#fdf7f7] border border-[#eed6d3] rounded-xl font-bold hover:bg-[#fceceb] hover:border-[#a35d58] transition-colors uppercase tracking-widest text-xs">Cancel</button>
                  <button type="submit" disabled={isSaving} className="flex-1 py-3.5 text-white bg-[#a35d58] rounded-xl font-bold hover:bg-[#4a2c2a] transition-colors uppercase tracking-widest text-xs shadow-md disabled:opacity-50">
                    {isSaving ? 'Saving...' : 'Save Creation'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 1: PRODUCTS GRID */}
        {activeTab === 'products' ? (
          isLoading ? (
            <div className="text-center text-[#a35d58] font-bold my-20 animate-pulse text-lg tracking-widest uppercase">Loading creations...</div>
          ) : products.length === 0 ? (
            <div className="text-center bg-white p-10 rounded-2xl border border-[#f5e1df] max-w-lg mx-auto mt-10 shadow-sm">
              <p className="text-3xl mb-3">🧶</p>
              <p className="text-[#4a2c2a] font-serif text-lg">No products added yet.</p>
              <p className="text-sm text-[#6b4441] mt-1">Click &apos;+ Add Product&apos; to build your collection.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-8 lg:gap-12 w-full">
              {products.map((product) => (
                <AdminProductCard
                  key={product._id}
                  product={product}
                  handleDeleteProduct={handleDeleteProduct}
                  handleOpenEdit={handleOpenEdit}
                />
              ))}
            </div>
          )
        ) : (
          /* TAB 2: ENQUIRIES LIST */
          <div className="flex flex-col gap-4">
            {enquiries.length === 0 ? (
              <div className="text-center bg-white p-10 rounded-2xl border border-[#f5e1df] max-w-lg mx-auto mt-6 shadow-sm">
                <p className="text-3xl mb-2">📩</p>
                <p className="text-[#4a2c2a] font-serif text-lg">No enquiries yet.</p>
                <p className="text-sm text-[#6b4441] mt-1">Customer enquiries from your website will appear here.</p>
              </div>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq._id}
                  className={`bg-white p-5 rounded-2xl border shadow-sm transition-all ${
                    enq.status === 'new' ? 'border-[#a35d58]/60' : 'border-[#f5e1df] opacity-75'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#fceceb] text-[#a35d58]">
                        {enq.type === 'wishlist' ? 'Saved List' : enq.type === 'custom' ? 'Custom Order' : 'Product'}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${
                          enq.status === 'new' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {enq.status === 'new' ? 'New' : 'Done'}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(enq.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleEnquiryStatus(enq._id, enq.status)}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg border border-[#eed6d3] text-[#4a2c2a] hover:bg-[#fceceb] transition-colors"
                      >
                        {enq.status === 'new' ? '✓ Mark Done' : 'Reopen'}
                      </button>
                      <button
                        onClick={() => handleDeleteEnquiry(enq._id)}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mb-3 bg-[#fdf7f7] p-3 rounded-xl border border-[#f5e1df]">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#a35d58] block">Customer Name</span>
                      <span className="font-semibold text-[#4a2c2a]">{enq.customerName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#a35d58] block">Contact (Phone / Insta)</span>
                      <span className="font-semibold text-[#4a2c2a] select-all">{enq.customerContact}</span>
                    </div>
                  </div>

                  {enq.message && (
                    <p className="text-sm text-[#6b4441] mb-3 whitespace-pre-wrap bg-white px-1">
                      <span className="font-bold text-[#4a2c2a]">Message: </span>
                      {enq.message}
                    </p>
                  )}

                  {enq.items && enq.items.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#f5e1df]">
                      {enq.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-[#fdf7f7] px-2.5 py-1.5 rounded-lg border border-[#eed6d3]">
                          {item.image && (
                            <div className="relative w-8 h-8 rounded overflow-hidden flex-shrink-0">
                              <Image src={item.image} alt={item.name} fill className="object-cover" />
                            </div>
                          )}
                          <div className="text-xs">
                            <p className="font-semibold text-[#4a2c2a]">{item.name}</p>
                            {item.price && item.price.trim() !== '' && (
                              <p className="text-[10px] text-[#8c4f4a]">{formatPrice(item.price)}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Admin Product Card Component
function AdminProductCard({ product, handleDeleteProduct, handleOpenEdit }: { product: ProductType, handleDeleteProduct: (id: string) => void, handleOpenEdit: (p: ProductType) => void }) {
  const [activeImage, setActiveImage] = useState(product.images?.[0] || product.image || "/logo.jpg.jpeg");

  return (
    <div className="group bg-white rounded-2xl p-3 sm:p-5 shadow-sm hover:shadow-xl transition-all duration-500 border border-[#f5e1df] flex flex-col relative overflow-hidden">

      <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex gap-2 z-20">
        <button onClick={() => handleOpenEdit(product)} className="w-8 h-8 sm:w-9 sm:h-9 bg-white/90 backdrop-blur text-[#4a2c2a] border border-[#eed6d3] rounded-full flex items-center justify-center transition-all duration-300 hover:bg-[#4a2c2a] hover:text-white hover:border-transparent shadow-sm text-sm" title="Edit Product">
          ✎
        </button>
        <button onClick={() => handleDeleteProduct(product._id)} className="w-8 h-8 sm:w-9 sm:h-9 bg-white/90 backdrop-blur text-red-500 border border-[#eed6d3] rounded-full flex items-center justify-center transition-all duration-300 hover:bg-red-500 hover:text-white hover:border-transparent shadow-sm text-sm font-bold" title="Delete Product">
          ✕
        </button>
      </div>

      {/* Consistent 1:1 Square Box matching Home Page */}
      <div className="w-full aspect-square bg-[#fdf7f7] mb-3 sm:mb-4 relative overflow-hidden rounded-lg flex items-center justify-center border border-[#f5e1df]">
        <Image
          src={activeImage}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {product.images && product.images.length > 1 && (
        <div className="flex gap-1.5 sm:gap-2 mb-3 sm:mb-4 overflow-x-auto pb-1 scrollbar-thin">
          {product.images.map((imgUrl, i) => (
            <div
              key={i}
              onClick={() => setActiveImage(imgUrl)}
              className={`relative w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 rounded-lg border-2 overflow-hidden bg-[#fdf7f7] cursor-pointer transition-all ${activeImage === imgUrl ? 'border-[#a35d58] scale-105 shadow-md' : 'border-transparent opacity-70 hover:opacity-100'}`}
            >
              <Image src={imgUrl} alt={`Thumb ${i}`} fill className="object-cover" />
            </div>
          ))}
        </div>
      )}

      <div className="text-center flex-grow flex flex-col justify-between">
        <div>
          <h3 className="text-base sm:text-xl font-serif text-[#4a2c2a] mb-1 line-clamp-1">{product.name}</h3>
          {product.price && product.price.trim() !== '' && (
            <span className="text-sm sm:text-lg font-medium text-[#8c4f4a] tracking-wide">{formatPrice(product.price)}</span>
          )}
        </div>
        <p className="text-[10px] sm:text-xs text-[#a35d58] mt-3 font-bold uppercase tracking-widest bg-[#fceceb] inline-block px-3 py-1 rounded-full mx-auto">
          {product.images && product.images.length > 1 ? `${product.images.length} Photos` : '1 Photo'}
        </p>
      </div>
    </div>
  );
}
