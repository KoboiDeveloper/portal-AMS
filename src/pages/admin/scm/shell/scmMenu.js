/** Menu aktif dari SCM legacy (menu.blade.php). User Management + Workflow di bawah Master Data.
 *  Disembunyikan: Class Departement, Class Barang GA, Departement, Detail Komp Hpp, Jenis Cabang,
 *  Komponen Hpp, Line Cabang, PLU Barang GA, Satuan, Satuan GA, Hpp Estimasi Article, Status, Source PBO, Sub Treatment, Type Depect.
 */

const leaf = (label, slug) => ({ label, to: slug });

export const SCM_MENU = [
  { label: "Dashboard", to: "/admin/scm", icon: "dashboard", end: true },
  {
    label: "Master Data",
    icon: "layers",
    children: [
      {
        label: "User Management",
        children: [
          leaf("Permissions", "/admin/scm/user-management/permissions"),
          leaf("Roles", "/admin/scm/user-management/roles"),
          leaf("Users", "/admin/scm/user-management/users"),
        ],
      },
      {
        label: "Workflow",
        children: [leaf("Status Matrix", "/admin/scm/workflow/matrix")],
      },
      leaf("Brand", "/admin/scm/master/brands"),
      leaf("Buyer / Designer", "/admin/scm/master/buyers"),
      leaf("Thema", "/admin/scm/master/themas"),
      leaf("Colour", "/admin/scm/master/colours"),
      leaf("Cabang", "/admin/scm/master/cabangs"),
      leaf("Class Produk", "/admin/scm/master/classproduks"),
      leaf("Dept Produk", "/admin/scm/master/deptproduks"),
      leaf("Gender", "/admin/scm/master/genders"),
      leaf("Material", "/admin/scm/master/materials"),
      leaf("Material Type", "/admin/scm/master/materialtypes"),
      leaf("PLU Bahan Baku", "/admin/scm/master/plubahans"),
      leaf("Size", "/admin/scm/master/sizes"),
      leaf("Size Pack Measure", "/admin/scm/master/sizepackmeasures"),
      leaf("Size Pack Template", "/admin/scm/master/sizepacktemplates"),
      leaf("Style", "/admin/scm/master/styles"),
      leaf("Supplier Tekstile", "/admin/scm/master/suppliers"),
      leaf("Supplier Article", "/admin/scm/master/supplierarts"),
      leaf("Section", "/admin/scm/master/sections"),
      leaf("Sub Class Produk", "/admin/scm/master/subclassproduks"),
      leaf("Traffic", "/admin/scm/master/traffics"),
      leaf("Term Payment", "/admin/scm/master/terms"),
      leaf("Treatment", "/admin/scm/master/treatments"),
      leaf("Tagline", "/admin/scm/master/taglines"),
    ],
  },
  {
    label: "Transaction",
    icon: "tranx",
    children: [
      {
        label: "Article",
        children: [
          leaf("Worksheet", "/admin/scm/transaction/crv-worksheets"),
          leaf("Development Sample", "/admin/scm/transaction/worksheets"),
          leaf("QMD Final", "/admin/scm/transaction/qmd-finals"),
          leaf("List Article", "/admin/scm/transaction/articles"),
        ],
      },
      {
        label: "Purchasing",
        children: [
          leaf("Purchase Order", "/admin/scm/transaction/purchases"),
          leaf("Realisasi PO", "/admin/scm/transaction/realisasi"),
          leaf("Retur", "/admin/scm/transaction/returs"),
        ],
      },
    ],
  },
  {
    label: "Monitoring",
    icon: "monitor",
    children: [
      leaf("Status Article", "/admin/scm/monitoring/status-article"),
      leaf("Status Purchase", "/admin/scm/monitoring/status-purchase"),
      leaf("Performa Article", "/admin/scm/monitoring/performa"),
    ],
  },
  {
    label: "MD Produksi",
    icon: "setting",
    children: [
      leaf("Inventory Stock", "/admin/scm/md/inventory"),
      leaf("Mutasi Out", "/admin/scm/md/mutasi-out"),
      leaf("Faktur Bahan", "/admin/scm/md/faktur-bahan"),
      leaf("PO FOB", "/admin/scm/md/po-fob"),
    ],
  },
  {
    label: "IC",
    icon: "clipboad-check",
    children: [
      leaf("Import SCM", "/admin/scm/ic/import"),
      leaf("Hutang Import", "/admin/scm/ic/hutang"),
      leaf("Realisasi Order Produk", "/admin/scm/ic/realisasi-order-produk"),
      leaf("Penerimaan Konsinyasi", "/admin/scm/ic/penerimaan-konsinyasi"),
      leaf("Gudang Konsinyasi", "/admin/scm/ic/gudang-konsinyasi"),
    ],
  },
  {
    label: "Fabrikasi",
    icon: "template",
    children: [
      leaf("Div Cutting", "/admin/scm/fabrikasi/cutting"),
      leaf("Div Sablon", "/admin/scm/fabrikasi/sablon"),
      leaf("Div Bordir", "/admin/scm/fabrikasi/bordir"),
      leaf("Div Sewing", "/admin/scm/fabrikasi/sewing"),
      leaf("Div Washing", "/admin/scm/fabrikasi/washing"),
      leaf("Div Pra Finishing", "/admin/scm/fabrikasi/pra-finishing"),
      leaf("Div Finishing", "/admin/scm/fabrikasi/finishing"),
    ],
  },
  {
    label: "Report",
    icon: "reports",
    children: [
      {
        label: "Hutang Import",
        children: [
          leaf("Summary Hutang Import", "/admin/scm/report/summary-hutang"),
          leaf("Hutang Detail", "/admin/scm/report/hutang-detail"),
        ],
      },
      {
        label: "Article",
        children: [
          leaf("Article Status", "/admin/scm/report/article-status"),
          leaf("Article Koleksi", "/admin/scm/report/article-koleksi"),
          leaf("Realisasi Detil", "/admin/scm/report/realisasi-detil"),
          leaf("Detail Status", "/admin/scm/report/detail-status"),
          leaf("Realisasi DC", "/admin/scm/report/realisasi-dc"),
          leaf("Report Marketing", "/admin/scm/report/marketing"),
        ],
      },
      {
        label: "Purchase",
        children: [
          leaf("Summary PO", "/admin/scm/report/summary-po"),
          leaf("PO FOB", "/admin/scm/report/po-fob"),
          leaf("Detil PO", "/admin/scm/report/detil-po"),
        ],
      },
      {
        label: "Mutasi",
        children: [
          leaf("IN OUT", "/admin/scm/report/in-out"),
          leaf("Last Stock", "/admin/scm/report/last-stock"),
          leaf("Stock", "/admin/scm/report/stock"),
          leaf("WIP", "/admin/scm/report/wip"),
        ],
      },
    ],
  },
];

