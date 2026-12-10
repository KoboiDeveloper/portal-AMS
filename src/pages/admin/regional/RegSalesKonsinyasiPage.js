import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ExcelJS from "exceljs";
import { DropdownItem, DropdownMenu, DropdownToggle, UncontrolledDropdown } from "reactstrap";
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
import { saveXlsxFile } from "../../../lib/exportStyledXlsx";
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
  { value: "ALL", label: "ALL" },
  { value: "YORS", label: "YORS" },
  { value: "CRUSITA", label: "CRUSITA" },
];
const ALL_OPT = { value: "ALL", label: "ALL" };
const HIDDEN_STORES = new Set(["7777"]);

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

const moneyFmt = "#,##0";

const buildKonsinyasiWorkbook = async (source) => {
  const wb = new ExcelJS.Workbook();
  const detail = wb.addWorksheet("Detail");
  const headers = ["NO", "BILLING CODE", "DATE", "STORE", "PLU", "ARTICLE", "DESC", "BRAND", "NET"];
  const headerRow = detail.addRow(headers);
  headerRow.font = { bold: true };
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD6E6F5" } };
    cell.alignment = { horizontal: "center" };
  });
  source.forEach((r, i) => {
    const row = detail.addRow([
      i + 1,
      r.BillCode || "",
      fmtDate(r.Tanggal_Transaksi) === "—" ? "" : fmtDate(r.Tanggal_Transaksi),
      r.ID_STORE || "",
      r.PLU || "",
      r.ARTICLE || "",
      r.DESKRIPSI || "",
      String(r.BRAND || "").toUpperCase(),
      Number(r.Net || 0),
    ]);
    row.getCell(9).numFmt = moneyFmt;
  });
  const lastData = source.length + 1;
  const total = detail.addRow(["", "", "", "", "", "", "TOTAL", "", { formula: `SUM(I2:I${lastData})` }]);
  total.font = { bold: true };
  total.getCell(9).numFmt = moneyFmt;
  detail.columns = [
    { width: 8 },
    { width: 18 },
    { width: 22 },
    { width: 12 },
    { width: 18 },
    { width: 16 },
    { width: 36 },
    { width: 14 },
    { width: 16 },
  ];

  const rekap = wb.addWorksheet("Rekap");
  rekap.getCell("A1").value = "Sum of NET";
  rekap.getCell("D1").value = "Hutang Konsinyasi";
  rekap.getCell("E1").value = "Fee Konsinyasi";
  rekap.getRow(1).font = { bold: true };
  rekap.getCell("A2").value = "Desc2";
  rekap.getCell("B2").value = "STORE";
  rekap.getCell("C2").value = "Total";
  rekap.getCell("D2").value = 0.75;
  rekap.getCell("D2").numFmt = "0%";
  rekap.getCell("E2").value = 0.25;
  rekap.getCell("E2").numFmt = "0%";
  rekap.getRow(2).font = { bold: true };

  const groups = new Map();
  source.forEach((r) => {
    const brand = String(r.BRAND || "").toUpperCase();
    const store = String(r.ID_STORE || "");
    if (!brand || !store) return;
    if (!groups.has(brand)) groups.set(brand, new Set());
    groups.get(brand).add(store);
  });

  let rowNo = 3;
  const brandTotalRows = [];
  [...groups.keys()].sort().forEach((brand) => {
    const stores = [...groups.get(brand)].sort((a, b) => a.localeCompare(b));
    rekap.getCell(`A${rowNo}`).value = brand;
    rekap.getCell(`A${rowNo}`).font = { bold: true };
    const brandRow = rowNo;
    rowNo += 1;
    const firstStore = rowNo;
    stores.forEach((store) => {
      rekap.getCell(`B${rowNo}`).value = store;
      rekap.getCell(`C${rowNo}`).value = {
        formula: `SUMIFS(Detail!$I$2:$I$${lastData},Detail!$H$2:$H$${lastData},$A$${brandRow},Detail!$D$2:$D$${lastData},B${rowNo})`,
      };
      rekap.getCell(`D${rowNo}`).value = { formula: `C${rowNo}*$D$2` };
      rekap.getCell(`E${rowNo}`).value = { formula: `D${rowNo}*$E$2` };
      rekap.getCell(`C${rowNo}`).numFmt = moneyFmt;
      rekap.getCell(`D${rowNo}`).numFmt = moneyFmt;
      rekap.getCell(`E${rowNo}`).numFmt = moneyFmt;
      rowNo += 1;
    });
    const lastStore = rowNo - 1;
    rekap.getCell(`A${rowNo}`).value = `${brand} Total`;
    rekap.getCell(`C${rowNo}`).value = { formula: `SUM(C${firstStore}:C${lastStore})` };
    rekap.getCell(`D${rowNo}`).value = { formula: `SUM(D${firstStore}:D${lastStore})` };
    rekap.getCell(`E${rowNo}`).value = { formula: `SUM(E${firstStore}:E${lastStore})` };
    rekap.getRow(rowNo).font = { bold: true };
    ["C", "D", "E"].forEach((col) => {
      rekap.getCell(`${col}${rowNo}`).numFmt = moneyFmt;
    });
    brandTotalRows.push(rowNo);
    rowNo += 1;
  });

  rekap.getCell(`A${rowNo}`).value = "Grand Total";
  const sumOf = (col) => brandTotalRows.map((n) => `${col}${n}`).join("+");
  rekap.getCell(`C${rowNo}`).value = { formula: brandTotalRows.length ? sumOf("C") : "0" };
  rekap.getCell(`D${rowNo}`).value = { formula: brandTotalRows.length ? sumOf("D") : "0" };
  rekap.getCell(`E${rowNo}`).value = { formula: brandTotalRows.length ? sumOf("E") : "0" };
  rekap.getRow(rowNo).font = { bold: true };
  ["C", "D", "E"].forEach((col) => {
    rekap.getCell(`${col}${rowNo}`).numFmt = moneyFmt;
  });
  rekap.columns = [{ width: 18 }, { width: 14 }, { width: 16 }, { width: 20 }, { width: 18 }];

  return wb.xlsx.writeBuffer();
};

