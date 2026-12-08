import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import { getDgsTiktokOrders } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum, monthStartYmd, todayYmd } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import DgsTiktokOrderDetailModal from "./DgsTiktokOrderDetailModal";
import DgsTiktokOrderProductsCell from "./DgsTiktokOrderProductsCell";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const PAGE_SIZES = [20, 50, 100];
const SEARCH_DEBOUNCE_MS = 300;

/** Tab status ala seller-id.tokopedia.com → status TTS. */
const ORDER_TABS = [
  { key: "all", label: "Semua", match: () => true },
  {
    key: "to_ship",
    label: "Perlu dikirim",
    match: (s) => s === "AWAITING_SHIPMENT",
  },
  {
    key: "shipped",
    label: "Dikirim",
    match: (s) => s === "IN_TRANSIT" || s === "PARTIALLY_SHIPPING",
  },
  {
    key: "done",
    label: "Selesai",
    match: (s) => s === "COMPLETED" || s === "DELIVERED",
  },
  {
    key: "process",
    label: "Dalam proses",
    match: (s) => s === "ON_HOLD" || s === "AWAITING_COLLECTION" || s === "UNPAID",
  },
  {
    key: "cancel",
    label: "Dibatalkan",
    match: (s) => s === "CANCELLED",
  },
  {
    key: "failed",
    label: "Pengantaran gagal",
    match: (s) => /FAIL|UNDELIVER|RETURN_TO_SENDER/i.test(s || ""),
  },
];

const fmtCount = (n) => {
  const x = Number(n) || 0;
  if (x <= 0) return "";
  return x.toLocaleString("id-ID");
};

const orderStatus = (ord) =>
  String(ord?.status || ord?.order_status || "").trim().toUpperCase();

const unixToLocal = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return "—";
  try {
    return new Date(n * 1000).toLocaleString("id-ID");
  } catch {
    return "—";
  }
};

const firstItem = (ord) => {
  const items = Array.isArray(ord?.line_items) ? ord.line_items : [];
  return items[0] || null;
};

