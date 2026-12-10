import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import { getDgsTiktokReturns } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { addDaysYmd, errMsg, fmtNum, todayYmd } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import DgsTiktokReturnDetailModal, { STATUS_LABEL, TYPE_LABEL } from "./DgsTiktokReturnDetailModal";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const PAGE_SIZES = [20, 50, 100];
const DAY_MS = 24 * 60 * 60 * 1000;

const TYPE_CHIPS = [
  { key: "ALL", label: "Semua" },
  { key: "RETURN_AND_REFUND", label: "Pengembalian barang dan dana" },
  { key: "REFUND", label: "Pengembalian dana saja" },
  { key: "REPLACEMENT", label: "Tukar produk" },
];

const statusOf = (r) => String(r?.return_status || "").trim().toUpperCase();
const typeOf = (r) => String(r?.return_type || "").trim().toUpperCase();
const hasArbitration = (r) => String(r?.arbitration_status || "").trim() !== "";
const lineItemsOf = (r) => (Array.isArray(r?.return_line_items) ? r.return_line_items : []);

/** Tenggat aksi seller (unix detik) dari seller_next_action_response. */
const deadlineOf = (r) => {
  const list = Array.isArray(r?.seller_next_action_response) ? r.seller_next_action_response : [];
  const found = list.map((x) => Number(x?.deadline) || 0).find((n) => n > 0);
  return found || 0;
};

const countdownInfo = (deadlineSec, nowMs) => {
  if (!deadlineSec) return null;
  const diff = deadlineSec * 1000 - nowMs;
  if (diff <= 0) return { text: "Lewat", urgent: true };
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return { text: `${h} jam ${m} menit lagi`, urgent: diff <= DAY_MS };
};

const unixToLocal = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return "—";
  try {
    return new Date(n * 1000).toLocaleString("id-ID");
  } catch {
    return "—";
  }
};

const refundLabel = (r) => {
  const ra = r?.refund_amount || {};
  const total = Number(ra.refund_total);
  if (!Number.isFinite(total)) return "—";
  return `${ra.currency || "IDR"} ${fmtNum(total)}`;
};

/** Tab status, mapping ke return_status. Daftar status mengikuti dokumentasi TikTok. */
const TABS = [
  { key: "all", label: "Semua", match: () => true },
  {
    key: "to_you",
    label: "Menunggu tindakan Anda",
    match: (r) => ["RETURN_OR_REFUND_REQUEST_PENDING", "BUYER_SHIPPED_ITEM"].includes(statusOf(r)),
  },
  {
    key: "to_buyer",
    label: "Menunggu tindakan pembeli",
    match: (r) => ["AWAITING_BUYER_SHIP", "AWAITING_BUYER_RESPONSE"].includes(statusOf(r)),
  },
  { key: "arb", label: "Arbitrase", match: (r) => hasArbitration(r) },
  {
    key: "done",
    label: "Selesai",
    match: (r) => ["RETURN_OR_REFUND_REQUEST_SUCCESS", "RETURN_OR_REFUND_REQUEST_COMPLETE"].includes(statusOf(r)),
  },
  {
    key: "rejected",
    label: "Ditolak / dibatalkan",
    match: (r) =>
      ["REFUND_OR_RETURN_REQUEST_REJECT", "REJECT_RECEIVE_PACKAGE", "RETURN_OR_REFUND_REQUEST_CANCEL"].includes(
        statusOf(r)
      ),
  },
];

const tabMatcher = (key) => TABS.find((t) => t.key === key)?.match || (() => true);

