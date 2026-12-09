import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import {
  downloadDgsTiktokFinanceExport,
  getDgsTiktokFinanceTransactions,
  postDgsTiktokFinanceSync,
} from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum, monthStartYmd, todayYmd } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const PAGE_SIZES = [20, 50, 100];

const SORT_COLS = [
  { key: "order_id", label: "ID pesanan/penyesuaian" },
  { key: "transaction_type", label: "Jenis" },
  { key: "order_create_unix", label: "Waktu pemesanan" },
  { key: "settlement_unix", label: "Waktu penyelesaian" },
  { key: "settlement_amount", label: "Penyelesaian" },
  { key: "revenue_amount", label: "Pendapatan" },
  { key: "fee_tax_amount", label: "Biaya" },
];

const unixToLocal = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return "—";
  try {
    return new Date(n * 1000).toLocaleString("id-ID");
  } catch {
    return "—";
  }
};

const fmtRp = (n) => {
  const x = Number(n);
  if (!Number.isFinite(x)) return "—";
  return `Rp${x.toLocaleString("id-ID")}`;
};

const DgsTiktokFinanceTransactionsPage = () => {
  const [shopId, setShopId] = useState("");
  const [from, setFrom] = useState(() => monthStartYmd());
  const [to, setTo] = useState(() => todayYmd());
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [syncMsg, setSyncMsg] = useState("");
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [queried, setQueried] = useState(false);
  const [sortKey, setSortKey] = useState("settlement_unix");
  const [sortDir, setSortDir] = useState("DESC");

  const load = useCallback(async () => {
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await getDgsTiktokFinanceTransactions({
        shop_id: shopId,
        from,
        to,
        q: q.trim() || undefined,
        page,
        page_size: pageSize,
        sort: sortKey,
        dir: sortDir,
      });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat transaksi");
        setRows([]);
        setTotal(0);
        setSummary(null);
        return;
      }
      const data = res.data || {};
      setRows(Array.isArray(data.rows) ? data.rows : []);
      setSummary(data.summary || null);
      setTotal(Number(res.total ?? data.total ?? 0) || 0);
      setQueried(true);
    } catch (e) {
      setError(errMsg(e) || "Gagal memuat transaksi");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [shopId, from, to, q, page, pageSize, sortKey, sortDir]);

  useEffect(() => {
    if (!shopId || !queried) return;
    load();
  }, [page, pageSize, sortKey, sortDir]); // eslint-disable-line react-hooks/exhaustive-deps

  const sync = async () => {
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    setSyncing(true);
    setError("");
    setSyncMsg("");
    try {
      const res = await postDgsTiktokFinanceSync({ shop_id: shopId, from, to });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal tarik data TikTok");
        return;
      }
      const d = res.data || {};
      setSyncMsg(
        `Tersimpan: ${fmtNum(d.statement_count)} statement, ${fmtNum(d.transaction_count)} transaksi`
      );
      setPage(1);
      setQueried(true);
      setLoading(true);
      try {
        const listRes = await getDgsTiktokFinanceTransactions({
          shop_id: shopId,
          from,
          to,
          q: q.trim() || undefined,
          page: 1,
          page_size: pageSize,
          sort: sortKey,
          dir: sortDir,
        });
        if (!isSuccess(listRes)) {
          setError(listRes?.responseMessage || "Gagal memuat transaksi");
        } else {
          const data = listRes.data || {};
          setRows(Array.isArray(data.rows) ? data.rows : []);
          setSummary(data.summary || null);
          setTotal(Number(listRes.total ?? data.total ?? 0) || 0);
        }
      } finally {
        setLoading(false);
      }
    } catch (e) {
      setError(errMsg(e) || "Gagal tarik data TikTok");
    } finally {
      setSyncing(false);
    }
  };

  const download = async () => {
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    setExporting(true);
    setError("");
    try {
      const data = await downloadDgsTiktokFinanceExport({
        shop_id: shopId,
        from,
        to,
        q: q.trim() || undefined,
      });
      const blob =
        data instanceof Blob
          ? data
          : new Blob([data], {
              type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tiktok-transaksi-${shopId}-${from}-${to}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      setError(errMsg(e) || "Gagal unduh CSV");
    } finally {
      setExporting(false);
    }
  };

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize) || 1), [total, pageSize]);
  const safePage = Math.min(page, totalPages);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortKey(key);
      setSortDir(key === "order_id" || key === "transaction_type" ? "ASC" : "DESC");
    }
    setPage(1);
  };

  return (
    <AccessGuard moduleCodes={["DGS_AR_LIST", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Keuangan Transaksi TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope dgs-tt-orders-page">
            <ScPageHeader
              title="Keuangan · Transaksi"
              description="Settlement TikTok Shop — setelah update mapping, Tarik data ulang lalu Unduh Excel"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />

            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item">
                <label>Tanggal penyelesaian</label>
                <AppDateRangePicker
                  startDate={from}
                  endDate={to}
                  className="form-control form-control-sm reg-ar-ctl"
                  onChange={(f, t) => {
                    setFrom(f || "");
                    setTo(t || "");
                    setPage(1);
                  }}
                />
              </div>
              <div className="reg-ar-f-item" style={{ minWidth: 220 }}>
                <label>Cari ID pesanan/penyesuaian</label>
                <input
                  className="form-control form-control-sm"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Order / adjustment ID"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setPage(1);
                      setQueried(true);
                      load();
                    }
                  }}
                />
              </div>
              <div className="reg-ar-f-item dgs-tt-fin-actions">
                <label className="dgs-tt-fin-actions__spacer">&nbsp;</label>
                <div className="dgs-tt-fin-actions__row">
                  <ScBtn
                    onClick={() => {
                      setPage(1);
                      setQueried(true);
                      load();
                    }}
                    disabled={loading || !shopId}
                  >
                    <Icon name="search" /> {loading ? "Memuat…" : "Tampilkan"}
                  </ScBtn>
                  <ScBtn onClick={sync} disabled={syncing || !shopId} variant="soft">
                    <Icon name="reload" /> {syncing ? "Menarik…" : "Tarik data"}
                  </ScBtn>
                  <ScBtn onClick={download} disabled={exporting || !shopId} variant="soft">
                    <Icon name="download" /> {exporting ? "Mengunduh…" : "Unduh"}
                  </ScBtn>
                </div>
              </div>
            </div>

            {syncMsg ? <div className="dgs-tt-sync-msg">{syncMsg}</div> : null}
            {error ? <ScError message={error} /> : null}

            {summary ? (
              <div className="dgs-tt-fin-kpis">
                <div className="dgs-tt-fin-kpi">
                  <span>Jumlah penyelesaian</span>
                  <strong>{fmtRp(summary.settlement_amount)}</strong>
                </div>
                <div className="dgs-tt-fin-kpi">
                  <span>Total Pendapatan</span>
                  <strong>{fmtRp(summary.revenue_amount)}</strong>
                </div>
                <div className="dgs-tt-fin-kpi">
                  <span>Total Biaya</span>
                  <strong>{fmtRp(summary.fee_tax_amount)}</strong>
                </div>
              </div>
            ) : null}

            {loading ? <ScSkeletonBlock style={{ height: 180 }} /> : null}
            {!loading && queried && rows.length === 0 ? (
              <ScEmptyState
                title="Belum ada data"
                hint="Klik Tarik data untuk sync settlement dari TikTok, lalu Tampilkan."
              />
            ) : null}

            {!loading && rows.length > 0 ? (
              <div className="dgs-tt-table-shell">
                <div className="dgs-table-wrap dgs-tt-table-wrap">
                  <table className="dgs-table dgs-tt-orders-table">
                    <thead>
                      <tr>
                        {SORT_COLS.map((c) => {
                          const active = sortKey === c.key;
                          return (
                            <th key={c.key}>
                              <button
                                type="button"
                                className={`dgs-tt-sort${active ? " is-active" : ""}`}
                                onClick={() => toggleSort(c.key)}
                              >
                                {c.label}
                                <span className="dgs-tt-sort__mark" aria-hidden>
                                  {active ? (sortDir === "ASC" ? "↑" : "↓") : "↕"}
                                </span>
                              </button>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={`${r.statement_id}-${r.transaction_id}`}>
                          <td>
                            <code>{r.id_ref || r.order_id || r.transaction_id}</code>
                          </td>
                          <td>{r.transaction_type || "—"}</td>
                          <td>{unixToLocal(r.order_create_unix)}</td>
                          <td>{unixToLocal(r.settlement_unix)}</td>
                          <td>{fmtRp(r.settlement_amount)}</td>
                          <td>{fmtRp(r.revenue_amount)}</td>
                          <td>{fmtRp(r.fee_tax_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="dgs-tt-pager is-sticky" role="navigation" aria-label="Pagination transaksi">
                  <div className="dgs-tt-pager__left">
                    Menampilkan {fmtNum(rows.length)} dari {fmtNum(total)} transaksi
                  </div>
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
                      onChange={(e) => {
                        setPageSize(Number(e.target.value) || 20);
                        setPage(1);
                      }}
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
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsTiktokFinanceTransactionsPage;
