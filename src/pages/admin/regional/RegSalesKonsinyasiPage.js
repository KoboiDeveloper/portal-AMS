import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Icon,
  RSelect,
} from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import ErrorState from "../../../components/admin/common/ErrorState";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import { PageSmoothScroll } from "../../../components/PageSmoothScroll";
import { createRegionalService, regionalLookupOptions } from "../../../services/regional/regional.service";
import { extractRows, isSuccess } from "../../../lib/response";
import { RivStickyThead } from "./RivStickyThead";
import "./reg-reg-report.css";
import "./reg-daily-sales.css";
import "./reg-payment-detail.css";

const svc = createRegionalService("rpt/sales/sales-konsinyasi", { crud: false });

const filterSelectStyles = {
  control: (base) => ({
    ...base,
    minHeight: 32,
    height: 32,
    fontSize: "0.8125rem",
  }),
  valueContainer: (base) => ({ ...base, padding: "0 8px", height: 30 }),
  input: (base) => ({ ...base, margin: 0, padding: 0 }),
  indicatorsContainer: (base) => ({ ...base, height: 30 }),
  dropdownIndicator: (base) => ({ ...base, padding: "0 6px" }),
  menu: (base) => ({ ...base, zIndex: 30, fontSize: "0.8125rem" }),
};

const BRAND_OPTS = [
  { value: "YORS", label: "YORS" },
  { value: "CRUSITA", label: "CRUSITA" },
];
const ALL_OPT = { value: "ALL", label: "ALL" };