const DgsTiktokReturnsPage = () => {
  const [shopId, setShopId] = useState("");
  const [from, setFrom] = useState(() => addDaysYmd(todayYmd(), -14));
  const [to, setTo] = useState(() => todayYmd());
  const [idInput, setIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [queried, setQueried] = useState(false);
  const [lookupMode, setLookupMode] = useState(false);
  const [tab, setTab] = useState("all");
  const [typeKey, setTypeKey] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detailRow, setDetailRow] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    setLoading(true);
    setError("");
    setLookupMode(false);
    try {
      const res = await getDgsTiktokReturns({ shop_id: shopId, from, to });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat retur TikTok");
        setRows([]);
        return;
      }
      setRows(Array.isArray(res.data?.returns) ? res.data.returns : []);
      setPage(1);
    } catch (e) {
      setError(errMsg(e) || "Gagal memuat retur TikTok");
      setRows([]);
    } finally {
      setQueried(true);
      setLoading(false);
    }
  }, [shopId, from, to]);

  /** Lookup langsung by Order ID; jika kosong, coba sebagai Return ID. Tanpa filter periode. */
  const lookup = useCallback(async () => {
    const id = idInput.trim();
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    if (!id) {
      setError("Masukkan Order ID atau Return ID");
      return;
    }
    setLoading(true);
    setError("");
    try {
      let res = await getDgsTiktokReturns({ shop_id: shopId, order_id: id });
      let list = isSuccess(res) && Array.isArray(res.data?.returns) ? res.data.returns : [];
      if (isSuccess(res) && list.length === 0) {
        res = await getDgsTiktokReturns({ shop_id: shopId, return_id: id });
        list = isSuccess(res) && Array.isArray(res.data?.returns) ? res.data.returns : [];
      }
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal mencari retur");
        setRows([]);
        return;
      }
      setRows(list);
      setLookupMode(true);
      setTab("all");
      setTypeKey("ALL");
      setPage(1);
    } catch (e) {
      setError(errMsg(e) || "Gagal mencari retur");
      setRows([]);
    } finally {
      setQueried(true);
      setLoading(false);
    }
  }, [shopId, idInput]);

  const typeFiltered = useMemo(
    () => rows.filter((r) => typeKey === "ALL" || typeOf(r) === typeKey),
    [rows, typeKey]
  );

  const tabCounts = useMemo(() => {
    const out = {};
    TABS.forEach((t) => {
      out[t.key] = typeFiltered.filter(t.match).length;
    });
    return out;
  }, [typeFiltered]);

  const typeCounts = useMemo(() => {
    const out = { ALL: rows.length };
    TYPE_CHIPS.forEach((c) => {
      if (c.key !== "ALL") out[c.key] = rows.filter((r) => typeOf(r) === c.key).length;
    });
    return out;
  }, [rows]);

  const kpi = useMemo(() => {
    const toYou = rows.filter(tabMatcher("to_you")).length;
    const under24 = rows.filter((r) => {
      const d = deadlineOf(r) * 1000;
      return d > now && d - now <= DAY_MS;
    }).length;
    const arb = rows.filter(hasArbitration).length;
    const done = rows.filter(tabMatcher("done")).length;
    return { toYou, under24, arb, done };
  }, [rows, now]);

  const filtered = useMemo(() => typeFiltered.filter(tabMatcher(tab)), [typeFiltered, tab]);

  useEffect(() => {
    setPage(1);
  }, [tab, typeKey, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1);
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const rangeLabel = useMemo(() => {
    if (!queried) return "Belum ada data. Cari periode atau masukkan Order ID / Return ID.";
    if (!filtered.length) return "Tidak ada retur pada tab ini.";
    const start = (safePage - 1) * pageSize + 1;
    const end = Math.min(safePage * pageSize, filtered.length);
    const base = `Menampilkan ${start.toLocaleString("id-ID")}–${end.toLocaleString("id-ID")} dari ${filtered.length.toLocaleString("id-ID")} retur`;
    return lookupMode ? `${base} (hasil pencarian ID)` : base;
  }, [queried, filtered.length, safePage, pageSize, lookupMode]);

  const busy = loading;

  return (
    <AccessGuard moduleCodes={["DGS_RETUR_LIST", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Retur TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope dgs-tt-orders-page dgs-tt-returns-page">
            <ScPageHeader
              title="Retur TikTok"
              description="Daftar pengembalian dan refund dari TikTok Shop (read-only)"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />

            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item">
                <label>Periode create</label>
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
                <label>Order ID / Return ID</label>
                <input
                  type="search"
                  className="form-control form-control-sm reg-ar-ctl"
                  placeholder="Tanpa filter periode"
                  value={idInput}
                  onChange={(e) => setIdInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      lookup();
                    }
                  }}
                  disabled={busy || !shopId}
                />
              </div>
              <div className="reg-ar-f-item dgs-tt-fin-actions">
                <label className="dgs-tt-fin-actions__spacer">&nbsp;</label>
                <div className="dgs-tt-fin-actions__row">
                  <ScBtn variant="soft" onClick={lookup} disabled={busy || !shopId}>
                    <Icon name="search" /> Cari ID
                  </ScBtn>
                  <ScBtn onClick={load} disabled={busy || !shopId}>
                    <Icon name="reload" /> {loading ? "Memuat…" : "Cari periode"}
                  </ScBtn>
                </div>
              </div>
            </div>

            {queried && !error ? (
              <div className="dgs-tt-fin-kpis" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
                <div className="dgs-tt-fin-kpi">
                  <span>Menunggu tindakan Anda</span>
                  <strong>{fmtNum(kpi.toYou)}</strong>
                </div>
                <div className="dgs-tt-fin-kpi">
                  <span>Tenggat kurang dari 24 jam</span>
                  <strong className={kpi.under24 > 0 ? "dgs-tt-ret-kpi-urgent" : ""}>{fmtNum(kpi.under24)}</strong>
                </div>
                <div className="dgs-tt-fin-kpi">
                  <span>Arbitrase berjalan</span>
                  <strong>{fmtNum(kpi.arb)}</strong>
                </div>
                <div className="dgs-tt-fin-kpi">
                  <span>Selesai</span>
                  <strong>{fmtNum(kpi.done)}</strong>
                </div>
              </div>
            ) : null}

            <div className="sc-tabs dgs-tt-order-tabs" role="tablist" aria-label="Status retur">
              {TABS.map((t) => {
                const n = tabCounts[t.key] || 0;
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
                      {queried && n > 0 ? <em className="sc-tab__count">{fmtNum(n)}</em> : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="dgs-tt-ret-chips" role="group" aria-label="Tipe retur">
              {TYPE_CHIPS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`dgs-tt-ret-chip${typeKey === c.key ? " is-active" : ""}`}
                  onClick={() => setTypeKey(c.key)}
                >
                  {c.label}
                  {queried ? <span className="dgs-tt-ret-chip__count">{fmtNum(typeCounts[c.key] || 0)}</span> : null}
                </button>
              ))}
            </div>

            {error ? <ScError message={error} /> : null}
            {busy ? <ScSkeletonBlock style={{ height: 180 }} /> : null}

            {!busy && !error && queried && rows.length === 0 ? (
              <ScEmptyState
                title="Tidak ada retur"
                hint={lookupMode ? "Tidak ditemukan untuk Order ID / Return ID ini." : "Coba perluas periode atau pastikan token aktif."}
              />
            ) : null}
            {!busy && !error && !queried ? (
              <ScEmptyState title="Belum dicari" hint="Pilih periode lalu Cari periode, atau masukkan Order ID / Return ID." />
            ) : null}

            {!busy && pageRows.length > 0 ? (
              <div className="dgs-tt-table-shell">
                <div className="dgs-table-wrap dgs-tt-table-wrap">
                  <table className="dgs-table dgs-tt-orders-table dgs-tt-ret-table">
                    <colgroup>
                      <col style={{ width: "15%" }} />
                      <col style={{ width: "9%" }} />
                      <col style={{ width: "8%" }} />
                      <col style={{ width: "13%" }} />
                      <col style={{ width: "13%" }} />
                      <col style={{ width: "10%" }} />
                      <col style={{ width: "9%" }} />
                      <col style={{ width: "11%" }} />
                      <col style={{ width: "12%" }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>Return / Order ID</th>
                        <th>Tanggal</th>
                        <th>Item</th>
                        <th>Alasan</th>
                        <th>Status</th>
                        <th>Tipe</th>
                        <th>Refund</th>
                        <th>Tenggat</th>
                        <th>Resi retur</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((r, idx) => {
                        const id = r.return_id || r.id || "";
                        const items = lineItemsOf(r);
                        const thumbs = items.slice(0, 3);
                        const cd = countdownInfo(deadlineOf(r), now);
                        const st = statusOf(r);
                        const ty = typeOf(r);
                        return (
                          <tr key={id || `ret-${idx}`} className="dgs-tt-order-row">
                            <td>
                              <button type="button" className="dgs-tt-order-id-btn" onClick={() => setDetailRow(r)}>
                                <strong>{id || "—"}</strong>
                              </button>
                              <div className="text-soft small">{r.order_id || "—"}</div>
                            </td>
                            <td>{unixToLocal(r.create_time)}</td>
                            <td className="dgs-tt-item-cell">
                              <div className="dgs-tt-ret-items">
                                <span className="dgs-tt-ret-items__count">{items.length} item</span>
                                <span className="dgs-tt-ret-items__thumbs">
                                  {thumbs.map((it, i) =>
                                    it?.product_image?.url ? (
                                      <img key={it.return_line_item_id || i} src={it.product_image.url} alt="" />
                                    ) : (
                                      <span key={it.return_line_item_id || i} className="dgs-tt-ret-items__ph" />
                                    )
                                  )}
                                </span>
                              </div>
                            </td>
                            <td>{r.return_reason_text || r.return_reason || "—"}</td>
                            <td>
                              <span className="dgs-tt-status">{STATUS_LABEL[st] || st || "—"}</span>
                              {hasArbitration(r) ? <span className="dgs-tt-ret-arb">Arbitrase</span> : null}
                            </td>
                            <td>{TYPE_LABEL[ty] || ty || "—"}</td>
                            <td>{refundLabel(r)}</td>
                            <td>
                              {cd ? (
                                <span className={`dgs-tt-ret-countdown${cd.urgent ? " is-urgent" : ""}`}>{cd.text}</span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td>
                              {r.return_tracking_number ? (
                                <span className="dgs-tt-ret-track">{r.return_tracking_number}</span>
                              ) : (
                                "—"
                              )}
                              {r.return_provider_name ? (
                                <div className="text-soft small">{r.return_provider_name}</div>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="dgs-tt-pager is-sticky" role="navigation" aria-label="Pagination retur">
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
          <DgsTiktokReturnDetailModal
            isOpen={Boolean(detailRow)}
            row={detailRow}
            onClose={() => setDetailRow(null)}
          />
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsTiktokReturnsPage;
