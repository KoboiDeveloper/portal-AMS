import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Col, Row } from "reactstrap";
import Head from "../../../../../layout/head/Head";
import Content from "../../../../../layout/content/Content";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  DataTable,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
} from "../../../../../components/Component";
import { appPath } from "../../../../../lib/paths";
import {
  createFobPo,
  createFobPoLine,
  deleteFobPoLine,
  getFobPo,
  koreksiFobPo,
  lookupFobPoArticles,
  submitFobPo,
  updateFobPo,
  updateFobPoLine,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const emptyLine = {
  id: null,
  kodeWarna: "",
  kodeSize: "",
  qtyOrder: "",
};

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const formatNumberId = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
};

const getLines = (row) => {
  if (!row) return [];
  if (Array.isArray(row.lines)) return row.lines;
  if (Array.isArray(row.details)) return row.details;
  return [];
};

const hasFlag = (row, ...keys) => keys.some((k) => Boolean(row?.[k]));

const LookupField = ({ label, value, display, placeholder, onSearch, onPick, onClear, error, disabled, required }) => {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    if (!open || disabled) return undefined;
    const term = q.trim();
    if (term.length < 1) {
      setOptions([]);
      return undefined;
    }
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      onSearch(term)
        .then((body) => {
          if (!active) return;
          setOptions(Array.isArray(body?.data) ? body.data : []);
        })
        .catch(() => {
          if (active) setOptions([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, open, disabled, onSearch]);

  return (
    <div className="form-group" ref={wrapRef}>
      <label className="form-label">
        {label}
        {required ? " *" : ""}
      </label>
      {value ? (
        <div className="d-flex align-items-center">
          <input className="form-control" value={display || value} readOnly disabled={disabled} />
          {!disabled ? (
            <Button
              type="button"
              color="light"
              outline
              className="btn-icon ms-1"
              onClick={() => {
                onClear();
                setQ("");
                setOptions([]);
                setOpen(true);
              }}
              title="Ganti"
            >
              <Icon name="cross" />
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="position-relative">
          <input
            className={`form-control${error ? " error" : ""}`}
            value={q}
            disabled={disabled}
            placeholder={placeholder || "Ketik untuk mencari..."}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            autoComplete="off"
          />
          {open && !disabled ? (
            <div
              className="dropdown-menu show w-100"
              style={{ maxHeight: 220, overflowY: "auto", position: "absolute", zIndex: 20 }}
            >
              {loading ? <div className="dropdown-item text-soft">Mencari...</div> : null}
              {!loading && options.length === 0 && q.trim() ? (
                <div className="dropdown-item text-soft">Tidak ada hasil.</div>
              ) : null}
              {options.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  className="dropdown-item"
                  onClick={() => {
                    onPick(opt);
                    setQ("");
                    setOpen(false);
                  }}
                >
                  {opt.label || opt.value}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}
      {error ? <span className="invalid">{error}</span> : null}
    </div>
  );
};

const ScmPoFobFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [noArticle, setNoArticle] = useState("");
  const [articleLabel, setArticleLabel] = useState("");
  const [po, setPo] = useState(null);
  const [header, setHeader] = useState({
    qtyOrder: "",
    harga: "",
    diskon: "0",
    isPpn: false,
    isppn: "0",
    kodeTerm: "",
    syaratBayar: "",
    tanggalKirim: "",
    tanggalRealisasi: "",
    keterangan: "",
  });
  const [lines, setLines] = useState([]);
  const [lineForm, setLineForm] = useState(emptyLine);
  const [lineOpen, setLineOpen] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [lineSaving, setLineSaving] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState(null);
  const [lineError, setLineError] = useState(null);

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    setLoading(true);
    getFobPo(id)
      .then((body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "PO FOB tidak ditemukan." });
          return;
        }
        if (!hasFlag(row, "canEdit", "can_edit")) {
          navigate(appPath(`/admin/scm/md/po-fob/${row.id}`), { replace: true });
          return;
        }
        applyPayload(row);
      })
      .catch((err) => {
        if (active) setError(err || { message: "PO FOB gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const applyPayload = (row) => {
    setPo(row);
    setHeader({
      qtyOrder: row.qtyOrder != null ? String(row.qtyOrder) : "",
      harga: row.harga != null ? String(row.harga) : "",
      diskon: row.diskon != null ? String(row.diskon) : "0",
      isPpn: Boolean(row.isPpn),
      isppn: row.isppn != null ? String(row.isppn) : "0",
      kodeTerm: row.kodeTerm || "",
      syaratBayar: row.syaratBayar || "",
      tanggalKirim: row.tanggalKirim ? String(row.tanggalKirim).slice(0, 10) : "",
      tanggalRealisasi: row.tanggalRealisasi ? String(row.tanggalRealisasi).slice(0, 10) : "",
      keterangan: row.keterangan || "",
    });
    setLines(getLines(row));
  };

  const onCreate = async (event) => {
    event.preventDefault();
    if (!noArticle) {
      setError({ errors: { noArticle: ["Pilih article."] } });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await createFobPo({ noArticle });
      navigate(appPath(`/admin/scm/md/po-fob/${res?.data?.id}/edit`), { replace: true });
    } catch (err) {
      setError(err || { message: "PO FOB gagal dibuat." });
      setSaving(false);
    }
  };

  const onSaveHeader = async (event) => {
    event.preventDefault();
    if (!isEdit) return;
    setSaving(true);
    setError(null);
    try {
      const res = await updateFobPo(id, {
        qtyOrder: Number(header.qtyOrder),
        harga: Number(header.harga),
        diskon: Number(header.diskon) || 0,
        isPpn: header.isPpn,
        isppn: Number(header.isppn) || 0,
        kodeTerm: header.kodeTerm.trim(),
        syaratBayar: header.syaratBayar.trim(),
        tanggalKirim: header.tanggalKirim,
        tanggalRealisasi: header.tanggalRealisasi || null,
        keterangan: header.keterangan.trim() || null,
      });
      applyPayload(res?.data || {});
    } catch (err) {
      setError(err || { message: "Header gagal disimpan." });
    } finally {
      setSaving(false);
    }
  };

  const openNewLine = () => {
    setLineForm(emptyLine);
    setLineError(null);
    setLineOpen(true);
  };

  const openEditLine = (line) => {
    setLineForm({
      id: line.id,
      kodeWarna: line.kodeWarna || "",
      kodeSize: line.kodeSize || "",
      qtyOrder: line.qtyOrder != null ? String(line.qtyOrder) : "",
    });
    setLineError(null);
    setLineOpen(true);
  };

  const onSaveLine = async (event) => {
    event.preventDefault();
    if (!isEdit) return;
    setLineSaving(true);
    setLineError(null);
    const payload = {
      kodeWarna: lineForm.kodeWarna.trim(),
      kodeSize: lineForm.kodeSize.trim(),
      qtyOrder: Number(lineForm.qtyOrder),
    };
    try {
      const res = lineForm.id
        ? await updateFobPoLine(id, lineForm.id, payload)
        : await createFobPoLine(id, payload);
      applyPayload(res?.data || {});
      setLineOpen(false);
      setLineForm(emptyLine);
    } catch (err) {
      setLineError(err || { message: "Detail gagal disimpan." });
    } finally {
      setLineSaving(false);
    }
  };

  const onDeleteLine = async (lineId) => {
    if (!window.confirm("Hapus baris detail ini?")) return;
    try {
      const res = await deleteFobPoLine(id, lineId);
      applyPayload(res?.data || {});
    } catch (err) {
      setLineError(err || { message: "Detail gagal dihapus." });
    }
  };

  const onSubmit = async () => {
    setActionBusy(true);
    setError(null);
    try {
      const res = await submitFobPo(id, { notes: "Submit" });
      navigate(appPath(`/admin/scm/md/po-fob/${id}`), { replace: true, state: { flash: res?.message } });
    } catch (err) {
      setError(err || { message: "Submit gagal." });
    } finally {
      setActionBusy(false);
    }
  };

  const onKoreksi = async () => {
    const notes = window.prompt("Catatan koreksi:");
    if (notes == null) return;
    if (!String(notes).trim()) {
      setError({ message: "Catatan koreksi wajib." });
      return;
    }
    setActionBusy(true);
    setError(null);
    try {
      const res = await koreksiFobPo(id, { notes: String(notes).trim() });
      navigate(appPath(`/admin/scm/md/po-fob/${id}`), { replace: true, state: { flash: res?.message } });
    } catch (err) {
      setError(err || { message: "Koreksi gagal." });
    } finally {
      setActionBusy(false);
    }
  };

  const title = isEdit ? `Ubah PO FOB${po?.noPo ? ` ${po.noPo}` : ""}` : "Tambah PO FOB";
  const listPath = appPath("/admin/scm/md/po-fob");
  const canSubmit = hasFlag(po, "canSubmit", "can_submit");
  const canKoreksi = hasFlag(po, "canKoreksi", "can_koreksi");

  return (
    <>
      <Head title={title} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {title}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">
                  {isEdit ? "Ubah header dan detail warna/size PO FOB." : "Buat PO FOB dari article siap FOB."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={listPath}>
                <Icon name="arrow-left" />
                <span>Daftar</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}

          {!loading && !isEdit ? (
            <div className="card card-bordered">
              <div className="card-inner">
                {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                <form onSubmit={onCreate}>
                  <Row className="g-3">
                    <Col md="8">
                      <LookupField
                        label="No Article"
                        required
                        value={noArticle}
                        display={articleLabel || noArticle}
                        placeholder="Cari article siap FOB..."
                        error={fieldMessage(error, "noArticle")}
                        onSearch={(term) => lookupFobPoArticles(term)}
                        onPick={(opt) => {
                          setNoArticle(opt.value || opt.noArticle || "");
                          setArticleLabel(opt.label || opt.noArticle || opt.value);
                        }}
                        onClear={() => {
                          setNoArticle("");
                          setArticleLabel("");
                        }}
                      />
                    </Col>
                  </Row>
                  <div className="mt-3">
                    <Button color="primary" type="submit" disabled={saving || !noArticle}>
                      {saving ? "Membuat..." : "Buat PO FOB"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          {!loading && isEdit && po ? (
            <Row className="g-gs">
              <Col lg="8">
                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-3">Header</h6>
                    {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                    <form onSubmit={onSaveHeader}>
                      <Row className="g-3">
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label">No PO</label>
                            <input className="form-control" value={po.noPo || ""} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label">Article</label>
                            <input className="form-control" value={po.noArticle || ""} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label">Status</label>
                            <input className="form-control" value={po.statusName || ""} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group">
                            <label className="form-label">Qty Order *</label>
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              className={`form-control${fieldMessage(error, "qtyOrder") ? " error" : ""}`}
                              value={header.qtyOrder}
                              onChange={(e) => setHeader((prev) => ({ ...prev, qtyOrder: e.target.value }))}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group">
                            <label className="form-label">Harga *</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className={`form-control${fieldMessage(error, "harga") ? " error" : ""}`}
                              value={header.harga}
                              onChange={(e) => setHeader((prev) => ({ ...prev, harga: e.target.value }))}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group">
                            <label className="form-label">Diskon % *</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="form-control"
                              value={header.diskon}
                              onChange={(e) => setHeader((prev) => ({ ...prev, diskon: e.target.value }))}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group">
                            <label className="form-label">PPN</label>
                            <select
                              className="form-control"
                              value={header.isPpn ? "1" : "0"}
                              onChange={(e) => setHeader((prev) => ({ ...prev, isPpn: e.target.value === "1" }))}
                            >
                              <option value="0">Tidak</option>
                              <option value="1">Ya</option>
                            </select>
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group">
                            <label className="form-label">Rate PPN *</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="form-control"
                              value={header.isppn}
                              onChange={(e) => setHeader((prev) => ({ ...prev, isppn: e.target.value }))}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group">
                            <label className="form-label">Kode Term *</label>
                            <input
                              className={`form-control${fieldMessage(error, "kodeTerm") ? " error" : ""}`}
                              value={header.kodeTerm}
                              onChange={(e) => setHeader((prev) => ({ ...prev, kodeTerm: e.target.value }))}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Syarat Bayar *</label>
                            <input
                              className={`form-control${fieldMessage(error, "syaratBayar") ? " error" : ""}`}
                              value={header.syaratBayar}
                              onChange={(e) => setHeader((prev) => ({ ...prev, syaratBayar: e.target.value }))}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label">Tgl Kirim *</label>
                            <input
                              type="date"
                              className={`form-control${fieldMessage(error, "tanggalKirim") ? " error" : ""}`}
                              value={header.tanggalKirim}
                              onChange={(e) => setHeader((prev) => ({ ...prev, tanggalKirim: e.target.value }))}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label">Tgl Realisasi</label>
                            <input
                              type="date"
                              className="form-control"
                              value={header.tanggalRealisasi}
                              onChange={(e) => setHeader((prev) => ({ ...prev, tanggalRealisasi: e.target.value }))}
                            />
                          </div>
                        </Col>
                        <Col md="12">
                          <div className="form-group">
                            <label className="form-label">Keterangan</label>
                            <input
                              className="form-control"
                              value={header.keterangan}
                              onChange={(e) => setHeader((prev) => ({ ...prev, keterangan: e.target.value }))}
                            />
                          </div>
                        </Col>
                      </Row>
                      <div className="mt-3 d-flex flex-wrap" style={{ gap: 8 }}>
                        <Button color="primary" type="submit" size="sm" disabled={saving}>
                          {saving ? "Menyimpan..." : "Simpan Header"}
                        </Button>
                        {canSubmit ? (
                          <Button color="success" type="button" size="sm" disabled={actionBusy} onClick={onSubmit}>
                            {actionBusy ? "Memproses..." : "Submit"}
                          </Button>
                        ) : null}
                        {canKoreksi ? (
                          <Button color="warning" type="button" size="sm" disabled={actionBusy} onClick={onKoreksi}>
                            Koreksi
                          </Button>
                        ) : null}
                      </div>
                    </form>
                  </div>
                </div>

                <DataTable className="scm-master-list">
                  <div className="card-inner py-2 d-flex align-items-center justify-content-between">
                    <h6 className="title mb-0">Detail Warna / Size</h6>
                    <Button color="primary" size="sm" onClick={openNewLine}>
                      <Icon name="plus" />
                      <span>Tambah Detail</span>
                    </Button>
                  </div>
                  {lineError?.message && !lineError?.errors ? (
                    <div className="card-inner py-2">
                      <div className="alert alert-danger mb-0 py-2">{lineError.message}</div>
                    </div>
                  ) : null}
                  {lineOpen ? (
                    <div className="card-inner border-top">
                      <form onSubmit={onSaveLine}>
                        <Row className="g-3">
                          <Col md="4">
                            <div className="form-group">
                              <label className="form-label">Kode Warna *</label>
                              <input
                                className={`form-control${fieldMessage(lineError, "kodeWarna") ? " error" : ""}`}
                                value={lineForm.kodeWarna}
                                onChange={(e) => setLineForm((prev) => ({ ...prev, kodeWarna: e.target.value }))}
                                required
                              />
                            </div>
                          </Col>
                          <Col md="4">
                            <div className="form-group">
                              <label className="form-label">Kode Size *</label>
                              <input
                                className={`form-control${fieldMessage(lineError, "kodeSize") ? " error" : ""}`}
                                value={lineForm.kodeSize}
                                onChange={(e) => setLineForm((prev) => ({ ...prev, kodeSize: e.target.value }))}
                                required
                              />
                            </div>
                          </Col>
                          <Col md="4">
                            <div className="form-group">
                              <label className="form-label">Qty *</label>
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                className={`form-control${fieldMessage(lineError, "qtyOrder") ? " error" : ""}`}
                                value={lineForm.qtyOrder}
                                onChange={(e) => setLineForm((prev) => ({ ...prev, qtyOrder: e.target.value }))}
                                required
                              />
                            </div>
                          </Col>
                        </Row>
                        <div className="mt-3 d-flex" style={{ gap: 8 }}>
                          <Button color="primary" type="submit" size="sm" disabled={lineSaving}>
                            {lineSaving ? "Menyimpan..." : lineForm.id ? "Update Detail" : "Tambah Detail"}
                          </Button>
                          <Button
                            color="light"
                            outline
                            type="button"
                            size="sm"
                            onClick={() => {
                              setLineOpen(false);
                              setLineForm(emptyLine);
                              setLineError(null);
                            }}
                          >
                            Batal
                          </Button>
                        </div>
                      </form>
                    </div>
                  ) : null}
                  <div className="table-responsive">
                    <DataTableBody compact>
                      <DataTableHead>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Warna</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Size</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Qty</span>
                        </DataTableRow>
                        <DataTableRow className="nk-tb-col-tools text-end">
                          <span className="sub-text">Aksi</span>
                        </DataTableRow>
                      </DataTableHead>
                      {lines.length === 0 ? (
                        <DataTableItem>
                          <DataTableRow>
                            <span className="text-soft">Belum ada detail.</span>
                          </DataTableRow>
                        </DataTableItem>
                      ) : null}
                      {lines.map((line) => (
                        <DataTableItem key={line.id}>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">
                              {line.kodeWarna || "—"}
                              {line.namaWarna ? ` — ${line.namaWarna}` : ""}
                            </span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">
                              {line.kodeSize || "—"}
                              {line.namaSize ? ` — ${line.namaSize}` : ""}
                            </span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.qtyOrder)}</span>
                          </DataTableRow>
                          <DataTableRow className="nk-tb-col-tools text-end">
                            <ul className="nk-tb-actions gx-1 justify-content-end">
                              <li>
                                <button type="button" className="btn btn-trigger btn-icon" title="Ubah" onClick={() => openEditLine(line)}>
                                  <Icon name="edit" />
                                </button>
                              </li>
                              <li>
                                <button type="button" className="btn btn-trigger btn-icon" title="Hapus" onClick={() => onDeleteLine(line.id)}>
                                  <Icon name="trash" />
                                </button>
                              </li>
                            </ul>
                          </DataTableRow>
                        </DataTableItem>
                      ))}
                    </DataTableBody>
                  </div>
                </DataTable>
              </Col>
              <Col lg="4">
                <div className="card card-bordered">
                  <div className="card-inner">
                    <h6 className="title mb-3">Ringkasan</h6>
                    <div className="nk-data data-list">
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Supplier</span>
                          <span className="data-value">{po.namaSupplier || "—"}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Brand</span>
                          <span className="data-value">{po.namaBrand || po.kodeBrand || "—"}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Grand Total</span>
                          <span className="data-value">{formatNumberId(po.grandTotal)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmPoFobFormPage;
