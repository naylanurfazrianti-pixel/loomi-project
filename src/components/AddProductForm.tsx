"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { Product } from "@/lib/db";

interface AddProductFormProps {
  onProductAdded: (product: Product) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 600;
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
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
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("File gambar tidak valid."));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Gagal membaca file foto."));
    reader.readAsDataURL(file);
  });
}

export default function AddProductForm({
  onProductAdded,
}: AddProductFormProps) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageToDataUrl(file);
      setImagePreview(compressed);
      setFeedback(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memproses foto produk.";
      setFeedback({ type: "error", message: msg });
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const numericPrice = Number(price);
    if (!name.trim()) {
      setFeedback({ type: "error", message: "Nama produk wajib diisi." });
      return;
    }
    if (!Number.isInteger(numericPrice) || numericPrice <= 0) {
      setFeedback({
        type: "error",
        message: "Masukkan harga dalam angka bulat (contoh: 12000).",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          price: numericPrice,
          description: description.trim(),
          image_url: imagePreview,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan produk.");
      }

      onProductAdded(data.product);
      setName("");
      setPrice("");
      setDescription("");
      setImagePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFeedback({
        type: "success",
        message:
          "Barang & foto berhasil disimpan! Langsung muncul di menu Koleksi.",
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan.";
      setFeedback({ type: "error", message: msg });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      id="tambah-barang"
      className="max-w-2xl mx-auto rounded-2xl border-2 border-pink-300 bg-white p-6 sm:p-8 shadow-xs text-slate-950"
    >
      <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-slate-950 border border-sky-400 mb-2">
        Menu Tambah Barang • Loomi Project
      </span>
      <h2 className="text-2xl font-extrabold text-slate-950">
        Tambah Barang & Foto Produk
      </h2>
      <p className="text-sm text-slate-900 mt-1">
        Isi formulir dan unggah foto desain pin di bawah ini. Setelah klik{" "}
        <strong>Simpan</strong>, barang langsung muncul di{" "}
        <strong>Koleksi</strong>.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="product-photo"
            className="block text-sm font-bold text-slate-950 mb-1"
          >
            Foto Produk (Desain Pin)
          </label>
          <input
            ref={fileInputRef}
            id="product-photo"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full rounded-xl border border-sky-300 bg-sky-50/50 px-3.5 py-2 text-sm text-slate-950 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-emerald-600 file:bg-emerald-300 file:text-slate-950 file:font-bold hover:file:bg-emerald-400 cursor-pointer"
          />
          {imagePreview && (
            <div className="mt-3 p-3 rounded-xl border border-pink-300 bg-pink-50/50 flex items-center gap-4">
              <img
                src={imagePreview}
                alt="Preview foto pin"
                className="w-24 h-24 object-cover rounded-xl border border-slate-950 bg-white"
              />
              <div className="text-xs text-slate-950 space-y-1">
                <p className="font-bold">Foto siap ditampilkan di Koleksi!</p>
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-pink-400 font-bold hover:bg-pink-100 cursor-pointer"
                >
                  Hapus Foto
                </button>
              </div>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="product-name"
            className="block text-sm font-bold text-slate-950 mb-1"
          >
            Nama Barang
          </label>
          <input
            id="product-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Pin NCT Dream / Custom Pin Badge"
            className="w-full rounded-xl border border-sky-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>

        <div>
          <label
            htmlFor="product-price"
            className="block text-sm font-bold text-slate-950 mb-1"
          >
            Harga (Rp)
          </label>
          <input
            id="product-price"
            name="price"
            type="number"
            min={1}
            step={1}
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="12000"
            className="w-full rounded-xl border border-sky-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>

        <div>
          <label
            htmlFor="product-description"
            className="block text-sm font-bold text-slate-950 mb-1"
          >
            Deskripsi
          </label>
          <textarea
            id="product-description"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detail grup, ukuran pin (44mm/58mm), atau catatan custom"
            className="w-full rounded-xl border border-sky-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold text-slate-950 ${
              feedback.type === "success"
                ? "bg-emerald-200 border border-emerald-600"
                : "bg-pink-200 border border-pink-600"
            }`}
          >
            {feedback.message}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-emerald-300 text-slate-950 font-extrabold py-3 px-4 text-sm border border-emerald-600 hover:bg-emerald-400 disabled:opacity-60 transition cursor-pointer"
        >
          {submitting ? "Menyimpan ke Katalog..." : "Simpan ke Koleksi"}
        </button>
      </form>
    </div>
  );
}