const buildManPowerWorkbook = async (source) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Sales Man Power");
  const headers = ["NO", "ID_STORE", "TANGGAL", "ID_SALES", "NAMA_SALES", "BRAND", "STYLE", "QTY", "NET", "BULAN"];
  const headerRow = ws.addRow(headers);
  headerRow.font = { bold: true };
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD6E6F5" } };
    cell.alignment = { horizontal: "center" };
  });
  source.forEach((r, i) => {
    const row = ws.addRow([
      i + 1,
      r.ID_STORE || "",
      r.TANGGAL || "",
      r.ID_SALES || "",
      r.NAMA_SALES || "",
      String(r.BRAND || "").toUpperCase(),
      r.STYLE || "",
      Number(r.QTY || 0),
      Number(r.NET || 0),
      String(r.TANGGAL || "").slice(0, 7),
    ]);
    row.getCell(8).numFmt = moneyFmt;
    row.getCell(9).numFmt = moneyFmt;
  });
  const lastData = source.length + 1;
  const total = ws.addRow([
    "",
    "",
    "",
    "",
    "",
    "",
    "TOTAL",
    { formula: `SUM(H2:H${lastData})` },
    { formula: `SUM(I2:I${lastData})` },
    "",
  ]);
  total.font = { bold: true };
  total.getCell(8).numFmt = moneyFmt;
  total.getCell(9).numFmt = moneyFmt;
  ws.columns = [
    { width: 8 },
    { width: 12 },
    { width: 14 },
    { width: 14 },
    { width: 28 },
    { width: 14 },
    { width: 24 },
    { width: 10 },
    { width: 16 },
    { width: 10 },
  ];

  wb.calcProperties.fullCalcOnLoad = true;

  const ACH_BRAND = "YORS";
  const ach = wb.addWorksheet("Achievement");
  ach.getCell("A1").value = "Brand bonus";
  ach.getCell("B1").value = ACH_BRAND;
  ach.getCell("A1").font = { bold: true };

  const tierHeaders = ["TIER", "PENJUALAN MULAI", "PENJUALAN HINGGA", "PERSEN", "INSENTIF MINIMAL", "INSENTIF MAKSIMAL"];
  const tierHeaderRow = ach.getRow(3);
  tierHeaders.forEach((h, idx) => {
    tierHeaderRow.getCell(idx + 1).value = h;
  });
  tierHeaderRow.font = { bold: true };
  tierHeaderRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD6E6F5" } };
    cell.alignment = { horizontal: "center" };
  });
  const tiers = [
    { label: "Tier 1", mulai: 10000000, hingga: 100000000, persen: 0.03, min: 300000, max: 3000000 },
    { label: "Tier 2", mulai: 100000000, hingga: 300000000, persen: 0.04, min: 4000000, max: 12000000 },
  ];
  tiers.forEach((t, i) => {
    const r = 4 + i;
    ach.getCell(`A${r}`).value = t.label;
    ach.getCell(`B${r}`).value = t.mulai;
    ach.getCell(`C${r}`).value = t.hingga;
    ach.getCell(`D${r}`).value = t.persen;
    ach.getCell(`E${r}`).value = t.min;
    ach.getCell(`F${r}`).value = t.max;
    ach.getCell(`B${r}`).numFmt = moneyFmt;
    ach.getCell(`C${r}`).numFmt = moneyFmt;
    ach.getCell(`D${r}`).numFmt = "0%";
    ach.getCell(`E${r}`).numFmt = moneyFmt;
    ach.getCell(`F${r}`).numFmt = moneyFmt;
    ["B", "D", "E", "F"].forEach((c) => {
      ach.getCell(`${c}${r}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF9DB" } };
    });
  });

  const achHeaders = ["NO", "BULAN", "ID_STORE", "ID_SALES", "NAMA_SALES", "QTY", "TOTAL NET", "STATUS", "BONUS"];
  const achHeaderRow = ach.getRow(7);
  achHeaders.forEach((h, idx) => {
    achHeaderRow.getCell(idx + 1).value = h;
  });
  achHeaderRow.font = { bold: true };
  achHeaderRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD6E6F5" } };
    cell.alignment = { horizontal: "center" };
  });

  const keyMap = new Map();
  source.forEach((r) => {
    if (String(r.BRAND || "").toUpperCase() !== ACH_BRAND) return;
    const nik = String(r.ID_SALES || "").trim();
    if (!nik) return;
    const bulan = String(r.TANGGAL || "").slice(0, 7);
    const store = String(r.ID_STORE || "").trim();
    const key = `${bulan}|${store}|${nik}`;
    if (!keyMap.has(key)) {
      keyMap.set(key, { bulan, store, nik, nama: String(r.NAMA_SALES || "") });
    } else if (!keyMap.get(key).nama && r.NAMA_SALES) {
      keyMap.get(key).nama = String(r.NAMA_SALES);
    }
  });
  const achKeys = [...keyMap.values()].sort(
    (a, b) => a.bulan.localeCompare(b.bulan) || a.store.localeCompare(b.store) || a.nik.localeCompare(b.nik)
  );

  const smRange = (col) => `'Sales Man Power'!$${col}$2:$${col}$${lastData}`;
  const sumByKey = (col, r) =>
    `SUMIFS(${smRange(col)},${smRange("J")},$B${r}&"*",${smRange("B")},$C${r},${smRange("D")},$D${r},${smRange("F")},$B$1)`;

  achKeys.forEach((k, i) => {
    const r = 8 + i;
    ach.getCell(`A${r}`).value = i + 1;
    ach.getCell(`B${r}`).value = k.bulan;
    ach.getCell(`C${r}`).value = k.store;
    ach.getCell(`D${r}`).value = k.nik;
    ach.getCell(`E${r}`).value = k.nama;
    ach.getCell(`F${r}`).value = { formula: sumByKey("H", r) };
    ach.getCell(`G${r}`).value = { formula: sumByKey("I", r) };
    ach.getCell(`G${r}`).numFmt = moneyFmt;
    ach.getCell(`H${r}`).value = { formula: `IF(G${r}>=$B$4,"TERCAPAI","BELUM")` };
    ach.getCell(`I${r}`).value = {
      formula: `IF(G${r}>=$B$5,MIN(MAX(G${r}*$D$5,$E$5),$F$5),IF(G${r}>=$B$4,MIN(MAX(G${r}*$D$4,$E$4),$F$4),0))`,
    };
    ach.getCell(`I${r}`).numFmt = moneyFmt;
  });

  const achLast = 7 + achKeys.length;
  const achTotal = achLast + 1;
  ach.getCell(`E${achTotal}`).value = "TOTAL";
  ach.getCell(`F${achTotal}`).value = { formula: achKeys.length ? `SUM(F8:F${achLast})` : "0" };
  ach.getCell(`G${achTotal}`).value = { formula: achKeys.length ? `SUM(G8:G${achLast})` : "0" };
  ach.getCell(`G${achTotal}`).numFmt = moneyFmt;
  ach.getCell(`I${achTotal}`).value = { formula: achKeys.length ? `SUM(I8:I${achLast})` : "0" };
  ach.getCell(`I${achTotal}`).numFmt = moneyFmt;
  ach.getRow(achTotal).font = { bold: true };

  ach.columns = [
    { width: 20 },
    { width: 18 },
    { width: 18 },
    { width: 14 },
    { width: 28 },
    { width: 16 },
    { width: 16 },
    { width: 12 },
    { width: 16 },
  ];

  return wb.xlsx.writeBuffer();
};

const COLUMNS = [
  { key: "NO", label: "No", width: 48, sortable: false },
  { key: "BillCode", label: "BILLING CODE" },
  { key: "Tanggal_Transaksi", label: "DATE", date: true },
  { key: "ID_STORE", label: "STORE" },
  { key: "BRAND", label: "BRAND" },
  { key: "PLU", label: "PLU" },
  { key: "ARTICLE", label: "ARTICLE" },
  { key: "STYLE", label: "STYLE" },
  { key: "DESKRIPSI", label: "DESC" },
  { key: "Net", label: "NET", num: true },
];

const compareRows = (a, b, key, dir) => {
  const mult = dir === "asc" ? 1 : -1;
  if (key === "Net") {
    return (Number(a.Net || 0) - Number(b.Net || 0)) * mult;
  }
  const va = String(a[key] ?? "").trim();
  const vb = String(b[key] ?? "").trim();
  return va.localeCompare(vb, "id-ID", { numeric: true, sensitivity: "base" }) * mult;
};

const RegSalesKonsinyasiPage = () => {
  const tableRef = useRef(null);
  const [sm, setSm] = useState(false);
  const [fromDate, setFromDate] = useState(monthStartYmd());
  const [toDate, setToDate] = useState(todayYmd());
  const [brandId, setBrandId] = useState("ALL");
  const [storeId, setStoreId] = useState("ALL");
  const [storeOpts, setStoreOpts] = useState([ALL_OPT]);
  const [activeBrand, setActiveBrand] = useState("");
  const [sortKey, setSortKey] = useState("Tanggal_Transaksi");
  const [sortDir, setSortDir] = useState("desc");
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportBrands, setExportBrands] = useState([ALL_OPT]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const opts = await regionalLookupOptions("store", { parentId: "" });
      if (cancelled) return;
      const clean = (opts || []).filter(
        (o) =>
          o?.value &&
          String(o.value).toUpperCase() !== "ALL" &&
          !HIDDEN_STORES.has(String(o.value).toUpperCase())
      );
      setStoreOpts([ALL_OPT, ...clean]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "Net" || key === "Tanggal_Transaksi" ? "desc" : "asc");
    }
  };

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
        extractRows(res)
          .filter((r) => !HIDDEN_STORES.has(String(cellOf(r, "ID_STORE") || "").toUpperCase()))
          .map((r, i) => ({
            id: `${cellOf(r, "BillCode") || ""}-${cellOf(r, "PLU") || ""}-${i}`,
            NO: i + 1,
            BillCode: cellOf(r, "BillCode") ?? "",
            Tanggal_Transaksi: cellOf(r, "Tanggal_Transaksi") ?? "",
            ID_STORE: cellOf(r, "ID_STORE") ?? "",
            BRAND: String(cellOf(r, "BRAND") || brandId || "").toUpperCase(),
            PLU: cellOf(r, "PLU") ?? "",
            ARTICLE: cellOf(r, "ARTICLE") ?? "",
            STYLE: String(cellOf(r, "STYLE") || "").trim(),
            DESKRIPSI: cellOf(r, "DESKRIPSI") ?? "",
            Net: cellOf(r, "Net") ?? 0,
          }))
      );
      setExportBrands([ALL_OPT]);
      setLoaded(true);
    } catch (e) {
      setError(e?.message || "Gagal memuat");
      setRows([]);
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  }, [brandId, fromDate, storeId, toDate]);

  const kategoriOpts = useMemo(() => {
    const brands = [...new Set(rows.map((r) => String(r.BRAND || "").toUpperCase()).filter(Boolean))].sort();
    return [ALL_OPT, ...brands.map((b) => ({ value: b, label: b }))];
  }, [rows]);

  const onExportBrandChange = (selected) => {
    const list = Array.isArray(selected) ? selected : [];
    const pickedAll = list.some((o) => o.value === "ALL");
    const hadAll = exportBrands.some((o) => o.value === "ALL");
    if (!list.length || (pickedAll && !hadAll)) {
      setExportBrands([ALL_OPT]);
      return;
    }
    setExportBrands(list.filter((o) => o.value !== "ALL"));
  };

  const onExport = useCallback(async () => {
    const picked = exportBrands.map((o) => o.value);
    const useAll = !picked.length || picked.includes("ALL");
    const source = useAll
      ? rows
      : rows.filter((r) => picked.includes(String(r.BRAND || "").toUpperCase()));
    if (!source.length || exporting) {
      if (!source.length) setError("Tidak ada data untuk kategori yang dipilih");
      return;
    }
    setExporting(true);
    setError("");
    try {
      const buffer = await buildKonsinyasiWorkbook(source);
      const tag = useAll ? "ALL" : picked.join("-");
      saveXlsxFile(buffer, `Sales_Konsinyasi_${tag}_${fromDate}_${toDate}.xlsx`);
    } catch (e) {
      setError(e?.message || "Gagal export");
    } finally {
      setExporting(false);
    }
  }, [exportBrands, exporting, fromDate, rows, toDate]);

  const onExportManPower = useCallback(async () => {
    if (!fromDate || !toDate || exporting) return;
    setExporting(true);
    setError("");
    try {
      const res = await svc.list({
        from_date: fromDate,
        to_date: toDate,
        id_brand: "ALL",
        id_store: storeId || "ALL",
        tipe: "MANPOWER",
      });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat data Sales Man Power");
        return;
      }
      const picked = exportBrands.map((o) => o.value);
      const useAll = !picked.length || picked.includes("ALL");
      const raw = extractRows(res)
        .filter((r) => !HIDDEN_STORES.has(String(cellOf(r, "ID_STORE") || "").toUpperCase()))
        .map((r) => ({
          ID_STORE: cellOf(r, "ID_STORE") ?? "",
          TANGGAL: cellOf(r, "TANGGAL") ?? "",
          ID_SALES: cellOf(r, "ID_SALES") ?? "",
          NAMA_SALES: cellOf(r, "NAMA_SALES") ?? "",
          BRAND: String(cellOf(r, "BRAND") || "").toUpperCase(),
          STYLE: String(cellOf(r, "STYLE") || "").trim(),
          QTY: Number(cellOf(r, "QTY") || 0),
          NET: Number(cellOf(r, "NET") || 0),
        }));
      const source = useAll ? raw : raw.filter((r) => picked.includes(r.BRAND));
      if (!source.length) {
        setError("Tidak ada data Sales Man Power untuk filter yang dipilih");
        return;
      }
      const buffer = await buildManPowerWorkbook(source);
      const tag = useAll ? "ALL" : picked.join("-");
      saveXlsxFile(buffer, `Sales_Konsinyasi_ManPower_${tag}_${fromDate}_${toDate}.xlsx`);
    } catch (e) {
      setError(e?.message || "Gagal export Sales Man Power");
    } finally {
      setExporting(false);
    }
  }, [exportBrands, exporting, fromDate, storeId, toDate]);

  const brandGroups = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => {
      const brand = String(r.BRAND || "").toUpperCase() || "LAIN";
      if (!map.has(brand)) map.set(brand, []);
      map.get(brand).push(r);
    });
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([brand, items]) => ({
        brand,
        count: items.length,
        total: items.reduce((sum, r) => sum + Number(r.Net || 0), 0),
        rows: items.map((r, i) => ({ ...r, NO: i + 1 })),
      }));
  }, [rows]);

  useEffect(() => {
    if (!brandGroups.length) {
      setActiveBrand("");
      return;
    }
    setActiveBrand((prev) => (brandGroups.some((g) => g.brand === prev) ? prev : brandGroups[0].brand));
  }, [brandGroups]);

  const showBrandTabs = brandId === "ALL" && brandGroups.length > 0;
  const grandQty = brandGroups.reduce((sum, g) => sum + g.count, 0);
  const grandNet = brandGroups.reduce((sum, g) => sum + g.total, 0);
  const baseVisibleRows = useMemo(
    () =>
      showBrandTabs
        ? brandGroups.find((g) => g.brand === activeBrand)?.rows || []
        : rows,
    [activeBrand, brandGroups, rows, showBrandTabs]
  );
  const visibleRows = useMemo(() => {
    const copy = [...baseVisibleRows];
    if (sortKey) {
      copy.sort((a, b) => compareRows(a, b, sortKey, sortDir));
    }
    return copy.map((r, i) => ({ ...r, NO: i + 1 }));
  }, [baseVisibleRows, sortDir, sortKey]);

  const styleGroups = useMemo(() => {
    const map = new Map();
    baseVisibleRows.forEach((r) => {
      const style = String(r.STYLE || "").trim() || "TANPA STYLE";
      const cur = map.get(style) || { style, count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(r.Net || 0);
      map.set(style, cur);
    });
    return [...map.values()].sort((a, b) => b.total - a.total || a.style.localeCompare(b.style));
  }, [baseVisibleRows]);

  const totalNet = useMemo(
    () => visibleRows.reduce((sum, r) => sum + Number(r.Net || 0), 0),
    [visibleRows]
  );
  const scrollRevision = `${loading ? "loading" : "ready"}-${visibleRows.length}-${activeBrand}-${sortKey}-${sortDir}-${error || "ok"}`;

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
                    ? "Pilih brand dan tanggal lalu klik Cari"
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
                          value={BRAND_OPTS.find((o) => o.value === brandId) || ALL_OPT}
                          onChange={(o) => setBrandId(o?.value || "ALL")}
                        />
                      </li>
                      <li className="hrd-filter-select" style={{ minWidth: 160 }}>
                        <RSelect
                          className="hrd-filter-rselect"
                          styles={filterSelectStyles}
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
                  <div className="rsk-top">
                    <div className="rsk-top__main">
                      {showBrandTabs ? (
                        <div className="rsk-stats">
                        {brandGroups.map((g) => (
                          <div key={g.brand} className="rsk-stat">
                            <span className="rsk-stat__top">
                              <span className="rsk-stat__label">{g.brand}</span>
                              <span className="rsk-stat__qty">{g.count} qty</span>
                            </span>
                            <span className="rsk-stat__num">{fmtNum(g.total)}</span>
                          </div>
                        ))}
                        <div className="rsk-stat rsk-stat--total">
                          <span className="rsk-stat__top">
                            <span className="rsk-stat__label">Total Konsinyasi</span>
                            <span className="rsk-stat__qty">{grandQty} qty</span>
                          </span>
                          <span className="rsk-stat__num">{fmtNum(grandNet)}</span>
                        </div>
                        </div>
                      ) : null}
                    </div>
                    <div className="rsk-top__export">
                      <div className="hrd-filter-select" style={{ width: 240 }}>
                        <RSelect
                          className="hrd-filter-rselect"
                          styles={filterSelectStyles}
                          isMulti
                          placeholder="Kategori export"
                          options={kategoriOpts}
                          value={exportBrands}
                          onChange={onExportBrandChange}
                        />
                      </div>
                      <UncontrolledDropdown>
                        <DropdownToggle
                          tag="button"
                          type="button"
                          className="btn btn-primary btn-sm dropdown-toggle"
                          disabled={!rows.length || exporting || loading}
                        >
                          <Icon name="download" />
                          <span>{exporting ? "Export..." : "Export Excel"}</span>
                        </DropdownToggle>
                        <DropdownMenu end>
                          <DropdownItem onClick={onExport} disabled={!rows.length || exporting || loading}>
                            <Icon name="file-xls" className="me-1" />
                            <span>Export Sales</span>
                          </DropdownItem>
                          <DropdownItem onClick={onExportManPower} disabled={!rows.length || exporting || loading}>
                            <Icon name="users" className="me-1" />
                            <span>Export Sales Man Power</span>
                          </DropdownItem>
                        </DropdownMenu>
                      </UncontrolledDropdown>
                    </div>
                  </div>
                  {showBrandTabs ? (
                    <div className="rsk-pills" role="tablist">
                        {brandGroups.map((g) => (
                          <button
                            key={g.brand}
                            type="button"
                            role="tab"
                            aria-selected={activeBrand === g.brand}
                            className={`rsk-pill${activeBrand === g.brand ? " is-active" : ""}`}
                            onClick={() => setActiveBrand(g.brand)}
                          >
                            {g.brand}
                          </button>
                        ))}
                    </div>
                  ) : null}
                  {styleGroups.length > 0 ? (
                    <div className="mt-3">
                      <div className="text-soft small fw-semibold mb-2">Total by Style</div>
                      <div className="rsk-stats">
                        {styleGroups.map((sg) => (
                          <div key={sg.style} className="rsk-stat">
                            <span className="rsk-stat__top">
                              <span className="rsk-stat__label">{sg.style}</span>
                              <span className="rsk-stat__qty">{sg.count} qty</span>
                            </span>
                            <span className="rsk-stat__num">{fmtNum(sg.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div className="rds-table-wrap mt-3">
                    <table ref={tableRef} className="rds-table">
                      <thead>
                        <tr>
                          {COLUMNS.map((c) => {
                            const canSort = c.sortable !== false;
                            const active = canSort && sortKey === c.key;
                            return (
                              <th
                                key={c.key}
                                className={c.num ? "num" : ""}
                                style={{
                                  ...(c.width ? { width: c.width } : {}),
                                  ...(canSort ? { cursor: "pointer", userSelect: "none" } : {}),
                                }}
                                onClick={canSort ? () => toggleSort(c.key) : undefined}
                                title={canSort ? `Urutkan berdasarkan ${c.label}` : undefined}
                              >
                                {c.label}
                                {active ? (sortDir === "asc" ? " ▲" : " ▼") : ""}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.map((r) => (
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
                          <td colSpan={COLUMNS.length - 1} style={{ textAlign: "right", fontWeight: 700 }}>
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
                    <span>{visibleRows.length} qty</span>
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