const orderMatchesSearch = (ord, q) => {
  if (!q) return true;
  const id = String(ord?.id || ord?.order_id || "").toLowerCase();
  if (id.includes(q)) return true;
  const items = Array.isArray(ord?.line_items) ? ord.line_items : [];
  return items.some((it) => {
    const hay = [it?.seller_sku, it?.sku_id, it?.product_name, it?.sku_name]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
};

const DgsTiktokOrdersPage = () => {
  const [shopId, setShopId] = useState("");
  const [from, setFrom] = useState(() => monthStartYmd());
  const [to, setTo] = useState(() => todayYmd());
  const [tab, setTab] = useState("to_ship");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [allOrders, setAllOrders] = useState([]);
  const [queried, setQueried] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detailOrder, setDetailOrder] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput.trim().toLowerCase()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await getDgsTiktokOrders({
        shop_id: shopId,
        from,
        to,
        status: "ALL",
      });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat pesanan TikTok");
        setAllOrders([]);
        setQueried(true);
        return;
      }
      const data = res.data || {};
      setAllOrders(Array.isArray(data.orders) ? data.orders : []);
      setQueried(true);
      setPage(1);
    } catch (e) {
      setError(errMsg(e) || "Gagal memuat pesanan TikTok");
      setAllOrders([]);
      setQueried(true);
    } finally {
      setLoading(false);
    }
  }, [shopId, from, to]);

  const tabCounts = useMemo(() => {
    const out = {};
    ORDER_TABS.forEach((t) => {
      out[t.key] = allOrders.filter((o) => t.match(orderStatus(o))).length;
    });
    return out;
  }, [allOrders]);

  const filtered = useMemo(() => {
    const active = ORDER_TABS.find((t) => t.key === tab) || ORDER_TABS[0];
    return allOrders
      .filter((o) => active.match(orderStatus(o)))
      .filter((o) => orderMatchesSearch(o, searchQuery));
  }, [allOrders, tab, searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [tab, pageSize, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1);
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const rangeLabel = useMemo(() => {
    if (!queried) return "Belum ada data. Pilih periode lalu Cari.";
    if (!filtered.length) {
      return searchQuery
        ? "Tidak ada pesanan yang cocok dengan pencarian."
        : "Tidak ada pesanan pada status ini.";
    }
    const start = (safePage - 1) * pageSize + 1;
    const end = Math.min(safePage * pageSize, filtered.length);
    return `Menampilkan ${start.toLocaleString("id-ID")}–${end.toLocaleString("id-ID")} dari ${filtered.length.toLocaleString("id-ID")} pesanan`;
  }, [queried, filtered.length, safePage, pageSize, searchQuery]);

  return (
    <AccessGuard moduleCodes={["DGS_PRASALES", "DGS_DASH"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Pesanan TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope dgs-tt-orders-page">
            <ScPageHeader
              title="Pesanan TikTok"
              description="Order dari TikTok Shop Open API (Celcius / Celcius Woman / Mississippi / Queensland)"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />

            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item">
                <label>Periode update</label>
                <AppDateRangePicker
                  startDate={from}
                  endDate={to}
                  className="form-control form-control-sm reg-ar-ctl"
                  onChange={(f, t) => {
                    setFrom(f || "");
                    setTo(t || "");
                  }}
                />
              </div>
              <div className="reg-ar-f-item dgs-tt-order-search">
                <label>Pencarian</label>
                <input
                  type="search"
                  className="form-control form-control-sm reg-ar-ctl"
                  placeholder="Cari order ID / SKU / nama produk"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  disabled={!queried}
                />
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={load} disabled={loading || !shopId}>
                  <Icon name="search" /> {loading ? "Memuat…" : "Cari"}
                </ScBtn>
              </div>
            </div>

            <div className="sc-tabs dgs-tt-order-tabs" role="tablist" aria-label="Status pesanan">
              {ORDER_TABS.map((t) => {
                const n = tabCounts[t.key] || 0;
                const showCount = queried && (t.key === "all" || n > 0 || tab === t.key);
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    className={`sc-tab${tab === t.key ? " is-active" : ""}`}
                    onClick={() => setTab(t.key)}
                  >
                    <span className="dgs-tt-tab-label">
                      {t.label}
                      {showCount && n > 0 ? (
                        <em className="sc-tab__count">{fmtCount(n)}</em>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>

            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 180 }} /> : null}

            {!loading && !error && queried && filtered.length === 0 ? (
              <ScEmptyState
                title="Belum ada data"
                hint={
                  searchQuery
                    ? "Tidak ada pesanan yang cocok dengan pencarian."
                    : "Tidak ada pesanan pada status ini untuk periode yang dipilih."
                }
              />
            ) : null}
            {!loading && !error && !queried ? (
              <ScEmptyState title="Belum dicari" hint="Pilih shop & periode, lalu Cari." />
            ) : null}

            {!loading && pageRows.length > 0 ? (
              <div className="dgs-tt-table-shell">
                <div className="dgs-table-wrap dgs-tt-table-wrap">
                  <table className="dgs-table dgs-tt-orders-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Update</th>
                        <th>Status</th>
                        <th>Item</th>
                        <th>SKU</th>
                        <th>Qty</th>
                        <th>Total</th>
                        <th>Bayar</th>
                        <th>Kirim</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((ord) => {
                        const it = firstItem(ord);
                        const pay = ord.payment || {};
                        const items = Array.isArray(ord.line_items) ? ord.line_items : [];
                        return (
                          <tr key={ord.id || ord.order_id} className="dgs-tt-order-row">
                            <td>
                              <button
                                type="button"
                                className="dgs-tt-order-id-btn"
                                onClick={() => setDetailOrder(ord)}
                              >
                                <strong>{ord.id || ord.order_id || "—"}</strong>
                              </button>
                            </td>
                            <td>{unixToLocal(ord.update_time)}</td>
                            <td>
                              <span className="dgs-tt-status">{ord.status || "—"}</span>
                            </td>
                            <td className="dgs-tt-item-cell">
                              <DgsTiktokOrderProductsCell order={ord} />
                            </td>
                            <td>{it?.seller_sku || it?.sku_id || "—"}</td>
                            <td>{items.length || "—"}</td>
                            <td>
                              {pay.currency || "IDR"} {fmtNum(pay.total_amount)}
                            </td>
                            <td>{ord.payment_method_name || "—"}</td>
                            <td>{ord.shipping_type || "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="dgs-tt-pager is-sticky" role="navigation" aria-label="Pagination pesanan">
                  <div className="dgs-tt-pager__left">{rangeLabel}</div>
                  <div className="dgs-tt-pager__right">
                    <button
                      type="button"
                      className="dgs-tt-pager__nav"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      aria-label="Halaman sebelumnya"
                    >
                      ‹
                    </button>
                    <span className="dgs-tt-pager__page">{safePage}</span>
                    <button
                      type="button"
                      className="dgs-tt-pager__nav"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Halaman berikutnya"
                    >
                      ›
                    </button>
                    <select
                      className="dgs-tt-pager__size"
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value) || 20)}
                      aria-label="Baris per halaman"
                    >
                      {PAGE_SIZES.map((n) => (
                        <option key={n} value={n}>
                          {n}/halaman
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
          <DgsTiktokOrderDetailModal
            isOpen={Boolean(detailOrder)}
            shopId={shopId}
            order={detailOrder}
            onClose={() => setDetailOrder(null)}
          />
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsTiktokOrdersPage;
