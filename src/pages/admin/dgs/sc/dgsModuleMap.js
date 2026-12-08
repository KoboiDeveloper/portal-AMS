/**
 * DigitalSales (DGS) ↔ Seller Center module mapping.
 * Routes & AccessGuard codes stay unchanged — design/navigation reference only.
 */
export const DGS_SC_MODULES = [
  {
    sc: "Beranda",
    dgs: "Ringkasan Marketplace",
    route: "/dgs/dashboard",
    moduleCode: "DGS_DASH",
    page: "DgsDashboardPage",
  },
  {
    sc: "Pesanan",
    dgs: "Prasales / Confirm Sales",
    route: "/dgs/prasales",
    moduleCode: "DGS_PRASALES",
    page: "DgsPrasalesPage",
  },
  {
    sc: "Pengembalian",
    dgs: "Retur Marketplace (list)",
    route: "/dgs/retur-list",
    moduleCode: "DGS_RETUR_LIST",
    page: "RegMpArListPage (dgsReturOnly)",
  },
  {
    sc: "Pengembalian · Dashboard",
    dgs: "Dashboard Retur",
    route: "/dgs/retur-dashboard",
    moduleCode: "DGS_RETUR_DASH",
    page: "DgsReturDashboardPage",
  },
  {
    sc: "Pengembalian · Gudang",
    dgs: "Retur Gudang",
    route: "/dgs/retur",
    moduleCode: "DGS_RETUR",
    moduleCodes: ["DGS_RETUR", "DGS_RETUR_GUDANG"],
    page: "DgsGudangReturPage → RegMpReturPage(dgs)",
  },
  {
    sc: "Keuangan · Piutang",
    dgs: "AR Marketplace",
    route: "/dgs/ar-list",
    moduleCode: "DGS_AR_LIST",
    page: "RegMpArListPage (dgs)",
  },
  {
    sc: "Keuangan · Realisasi",
    dgs: "Realisasi AR",
    route: "/dgs/ar-realisasi",
    moduleCode: "DGS_AR_REALISASI",
    page: "RegMpArRealisasiPage (dgs)",
  },
  {
    sc: "Produk · Analisa",
    dgs: "Analisa Barang",
    route: "/dgs/analisa-barang",
    moduleCode: "DGS_ANALISA_BARANG",
    page: "DgsProductAnalysisPage",
  },
  {
    sc: "Pengaturan · Komisi",
    dgs: "Setting Komisi",
    route: "/dgs/komisi-setting",
    moduleCode: "DGS_KOMISI",
    page: "DgsKomisiSettingPage",
  },
];

const codesOf = (mod) => {
  if (Array.isArray(mod.moduleCodes) && mod.moduleCodes.length) return mod.moduleCodes;
  return mod.moduleCode ? [mod.moduleCode] : [];
};

/** Lookup route → module codes (untuk filter nav / akses cepat). */
export const DGS_ROUTE_ACCESS = DGS_SC_MODULES.reduce((acc, m) => {
  acc[m.route] = codesOf(m);
  return acc;
}, {});

/**
 * Isi sidebar master DGS (menu yang sudah ada).
 * - item top-level pakai icon
 * - children indent tanpa icon
 * - moduleCodes: AccessGuard VIEW (OR)
 */
export const DGS_NAV_GROUPS = [
  {
    id: "home",
    label: "Beranda",
    icon: "home",
    route: "/dgs/dashboard",
    moduleCodes: ["DGS_DASH"],
  },
  /**
   * DigitalSales Retur: Beranda di atas Akses cepat → retur-dashboard.
   * Hanya tampil jika user tidak punya DGS_DASH (lihat DgsSubNav).
   */
  {
    id: "home-retur",
    label: "Beranda",
    icon: "home",
    route: "/dgs/retur-dashboard",
    moduleCodes: ["DGS_RETUR_DASH"],
  },
  {
    id: "orders",
    label: "Pesanan",
    icon: "orders",
    items: [{ label: "Kelola prasales", route: "/dgs/prasales", moduleCodes: ["DGS_PRASALES"] }],
  },
  {
    id: "returns",
    label: "Pengembalian",
    icon: "returns",
    items: [
      /* Dashboard retur diganti Beranda (home-retur) untuk role retur */
      { label: "Daftar retur", route: "/dgs/retur-list", moduleCodes: ["DGS_RETUR_LIST"] },
      { label: "Gudang retur", route: "/dgs/retur", moduleCodes: ["DGS_RETUR", "DGS_RETUR_GUDANG"] },
    ],
  },
  {
    id: "product",
    label: "Produk",
    icon: "product",
    items: [{ label: "Analisa barang", route: "/dgs/analisa-barang", moduleCodes: ["DGS_ANALISA_BARANG"] }],
  },
  {
    id: "finance",
    label: "Keuangan",
    icon: "finance",
    items: [
      { label: "AR Marketplace", route: "/dgs/ar-list", moduleCodes: ["DGS_AR_LIST"] },
      { label: "Realisasi AR", route: "/dgs/ar-realisasi", moduleCodes: ["DGS_AR_REALISASI"] },
    ],
  },
  {
    id: "settings",
    label: "Pengaturan",
    icon: "settings",
    items: [{ label: "Setting komisi", route: "/dgs/komisi-setting", moduleCodes: ["DGS_KOMISI"] }],
  },
];