const groupKey = (parents, label) => [...parents, label].join("/");

export const findScmMenuItem = (pathname, nodes = SCM_MENU) => {
  for (const node of nodes) {
    if (node.to && (node.end ? pathname === node.to : pathname === node.to || pathname.startsWith(`${node.to}/`))) {
      return node;
    }
    if (node.children) {
      const found = findScmMenuItem(pathname, node.children);
      if (found) return found;
    }
  }
  return null;
};

export const openKeysForPath = (pathname, nodes = SCM_MENU, parents = [], keys = []) => {
  for (const node of nodes) {
    if (!node.children) continue;
    const key = groupKey(parents, node.label);
    const hit = findScmMenuItem(pathname, node.children);
    if (hit) {
      keys.push(key);
      openKeysForPath(pathname, node.children, [...parents, node.label], keys);
    }
  }
  return keys;
};

export { groupKey };

export const isScmAppPath = (pathname = "") => {
  const raw = String(pathname || "").split("?")[0].toLowerCase();
  const base = (process.env.PUBLIC_URL || "").replace(/\/$/, "").toLowerCase();
  let path = base && raw.startsWith(base) ? raw.slice(base.length) : raw;
  path = path.replace(/\/+$/, "") || "/";
  return path === "/admin/scm" || path.startsWith("/admin/scm/");
};

const toTopItem = (node) => ({
  text: node.label,
  link: node.to || "#",
  icon: node.icon || "layers",
  end: Boolean(node.end),
  megaColumns: node.children && node.children.length > 16 && node.children.every((child) => !child.children) ? 4 : undefined,
  subMenu: node.children ? node.children.map(toTopItem) : undefined,
});

export const SCM_TOP_MENU = SCM_MENU.map(toTopItem);
