import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import { getDgsTiktokItems } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const PRODUCT_TABS = [
  { key: "ALL", label: "Semua", apiStatus: "ALL" },
  { key: "ACTIVATE", label: "Aktif", apiStatus: "ACTIVATE" },
  { key: "PENDING", label: "Sedang ditinjau", apiStatus: "PENDING" },
  { key: "FAILED", label: "Perlu tindak lanjut", apiStatus: "FAILED" },
  { key: "SELLER_DEACTIVATED", label: "Nonaktif", apiStatus: "SELLER_DEACTIVATED" },
  { key: "DRAFT", label: "Draf", apiStatus: "DRAFT" },
  { key: "DELETED", label: "Dihapus", apiStatus: "DELETED" },
];

const productThumb = (p) => {
  const imgs = Array.isArray(p?.main_images) ? p.main_images : Array.isArray(p?.images) ? p.images : [];
  const first = imgs[0];
  if (!first) return "";
  if (typeof first === "string") return first;
  const urls = Array.isArray(first?.urls) ? first.urls : Array.isArray(first?.url_list) ? first.url_list : [];
  return urls[0] || first?.url || first?.thumb_url || "";
};

const skuList = (p) => (Array.isArray(p?.skus) ? p.skus : []);

const skuStock = (sku) => {
  const inv = Array.isArray(sku?.inventory) ? sku.inventory : [];
  return inv.reduce((s, x) => s + Number(x.quantity || 0), 0);
};

const productStock = (p) => skuList(p).reduce((s, sku) => s + skuStock(sku), 0);

const skuPrice = (sku) => sku?.price?.sale_price ?? sku?.price?.tax_exclusive_price ?? null;

const productPriceRange = (p) => {
  const prices = skuList(p)
    .map(skuPrice)
    .filter((v) => v != null && v !== "")
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (!prices.length) return null;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return { min, max };
};

const fmtRp = (v) => {
  if (v == null || v === "") return "—";
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  return `Rp${fmtNum(n)}`;
};

const statusLabel = (st) => {
  const s = String(st || "").toUpperCase();
  const tab = PRODUCT_TABS.find((t) => t.key === s);
  return tab?.label || st || "—";
};

