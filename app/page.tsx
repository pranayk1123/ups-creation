"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';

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

// Helper Function for Price formatting
const formatPrice = (price: string) => {
  if (!price || price.trim() === '') return '';
  const lowerPrice = price.toLowerCase();
  if (lowerPrice.includes('rs') || lowerPrice.includes('₹') || lowerPrice.includes('rupee')) {
    return price;
  }
  return `₹ ${price}`;
};

// Helper Function to parse saved image position and zoom scale (supports both cropped 1:1 and legacy positions)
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

export default function HomePage() {
  const [products, setProducts] = useState<ProductType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(6);

  // Search & Category Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        if (Array.isArray(data)) setProducts(data);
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
      }
    };

    if (selectedProduct) {
      window.history.pushState({ modalOpen: true }, '');
      window.addEventListener('popstate', handlePopState);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.body.style.overflow = 'unset';
    };
  }, [selectedProduct]);

  const handleShowMore = () => {
    setVisibleCount(prevCount => prevCount + 6);
  };

  const openProductDetails = (product: ProductType) => {
    setSelectedProduct(product);
    setCurrentImageIndex(0);
  };

  const closeProductDetails = () => {
    setSelectedProduct(null);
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
                      className={`px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] tracking-widest uppercase transition-all duration-300 ${
                        activeCategory === cat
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
                onClick={() => {setSearchQuery(""); setActiveCategory("All");}} 
                className="mt-4 text-[#a35d58] underline text-sm font-bold uppercase tracking-widest hover:text-[#4a2c2a]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center w-full mt-10">
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-8 lg:gap-12 w-full">
                {filteredProducts.slice(0, visibleCount).map((product) => {
                  const { objectPosition, scale } = parseImagePosition(product.imgPosition);
                  return (
                    <div key={product._id} className="group bg-white rounded-xl p-3 sm:p-5 shadow-sm hover:shadow-xl transition-all duration-500 border border-[#f5e1df] flex flex-col hover:-translate-y-1.5">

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

      {/* POPUP MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-2 sm:p-6 md:p-10 transition-opacity duration-300">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col md:flex-row relative shadow-2xl overflow-y-auto md:overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-300">

            <button
              onClick={closeProductDetails}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-50 w-9 h-9 sm:w-10 sm:h-10 bg-white/90 text-[#4a2c2a] rounded-full flex items-center justify-center hover:bg-[#a35d58] hover:text-white transition-all duration-300 shadow-md border border-[#f5e1df]"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>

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
            <div className="w-full md:w-1/2 p-5 sm:p-8 md:p-12 flex flex-col bg-white overflow-y-auto max-h-[92vh]">
              <div className="mb-4">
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

              <WhatsAppEnquirySection product={selectedProduct} currentImage={currentImage} />
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

// WhatsApp Enquiry Section
function WhatsAppEnquirySection({ product, currentImage }: { product: ProductType, currentImage: string }) {
  const [customMsg, setCustomMsg] = useState("");
  const hasValidPrice = Boolean(product.price && product.price.trim() !== "" && product.price.trim() !== " ");
  const [includePrice, setIncludePrice] = useState(hasValidPrice);

  const handleQuickOptionClick = (optionText: string) => {
    setCustomMsg(prev => (prev ? `${prev}, ${optionText}` : optionText));
  };

  const handleWhatsAppSend = () => {
    const phoneNumber = "919594790996";

    let message = `Hello UP's Creation, I want to enquire about this product:\n\n`;
    message += `*Product:* ${product.name}\n`;
    if (hasValidPrice && includePrice) {
      message += `*Price:* ${formatPrice(product.price)}\n`;
    }
    message += `*Photo Link:* ${currentImage}\n`;

    if (customMsg.trim() !== "") {
      message += `*Custom Message:* ${customMsg}\n`;
    }

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="bg-[#fdf7f7] p-4 rounded-xl border border-[#f5e1df] flex flex-col gap-3 mt-auto">
      <h4 className="text-xs font-bold text-[#4a2c2a] uppercase tracking-wider">Enquire via WhatsApp</h4>

      {hasValidPrice && (
        <label className="flex items-center gap-2 text-sm text-[#6b4441] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includePrice}
            onChange={(e) => setIncludePrice(e.target.checked)}
            className="accent-[#a35d58] w-4 h-4 rounded"
          />
          Include Price in message
        </label>
      )}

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
        className="p-3 bg-white border border-[#eed6d3] rounded-lg text-sm outline-none focus:border-[#a35d58] text-[#4a2c2a] transition-colors"
      ></textarea>

      <button
        onClick={handleWhatsAppSend}
        className="w-full py-3.5 bg-[#4a2c2a] text-white text-sm tracking-widest uppercase font-bold hover:bg-[#a35d58] transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2 rounded-lg"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
        Send Enquiry via WhatsApp
      </button>
    </div>
  );
}
