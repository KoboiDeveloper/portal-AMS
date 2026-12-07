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
  cancelPurchase,
  createPurchase,
  createPurchaseLine,
  deletePurchaseLine,
  getPurchase,
  getPurchaseMeta,
  lookupPurchaseArticles,
  lookupPurchasePlu,
  lookupPurchasePluDetail,
  lookupPurchaseSuppliers,
  submitPurchase,
  updatePurchase,
  updatePurchaseLine,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const emptyHeader = {
  objectId: "2",
  noArticle: "",
  kodeSupplier: "",
  supplierLabel: "",
  kodeCabang: "",
  kodeTerm: "",
  syaratBayar: "",
  diskon: "0",
  isPpn: true,
  qcExt: "0",
  tanggalKirim: "",
  tanggalShipping: "",
  tanggalQc: "",
  notes: "",
};

const emptyLine = {
  id: null,
  plu: "",
  deskripsi: "",
  satuan: "",
  qtyPesan: "",
  hargaBeli: "",
  noArticle: "",
};

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const formatNumberId = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
};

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
        <div className="d-flex align-items-center g-1">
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

const ScmPurchaseFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(emptyHeader);
  const [confirmArticle, setConfirmArticle] = useState("");
  const [po, setPo] = useState(null);
  const [lines, setLines] = useState([]);
  const [lineForm, setLineForm] = useState(emptyLine);
  const [lineOpen, setLineOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lineSaving, setLineSaving] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMode, setActionMode] = useState(null);
  const [actionNotes, setActionNotes] = useState("");
  const [error, setError] = useState(null);
  const [lineError, setLineError] = useState(null);

  useEffect(() => {
    let active = true;
    getPurchaseMeta()
      .then((body) => {
        if (active) setMeta(body?.data || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isEdit) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError(null);
    getPurchase(id)
      .then((body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "PO tidak ditemukan." });
          return;
        }
        if (!row.canEdit) {
          navigate(appPath(`/admin/scm/transaction/purchases/${row.id}`), { replace: true });
          return;
        }
        setPo(row);
        setForm({
          objectId: String(row.objectId || "2"),
          noArticle: row.noArticle || "",
          kodeSupplier: row.kodeSupplier || "",
          supplierLabel: row.kodeSupplier
            ? `${row.kodeSupplier}${row.supplierName ? ` — ${row.supplierName}` : ""}`
            : "",
          kodeCabang: row.kodeCabang || "",
          kodeTerm: row.kodeTerm || "",
          syaratBayar: row.syaratBayar || "",
          diskon: row.diskon != null ? String(row.diskon) : "0",
          isPpn: !!row.isPpn,
          qcExt: row.qcExt != null ? String(row.qcExt) : "0",
          tanggalKirim: row.tanggalKirim || "",
          tanggalShipping: row.tanggalShipping || "",
          tanggalQc: row.tanggalQc || "",
          notes: row.notes || "",
        });
        setConfirmArticle(row.noArticle || "");
        setLines(Array.isArray(row.lines) ? row.lines : []);
      })
      .catch((err) => {
        if (active) setError(err || { message: "PO gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const isTextile = String(form.objectId) === "2";
  const isAccessories = String(form.objectId) === "3";
  const jenisList = meta?.jenisList || [];
  const termList = meta?.termList || [];
  const cabangList = meta?.cabangList || [];
  const qcOptions = (meta?.qcOptions || []).filter((opt) => (isAccessories ? opt.value === "3" : opt.value !== "3"));

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const onObjectChange = (value) => {
    setForm((prev) => ({
      ...prev,
      objectId: value,
      qcExt: value === "3" ? "3" : prev.qcExt === "3" ? "0" : prev.qcExt,
      tanggalQc: value === "3" ? "" : prev.tanggalQc,
      tanggalShipping: value === "3" ? "" : prev.tanggalShipping,
    }));
  };

  const applyPoPayload = (row) => {
    setPo(row);
    setLines(Array.isArray(row.lines) ? row.lines : []);
    setForm((prev) => ({
      ...prev,
      noArticle: row.noArticle || prev.noArticle,
      kodeSupplier: row.kodeSupplier || prev.kodeSupplier,
      supplierLabel: row.kodeSupplier
        ? `${row.kodeSupplier}${row.supplierName ? ` — ${row.supplierName}` : ""}`
        : prev.supplierLabel,
      kodeCabang: row.kodeCabang || prev.kodeCabang,
      kodeTerm: row.kodeTerm || prev.kodeTerm,
      syaratBayar: row.syaratBayar || "",
      diskon: row.diskon != null ? String(row.diskon) : prev.diskon,
      isPpn: !!row.isPpn,
      qcExt: row.qcExt != null ? String(row.qcExt) : prev.qcExt,
      tanggalKirim: row.tanggalKirim || "",
      tanggalShipping: row.tanggalShipping || "",
      tanggalQc: row.tanggalQc || "",
      notes: row.notes || "",
      objectId: String(row.objectId || prev.objectId),
    }));
  };

  const buildHeaderBody = () => ({
    objectId: Number(form.objectId),
    noArticle: form.noArticle.trim(),
    kodeSupplier: form.kodeSupplier.trim(),
    kodeCabang: form.kodeCabang,
    kodeTerm: form.kodeTerm,
    syaratBayar: form.syaratBayar.trim(),
    diskon: Number(form.diskon || 0),
    isPpn: !!form.isPpn,
    qcExt: Number(isAccessories ? 3 : form.qcExt),
    tanggalKirim: form.tanggalKirim || null,
    tanggalShipping: isTextile ? form.tanggalShipping || null : null,
    tanggalQc: isTextile ? form.tanggalQc || null : null,
    notes: form.notes.trim(),
  });

  const onSubmitHeader = async (event) => {
    event.preventDefault();
    setError(null);
    if (!isEdit && form.noArticle.trim() !== confirmArticle.trim()) {
      setError({ errors: { noArticle: ["Confirm No Article harus sama."] } });
      return;
    }
    setSaving(true);
    try {
      const body = buildHeaderBody();
      if (isEdit) {
        const res = await updatePurchase(id, body);
        applyPoPayload(res?.data || {});
      } else {
        const res = await createPurchase(body);
        const created = res?.data;
        navigate(appPath(`/admin/scm/transaction/purchases/${created.id}/edit`), { replace: true });
        return;
      }
    } catch (err) {
      setError(err || { message: "PO gagal disimpan." });
    } finally {
      setSaving(false);
    }
  };

  const openNewLine = () => {
    setLineForm({
      ...emptyLine,
      noArticle: isAccessories ? "" : form.noArticle,
    });
    setLineError(null);
    setLineOpen(true);
  };

  const openEditLine = (line) => {
    setLineForm({
      id: line.id,
      plu: line.plu || "",
      deskripsi: line.deskripsi || "",
      satuan: line.satuan || "",
      qtyPesan: line.qtyPesan != null ? String(line.qtyPesan) : "",
      hargaBeli: line.hargaBeli != null ? String(line.hargaBeli) : "",
      noArticle: line.noArticle || form.noArticle || "",
    });
    setLineError(null);
    setLineOpen(true);
  };

  const onPickPlu = async (opt) => {
    setLineForm((prev) => ({
      ...prev,
      plu: opt.value,
      deskripsi: opt.deskripsi || prev.deskripsi,
    }));
    try {
      const body = await lookupPurchasePluDetail(opt.value);
      const detail = body?.data;
      if (!detail) return;
      setLineForm((prev) => ({
        ...prev,
        plu: detail.plu || prev.plu,
        deskripsi: detail.deskripsi || prev.deskripsi,
        satuan: detail.satuan || "",
        hargaBeli: detail.hargaBeli != null ? String(detail.hargaBeli) : prev.hargaBeli,
      }));
    } catch {
      /* ignore */
    }
  };

  const onSaveLine = async (event) => {
    event.preventDefault();
    if (!isEdit) return;
    setLineSaving(true);
    setLineError(null);
    const payload = {
      plu: lineForm.plu.trim(),
      deskripsi: lineForm.deskripsi.trim(),
      qtyPesan: Number(lineForm.qtyPesan),
      hargaBeli: Number(lineForm.hargaBeli),
      noArticle: (lineForm.noArticle || form.noArticle || "").trim() || null,
    };
    try {
      const res = lineForm.id
        ? await updatePurchaseLine(id, lineForm.id, payload)
        : await createPurchaseLine(id, payload);
      applyPoPayload(res?.data || {});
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
    setLineError(null);
    try {
      const res = await deletePurchaseLine(id, lineId);
      applyPoPayload(res?.data || {});
    } catch (err) {
      setLineError(err || { message: "Detail gagal dihapus." });
    }
  };

  const openAction = (mode) => {
    setActionMode(mode);
    setActionNotes(mode === "submit" ? "Submit" : "");
    setError(null);
  };

  const runAction = async () => {
    if (!isEdit || !actionMode) return;
    setActionBusy(true);
    setError(null);
    try {
      const body = { notes: actionNotes.trim() };
      const res =
        actionMode === "submit" ? await submitPurchase(id, body) : await cancelPurchase(id, body);
      setActionMode(null);
      setActionNotes("");
      navigate(appPath(`/admin/scm/transaction/purchases/${id}`), {
        replace: true,
        state: { flash: res?.message },
      });
    } catch (err) {
      setError(err || { message: "Aksi gagal." });
    } finally {
      setActionBusy(false);
    }
  };

  const title = isEdit ? `Ubah PO${po?.noPo ? ` ${po.noPo}` : ""}` : "Tambah Purchase Order";
  const listPath = appPath("/admin/scm/transaction/purchases");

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
                  {isEdit
                    ? "Ubah header dan kelola detail PLU (status draft/open)."
                    : "Isi header PO. Setelah simpan, lanjut tambah detail PLU."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {isEdit && po?.id ? (
                  <Link className="btn btn-outline-light bg-white me-1" to={appPath(`/admin/scm/transaction/purchases/${po.id}`)}>
                    <Icon name="eye" />
                    <span>Lihat</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={listPath}>
                  <Icon name="arrow-left" />
                  <span>Daftar</span>
                </Link>
              </div>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading ? (
            <Row className="g-gs">
              <Col lg={isEdit ? "8" : "12"}>
                <div className="card card-bordered">
                  <div className="card-inner">
                    <h6 className="title mb-3">Header</h6>
                    {po?.rejectReason ? (
                      <div className="alert alert-warning py-2">
                        Reject{po.rejectedBy ? ` dari ${po.rejectedBy}` : ""}: {po.rejectReason}
                      </div>
                    ) : null}
                    {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                    <form onSubmit={onSubmitHeader}>
                      <Row className="g-4">
                        {isEdit ? (
                          <Col md="6">
                            <div className="form-group">
                              <label className="form-label">No PO</label>
                              <input className="form-control" value={po?.noPo || ""} readOnly disabled />
                            </div>
                          </Col>
                        ) : null}
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Jenis PO *</label>
                            <select
                              className={`form-control${fieldMessage(error, "objectId") ? " error" : ""}`}
                              value={form.objectId}
                              disabled={isEdit}
                              onChange={(e) => onObjectChange(e.target.value)}
                              required
                            >
                              {jenisList.map((item) => (
                                <option key={item.value} value={item.value}>
                                  {item.label}
                                </option>
                              ))}
                            </select>
                            {fieldMessage(error, "objectId") ? <span className="invalid">{fieldMessage(error, "objectId")}</span> : null}
                          </div>
                        </Col>
                        <Col md="6">
                          <LookupField
                            label="No Article"
                            required
                            value={form.noArticle}
                            display={form.noArticle}
                            placeholder="Cari no article..."
                            error={fieldMessage(error, "noArticle")}
                            onSearch={(q) => lookupPurchaseArticles(q)}
                            onPick={(opt) => {
                              setField("noArticle", opt.value);
                              if (!isEdit) setConfirmArticle(opt.value);
                            }}
                            onClear={() => {
                              setField("noArticle", "");
                              if (!isEdit) setConfirmArticle("");
                            }}
                          />
                        </Col>
                        {!isEdit ? (
                          <Col md="6">
                            <div className="form-group">
                              <label className="form-label">Confirm No Article *</label>
                              <input
                                className={`form-control${fieldMessage(error, "noArticle") ? " error" : ""}`}
                                value={confirmArticle}
                                onChange={(e) => setConfirmArticle(e.target.value)}
                                required
                                autoComplete="off"
                              />
                            </div>
                          </Col>
                        ) : null}
                        <Col md="6">
                          <LookupField
                            label="Supplier"
                            required
                            value={form.kodeSupplier}
                            display={form.supplierLabel || form.kodeSupplier}
                            placeholder="Cari supplier..."
                            error={fieldMessage(error, "kodeSupplier")}
                            onSearch={(q) => lookupPurchaseSuppliers(q)}
                            onPick={(opt) => {
                              setForm((prev) => ({
                                ...prev,
                                kodeSupplier: opt.value,
                                supplierLabel: opt.label || opt.value,
                              }));
                            }}
                            onClear={() => setForm((prev) => ({ ...prev, kodeSupplier: "", supplierLabel: "" }))}
                          />
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Tempat Pengiriman *</label>
                            <select
                              className={`form-control${fieldMessage(error, "kodeCabang") ? " error" : ""}`}
                              value={form.kodeCabang}
                              onChange={(e) => setField("kodeCabang", e.target.value)}
                              required
                            >
                              <option value="">Pilih</option>
                              {cabangList.map((item) => (
                                <option key={item.value} value={item.value}>
                                  {item.label}
                                </option>
                              ))}
                            </select>
                            {fieldMessage(error, "kodeCabang") ? <span className="invalid">{fieldMessage(error, "kodeCabang")}</span> : null}
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Metode Bayar *</label>
                            <select
                              className={`form-control${fieldMessage(error, "kodeTerm") ? " error" : ""}`}
                              value={form.kodeTerm}
                              onChange={(e) => setField("kodeTerm", e.target.value)}
                              required
                            >
                              <option value="">Pilih</option>
                              {termList.map((item) => (
                                <option key={item.value} value={item.value}>
                                  {item.label}
                                </option>
                              ))}
                            </select>
                            {fieldMessage(error, "kodeTerm") ? <span className="invalid">{fieldMessage(error, "kodeTerm")}</span> : null}
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Termin / Syarat Bayar</label>
                            <input
                              className="form-control"
                              value={form.syaratBayar}
                              onChange={(e) => setField("syaratBayar", e.target.value)}
                              autoComplete="off"
                            />
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Tanggal Kirim *</label>
                            <input
                              type="date"
                              className={`form-control${fieldMessage(error, "tanggalKirim") ? " error" : ""}`}
                              value={form.tanggalKirim}
                              onChange={(e) => setField("tanggalKirim", e.target.value)}
                              required
                            />
                            {fieldMessage(error, "tanggalKirim") ? (
                              <span className="invalid">{fieldMessage(error, "tanggalKirim")}</span>
                            ) : null}
                          </div>
                        </Col>
                        {isTextile ? (
                          <>
                            <Col md="6">
                              <div className="form-group">
                                <label className="form-label">Tanggal Shipping *</label>
                                <input
                                  type="date"
                                  className={`form-control${fieldMessage(error, "tanggalShipping") ? " error" : ""}`}
                                  value={form.tanggalShipping}
                                  onChange={(e) => setField("tanggalShipping", e.target.value)}
                                  required
                                />
                                {fieldMessage(error, "tanggalShipping") ? (
                                  <span className="invalid">{fieldMessage(error, "tanggalShipping")}</span>
                                ) : null}
                              </div>
                            </Col>
                            <Col md="6">
                              <div className="form-group">
                                <label className="form-label">Tanggal Inspect *</label>
                                <input
                                  type="date"
                                  className={`form-control${fieldMessage(error, "tanggalQc") ? " error" : ""}`}
                                  value={form.tanggalQc}
                                  onChange={(e) => setField("tanggalQc", e.target.value)}
                                  required
                                />
                                {fieldMessage(error, "tanggalQc") ? (
                                  <span className="invalid">{fieldMessage(error, "tanggalQc")}</span>
                                ) : null}
                              </div>
                            </Col>
                            <Col md="6">
                              <div className="form-group">
                                <label className="form-label">Inspect *</label>
                                <select
                                  className={`form-control${fieldMessage(error, "qcExt") ? " error" : ""}`}
                                  value={form.qcExt}
                                  onChange={(e) => setField("qcExt", e.target.value)}
                                  required
                                >
                                  {qcOptions.map((item) => (
                                    <option key={item.value} value={item.value}>
                                      {item.label}
                                    </option>
                                  ))}
                                </select>
                                {fieldMessage(error, "qcExt") ? <span className="invalid">{fieldMessage(error, "qcExt")}</span> : null}
                              </div>
                            </Col>
                          </>
                        ) : null}
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Diskon (%) *</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className={`form-control${fieldMessage(error, "diskon") ? " error" : ""}`}
                              value={form.diskon}
                              onChange={(e) => setField("diskon", e.target.value)}
                              required
                            />
                            {fieldMessage(error, "diskon") ? <span className="invalid">{fieldMessage(error, "diskon")}</span> : null}
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">PPN</label>
                            <div className="custom-control custom-switch">
                              <input
                                type="checkbox"
                                className="custom-control-input"
                                id="po-is-ppn"
                                checked={!!form.isPpn}
                                onChange={(e) => setField("isPpn", e.target.checked)}
                              />
                              <label className="custom-control-label" htmlFor="po-is-ppn">
                                {form.isPpn ? "Ya (11%)" : "Tidak"}
                              </label>
                            </div>
                          </div>
                        </Col>
                        <Col md="12">
                          <div className="form-group">
                            <label className="form-label">Notes</label>
                            <textarea
                              className="form-control"
                              rows={2}
                              value={form.notes}
                              onChange={(e) => setField("notes", e.target.value)}
                            />
                          </div>
                        </Col>
                      </Row>
                      <div className="mt-4 d-flex flex-wrap align-items-center" style={{ gap: 8 }}>
                        <Button color="primary" type="submit" disabled={saving || actionBusy}>
                          {saving ? "Menyimpan..." : isEdit ? "Simpan Header" : "Simpan & Lanjut Detail"}
                        </Button>
                        {isEdit && po?.canSubmit ? (
                          <Button color="success" type="button" disabled={actionBusy} onClick={() => openAction("submit")}>
                            Submit
                          </Button>
                        ) : null}
                        {isEdit && po?.canCancel ? (
                          <Button color="danger" outline type="button" disabled={actionBusy} onClick={() => openAction("cancel")}>
                            Cancel PO
                          </Button>
                        ) : null}
                      </div>
                    </form>

                    {actionMode ? (
                      <div className="border rounded p-3 mt-3 bg-lighter">
                        <h6 className="title mb-2">{actionMode === "submit" ? "Submit PO" : "Cancel PO"}</h6>
                        <p className="text-soft small mb-2">
                          {actionMode === "submit"
                            ? "PO akan masuk alur approval berikutnya."
                            : "PO akan dibatalkan (status Canceled)."}
                        </p>
                        <div className="form-group">
                          <label className="form-label">Catatan</label>
                          <textarea
                            className="form-control"
                            rows={2}
                            value={actionNotes}
                            onChange={(e) => setActionNotes(e.target.value)}
                            placeholder={actionMode === "cancel" ? "Alasan cancel (opsional)" : "Catatan submit"}
                          />
                        </div>
                        <div className="d-flex" style={{ gap: 8 }}>
                          <Button color={actionMode === "submit" ? "success" : "danger"} size="sm" disabled={actionBusy} onClick={runAction}>
                            {actionBusy ? "Memproses..." : "Ya, lanjut"}
                          </Button>
                          <Button
                            color="light"
                            outline
                            size="sm"
                            disabled={actionBusy}
                            onClick={() => {
                              setActionMode(null);
                              setActionNotes("");
                            }}
                          >
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                {isEdit ? (
                  <DataTable className="scm-master-list mt-3">
                    <div className="card-inner py-2 d-flex align-items-center justify-content-between">
                      <h6 className="title mb-0">Detail PLU</h6>
                      <Button color="primary" size="sm" onClick={openNewLine} disabled={!form.kodeSupplier}>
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
                              <LookupField
                                label="PLU"
                                required
                                value={lineForm.plu}
                                display={lineForm.plu}
                                placeholder="Cari PLU supplier..."
                                error={fieldMessage(lineError, "plu")}
                                disabled={!form.kodeSupplier}
                                onSearch={(q) => lookupPurchasePlu(form.kodeSupplier, q)}
                                onPick={onPickPlu}
                                onClear={() =>
                                  setLineForm((prev) => ({ ...prev, plu: "", deskripsi: "", satuan: "", hargaBeli: "" }))
                                }
                              />
                            </Col>
                            <Col md="8">
                              <div className="form-group">
                                <label className="form-label">Deskripsi *</label>
                                <input
                                  className={`form-control${fieldMessage(lineError, "deskripsi") ? " error" : ""}`}
                                  value={lineForm.deskripsi}
                                  onChange={(e) => setLineForm((prev) => ({ ...prev, deskripsi: e.target.value }))}
                                  required
                                />
                                {fieldMessage(lineError, "deskripsi") ? (
                                  <span className="invalid">{fieldMessage(lineError, "deskripsi")}</span>
                                ) : null}
                              </div>
                            </Col>
                            {isAccessories ? (
                              <Col md="4">
                                <div className="form-group">
                                  <label className="form-label">No Article Detail *</label>
                                  <input
                                    className={`form-control${fieldMessage(lineError, "noArticle") ? " error" : ""}`}
                                    value={lineForm.noArticle}
                                    onChange={(e) => setLineForm((prev) => ({ ...prev, noArticle: e.target.value }))}
                                    required
                                  />
                                  {fieldMessage(lineError, "noArticle") ? (
                                    <span className="invalid">{fieldMessage(lineError, "noArticle")}</span>
                                  ) : null}
                                </div>
                              </Col>
                            ) : null}
                            <Col md="2">
                              <div className="form-group">
                                <label className="form-label">Satuan</label>
                                <input className="form-control" value={lineForm.satuan || ""} readOnly disabled />
                              </div>
                            </Col>
                            <Col md="3">
                              <div className="form-group">
                                <label className="form-label">Qty Pesan *</label>
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  className={`form-control${fieldMessage(lineError, "qtyPesan") ? " error" : ""}`}
                                  value={lineForm.qtyPesan}
                                  onChange={(e) => setLineForm((prev) => ({ ...prev, qtyPesan: e.target.value }))}
                                  required
                                />
                                {fieldMessage(lineError, "qtyPesan") ? (
                                  <span className="invalid">{fieldMessage(lineError, "qtyPesan")}</span>
                                ) : null}
                              </div>
                            </Col>
                            <Col md="3">
                              <div className="form-group">
                                <label className="form-label">Harga *</label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  className={`form-control${fieldMessage(lineError, "hargaBeli") ? " error" : ""}`}
                                  value={lineForm.hargaBeli}
                                  onChange={(e) => setLineForm((prev) => ({ ...prev, hargaBeli: e.target.value }))}
                                  required
                                />
                                {fieldMessage(lineError, "hargaBeli") ? (
                                  <span className="invalid">{fieldMessage(lineError, "hargaBeli")}</span>
                                ) : null}
                              </div>
                            </Col>
                          </Row>
                          <div className="mt-3 d-flex g-2">
                            <Button color="primary" type="submit" size="sm" disabled={lineSaving}>
                              {lineSaving ? "Menyimpan..." : lineForm.id ? "Update Detail" : "Tambah Detail"}
                            </Button>
                            <Button
                              color="light"
                              outline
                              type="button"
                              size="sm"
                              className="ms-1"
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
                          <DataTableRow className="scm-col-plu">
                            <span className="sub-text">PLU</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-nama">
                            <span className="sub-text">Deskripsi</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Qty</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Harga</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Subtotal</span>
                          </DataTableRow>
                          <DataTableRow className="nk-tb-col-tools text-end">
                            <span className="sub-text">Aksi</span>
                          </DataTableRow>
                        </DataTableHead>
                        {lines.length === 0 ? (
                          <DataTableItem>
                            <DataTableRow>
                              <span className="text-soft">Belum ada detail. Tambah PLU setelah header tersimpan.</span>
                            </DataTableRow>
                          </DataTableItem>
                        ) : null}
                        {lines.map((line) => (
                          <DataTableItem key={line.id}>
                            <DataTableRow className="scm-col-plu">
                              <span className="tb-sub">{line.plu || "—"}</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-nama">
                              <span className="tb-sub">{line.deskripsi || "—"}</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="tb-sub">{formatNumberId(line.qtyPesan)}</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="tb-sub">{formatNumberId(line.hargaBeli)}</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="tb-sub">{formatNumberId(line.subtotal)}</span>
                            </DataTableRow>
                            <DataTableRow className="nk-tb-col-tools text-end">
                              <ul className="nk-tb-actions gx-1 justify-content-end">
                                <li>
                                  <button type="button" className="btn btn-trigger btn-icon" title="Ubah" onClick={() => openEditLine(line)}>
                                    <Icon name="edit" />
                                  </button>
                                </li>
                                <li>
                                  <button
                                    type="button"
                                    className="btn btn-trigger btn-icon"
                                    title="Hapus"
                                    onClick={() => onDeleteLine(line.id)}
                                  >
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
                ) : null}
              </Col>

              {isEdit ? (
                <Col lg="4">
                  <div className="card card-bordered">
                    <div className="card-inner">
                      <h6 className="title mb-3">Ringkasan</h6>
                      <div className="nk-data data-list">
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Status</span>
                            <span className="data-value">{po?.statusName || "—"}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Total Harga</span>
                            <span className="data-value">{formatNumberId(po?.totalHarga)}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Diskon</span>
                            <span className="data-value">{formatNumberId(po?.totalDiskon)}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">DPP</span>
                            <span className="data-value">{formatNumberId(po?.dpp)}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">PPN</span>
                            <span className="data-value">{formatNumberId(po?.ppn)}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Grand Total</span>
                            <span className="data-value">{formatNumberId(po?.grandTotal)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Col>
              ) : null}
            </Row>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmPurchaseFormPage;
