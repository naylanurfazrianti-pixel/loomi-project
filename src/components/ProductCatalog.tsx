"use client";

import { ChangeEvent, useRef, useState } from "react";
import { OrderItem, Product } from "@/lib/db";

interface ProductCatalogProps {
  products: Product[];
  isLoading?: boolean;
  cartItems: OrderItem[];
  onAddItemToCart: (item: OrderItem) => void;
  onDirectOrder: (item: OrderItem) => void;
  onOpenCart: () => void;
  onProductUpdated?: (updated: Product) => void;
}

const DEFAULT_PIN_PRODUCTS: Product[] = [
  {
    id: -2,
    name: "Pin SEVENTEEN Carat Vibe",
    price: 13000,
    description:
      "Pin desain SEVENTEEN ukuran 44mm/58mm, cetak tajam dengan warna cerah dan peniti kuat.",
    image_url: null,
    created_at: "",
  },
  {
    id: -3,
    name: "Pin BTS Member Series",
    price: 13000,
    description:
      "Pin custom bertema BTS untuk koleksi harian maupun perlengkapan nonton konser.",
    image_url: null,
    created_at: "",
  },
  {
    id: -4,
    name: "Pin TXT Star Concept",
    price: 13000,
    description:
      "Pin ilustrasi bertema TXT ukuran 44mm dengan permukaan halus dan tahan pudar.",
    image_url: null,
    created_at: "",
  },
  {
    id: -5,
    name: "Custom Pin Badge (Desain Bebas)",
    price: 13500,
    description:
      "Bisa custom pin badge pakai foto bias, ilustrasi sendiri, atau logo event ukuran 44mm & 58mm.",
    image_url: null,
    created_at: "",
  },
  {
    id: -1,
    name: "Pin CORTIS Edition",
    price: 13000,
    description:
      "Pin custom bertema CORTIS ukuran 44mm dengan finishing glossy, cocok untuk totebag atau pouch.",
    image_url: null,
    created_at: "",
  },
];

function applyPosterPricesAndOrder(list: Product[]): Product[] {
  const withPrices = list.map((p) => {
    const lower = p.name.toLowerCase();
    if (lower.includes("custom")) {
      return { ...p, price: 13500 };
    }
    if (
      lower.includes("cortis") ||
      lower.includes("seventeen") ||
      lower.includes("bts") ||
      lower.includes("txt")
    ) {
      return { ...p, price: 13000 };
    }
    return p;
  });

  const copy = [...withPrices];
  const txtIdx = copy.findIndex((p) => p.name.toLowerCase().includes("txt"));
  const cortisIdx = copy.findIndex((p) =>
    p.name.toLowerCase().includes("cortis")
  );

  if (txtIdx !== -1 && cortisIdx !== -1 && cortisIdx < txtIdx) {
    const [cortisItem] = copy.splice(cortisIdx, 1);
    const updatedTxtIdx = copy.findIndex((p) =>
      p.name.toLowerCase().includes("txt")
    );
    copy.splice(updatedTxtIdx + 1, 0, cortisItem);
  }

  return copy;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getMemberOrVariantOptions(productName: string): string[] {
  const lower = productName.toLowerCase();
  if (lower.includes("cortis")) {
    return [
      "Martin",
      "James",
      "Juhoon",
      "Seonghyeon",
      "Keonho",
      "Full Set CORTIS",
    ];
  }
  if (lower.includes("seventeen")) {
    return [
      "S.Coups",
      "Jeonghan",
      "Joshua",
      "Jun",
      "Hoshi",
      "Wonwoo",
      "Woozi",
      "DK",
      "Mingyu",
      "The8",
      "Seungkwan",
      "Vernon",
      "Dino",
    ];
  }
  if (lower.includes("bts")) {
    return ["RM", "Jin", "SUGA", "j-hope", "Jimin", "V", "Jung Kook"];
  }
  if (lower.includes("txt")) {
    return ["Soobin", "Yeonjun", "Beomgyu", "Taehyun", "Hueningkai"];
  }
  if (lower.includes("custom")) {
    return ["Custom 44mm", "Custom 58mm", "Custom Desain Sendiri"];
  }
  return ["Varian Regular", "Varian Special", "Custom Desain"];
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 800;
        let width = img.width;
        let height = img.height;

        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Gagal memproses gambar."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.onerror = () => reject(new Error("File gambar tidak valid."));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.readAsDataURL(file);
  });
}