const unixToLocalShort = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return "";
  try {
    return new Date(n * 1000).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

const matchesQuery = (p, q) => {
  if (!q) return true;
  const skus = skuList(p);
  const hay = [
    p?.id,
    p?.title,
    ...skus.map((s) => s?.seller_sku),
    ...skus.map((s) => s?.id),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
};

const DgsTiktokProductsPage = () => {
  const [shopId, setShopId] = useState("");
  const [tab, setTab] = useState("ACTIVATE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [queried, setQueried] = useState(false);
  const [pageToken, setPageToken] = useState("");
  const [nextToken, setNextToken] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const apiStatus = useMemo(
    () => PRODUCT_TABS.find((t) => t.key === tab)?.apiStatus || "ACTIVATE",
    [tab]
  );

  const load = useCallback(
    async (token = "") => {
      if (!shopId) {
        setError("Pilih shop TikTok dulu");
        return;
      }
      setLoading(true);
      setError("");
      try {
        const res = await getDgsTiktokItems({
          shop_id: shopId,
          page_size: 50,
          status: apiStatus,
          ...(token ? { page_token: token } : {}),
        });
        if (!isSuccess(res)) {
          setError(res?.responseMessage || "Gagal memuat barang TikTok");
          setRows([]);
          setQueried(true);
          return;
        }
        setRows(Array.isArray(res.data?.products) ? res.data.products : []);
        setPageToken(token || "");
        setNextToken(res.data?.next_page_token || "");
        setExpanded({});
        setQueried(true);
      } catch (e) {
        setError(errMsg(e) || "Gagal memuat barang TikTok");
        setRows([]);
        setQueried(true);
      } finally {
        setLoading(false);
      }
    },
    [shopId, apiStatus]
  );

  useEffect(() => {
    if (!shopId || !queried) return;
    load("");
    // reload when tab changes after first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const filtered = useMemo(
    () => rows.filter((p) => matchesQuery(p, searchQuery)),
    [rows, searchQuery]
  );

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <AccessGuard moduleCodes={["DGS_ANALISA_BARANG", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Barang TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope dgs-tt-products-page">
            <ScPageHeader
              title="Barang TikTok"
              description="Katalog listing TikTok Shop"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />

            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item dgs-tt-order-search">
                <label>Pencarian</label>
                <input
                  type="search"
                  className="form-control form-control-sm reg-ar-ctl"
                  placeholder="Nama produk, ID, atau SKU"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  disabled={!queried}
                />
              </div>
              <div className="reg-ar-f-item dgs-tt-fin-actions">
                <label className="dgs-tt-fin-actions__spacer">&nbsp;</label>
                <div className="dgs-tt-fin-actions__row">
                  <ScBtn onClick={() => load("")} disabled={loading || !shopId}>
                    <Icon name="reload" /> {loading ? "Memuat…" : "Muat barang"}
                  </ScBtn>
                  <ScBtn variant="soft" onClick={() => load(nextToken)} disabled={loading || !nextToken}>
                    Halaman berikutnya
                  </ScBtn>
                  {pageToken ? <span className="text-soft small">halaman lanjutan</span> : null}
                </div>
              </div>
            </div>

            <div className="sc-tabs dgs-tt-order-tabs" role="tablist" aria-label="Status barang">
              {PRODUCT_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  className={`sc-tab${tab === t.key ? " is-active" : ""}`}
                  onClick={() => setTab(t.key)}
                  disabled={loading || !shopId}
                >
                  <span className="dgs-tt-tab-label">{t.label}</span>
                </button>
              ))}
            </div>

            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 160 }} /> : null}
            {!loading && !error && queried && filtered.length === 0 ? (
              <ScEmptyState
                title="Belum ada data"
                hint={
                  searchQuery
                    ? "Tidak ada produk yang cocok di halaman ini."
                    : "Tidak ada produk pada status ini."
                }
              />
            ) : null}
            {!loading && !error && !queried ? (
              <ScEmptyState title="Belum dimuat" hint="Pilih shop lalu klik Muat barang." />
            ) : null}

            {!loading && filtered.length > 0 ? (
              <div className="dgs-tt-table-shell">
                <div className="dgs-table-wrap dgs-tt-table-wrap">
                  <table className="dgs-table dgs-tt-products-table">
                    <thead>
                      <tr>
                        <th className="dgs-tt-prod-col-check" />
                        <th className="dgs-tt-prod-col-product">Produk</th>
                        <th className="dgs-tt-prod-col-perf">Performa</th>
                        <th className="dgs-tt-prod-col-status">Status</th>
                        <th className="dgs-tt-prod-col-stock">Stok</th>
                        <th className="dgs-tt-prod-col-price">Harga jual</th>
                        <th className="dgs-tt-prod-col-act">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((p) => {
                        const id = p.id || p.product_id;
                        const skus = skuList(p);
                        const thumb = productThumb(p);
                        const stock = productStock(p);
                        const price = productPriceRange(p);
                        const open = Boolean(expanded[id]);
                        const sold =
                          p.sold_count ??
                          p.sales ??
                          p.product_sold_count ??
                          null;
                        const updated = unixToLocalShort(p.update_time);
                        return (
                          <React.Fragment key={id}>
                            <tr className="dgs-tt-prod-row">
                              <td className="dgs-tt-prod-col-check">
                                <input type="checkbox" aria-label={`Pilih ${p.title || id}`} disabled />
                              </td>
                              <td className="dgs-tt-prod-col-product">
                                <div className="dgs-tt-prod-main">
                                  {thumb ? (
                                    <img className="dgs-tt-prod-main__thumb" src={thumb} alt="" />
                                  ) : (
                                    <span className="dgs-tt-prod-main__thumb dgs-tt-prod-main__thumb--empty" />
                                  )}
                                  <div className="dgs-tt-prod-main__text">
                                    <div className="dgs-tt-prod-main__title" title={p.title || ""}>
                                      {p.title || "—"}
                                    </div>
                                    <div className="dgs-tt-prod-main__id">ID: {id || "—"}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="dgs-tt-prod-col-perf">
                                {sold != null ? (
                                  <div className="dgs-tt-prod-perf">
                                    <strong>{fmtNum(sold)} produk terjual</strong>
                                  </div>
                                ) : (
                                  <span className="text-soft">—</span>
                                )}
                              </td>
                              <td className="dgs-tt-prod-col-status">
                                <div className="dgs-tt-prod-status">
                                  <span className="dgs-tt-prod-status__badge">{statusLabel(p.status)}</span>
                                  {updated ? (
                                    <span className="dgs-tt-prod-status__time">{updated}</span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="dgs-tt-prod-col-stock">{fmtNum(stock)}</td>
                              <td className="dgs-tt-prod-col-price">
                                {price
                                  ? price.min === price.max
                                    ? fmtRp(price.min)
                                    : `${fmtRp(price.min)} – ${fmtRp(price.max)}`
                                  : "—"}
                              </td>
                              <td className="dgs-tt-prod-col-act">
                                <div className="dgs-tt-prod-acts">
                                  <button type="button" className="btn btn-icon btn-trigger" aria-label="Detail" disabled>
                                    <Icon name="edit" />
                                  </button>
                                  <button type="button" className="btn btn-icon btn-trigger" aria-label="Lainnya" disabled>
                                    <Icon name="more-h" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {skus.length > 0 ? (
                              <tr className="dgs-tt-prod-sku-toggle-row">
                                <td />
                                <td colSpan={6}>
                                  <button
                                    type="button"
                                    className="dgs-tt-prod-sku-toggle"
                                    onClick={() => toggleExpand(id)}
                                  >
                                    <Icon name={open ? "chevron-up" : "chevron-down"} />
                                    {skus.length} SKU · {open ? "Tutup" : "Buka"}
                                  </button>
                                </td>
                              </tr>
                            ) : null}
                            {open
                              ? skus.map((sku, idx) => (
                                  <tr key={sku.id || `${id}-sku-${idx}`} className="dgs-tt-prod-sku-row">
                                    <td />
                                    <td className="dgs-tt-prod-col-product">
                                      <div className="dgs-tt-prod-sku">
                                        <span className="dgs-tt-prod-sku__code">
                                          {sku.seller_sku || sku.id || "—"}
                                        </span>
                                        {sku.id ? (
                                          <span className="dgs-tt-prod-sku__id">SKU ID: {sku.id}</span>
                                        ) : null}
                                      </div>
                                    </td>
                                    <td />
                                    <td />
                                    <td className="dgs-tt-prod-col-stock">{fmtNum(skuStock(sku))}</td>
                                    <td className="dgs-tt-prod-col-price">{fmtRp(skuPrice(sku))}</td>
                                    <td />
                                  </tr>
                                ))
                              : null}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsTiktokProductsPage;