const todayYmd = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const monthStartYmd = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-01`;
};

const nf0 = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const fmtNum = (v) => nf0.format(Number(v || 0));

const fmtDate = (v) => {
  if (v == null || v === "") return "—";
  const s = String(v).replace("T", " ");
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) return s.slice(0, 19);
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return s;
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

const cellOf = (r, key) => {
  if (r == null) return null;
  if (r[key] != null) return r[key];
  const up = String(key).toUpperCase();
  const hit = Object.keys(r).find((k) => String(k).toUpperCase() === up);
  return hit != null ? r[hit] : null;
};

const COLUMNS = [
  { key: "NO", label: "No", width: 48 },
  { key: "BillCode", label: "BILLING CODE" },
  { key: "Tanggal_Transaksi", label: "DATE", date: true },
  { key: "ID_STORE", label: "STORE" },
  { key: "PLU", label: "PLU" },
  { key: "ARTICLE", label: "ARTICLE" },
  { key: "DESKRIPSI", label: "DESC" },
  { key: "Net", label: "NET", num: true },
];

const RegSalesKonsinyasiPage = () => {
  const tableRef = useRef(null);
  const [sm, setSm] = useState(false);
  const [fromDate, setFromDate] = useState(monthStartYmd());
  const [toDate, setToDate] = useState(todayYmd());
  const [brandId, setBrandId] = useState("YORS");
  const [storeId, setStoreId] = useState("ALL");
  const [storeOpts, setStoreOpts] = useState([ALL_OPT]);
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    regionalLookupOptions("store").then((opts) => {
      const list = (Array.isArray(opts) ? opts : []).filter(
        (o) => o.value && String(o.value).toUpperCase() !== "ALL"
      );
      setStoreOpts([ALL_OPT, ...list]);
    });
  }, []);

  const load = useCallback(async () => {
    if (!brandId) {
      setError("Pilih brand");
      setLoaded(false);
      return;
    }
    if (!fromDate || !toDate) {
      setError("Tanggal wajib diisi");
      setLoaded(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await svc.list({
        from_date: fromDate,
        to_date: toDate,
        id_brand: brandId,
        id_store: storeId || "ALL",
      });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat");
        setRows([]);
        setLoaded(true);
        return;
      }
      setRows(
        extractRows(res).map((r, i) => ({
          id: `${cellOf(r, "BillCode") || ""}-${cellOf(r, "PLU") || ""}-${i}`,
          NO: i + 1,
          BillCode: cellOf(r, "BillCode") ?? "",
          Tanggal_Transaksi: cellOf(r, "Tanggal_Transaksi") ?? "",
          ID_STORE: cellOf(r, "ID_STORE") ?? "",
          PLU: cellOf(r, "PLU") ?? "",
          ARTICLE: cellOf(r, "ARTICLE") ?? "",
          DESKRIPSI: cellOf(r, "DESKRIPSI") ?? "",
          Net: cellOf(r, "Net") ?? 0,
        }))
      );
      setLoaded(true);
    } catch (e) {
      setError(e?.message || "Gagal memuat");
      setRows([]);
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  }, [brandId, fromDate, storeId, toDate]);

  const totalNet = useMemo(
    () => rows.reduce((sum, r) => sum + Number(r.Net || 0), 0),
    [rows]
  );
  const scrollRevision = `${loading ? "loading" : "ready"}-${rows.length}-${error || "ok"}`;

  return (
    <AccessGuard moduleCode="REG_RPT_SALES_KONSINYASI">
      <Head title="Sales Konsinyasi" />
      <Content>
        <PageSmoothScroll revision={scrollRevision} className="riv-page-scroll">
          <BlockHead size="sm">
            <BlockBetween>
              <BlockHeadContent>
                <BlockTitle page tag="h3">
                  Sales Konsinyasi
                </BlockTitle>
                <BlockDes className="text-soft">
                  {!loaded
                    ? "Pilih brand, store, dan tanggal lalu klik Cari"
                    : `You have total ${rows.length} sales konsinyasi`}
                </BlockDes>
              </BlockHeadContent>
              <BlockHeadContent>
                <div className="toggle-wrap nk-block-tools-toggle">
                  <button
                    type="button"
                    className={`btn btn-icon btn-trigger toggle-expand me-n1 ${sm ? "active" : ""}`}
                    onClick={() => setSm(!sm)}
                  >
                    <Icon name="menu-alt-r" />
                  </button>
                  <div className="toggle-expand-content" style={{ display: sm ? "block" : undefined }}>
                    <ul className="nk-block-tools g-3 align-items-center">
                      <li className="hrd-filter-daterange">
                        <div className="form-control-wrap">
                          <div className="form-icon form-icon-left">
                            <Icon name="calendar" />
                          </div>
                          <AppDateRangePicker
                            startDate={fromDate}
                            endDate={toDate}
                            placeholder="Date Range"
                            className="form-control form-control-sm date-picker ps-4"
                            onChange={(f, t) => {
                              setFromDate(f || "");
                              setToDate(t || "");
                            }}
                          />
                        </div>
                      </li>
                      <li className="hrd-filter-select">
                        <RSelect
                          className="hrd-filter-rselect"
                          styles={filterSelectStyles}
                          placeholder="Brand"
                          options={BRAND_OPTS}
                          value={BRAND_OPTS.find((o) => o.value === brandId) || null}
                          onChange={(o) => setBrandId(o?.value || "YORS")}
                        />
                      </li>
                      <li className="hrd-filter-select">
                        <RSelect
                          className="hrd-filter-rselect"
                          styles={filterSelectStyles}
                          isSearchable
                          placeholder="Store"
                          options={storeOpts}
                          value={storeOpts.find((o) => String(o.value) === String(storeId)) || ALL_OPT}
                          onChange={(o) => setStoreId(o?.value || "ALL")}
                        />
                      </li>
                      <li>
                        <button
                          type="button"
                          className="btn btn-icon btn-trigger admin-filter-premium-btn"
                          onClick={load}
                          disabled={loading}
                          title="Cari"
                          aria-label="Cari"
                        >
                          <Icon pack="premium" name="pencarian" size={32} />
                        </button>
                      </li>
                    </ul>
                  </div>
                </div>
              </BlockHeadContent>
            </BlockBetween>
          </BlockHead>

          <Block>
            {error && !loading ? <ErrorState message={error} onRetry={load} /> : null}
            {loading ? <div className="text-soft small mb-2">Memuat data...</div> : null}
            {!loaded && !loading && !error ? <div className="reg-rpt-empty">Data belum tersedia</div> : null}
            {loaded && !error && !rows.length && !loading ? (
              <div className="reg-rpt-empty">Data belum tersedia</div>
            ) : null}

            {loaded && rows.length > 0 ? (
              <div className="card rsa-card">
                <div className="card-inner">
                  <div className="rds-table-wrap mt-3">
                    <table ref={tableRef} className="rds-table">
                      <thead>
                        <tr>
                          {COLUMNS.map((c) => (
                            <th key={c.key} className={c.num ? "num" : ""} style={c.width ? { width: c.width } : undefined}>
                              {c.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.id}>
                            {COLUMNS.map((c) => (
                              <td
                                key={c.key}
                                className={c.num ? "num" : ""}
                                style={c.width ? { width: c.width, textAlign: "center" } : undefined}
                              >
                                {c.date ? fmtDate(r[c.key]) : c.num ? fmtNum(r[c.key]) : r[c.key] || "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={7} style={{ textAlign: "right", fontWeight: 700 }}>
                            TOTAL
                          </td>
                          <td className="num" style={{ fontWeight: 700 }}>
                            {fmtNum(totalNet)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <div className="rds-meta">
                    <span>{rows.length} baris</span>
                    <span>Total net {fmtNum(totalNet)}</span>
                  </div>
                  <RivStickyThead
                    tableRef={tableRef}
                    enabled={Boolean(loaded && rows.length)}
                    tableClassName="rds-table"
                  />
                </div>
              </div>
            ) : null}
          </Block>
        </PageSmoothScroll>
      </Content>
    </AccessGuard>
  );
};

export default RegSalesKonsinyasiPage;
