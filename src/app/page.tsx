"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import HeroSection from "@/components/HeroSection";
import ProductCatalog, { formatRupiah } from "@/components/ProductCatalog";
import AddProductForm from "@/components/AddProductForm";
import { Order, OrderItem, Product } from "@/lib/db";

type ActiveMenu = "home" | "koleksi" | "tambah" | "pesanan";

const PAYMENT_METHODS = [
  "QRIS (Scan QR / E-Wallet / M-Banking)",
  "COD (Bayar di Tempat)",
  "Transfer Bank BCA",
  "DANA / GoPay / ShopeePay",
];

const REVIEWS = [
  {
    name: "Alya Putri",
    role: "Kolektor Pin CORTIS & BTS",
    comment:
      "Pin dari Loomi Project warnanya cerah banget, bagian belakangnya rapi, dan gampang dipasang di totebag kuliah.",
    accent: "bg-pink-50 border-pink-300",
  },
  {
    name: "Raka Pratama",
    role: "Pesan Custom Pin Badge",
    comment:
      "Bisa custom pin badge pakai desain sendiri dengan hasil cetak tajam. Prosesnya cepat dan responsif!",
    accent: "bg-sky-50 border-sky-300",
  },
  {
    name: "Dina Maharani",
    role: "Penggemar SEVENTEEN & TXT",
    comment:
      "Ukuran 44mm dan 58mm-nya pas buat hias pouch dan slingbag. Pasti bakal repeat order di Loomi Project!",
    accent: "bg-emerald-50 border-emerald-300",
  },
];

export default function HomePage() {
  const [activeMenu, setActiveMenu] = useState<ActiveMenu>("home");
  const [menuDropdownOpen, setMenuDropdownOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [cartItems, setCartItems] = useState<OrderItem[]>([]);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [directOrderItems, setDirectOrderItems] = useState<OrderItem[] | null>(
    null
  );

  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [orderNotes, setOrderNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [latestInvoice, setLatestInvoice] = useState<Order | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat koleksi produk.");
      }
      setProducts(Array.isArray(data.products) ? data.products : []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal terhubung ke server.";
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.orders)) {
        setOrders(data.orders);
      }
    } catch {
      // Abaikan sementara jika tabel belum siap
    }
  }, []);

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, [loadProducts, loadOrders]);

  function handleProductAdded(newProduct: Product) {
    setProducts((prev) => [...prev, newProduct]);
    setActiveMenu("koleksi");
  }

  function handleAddItemToCart(newItem: OrderItem) {
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.product_id === newItem.product_id && item.variant === newItem.variant
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + newItem.quantity,
        };
        return updated;
      }
      return [...prev, newItem];
    });
  }

  function handleDirectOrder(item: OrderItem) {
    setLatestInvoice(null);
    setDirectOrderItems([item]);
    setCheckoutOpen(true);
  }

  function openCartModal() {
    setLatestInvoice(null);
    setDirectOrderItems(null);
    setCheckoutOpen(true);
  }

  const activeItemsForModal: OrderItem[] =
    directOrderItems !== null ? directOrderItems : cartItems;

  function updateModalItemQty(index: number, delta: number) {
    if (directOrderItems !== null) {
      setDirectOrderItems((prev) => {
        if (!prev) return null;
        const copy = [...prev];
        const nextQty = copy[index].quantity + delta;
        if (nextQty <= 0) {
          copy.splice(index, 1);
          return copy;
        }
        copy[index] = { ...copy[index], quantity: nextQty };
        return copy;
      });
    } else {
      setCartItems((prev) => {
        const copy = [...prev];
        const nextQty = copy[index].quantity + delta;
        if (nextQty <= 0) {
          copy.splice(index, 1);
          return copy;
        }
        copy[index] = { ...copy[index], quantity: nextQty };
        return copy;
      });
    }
  }

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const modalTotalCount = activeItemsForModal.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const modalTotalPrice = activeItemsForModal.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  async function handleCheckoutSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (activeItemsForModal.length === 0) return;

    setSubmittingOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_contact: customerContact.trim(),
          customer_address: customerAddress.trim(),
          payment_method: paymentMethod,
          items: activeItemsForModal,
          notes: orderNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal membuat pesanan.");
      }

      setOrders((prev) => [data.order, ...prev]);
      setLatestInvoice(data.order);

      if (directOrderItems === null) {
        setCartItems([]);
      }
      setDirectOrderItems(null);
      setCustomerName("");
      setCustomerContact("");
      setCustomerAddress("");
      setOrderNotes("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal memproses pesanan.");
    } finally {
      setSubmittingOrder(false);
    }
  }

  function selectMenu(menu: ActiveMenu) {
    setActiveMenu(menu);
    setMenuDropdownOpen(false);
  }

  let invoiceParsedItems: OrderItem[] = [];
  if (latestInvoice) {
    try {
      invoiceParsedItems = JSON.parse(latestInvoice.items_json);
    } catch {
      invoiceParsedItems = [];
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-black">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b-2 border-pink-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => selectMenu("home")}
            className="text-lg sm:text-xl font-extrabold tracking-tight text-black flex items-center gap-2 cursor-pointer"
          >
            <span className="inline-block w-3.5 h-3.5 rounded-full bg-emerald-400 border border-black" />
            <span>Loomi Project</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openCartModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-100 text-black font-extrabold text-xs sm:text-sm border border-pink-400 hover:bg-pink-200 transition cursor-pointer"
            >
              <span>Keranjang</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-300 text-black border border-emerald-700 text-xs">
                {totalCartCount}
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuDropdownOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-100 text-black font-extrabold text-xs sm:text-sm border border-sky-400 hover:bg-sky-200 transition cursor-pointer"
              >
                <span>☰ Daftar Menu</span>
              </button>

              {menuDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border-2 border-sky-300 shadow-lg py-2 z-40 text-black">
                  <button
                    type="button"
                    onClick={() => selectMenu("home")}
                    className={`w-full text-left px-4 py-2.5 text-sm font-bold hover:bg-pink-50 cursor-pointer flex items-center justify-between ${
                      activeMenu === "home" ? "bg-pink-100" : ""
                    }`}
                  >
                    <span>Home</span>
                    <span className="text-xs">Beranda</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectMenu("koleksi")}
                    className={`w-full text-left px-4 py-2.5 text-sm font-bold hover:bg-sky-50 cursor-pointer flex items-center justify-between ${
                      activeMenu === "koleksi" ? "bg-sky-100" : ""
                    }`}
                  >
                    <span>Koleksi</span>
                    <span className="text-xs">{products.length} Pin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectMenu("tambah")}
                    className={`w-full text-left px-4 py-2.5 text-sm font-bold hover:bg-emerald-50 cursor-pointer flex items-center justify-between ${
                      activeMenu === "tambah" ? "bg-emerald-100" : ""
                    }`}
                  >
                    <span>+ Tambah Barang</span>
                    <span className="text-xs">Upload Foto</span>
                  </button>
                  <div className="my-1 border-t border-slate-200" />
                  <button
                    type="button"
                    onClick={() => {
                      loadOrders();
                      selectMenu("pesanan");
                    }}
                    className={`w-full text-left px-4 py-2.5 text-sm font-bold hover:bg-pink-50 cursor-pointer flex items-center justify-between ${
                      activeMenu === "pesanan" ? "bg-pink-100" : ""
                    }`}
                  >
                    <span>Data Pesanan</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-200 border border-emerald-600">
                      {orders.length}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bar Daftar Menu Cepat */}
        <div className="bg-sky-50 border-t border-sky-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap gap-2">
            {(
              [
                { id: "home", label: "Home" },
                { id: "koleksi", label: "Koleksi" },
                { id: "tambah", label: "+ Tambah Barang" },
                { id: "pesanan", label: `Data Pesanan (${orders.length})` },
              ] as Array<{ id: ActiveMenu; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectMenu(tab.id)}
                className={`px-3.5 py-1 rounded-full text-xs sm:text-sm font-bold border transition cursor-pointer ${
                  activeMenu === tab.id
                    ? "bg-emerald-300 text-black border-emerald-700"
                    : "bg-white text-black border-sky-300 hover:bg-pink-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeMenu === "home" && <HeroSection />}

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
          {errorMsg && (
            <div className="rounded-2xl bg-pink-100 border border-pink-500 p-4 text-sm text-black flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-bold">Catatan Koneksi Database:</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={loadProducts}
                className="px-4 py-2 rounded-xl bg-emerald-300 text-black font-bold text-xs border border-emerald-700 hover:bg-emerald-400 transition shrink-0 cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {activeMenu === "tambah" && (
            <AddProductForm onProductAdded={handleProductAdded} />
          )}

          {(activeMenu === "home" || activeMenu === "koleksi") && (
            <ProductCatalog
              products={products}
              isLoading={loading}
              cartItems={cartItems}
              onAddItemToCart={handleAddItemToCart}
              onDirectOrder={handleDirectOrder}
              onOpenCart={openCartModal}
            />
          )}

          {activeMenu === "pesanan" && (
            <section className="space-y-5 text-black">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-extrabold text-black">
                    Data Pesanan Masuk (Loomi Project)
                  </h2>
                  <p className="text-sm font-medium text-black">
                    Semua pesanan pembeli beserta nomor order, alamat, dan
                    metode pembayaran tersimpan di sini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadOrders}
                  className="px-4 py-2 rounded-xl bg-sky-200 text-black font-bold text-xs border border-sky-500 hover:bg-sky-300 self-start cursor-pointer"
                >
                  Refresh Pesanan
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-pink-400 bg-pink-50 p-8 text-center">
                  <p className="font-bold text-black">
                    Belum ada pesanan masuk. Coba klik tombol <strong>+</strong>{" "}
                    di produk, pilih varian, lalu klik{" "}
                    <strong>Langsung Order</strong> atau{" "}
                    <strong>+ Keranjang</strong>!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {orders.map((ord) => {
                    let parsedItems: OrderItem[] = [];
                    try {
                      parsedItems = JSON.parse(ord.items_json);
                    } catch {
                      parsedItems = [];
                    }

                    return (
                      <div
                        key={ord.id}
                        className="rounded-2xl border-2 border-emerald-400 bg-white p-5 shadow-2xs space-y-3 text-black"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-200 border border-emerald-600">
                              {ord.order_number || `ORDER-${ord.id}`}
                            </span>
                            <h3 className="mt-1.5 text-base font-extrabold">
                              {ord.customer_name}
                            </h3>
                            <p className="text-xs font-semibold">
                              Kontak: {ord.customer_contact}
                            </p>
                            {ord.customer_address && (
                              <p className="text-xs font-medium mt-0.5">
                                Alamat: {ord.customer_address}
                              </p>
                            )}
                          </div>
                          <span className="px-3 py-1 rounded-xl text-xs font-extrabold bg-pink-100 border border-pink-400">
                            {formatRupiah(ord.total_amount)}
                          </span>
                        </div>

                        <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs space-y-1">
                          <p className="font-extrabold">Item yang Dibeli:</p>
                          {parsedItems.map((it, i) => (
                            <p key={i} className="font-medium">
                              • {it.name} ({it.variant}) — {it.quantity}x ={" "}
                              {formatRupiah(it.price * it.quantity)}
                            </p>
                          ))}
                        </div>

                        <div className="text-xs space-y-1">
                          <p>
                            <strong>Metode Pembayaran:</strong>{" "}
                            {ord.payment_method}
                          </p>
                          {ord.notes && (
                            <p>
                              <strong>Catatan:</strong> {ord.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeMenu === "home" && (
            <>
              <section aria-labelledby="review-heading" className="pt-2">
                <div className="mb-6">
                  <h2
                    id="review-heading"
                    className="text-2xl font-extrabold text-black"
                  >
                    Review Pembeli
                  </h2>
                  <p className="text-sm font-medium text-black">
                    Cerita pembeli pin K-Pop dan custom pin badge di Loomi
                    Project.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {REVIEWS.map((item) => (
                    <div
                      key={item.name}
                      className={`rounded-2xl border-2 ${item.accent} p-5 shadow-2xs flex flex-col justify-between text-black`}
                    >
                      <p className="text-sm font-medium text-black leading-relaxed">
                        &ldquo;{item.comment}&rdquo;
                      </p>
                      <div className="mt-4 pt-3 border-t border-black/15">
                        <p className="text-sm font-extrabold text-black">
                          {item.name}
                        </p>
                        <p className="text-xs font-semibold text-black">
                          {item.role}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Informasi Kota Bogor, Jam Operasional & Media Sosial di Bawah Review */}
              <section
                aria-label="Informasi Loomi Project"
                className="rounded-2xl border-2 border-sky-300 bg-gradient-to-r from-pink-50 via-white to-emerald-50 p-6 text-black"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="rounded-xl bg-white border border-pink-300 p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-black">
                      Kota Bogor
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-black">
                      Loomi Project • K-Pop Fanmade Pin & Custom Badge
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-sky-300 p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-black">
                      Jam Operasional
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-black">
                      Senin – Minggu, 09.00 – 21.00 WIB
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-emerald-400 p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-black">
                      Media Sosial
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-black">
                      Instagram: @loomi.project
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      {/* Modal Form Pemesanan & Invoice Pembayaran */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border-2 border-pink-400 p-6 shadow-xl max-h-[90vh] overflow-y-auto text-black">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-xl font-extrabold text-black">
                {latestInvoice
                  ? "Invoice Pembayaran Loomi Project"
                  : directOrderItems !== null
                  ? "Form Langsung Order"
                  : "Keranjang & Form Pemesanan"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCheckoutOpen(false);
                  setLatestInvoice(null);
                  setDirectOrderItems(null);
                }}
                className="px-3 py-1 rounded-lg bg-pink-100 border border-pink-400 text-xs font-extrabold hover:bg-pink-200 cursor-pointer"
              >
                Tutup ✕
              </button>
            </div>

            {latestInvoice ? (
              <div className="mt-4 space-y-4 text-xs sm:text-sm">
                <div className="rounded-xl bg-emerald-100 border-2 border-emerald-600 p-4 space-y-1">
                  <p className="font-extrabold text-base">
                    ✓ Pemesanan Berhasil!
                  </p>
                  <p className="font-bold">
                    Nomor Order:{" "}
                    <span className="px-2 py-0.5 rounded bg-white border border-black">
                      {latestInvoice.order_number || `LM-${latestInvoice.id}`}
                    </span>
                  </p>
                  <p className="text-xs font-semibold">
                    Status: Menunggu Pembayaran / Konfirmasi Loomi Project
                  </p>
                </div>

                <div className="rounded-xl border border-sky-300 bg-sky-50 p-4 space-y-2">
                  <div className="flex justify-between border-b border-sky-200 pb-2">
                    <div>
                      <p className="text-xs font-bold">Penerima</p>
                      <p className="font-extrabold">
                        {latestInvoice.customer_name}
                      </p>
                      <p className="text-xs">{latestInvoice.customer_contact}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold">Metode Bayar</p>
                      <p className="font-extrabold">
                        {latestInvoice.payment_method}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold">Alamat Pengiriman</p>
                    <p className="text-xs font-semibold">
                      {latestInvoice.customer_address}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-sky-200 space-y-1">
                    <p className="text-xs font-extrabold">Rincian Barang:</p>
                    {invoiceParsedItems.map((it, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between text-xs font-semibold"
                      >
                        <span>
                          {it.name} — {it.variant} ({it.quantity}x)
                        </span>
                        <span>{formatRupiah(it.price * it.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t-2 border-black flex justify-between font-extrabold text-base">
                    <span>Total Tagihan</span>
                    <span>{formatRupiah(latestInvoice.total_amount)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setLatestInvoice(null);
                      selectMenu("pesanan");
                    }}
                    className="px-4 py-2.5 rounded-xl bg-sky-200 border border-sky-600 text-xs font-extrabold hover:bg-sky-300 cursor-pointer"
                  >
                    Lihat di Data Pesanan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setLatestInvoice(null);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-300 border border-emerald-700 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer"
                  >
                    Selesai Pemesanan
                  </button>
                </div>
              </div>
            ) : activeItemsForModal.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm font-bold">
                  Belum ada barang dipilih. Klik tombol <strong>+</strong> pada
                  produk di menu Koleksi!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutOpen(false);
                    selectMenu("koleksi");
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-300 border border-emerald-700 text-xs font-extrabold cursor-pointer"
                >
                  Ke Menu Koleksi
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckoutSubmit} className="mt-4 space-y-4">
                <div className="space-y-2">
                  {activeItemsForModal.map((item, idx) => (
                    <div
                      key={`${item.product_id}-${item.variant}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs sm:text-sm"
                    >
                      <div>
                        <p className="font-extrabold">{item.name}</p>
                        <p className="text-xs font-bold">
                          Pilihan: {item.variant}
                        </p>
                        <p className="text-xs font-medium">
                          {formatRupiah(item.price)} x {item.quantity} ={" "}
                          <strong>
                            {formatRupiah(item.price * item.quantity)}
                          </strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateModalItemQty(idx, -1)}
                          className="w-6 h-6 rounded-lg bg-pink-200 font-extrabold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-extrabold px-1">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateModalItemQty(idx, 1)}
                          className="w-6 h-6 rounded-lg bg-emerald-300 font-extrabold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-pink-100 border border-pink-400 px-4 py-2.5 flex items-center justify-between text-sm font-extrabold">
                  <span>Total ({modalTotalCount} pcs):</span>
                  <span>{formatRupiah(modalTotalPrice)}</span>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Masukkan nama pembeli"
                    className="w-full rounded-xl border border-sky-300 px-3 py-2 text-sm text-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Nomor WhatsApp / Instagram
                  </label>
                  <input
                    type="text"
                    required
                    value={customerContact}
                    onChange={(e) => setCustomerContact(e.target.value)}
                    placeholder="Contoh: 08123456789 / @username"
                    className="w-full rounded-xl border border-sky-300 px-3 py-2 text-sm text-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Alamat Lengkap Pengiriman
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Jalan, nomor rumah, RT/RW, kecamatan, kota/kabupaten"
                    className="w-full rounded-xl border border-sky-300 px-3 py-2 text-sm text-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Metode Pembayaran
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-xl border border-sky-300 bg-white px-3 py-2 text-sm font-semibold text-black"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Catatan Tambahan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Misal: Ukuran 58mm atau catatan kurir"
                    className="w-full rounded-xl border border-sky-300 px-3 py-2 text-sm text-black"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="w-full rounded-xl bg-emerald-300 text-black font-extrabold py-3 text-sm border border-emerald-700 hover:bg-emerald-400 transition cursor-pointer"
                >
                  {submittingOrder ? "Memproses Pesanan..." : "Pesan"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Footer Paling Bawah */}
      <footer className="border-t-2 border-sky-200 bg-sky-50 py-6 text-black">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-black">
          <p>
            Loomi Project — Dibuat oleh{" "}
            <span className="font-extrabold">Nayla Nur Fazrianti 05SIFP013</span> (NIM:{" "}
            <span className="font-extrabold">24011700916</span>)
          </p>
          <p className="font-extrabold">
            Tugas Cloud Computing • Di-deploy di Vercel
          </p>
        </div>
      </footer>
    </div>
  );
}