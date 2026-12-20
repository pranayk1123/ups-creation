"use client";

import Link from 'next/link';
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
  category?: string;
}

// Replace with your exact Instagram username (without @)
const INSTAGRAM_USERNAME = "ups.creation";

// Reusable Instagram Icon
function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
    </svg>
  );
}

// Helper Function for Price formatting
const formatPrice = (price: string) => {
  if (!price || price.trim() === '') return '';
  const lowerPrice = price.toLowerCase();
  if (lowerPrice.includes('rs') || lowerPrice.includes('₹') || lowerPrice.includes('rupee')) {
    return price;
  }
  return `₹ ${price}`;
};

// Helper Function to parse saved image position and zoom scale
const parseImagePosition = (imgPosition?: string) => {
  if (!imgPosition || imgPosition === 'center') {
    return { objectPosition: 'center', scale: '1' };
  }
  const parts = imgPosition.split('_');
  return {
    objectPosition: parts[0] || 'center',
    scale: parts[1] || '1',
  };
};

// Smooth Scroll Fade-In Wrapper (Zero dependencies)
function ScrollReveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`}
    >
      {children}
    </div>
  );
}

export default function HomePage() {
  const [products, setProducts] = useState<ProductType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(6);

  // Search & Category Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // Modal & Share States
  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  const [copiedLink, setCopiedLink] = useState(false);

  // Compact Bottom Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Wishlist States
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [wishlistName, setWishlistName] = useState("");
  const [wishlistContact, setWishlistContact] = useState("");
  const [wishlistNote, setWishlistNote] = useState("");
  const [wishlistSending, setWishlistSending] = useState(false);
  const [wishlistSent, setWishlistSent] = useState(false);
  const [wishlistInstaCopied, setWishlistInstaCopied] = useState(false);

  // Floating Custom Order Modal States
  const [isCustomOrderOpen, setIsCustomOrderOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customContact, setCustomContact] = useState("");
  const [customDetails, setCustomDetails] = useState("");
  const [customSending, setCustomSending] = useState(false);
  const [customSent, setCustomSent] = useState(false);

  // Load saved wishlist from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ups_wishlist');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setWishlistIds(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Fetch products & auto-open shared product if ?product=<id> is in URL
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        if (Array.isArray(data)) {
          setProducts(data);
          const params = new URLSearchParams(window.location.search);
          const sharedId = params.get('product');
          if (sharedId) {
            const found = data.find((p: ProductType) => p._id === sharedId);
            if (found) {
              setSelectedProduct(found);
              setCurrentImageIndex(0);
            }
          }
        }
        setIsLoading(false);
      } catch (error) {
        console.error("Failed to fetch products:", error);
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, []);

  // Mobile Back Button Fix & Background Scroll Lock
  useEffect(() => {
    const handlePopState = () => {
      if (selectedProduct) {
        setSelectedProduct(null);
      } else if (isWishlistOpen) {
        setIsWishlistOpen(false);
      } else if (isCustomOrderOpen) {
        setIsCustomOrderOpen(false);
      }
    };

    if (selectedProduct || isWishlistOpen || isCustomOrderOpen) {
      window.addEventListener('popstate', handlePopState);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.body.style.overflow = 'unset';
    };
  }, [selectedProduct, isWishlistOpen, isCustomOrderOpen]);

  const toggleWishlist = (productId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setWishlistIds((prev) => {
      const updated = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try {
        localStorage.setItem('ups_wishlist', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  };

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p._id));

  const handleShowMore = () => {
    setVisibleCount((prevCount) => prevCount + 6);
  };

  const openProductDetails = (product: ProductType) => {
    setSelectedProduct(product);
    setCurrentImageIndex(0);
    setCopiedLink(false);
    const url = `${window.location.pathname}?product=${product._id}`;
    window.history.pushState({ modalOpen: true }, '', url);
  };

  const closeProductDetails = () => {
    setSelectedProduct(null);
    setCopiedLink(false);
    if (window.location.search.includes('product=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleShareProduct = async (product: ProductType) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?product=${product._id}`;
    const shareData = {
      title: `${product.name} | UP's Creation`,
      text: `Check out this handmade crochet piece from UP's Creation: ${product.name}`,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      showToast("Product link copied");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      prompt("Copy this product link:", shareUrl);
    }
  };

  // Submit Wishlist Enquiry to Admin Dashboard (/api/enquiries)
  const handleWishlistEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wishlistProducts.length === 0) return;
    setWishlistSending(true);

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'wishlist',
          customerName: wishlistName.trim(),
          customerContact: wishlistContact.trim(),
          message: wishlistNote.trim() || `Enquiry for ${wishlistProducts.length} saved items`,
          items: wishlistProducts.map((item) => ({
            productId: item._id,
            name: item.name,
            price: item.price,
            image: item.image,
          })),
        }),
      });

      if (res.ok) {
        setWishlistSent(true);
        setWishlistName("");
        setWishlistContact("");
        setWishlistNote("");
      } else {
        showToast("Could not send enquiry. Try again.");
      }
    } catch (error) {
      console.error("Wishlist enquiry error:", error);
      showToast("Something went wrong. Try again.");
    } finally {
      setWishlistSending(false);
    }
  };

  // Silent Copy saved items list + Button Animation + Compact Toast + Open Instagram DM
  const handleWishlistInstagramDM = async () => {
    if (wishlistProducts.length === 0) return;

    let msg = `Hi UP's Creation! I'm interested in these ${wishlistProducts.length} saved items:\n\n`;
    wishlistProducts.forEach((item, idx) => {
      const priceText = item.price && item.price.trim() !== '' ? ` (${formatPrice(item.price)})` : '';
      const link = `${window.location.origin}${window.location.pathname}?product=${item._id}`;
      msg += `${idx + 1}. ${item.name}${priceText}\n   ${link}\n`;
    });

    try {
      await navigator.clipboard.writeText(msg.trim());
    } catch {
      // Fallback ignored for silent UX
    }

    setWishlistInstaCopied(true);
    showToast("List copied — paste in Instagram DM");

    setTimeout(() => {
      window.open(`https://ig.me/m/${INSTAGRAM_USERNAME}`, '_blank', 'noopener,noreferrer');
    }, 800);

    setTimeout(() => {
      setWishlistInstaCopied(false);
    }, 2500);
  };

  // Submit Custom Order Enquiry to Admin Dashboard (/api/enquiries)
  const handleCustomOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomSending(true);

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'custom',
          customerName: customName.trim(),
          customerContact: customContact.trim(),
          message: customDetails.trim(),
          items: [],
        }),
      });

      if (res.ok) {
        setCustomSent(true);
        setCustomName("");
        setCustomContact("");
        setCustomDetails("");
      } else {
        showToast("Could not send enquiry. Try again.");
      }
    } catch (error) {
      console.error("Custom order error:", error);
      showToast("Something went wrong. Try again.");
    } finally {
      setCustomSending(false);
    }
  };

  const imagesList = selectedProduct
    ? (selectedProduct.images && selectedProduct.images.length > 0 ? selectedProduct.images : [selectedProduct.image || "/logo.jpg.jpeg"])
    : [];

  const currentImage = imagesList[currentImageIndex] || "/logo.jpg.jpeg";

  // Touch Swipe Logic for Mobile
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      setCurrentImageIndex((prev) => (prev < imagesList.length - 1 ? prev + 1 : prev));
    }
    if (isRightSwipe) {
      setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : prev));
    }
  };

  // Smart Filtering Logic
  const categories = ["All", "Clips & Bows", "Toran & Festive", "Flowers & Gifts"];

  const checkCategoryMatch = (product: ProductType, cat: string, search: string) => {
    const textToSearch = `${product.name} ${product.desc} ${product.category || ''}`.toLowerCase();
    const matchesSearch = textToSearch.includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (cat === "All") return true;
    if (cat === "Clips & Bows") {
      return textToSearch.includes("clip") || textToSearch.includes("hair") || textToSearch.includes("bow") || textToSearch.includes("scrunchie") || textToSearch.includes("band") || textToSearch.includes("pin") || textToSearch.includes("tic tac");
    }
    if (cat === "Toran & Festive") {
      return textToSearch.includes("toran") || textToSearch.includes("subh") || textToSearch.includes("labh") || textToSearch.includes("decor") || textToSearch.includes("hanging") || textToSearch.includes("festive") || textToSearch.includes("diwali") || textToSearch.includes("coaster");
    }
    if (cat === "Flowers & Gifts") {
      return textToSearch.includes("flower") || textToSearch.includes("rose") || textToSearch.includes("bouquet") || textToSearch.includes("keychain") || textToSearch.includes("gift") || textToSearch.includes("plush") || textToSearch.includes("sunflower") || textToSearch.includes("lily");
    }
    return true;
  };

  const filteredProducts = products.filter(p => checkCategoryMatch(p, activeCategory, searchQuery));

  const getCategoryCount = (cat: string) => {
    return products.filter(p => checkCategoryMatch(p, cat, searchQuery)).length;
  };

  return (
    <div className="overflow-hidden w-full relative selection:bg-[#fceceb] selection:text-[#a35d58]">

      {/* HERO SECTION */}
      <section className="relative flex flex-col items-center justify-center min-h-screen w-full px-4 text-center bg-[#fdf7f7] overflow-hidden">

        <div className="absolute inset-0 z-0">
          <Image
            src="/hero-bg.jpg"
            alt="Handmade Crochet Background"
            fill
            priority
            className="object-cover object-center opacity-100 brightness-100 contrast-125 grayscale-[10%]"
          />
          <div className="absolute inset-0 bg-black/10 bg-gradient-to-b from-transparent via-[#fdf7f7]/20 to-[#fdf7f7]"></div>
        </div>

        <div className="z-10 w-full max-w-4xl mx-auto flex flex-col items-center justify-center space-y-6 relative">

          <div className="overflow-hidden">
            <p className="text-xs md:text-sm text-[#a35d58] tracking-[0.35em] uppercase font-semibold transform transition-all duration-1000 animate-fade-in-down drop-shadow-md bg-white/20 px-4 py-1 rounded-full backdrop-blur-sm">
              Handcrafted in Mumbai
            </p>
          </div>

          <div className="overflow-hidden">
            <h1 className="text-6xl md:text-8xl font-serif text-[#4a2c2a] leading-tight transform transition-all duration-1000 animate-fade-in-up drop-shadow-md">
              Handmade <br />
              <span className="italic text-[#a35d58] font-light inline-block hover:scale-105 transition-transform duration-500 cursor-default">
                with Love
              </span>
            </h1>
          </div>

          <p className="text-base md:text-lg text-[#6b4441] max-w-xl mx-auto leading-relaxed font-medium pt-2 animate-fade-in delay-200 drop-shadow-md px-4">
            Discover our premium collection of crochet artistry, bespoke gifts, and elegant home decor. Stitched meticulously for your special moments.
          </p>

          <div className="pt-6 animate-fade-in delay-300">
            <Link
              href="#products"
              className="group relative inline-flex items-center justify-center px-10 py-4 bg-[#4a2c2a] text-[#fdf7f7] text-xs tracking-[0.25em] uppercase font-medium rounded-full overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 border border-transparent hover:border-[#a35d58]"
            >
              <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-[#a35d58] to-[#4a2c2a] opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"></span>
              <span className="relative z-10 flex items-center gap-2">
                Explore Collection
                <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
                </svg>
              </span>
            </Link>
          </div>

        </div>
      </section>

      {/* PRODUCTS SECTION */}
      <section id="products" className="py-24 px-4 sm:px-6 md:px-12 w-full bg-white relative z-20">
        <div className="w-full max-w-7xl mx-auto">

          <div className="text-center mb-16 w-full flex flex-col items-center">
            <h2 className="text-4xl md:text-5xl font-serif text-[#4a2c2a] mb-4">Our Signature Collection</h2>
            <div className="w-16 h-[1.5px] bg-[#a35d58] mx-auto mb-10 transition-all duration-500 hover:w-28"></div>

            {/* Search Bar & Filters */}
            <div className="w-full max-w-2xl mx-auto flex flex-col gap-5 mt-2">

              <div className="relative w-full max-w-sm mx-auto">
                <input
                  type="text"
                  placeholder="Search collections..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 bg-[#fdf7f7] border border-[#eed6d3] focus:border-[#a35d58] rounded-full text-sm text-[#4a2c2a] placeholder-[#a35d58]/60 outline-none shadow-sm transition-all"
                />
                <svg className="w-4 h-4 text-[#a35d58] absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#a35d58] hover:text-[#4a2c2a] font-bold">
                    ✕
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                {categories.map((cat) => {
                  const count = getCategoryCount(cat);
                  return (
                    <button
                      key={cat}
                      onClick={() => {
                        setActiveCategory(cat);
                        setVisibleCount(6);
                      }}
                      className={`px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] tracking-widest uppercase transition-all duration-300 ${activeCategory === cat
                        ? "bg-[#4a2c2a] text-white font-bold shadow-md"
                        : "bg-transparent text-[#6b4441] border border-[#eed6d3] hover:border-[#a35d58] hover:text-[#4a2c2a]"
                        }`}
                    >
                      {cat} <span className={activeCategory === cat ? "opacity-80 ml-0.5" : "opacity-60 ml-0.5"}>({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Skeleton Loading */}
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-8 lg:gap-12 w-full mt-8">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-white p-3 sm:p-5 border border-[#f5e1df] flex flex-col animate-pulse rounded-xl">
                  <div className="w-full aspect-square bg-[#fceceb]/40 mb-4 sm:mb-8 rounded-lg"></div>
                  <div className="h-6 bg-[#fceceb]/50 rounded w-3/4 mx-auto mb-3"></div>
                  <div className="h-4 bg-[#fceceb]/40 rounded w-5/6 mx-auto mb-6"></div>
                  <div className="h-10 bg-[#fceceb]/40 rounded-full w-full mt-auto"></div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center text-[#6b4441] my-20 italic p-10 bg-[#fdf7f7] rounded-xl border border-[#eed6d3] max-w-lg mx-auto shadow-sm">
              <span className="text-3xl block mb-3">🧶</span>
              <p>No products found for your search.</p>
              <button
                onClick={() => { setSearchQuery(""); setActiveCategory("All"); }}
                className="mt-4 text-[#a35d58] underline text-sm font-bold uppercase tracking-widest hover:text-[#4a2c2a]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center w-full mt-10">
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-8 lg:gap-12 w-full">
                {filteredProducts.slice(0, visibleCount).map((product, index) => {
                  const { objectPosition, scale } = parseImagePosition(product.imgPosition);
                  const isWishlisted = wishlistIds.includes(product._id);

                  return (
                    <ScrollReveal key={product._id} delay={(index % 3) * 80}>
                      <div className="group bg-white rounded-xl p-3 sm:p-5 shadow-sm hover:shadow-xl transition-all duration-500 border border-[#f5e1df] flex flex-col hover:-translate-y-1.5 h-full">

                        {/* Consistent 1:1 Square Box across Mobile & Desktop */}
                        <div
                          onClick={() => openProductDetails(product)}
                          className="w-full aspect-square bg-[#fdf7f7] mb-3 sm:mb-5 relative overflow-hidden rounded-lg flex items-center justify-center group-hover:bg-[#fceceb] transition-all duration-500 cursor-pointer"
                        >
                          <Image
                            src={product.image || "/logo.jpg.jpeg"}
                            alt={product.name}
                            fill
                            sizes="(max-width: 768px) 50vw, 33vw"
                            style={{
                              objectFit: "cover",
                              objectPosition: objectPosition,
                              transformOrigin: objectPosition,
                              transform: `scale(${scale})`,
                            }}
                            className="transition-transform duration-700 ease-out"
                          />

                          {/* Watermark Logo */}
                          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden border border-white/60 shadow-sm opacity-80 backdrop-blur-md pointer-events-none z-10">
                            <Image src="/logo.jpg.jpeg" alt="UP's Creation Logo" fill className="object-cover" />
                          </div>

                          {/* Multiple Images Count Badge */}
                          {product.images && product.images.length > 1 && (
                            <div className="absolute top-2 right-2 sm:top-3 sm:right-3 bg-white/90 backdrop-blur-md text-[10px] sm:text-xs font-bold text-[#4a2c2a] px-2 py-0.5 sm:py-1 rounded-full flex gap-1 items-center shadow-sm z-10">
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                              {product.images.length}
                            </div>
                          )}

                          {/* Wishlist Heart Button */}
                          <button
                            type="button"
                            onClick={(e) => toggleWishlist(product._id, e)}
                            aria-label={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                            className={`absolute bottom-2 right-2 sm:bottom-3 sm:right-3 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md shadow-sm transition-all duration-300 z-10 ${isWishlisted
                              ? 'bg-[#a35d58] text-white scale-110'
                              : 'bg-white/90 text-[#4a2c2a] hover:bg-[#fceceb] hover:text-[#a35d58]'
                              }`}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill={isWishlisted ? "currentColor" : "none"}
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                          </button>
                        </div>

                        <div className="text-center flex-grow flex flex-col justify-between">
                          <div>
                            <h3 className="text-lg sm:text-[22px] font-serif text-[#4a2c2a] mb-2 line-clamp-1 group-hover:text-[#a35d58] transition-colors">{product.name}</h3>
                            <p className="text-[#6b4441] text-xs sm:text-sm font-light leading-relaxed mb-4 px-1 sm:px-4 mx-auto line-clamp-2">{product.desc}</p>
                          </div>

                          {/* Price & Button Layout */}
                          <div className="w-full mt-auto">
                            <div className="w-[85%] h-[1px] bg-[#f5e1df] mx-auto mb-3 sm:mb-4"></div>

                            {product.price && product.price.trim() !== '' && (
                              <p className="text-[14px] sm:text-[16px] font-serif text-[#6b4441] mb-3 sm:mb-4 tracking-wide">
                                {formatPrice(product.price)}
                              </p>
                            )}

                            <button
                              onClick={() => openProductDetails(product)}
                              className="w-full py-2.5 sm:py-3 bg-transparent text-[#4a2c2a] text-[11px] sm:text-[12px] tracking-[0.15em] uppercase rounded-full border border-[#4a2c2a] hover:bg-[#4a2c2a] hover:text-white transition-all duration-300 shadow-sm"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    </ScrollReveal>
                  );
                })}
              </div>

              {/* Dynamic Show More Button */}
              {visibleCount < filteredProducts.length && (
                <button onClick={handleShowMore} className="mt-16 px-10 py-3.5 bg-transparent text-[#a35d58] border-2 border-[#a35d58] text-[11px] sm:text-sm tracking-widest uppercase rounded-full font-bold hover:bg-[#a35d58] hover:text-white transition-all duration-300 shadow-sm hover:shadow-lg flex items-center justify-center gap-2">
                  Show More ({filteredProducts.length - visibleCount})
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* FLOATING ACTION BUTTONS (BOTTOM-RIGHT: WISHLIST + CUSTOM ORDER MODAL) */}
      <div className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
        {wishlistProducts.length > 0 && (
          <button
            onClick={() => {
              setWishlistSent(false);
              setIsWishlistOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#a35d58] text-white rounded-full shadow-lg hover:bg-[#4a2c2a] hover:scale-105 transition-all duration-300 text-xs font-bold uppercase tracking-wider"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            <span>Saved ({wishlistProducts.length})</span>
          </button>
        )}

        <button
          onClick={() => {
            setCustomSent(false);
            setIsCustomOrderOpen(true);
          }}
          title="Custom Order Enquiry"
          className="group flex items-center gap-2 px-4 py-3 bg-[#4a2c2a] text-white rounded-full shadow-xl hover:bg-[#a35d58] hover:scale-105 transition-all duration-300 border border-white/20"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <span className="text-[11px] font-bold uppercase tracking-widest hidden sm:inline">Custom Order</span>
        </button>
      </div>

      {/* CUSTOM ORDER MODAL (PRIVATE - NO PHONE NUMBER EXPOSED) */}
      {isCustomOrderOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-2xl border border-[#f5e1df] relative">
            <button
              onClick={() => setIsCustomOrderOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#fdf7f7] text-[#4a2c2a] flex items-center justify-center hover:bg-[#a35d58] hover:text-white transition-colors font-bold text-sm"
            >
              ✕
            </button>

            <h3 className="text-2xl font-serif text-[#4a2c2a] mb-1">Custom Order Enquiry</h3>
            <p className="text-xs text-[#6b4441] mb-5">Tell us what you have in mind — we&apos;ll get back to you shortly.</p>

            {customSent ? (
              <div className="text-center py-6 bg-[#fdf7f7] rounded-xl border border-[#f5e1df] p-4">
                <p className="text-3xl mb-2">✨</p>
                <p className="text-base font-serif text-[#4a2c2a] font-bold">Enquiry Received!</p>
                <p className="text-xs text-[#6b4441] mt-1">Thank you! We will contact you soon.</p>
                <button
                  onClick={() => setIsCustomOrderOpen(false)}
                  className="mt-4 px-6 py-2 bg-[#4a2c2a] text-white text-xs uppercase tracking-widest rounded-full font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleCustomOrderSubmit} className="flex flex-col gap-3">
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="p-3 bg-[#fdf7f7] border border-[#eed6d3] rounded-lg text-sm outline-none focus:border-[#a35d58] text-[#4a2c2a]"
                />
                <input
                  type="text"
                  required
                  placeholder="Phone Number or Instagram ID *"
                  value={customContact}
                  onChange={(e) => setCustomContact(e.target.value)}
                  className="p-3 bg-[#fdf7f7] border border-[#eed6d3] rounded-lg text-sm outline-none focus:border-[#a35d58] text-[#4a2c2a]"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Describe colors, design, quantity, or occasion..."
                  value={customDetails}
                  onChange={(e) => setCustomDetails(e.target.value)}
                  className="p-3 bg-[#fdf7f7] border border-[#eed6d3] rounded-lg text-sm outline-none focus:border-[#a35d58] text-[#4a2c2a] resize-none"
                ></textarea>

                <button
                  type="submit"
                  disabled={customSending}
                  className="w-full py-3 bg-[#4a2c2a] text-white text-xs tracking-widest uppercase font-bold rounded-lg hover:bg-[#a35d58] transition-all shadow-md disabled:opacity-50 mt-1"
                >
                  {customSending ? 'Sending...' : 'Send Custom Enquiry'}
                </button>

                <a
                  href={`https://ig.me/m/${INSTAGRAM_USERNAME}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 text-center border border-[#eed6d3] text-[#4a2c2a] text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-[#fceceb] transition-all flex items-center justify-center gap-2"
                >
                  <InstagramIcon className="w-4 h-4" />
                  <span>Or DM us on Instagram</span>
                </a>
              </form>
            )}
          </div>
        </div>
      )}

      {/* WISHLIST / SAVED ITEMS DRAWER MODAL */}
      {isWishlistOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-end bg-black/50 backdrop-blur-sm transition-opacity">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-[#f5e1df]">
            <div className="flex items-center justify-between p-5 border-b border-[#f5e1df] bg-[#fdf7f7]">
              <div>
                <h3 className="text-xl font-serif text-[#4a2c2a]">Your Saved Creations</h3>
                <p className="text-xs text-[#6b4441]">{wishlistProducts.length} item(s) selected</p>
              </div>
              <button
                onClick={() => setIsWishlistOpen(false)}
                className="w-9 h-9 rounded-full bg-white border border-[#eed6d3] text-[#4a2c2a] flex items-center justify-center hover:bg-[#a35d58] hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              {wishlistProducts.length === 0 ? (
                <div className="text-center text-[#6b4441] my-auto py-12">
                  <p className="text-3xl mb-2">🧶</p>
                  <p className="text-sm">No items saved yet.</p>
                </div>
              ) : (
                wishlistProducts.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center gap-3 p-3 bg-[#fdf7f7] rounded-xl border border-[#f5e1df]"
                  >
                    <div
                      onClick={() => {
                        setIsWishlistOpen(false);
                        openProductDetails(item);
                      }}
                      className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border border-[#eed6d3] cursor-pointer"
                    >
                      <Image src={item.image || "/logo.jpg.jpeg"} alt={item.name} fill className="object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4
                        onClick={() => {
                          setIsWishlistOpen(false);
                          openProductDetails(item);
                        }}
                        className="text-sm font-serif text-[#4a2c2a] truncate cursor-pointer hover:text-[#a35d58]"
                      >
                        {item.name}
                      </h4>
                      {item.price && item.price.trim() !== '' && (
                        <p className="text-xs text-[#8c4f4a] font-medium mt-0.5">{formatPrice(item.price)}</p>
                      )}
                    </div>
                    <button
                      onClick={() => toggleWishlist(item._id)}
                      className="text-xs text-red-500 hover:text-red-700 font-bold px-2 py-1"
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>

            {wishlistProducts.length > 0 && (
              <div className="p-4 border-t border-[#f5e1df] bg-[#fdf7f7]">
                {wishlistSent ? (
                  <div className="text-center py-3">
                    <p className="text-sm font-bold text-[#4a2c2a]">✓ Enquiry Sent Successfully!</p>
                    <p className="text-xs text-[#6b4441] mt-1">We&apos;ll reach out to you soon.</p>
                  </div>
                ) : (
                  <form onSubmit={handleWishlistEnquirySubmit} className="flex flex-col gap-2.5">
                    <input
                      type="text"
                      required
                      placeholder="Your Name *"
                      value={wishlistName}
                      onChange={(e) => setWishlistName(e.target.value)}
                      className="p-2.5 bg-white border border-[#eed6d3] rounded-lg text-xs outline-none focus:border-[#a35d58] text-[#4a2c2a]"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Phone Number or Instagram ID *"
                      value={wishlistContact}
                      onChange={(e) => setWishlistContact(e.target.value)}
                      className="p-2.5 bg-white border border-[#eed6d3] rounded-lg text-xs outline-none focus:border-[#a35d58] text-[#4a2c2a]"
                    />
                    <input
                      type="text"
                      placeholder="Any note (color, delivery date...)"
                      value={wishlistNote}
                      onChange={(e) => setWishlistNote(e.target.value)}
                      className="p-2.5 bg-white border border-[#eed6d3] rounded-lg text-xs outline-none focus:border-[#a35d58] text-[#4a2c2a]"
                    />
                    <button
                      type="submit"
                      disabled={wishlistSending}
                      className="w-full py-3 bg-[#4a2c2a] text-white text-xs tracking-widest uppercase font-bold hover:bg-[#a35d58] transition-all duration-300 shadow-md rounded-xl disabled:opacity-50"
                    >
                      {wishlistSending ? 'Sending...' : `Send Enquiry for All (${wishlistProducts.length})`}
                    </button>

                    <button
                      type="button"
                      onClick={handleWishlistInstagramDM}
                      className={`w-full py-2.5 text-center border text-xs font-bold uppercase tracking-widest rounded-xl transition-all duration-300 flex items-center justify-center gap-2 ${
                        wishlistInstaCopied
                          ? 'bg-[#a35d58] text-white border-[#a35d58] shadow-md'
                          : 'bg-white border-[#eed6d3] text-[#4a2c2a] hover:bg-[#fceceb]'
                      }`}
                    >
                      {wishlistInstaCopied ? (
                        <span>✓ Copied! Opening Instagram...</span>
                      ) : (
                        <>
                          <InstagramIcon className="w-4 h-4" />
                          <span>Instagram DM</span>
                        </>
                      )}
                    </button>

                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* POPUP MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/60 backdrop-blur-md p-2 sm:p-6 md:p-10 md:flex md:items-center md:justify-center transition-opacity duration-300">
          <div className="bg-white rounded-2xl w-full max-w-5xl mx-auto my-2 md:my-0 md:max-h-[92vh] block md:flex md:flex-row relative shadow-2xl md:overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-300">

            {/* Sticky Top Bar (Zero overlap on photo) */}
            <div className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur-md border-b border-[#f5e1df] md:absolute md:top-0 md:right-0 md:left-auto md:bg-transparent md:backdrop-blur-none md:border-none md:p-4">
              <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#a35d58] md:hidden">
                UP&apos;s Creation
              </span>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => handleShareProduct(selectedProduct)}
                  title="Share Product Link"
                  className="h-9 px-3.5 bg-white text-[#4a2c2a] rounded-full flex items-center justify-center gap-1.5 hover:bg-[#4a2c2a] hover:text-white transition-all duration-300 shadow-sm border border-[#eed6d3] text-xs font-bold"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                  </svg>
                  <span>{copiedLink ? 'Copied' : 'Share'}</span>
                </button>

                <button
                  onClick={() => toggleWishlist(selectedProduct._id)}
                  title="Save to Wishlist"
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm border ${wishlistIds.includes(selectedProduct._id)
                    ? 'bg-[#a35d58] text-white border-[#a35d58]'
                    : 'bg-white text-[#4a2c2a] border-[#eed6d3] hover:bg-[#fceceb]'
                    }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill={wishlistIds.includes(selectedProduct._id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                  </svg>
                </button>

                <button
                  onClick={closeProductDetails}
                  className="w-9 h-9 bg-[#fdf7f7] text-[#4a2c2a] rounded-full flex items-center justify-center hover:bg-[#4a2c2a] hover:text-white transition-all duration-300 shadow-sm border border-[#eed6d3]"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
            </div>

            {/* Left Gallery */}
            <div className="w-full md:w-1/2 bg-[#fdf7f7] p-4 sm:p-8 flex flex-col gap-4 flex-shrink-0">
              <div
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
                className="w-full aspect-square relative rounded-xl overflow-hidden bg-white border border-[#f5e1df] shadow-sm cursor-grab active:cursor-grabbing"
              >
                <div
                  className="flex h-full transition-transform duration-500 ease-out"
                  style={{ transform: `translateX(-${currentImageIndex * 100}%)` }}
                >
                  {imagesList.map((img, idx) => {
                    const { objectPosition, scale } = idx === 0
                      ? parseImagePosition(selectedProduct.imgPosition)
                      : { objectPosition: 'center', scale: '1' };

                    return (
                      <div key={idx} className="w-full h-full flex-shrink-0 relative overflow-hidden">
                        <Image
                          src={img}
                          alt={`Slide ${idx}`}
                          fill
                          style={{
                            objectFit: "cover",
                            objectPosition: objectPosition,
                            transformOrigin: objectPosition,
                            transform: `scale(${scale})`,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Watermark Logo */}
                <div className="absolute top-3 left-3 w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border border-white/60 shadow-sm opacity-80 backdrop-blur-md pointer-events-none z-10">
                  <Image src="/logo.jpg.jpeg" alt="UP's Creation Logo" fill className="object-cover" />
                </div>

                {imagesList.length > 1 && (
                  <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md text-white text-[9px] font-medium px-2 py-0.5 rounded-full pointer-events-none md:hidden shadow-sm z-10 tracking-widest">
                    {currentImageIndex + 1} / {imagesList.length}
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-thin">
                {imagesList.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-lg overflow-hidden transition-all duration-300 border-2 ${currentImageIndex === idx ? 'border-[#a35d58] shadow-md scale-105' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  >
                    <Image src={img} alt={`Variant ${idx}`} fill className="object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {/* Right Details */}
            <div className="w-full md:w-1/2 p-5 sm:p-8 md:p-12 flex flex-col bg-white md:overflow-y-auto md:max-h-[92vh]">

              <div className="mb-4 pt-0 md:pt-0">
                <p className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase text-[#a35d58] mb-1 sm:mb-2">UP&apos;s Creation</p>
                <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif text-[#4a2c2a] mb-2 sm:mb-3 leading-tight">{selectedProduct.name}</h2>

                {selectedProduct.price && selectedProduct.price.trim() !== '' && (
                  <p className="text-xl sm:text-2xl font-serif text-[#6b4441] mb-5 tracking-wide">
                    {formatPrice(selectedProduct.price)}
                  </p>
                )}

                <div className="w-full h-[1px] bg-[#f5e1df] mb-4"></div>

                <h4 className="text-xs sm:text-sm font-bold text-[#4a2c2a] uppercase tracking-wider mb-1">Product Description</h4>
                <p className="text-[#6b4441] leading-relaxed mb-4 whitespace-pre-wrap font-light text-xs sm:text-sm">{selectedProduct.desc}</p>
              </div>

              <DirectEnquirySection
                product={selectedProduct}
                currentImage={currentImage}
                onShowToast={showToast}
              />
            </div>

          </div>
        </div>
      )}

      {/* COMPACT BOTTOM TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[150] pointer-events-none">
          <div className="bg-[#4a2c2a] text-white text-[11px] font-medium px-3.5 py-2 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap border border-white/15 animate-in fade-in slide-in-from-bottom-3 duration-200">
            <span className="text-[#f5c2be] font-bold">✓</span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

    </div>
  );
}

// Private Direct Website Enquiry Form + Instagram DM Option (Clean Toggle View)
function DirectEnquirySection({
  product,
  currentImage,
  onShowToast,
}: {
  product: ProductType;
  currentImage: string;
  onShowToast: (msg: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [customMsg, setCustomMsg] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [instaCopied, setInstaCopied] = useState(false);

  // Reset view when switching to a different product
  useEffect(() => {
    setShowForm(false);
    setIsSent(false);
    setInstaCopied(false);
  }, [product._id]);

  const handleQuickOptionClick = (optionText: string) => {
    setCustomMsg(prev => (prev ? `${prev}, ${optionText}` : optionText));
  };

  // Silent Copy single product details + Button Animation + Compact Toast + Open Instagram DM
  const handleProductInstagramDM = async () => {
    const priceText = product.price && product.price.trim() !== '' ? `\nPrice: ${formatPrice(product.price)}` : '';
    const link = `${window.location.origin}${window.location.pathname}?product=${product._id}`;
    const msg = `Hi UP's Creation! I want to enquire about:\n\nProduct: ${product.name}${priceText}\nLink: ${link}`;

    try {
      await navigator.clipboard.writeText(msg);
    } catch {
      // Fallback ignored for silent UX
    }

    setInstaCopied(true);
    onShowToast("Details copied — paste in Instagram DM");

    setTimeout(() => {
      window.open(`https://ig.me/m/${INSTAGRAM_USERNAME}`, '_blank', 'noopener,noreferrer');
    }, 800);

    setTimeout(() => {
      setInstaCopied(false);
    }, 2500);
  };

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'product',
          customerName: customerName.trim(),
          customerContact: customerContact.trim(),
          message: customMsg.trim() || `Enquiry for ${product.name}`,
          items: [
            {
              productId: product._id,
              name: product.name,
              price: product.price,
              image: currentImage,
            },
          ],
        }),
      });

      if (res.ok) {
        setIsSent(true);
        setCustomerName("");
        setCustomerContact("");
        setCustomMsg("");
      } else {
        onShowToast("Could not send enquiry. Try again.");
      }
    } catch (error) {
      console.error("Enquiry submit error:", error);
      onShowToast("Something went wrong. Try again.");
    } finally {
      setIsSending(false);
    }
  };

  if (isSent) {
    return (
      <div className="bg-[#fdf7f7] p-5 rounded-xl border border-[#f5e1df] text-center mt-auto">
        <p className="text-2xl mb-1">✨</p>
        <h4 className="text-base font-serif text-[#4a2c2a] font-bold">Enquiry Sent!</h4>
        <p className="text-xs text-[#6b4441] mt-1">Thank you! We&apos;ll get back to you on your provided contact soon.</p>
        <button
          type="button"
          onClick={() => {
            setIsSent(false);
            setShowForm(false);
          }}
          className="mt-3 text-xs text-[#a35d58] underline font-bold uppercase tracking-wider"
        >
          Done
        </button>
      </div>
    );
  }

  // Default Clean View: Just 2 Buttons
  if (!showForm) {
    return (
      <div className="mt-auto pt-4 flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="flex-1 py-3.5 bg-[#4a2c2a] text-white text-xs sm:text-sm tracking-widest uppercase font-bold hover:bg-[#a35d58] transition-all duration-300 shadow-md hover:shadow-lg rounded-xl"
        >
          Enquire Now
        </button>

        <button
          type="button"
          onClick={handleProductInstagramDM}
          className={`flex-1 py-3.5 border text-xs sm:text-sm tracking-widest uppercase font-bold transition-all duration-300 flex items-center justify-center gap-2 rounded-xl ${
            instaCopied
              ? 'bg-[#a35d58] text-white border-[#a35d58] shadow-md'
              : 'bg-white text-[#4a2c2a] border-[#4a2c2a] hover:bg-[#fceceb]'
          }`}
        >
          {instaCopied ? (
            <span>✓ Copied! Opening...</span>
          ) : (
            <>
              <InstagramIcon className="w-4 h-4" />
              <span>Instagram DM</span>
            </>
          )}
        </button>
      </div>
    );
  }

  // Expanded Enquiry Form View
  return (
    <form onSubmit={handleSubmitEnquiry} className="bg-[#fdf7f7] p-4 rounded-xl border border-[#f5e1df] flex flex-col gap-3 mt-auto">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-[#4a2c2a] uppercase tracking-wider">Send Product Enquiry</h4>
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="text-xs font-bold text-[#a35d58] hover:text-[#4a2c2a] transition-colors"
        >
          ← Back
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          required
          placeholder="Your Name *"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="p-2.5 bg-white border border-[#eed6d3] rounded-lg text-sm outline-none focus:border-[#a35d58] text-[#4a2c2a]"
        />
        <input
          type="text"
          required
          placeholder="Phone or Insta ID *"
          value={customerContact}
          onChange={(e) => setCustomerContact(e.target.value)}
          className="p-2.5 bg-white border border-[#eed6d3] rounded-lg text-sm outline-none focus:border-[#a35d58] text-[#4a2c2a]"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className="text-[11px] text-[#a35d58] font-bold w-full mb-1">Quick Options (Click to add):</span>
        <button
          type="button"
          onClick={() => handleQuickOptionClick("Available colors?")}
          className="text-xs bg-white border border-[#eed6d3] text-[#4a2c2a] px-3 py-1 rounded-full hover:bg-[#fceceb] hover:border-[#a35d58] transition-all"
        >
          🎨 Available Colors?
        </button>
        <button
          type="button"
          onClick={() => handleQuickOptionClick("I need a Customized Order")}
          className="text-xs bg-white border border-[#eed6d3] text-[#4a2c2a] px-3 py-1 rounded-full hover:bg-[#fceceb] hover:border-[#a35d58] transition-all"
        >
          📏 Customized Order
        </button>
        <button
          type="button"
          onClick={() => handleQuickOptionClick("What is the delivery time?")}
          className="text-xs bg-white border border-[#eed6d3] text-[#4a2c2a] px-3 py-1 rounded-full hover:bg-[#fceceb] hover:border-[#a35d58] transition-all"
        >
          ⏱️ Delivery Time?
        </button>
        <button
          type="button"
          onClick={() => handleQuickOptionClick("Do you take bulk orders for return gifts?")}
          className="text-xs bg-white border border-[#eed6d3] text-[#4a2c2a] px-3 py-1 rounded-full hover:bg-[#fceceb] hover:border-[#a35d58] transition-all"
        >
          🛍 Bulk Orders?
        </button>
        <button
          type="button"
          onClick={() => handleQuickOptionClick("Do you provide gift wrapping?")}
          className="text-xs bg-white border border-[#eed6d3] text-[#4a2c2a] px-3 py-1 rounded-full hover:bg-[#fceceb] hover:border-[#a35d58] transition-all"
        >
          🎁 Gift Wrapping?
        </button>
      </div>

      <textarea
        placeholder="Type custom color, size or message here (Optional)..."
        rows={2}
        value={customMsg}
        onChange={(e) => setCustomMsg(e.target.value)}
        className="p-3 bg-white border border-[#eed6d3] rounded-lg text-sm outline-none focus:border-[#a35d58] text-[#4a2c2a] transition-colors resize-none"
      ></textarea>

      <button
        type="submit"
        disabled={isSending}
        className="w-full py-3 bg-[#4a2c2a] text-white text-xs sm:text-sm tracking-widest uppercase font-bold hover:bg-[#a35d58] transition-all duration-300 shadow-md hover:shadow-lg rounded-lg disabled:opacity-50"
      >
        {isSending ? 'Sending...' : 'Send Enquiry'}
      </button>
    </form>
  );
}