/** Placeholder leaf channel — tampil di nav; halaman stub sampai list final. */
const channelLeaf = (label, route) => ({
  label,
  route,
  moduleCodes: [],
  placeholder: true,
});

const channelMenuGroups = (prefix, basePath, { withFinance = false } = {}) => {
  const groups = [
    {
      id: `${prefix}-orders`,
      label: "Pesanan",
      icon: "orders",
      items: [channelLeaf("Kelola pesanan", `${basePath}/pesanan`)],
    },
    {
      id: `${prefix}-goods`,
      label: "Barang",
      icon: "product",
      items: [channelLeaf("Daftar barang", `${basePath}/barang`)],
    },
    {
      id: `${prefix}-sales`,
      label: "Penjualan",
      icon: "finance",
      items: [channelLeaf("Ringkasan penjualan", `${basePath}/penjualan`)],
    },
    {
      id: `${prefix}-returns`,
      label: "Retur",
      icon: "returns",
      items: [channelLeaf("Daftar retur", `${basePath}/retur`)],
    },
  ];
  if (withFinance) {
    groups.splice(3, 0, {
      id: `${prefix}-keuangan`,
      label: "Keuangan",
      icon: "finance",
      items: [channelLeaf("Transaksi", `${basePath}/keuangan/transaksi`)],
    });
  }
  return groups;
};

/**
 * Master kiri sejajar: DGS | Shopee | TikTok → tiap master punya list menu di kanan.
 * Akses cepat = button khusus, hanya di dalam section DGS.
 */
export const DGS_NAV_SECTIONS = [
  {
    id: "dgs",
    label: "DGS",
    icon: "dgs",
    showQuickAccess: true,
    groups: DGS_NAV_GROUPS,
  },
  {
    id: "shopee",
    label: "Shopee",
    icon: "shopee",
    disabled: true, // partner key expired — aktifkan lagi setelah key baru
    disabledHint: "Sementara nonaktif (API key Shopee)",
    groups: channelMenuGroups("shopee", "/dgs/shopee"),
  },
  {
    id: "tiktok",
    label: "TikTok",
    icon: "tiktok",
    disabled: false,
    groups: channelMenuGroups("tiktok", "/dgs/tiktok", { withFinance: true }),
  },
];

const pushGroupCodes = (out, groups = []) => {
  groups.forEach((g) => {
    (g.moduleCodes || []).forEach((c) => out.push(c));
    (g.items || []).forEach((it) => (it.moduleCodes || []).forEach((c) => out.push(c)));
  });
};

const isNavSectionList = (input) =>
  Array.isArray(input) &&
  input.length > 0 &&
  (input[0]?.groups != null || ["dgs", "shopee", "tiktok"].includes(input[0]?.id));

/** Flatten moduleCodes dari groups atau sections (untuk batch access-check). */
export const collectNavModuleCodes = (input = DGS_NAV_SECTIONS) => {
  const out = [];
  if (!Array.isArray(input) || !input.length) return out;
  if (isNavSectionList(input)) {
    input.forEach((section) => pushGroupCodes(out, section.groups || []));
  } else {
    pushGroupCodes(out, input);
  }
  return out;
};

/** Section yang memuat route aktif (untuk default accordion terbuka). */
export const findNavSectionIdForPath = (pathname, pathOf, sections = DGS_NAV_SECTIONS) => {
  for (const section of sections) {
    for (const g of section.groups || []) {
      if (g.route) {
        const p = pathOf(g.route);
        if (pathname === p || pathname.startsWith(`${p}/`)) return section.id;
      }
      for (const it of g.items || []) {
        const p = pathOf(it.route);
        if (pathname === p || pathname.startsWith(`${p}/`)) return section.id;
      }
    }
  }
  return "dgs";
};

export default DGS_SC_MODULES;