export default function ProductCatalog({
  products,
  cartItems,
  onAddItemToCart,
  onDirectOrder,
  onOpenCart,
  onProductUpdated,
}: ProductCatalogProps) {
  const [localProducts, setLocalProducts] = useState<Record<number, Product>>({});
  const [openPickerId, setOpenPickerId] = useState<number | null>(null);
  const [selectedVariantMap, setSelectedVariantMap] = useState<
    Record<number, string>
  >({});
  const [qtyMap, setQtyMap] = useState<Record<number, number>>({});
  const [addedFeedbackId, setAddedFeedbackId] = useState<number | null>(null);

  const [uploadingProductId, setUploadingProductId] = useState<number | null>(
    null
  );
  const targetProductIdRef = useRef<number | null>(null);
  const hiddenFileInputRef = useRef<HTMLInputElement | null>(null);

  const baseList =
    products.length > 0
      ? applyPosterPricesAndOrder(products)
      : DEFAULT_PIN_PRODUCTS;
  const displayProducts = baseList.map((p) => localProducts[p.id] ?? p);
  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  function triggerChangePhoto(productId: number) {
    targetProductIdRef.current = productId;
    hiddenFileInputRef.current?.click();
  }

  async function handlePhotoSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const productId = targetProductIdRef.current;
    e.target.value = "";

    if (!file || !productId) return;

    setUploadingProductId(productId);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file);
      const targetProd = displayProducts.find((p) => p.id === productId);

      if (productId < 0 && targetProd) {
        const createRes = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: targetProd.name,
            price: targetProd.price,
            description: targetProd.description,
            image_url: compressedDataUrl,
          }),
        });
        const createData = await createRes.json();
        if (createRes.ok && createData.product) {
          setLocalProducts((prev) => ({
            ...prev,
            [productId]: createData.product,
          }));
          onProductUpdated?.(createData.product);
        } else {
          const fallbackProd: Product = {
            ...targetProd,
            image_url: compressedDataUrl,
          };
          setLocalProducts((prev) => ({ ...prev, [productId]: fallbackProd }));
        }
        return;
      }

      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: productId,
          image_url: compressedDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengganti foto.");
      }
      setLocalProducts((prev) => ({ ...prev, [productId]: data.product }));
      onProductUpdated?.(data.product);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploadingProductId(null);
      targetProductIdRef.current = null;
    }
  }

  function togglePicker(product: Product) {
    if (openPickerId === product.id) {
      setOpenPickerId(null);
      return;
    }
    const options = getMemberOrVariantOptions(product.name);
    if (!selectedVariantMap[product.id]) {
      setSelectedVariantMap((prev) => ({ ...prev, [product.id]: options[0] }));
    }
    if (!qtyMap[product.id]) {
      setQtyMap((prev) => ({ ...prev, [product.id]: 1 }));
    }
    setOpenPickerId(product.id);
  }

  function buildOrderItem(product: Product): OrderItem {
    const options = getMemberOrVariantOptions(product.name);
    const chosenVariant = selectedVariantMap[product.id] || options[0];
    const chosenQty = Math.max(1, qtyMap[product.id] ?? 1);
    return {
      product_id: product.id,
      name: product.name,
      variant: chosenVariant,
      price: product.price,
      quantity: chosenQty,
    };
  }

  function handleMasukinKeranjang(product: Product) {
    const item = buildOrderItem(product);
    onAddItemToCart(item);
    setAddedFeedbackId(product.id);
    setTimeout(() => {
      setAddedFeedbackId((prev) => (prev === product.id ? null : prev));
    }, 1500);
  }

  function handleLangsungOrder(product: Product) {
    const item = buildOrderItem(product);
    setOpenPickerId(null);
    onDirectOrder(item);
  }

  return (
    <section id="koleksi" className="scroll-mt-20 text-slate-950">
      <input
        ref={hiddenFileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelected}
        className="hidden"
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-950">
            Koleksi Pin Loomi Project
          </h2>
          <p className="text-sm text-slate-900">
            Klik <strong>📷 Ganti Foto</strong> di gambar produk untuk pasang
            foto desainmu, atau klik <strong>+ Pilih</strong> untuk memesan.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-sky-100 text-slate-950 border border-sky-400">
            {displayProducts.length} Koleksi
          </span>
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold bg-emerald-300 text-slate-950 border border-emerald-600 hover:bg-emerald-400 transition cursor-pointer"
          >
            <span>Keranjang ({totalCartItems})</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
        {displayProducts.map((product, index) => {
          const isOpen = openPickerId === product.id;
          const isUploading = uploadingProductId === product.id;
          const options = getMemberOrVariantOptions(product.name);
          const activeVariant = selectedVariantMap[product.id] || options[0];
          const currentQty = qtyMap[product.id] ?? 1;

          const qtyInCart = cartItems
            .filter((c) => c.product_id === product.id)
            .reduce((sum, c) => sum + c.quantity, 0);

          const cardAccent =
            index % 3 === 0
              ? "bg-white border-pink-300 hover:border-pink-500"
              : index % 3 === 1
              ? "bg-white border-sky-300 hover:border-sky-500"
              : "bg-white border-emerald-300 hover:border-emerald-500";

          const priceBadgeAccent =
            index % 2 === 0
              ? "bg-pink-100 text-slate-950 border-pink-400"
              : "bg-sky-100 text-slate-950 border-sky-400";

          const placeholderBg =
            index % 3 === 0
              ? "bg-pink-100/80"
              : index % 3 === 1
              ? "bg-sky-100/80"
              : "bg-emerald-100/80";

          return (
            <article
              key={`${product.id}-${index}`}
              className={`rounded-2xl border-2 ${cardAccent} overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between text-slate-950`}
            >
              <div>
                <div
                  className={`relative w-full aspect-[3/4] ${placeholderBg} border-b border-slate-200 flex items-center justify-center p-2`}
                >
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="px-4 py-3 rounded-2xl bg-white/90 border-2 border-slate-950 text-center shadow-xs">
                      <p className="text-sm font-extrabold text-slate-950">
                        {product.name}
                      </p>
                      <p className="text-[11px] font-bold text-slate-800 mt-0.5">
                        Belum ada foto desain
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => triggerChangePhoto(product.id)}
                    className="absolute bottom-2.5 right-2.5 px-3 py-1 rounded-lg bg-white/95 text-slate-950 font-extrabold text-xs border border-slate-950 shadow-xs hover:bg-pink-100 transition cursor-pointer"
                  >
                    {isUploading ? "Menyimpan..." : "📷 Ganti Foto"}
                  </button>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-950">
                      {product.name}
                    </h3>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-extrabold border ${priceBadgeAccent}`}
                    >
                      {formatRupiah(product.price)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm text-slate-900 leading-relaxed">
                    {product.description ||
                      "Pin K-Pop & custom pin badge dari Loomi Project."}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  {qtyInCart > 0
                    ? `Di keranjang: ${qtyInCart} pcs`
                    : "Pilih member / varian"}
                </span>

                <button
                  type="button"
                  onClick={() => togglePicker(product)}
                  aria-expanded={isOpen}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-300 text-slate-950 font-extrabold text-xs sm:text-sm border border-emerald-600 hover:bg-emerald-400 transition cursor-pointer"
                >
                  <span className="text-base leading-none">
                    {isOpen ? "−" : "+"}
                  </span>
                  <span>{isOpen ? "Tutup" : "Pilih"}</span>
                </button>
              </div>

              {isOpen && (
                <div className="p-4 bg-pink-50/60 border-t-2 border-pink-200 space-y-3 text-slate-950">
                  <div>
                    <p className="text-xs font-extrabold mb-1.5">
                      Pilih Member / Varian:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {options.map((opt) => {
                        const active = activeVariant === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setSelectedVariantMap((prev) => ({
                                ...prev,
                                [product.id]: opt,
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                              active
                                ? "bg-sky-200 text-slate-950 border-sky-600 ring-1 ring-sky-600"
                                : "bg-white text-slate-950 border-slate-300 hover:bg-sky-50"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-bold">Jumlah:</span>
                    <div className="inline-flex items-center gap-2 bg-white border border-slate-400 rounded-xl px-2 py-1">
                      <button
                        type="button"
                        onClick={() =>
                          setQtyMap((prev) => ({
                            ...prev,
                            [product.id]: Math.max(
                              1,
                              (prev[product.id] ?? 1) - 1
                            ),
                          }))
                        }
                        className="w-6 h-6 rounded-lg bg-pink-200 font-extrabold text-sm hover:bg-pink-300 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-xs font-extrabold min-w-5 text-center">
                        {currentQty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQtyMap((prev) => ({
                            ...prev,
                            [product.id]: (prev[product.id] ?? 1) + 1,
                          }))
                        }
                        className="w-6 h-6 rounded-lg bg-emerald-300 font-extrabold text-sm hover:bg-emerald-400 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {addedFeedbackId === product.id && (
                    <div className="rounded-lg bg-emerald-200 border border-emerald-600 px-3 py-1.5 text-xs font-extrabold text-center">
                      ✓ Masuk ke keranjang ({activeVariant} x{currentQty})
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleMasukinKeranjang(product)}
                      className="rounded-xl bg-white text-slate-950 font-extrabold py-2 px-2.5 text-xs border-2 border-sky-500 hover:bg-sky-100 transition cursor-pointer"
                    >
                      + Keranjang
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLangsungOrder(product)}
                      className="rounded-xl bg-emerald-300 text-slate-950 font-extrabold py-2 px-2.5 text-xs border-2 border-emerald-600 hover:bg-emerald-400 transition cursor-pointer"
                    >
                      Langsung Order
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}