"use client";

export default function HeroSection() {
  return (
    <section
      id="home"
      className="bg-gradient-to-br from-pink-100 via-white to-sky-100 border-b-2 border-pink-200 text-black"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs sm:text-sm font-bold bg-emerald-200 text-black border border-emerald-600 shadow-2xs">
            <span>✦</span>
            <span>this is loomi</span>
          </span>

          <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-black leading-tight">
            fanmade merch for kpop enthu
          </h1>

          <p className="mt-4 text-base sm:text-lg font-semibold text-black leading-relaxed">
            Open Customize order DM
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#koleksi"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-300 text-black font-extrabold text-sm border border-emerald-700 hover:bg-emerald-400 transition shadow-2xs"
            >
              Lihat Koleksi
            </a>
            <a
              href="#tambah-barang"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-sky-100 text-black font-extrabold text-sm border border-sky-500 hover:bg-sky-200 transition shadow-2xs"
            >
              + Tambah Barang
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}