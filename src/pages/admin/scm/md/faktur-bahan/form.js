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
  createFakturBahan,
  createFakturBahanLine,
  deleteFakturBahanLine,
  getFakturBahan,
  getFakturBahanMeta,
  lookupFakturBahanPlu,
  submitFakturBahan,
  updateFakturBahan,
  updateFakturBahanLine,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const emptyLine = {
  id: null,
  plu: "",
  deskripsi: "",
  qty: "",
  harga: "",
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

const ScmFakturBahanFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [noArticle, setNoArticle] = useState("");
  const [kodeSupplier, setKodeSupplier] = useState("");
  const [isPpn, setIsPpn] = useState(true);
  const [diskon, setDiskon] = useState("0");
  const [keterangan, setKeterangan] = useState("");
  const [faktur, setFaktur] = useState(null);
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
    getFakturBahanMeta()
      .then((body) => setMeta(body?.data || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    setLoading(true);
    getFakturBahan(id)
      .then((body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "Faktur bahan tidak ditemukan." });
          return;
        }
        if (!hasFlag(row, "canEdit", "can_edit")) {
          navigate(appPath(`/admin/scm/md/faktur-bahan/${row.id}`), { replace: true });
          return;
        }
        applyHeader(row);
      })
      .catch((err) => {
        if (active) setError(err || { message: "Faktur bahan gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const applyHeader = (row) => {
    setFaktur(row);
    setNoArticle(row.noArticle || "");
    setKodeSupplier(row.kodeSupplier || "");
    setIsPpn(Boolean(row.isPpn));
    setDiskon(row.diskon != null ? String(row.diskon) : "0");
    setKeterangan(row.keterangan || "");
    setLines(getLines(row));
  };

  const onCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await createFakturBahan({
        noArticle: noArticle.trim(),
        kodeSupplier,
        isPpn,
        diskon: Number(diskon) || 0,
        keterangan: keterangan.trim() || null,
      });
      navigate(appPath(`/admin/scm/md/faktur-bahan/${res?.data?.id}/edit`), { replace: true });
    } catch (err) {
      setError(err || { message: "Faktur bahan gagal dibuat." });
      setSaving(false);
    }
  };

  const onSaveHeader = async (event) => {
    event.preventDefault();
    if (!isEdit) return;
    setSaving(true);
    setError(null);
    try {
      const res = await updateFakturBahan(id, {
        noArticle: noArticle.trim(),
        kodeSupplier,
        isPpn,
        diskon: Number(diskon) || 0,
        keterangan: keterangan.trim() || null,
      });
      applyHeader(res?.data || {});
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
      plu: line.plu || "",
      deskripsi: line.deskripsi || "",
      qty: line.qty != null ? String(line.qty) : "",
      harga: line.harga != null ? String(line.harga) : "",
    });
    setLineError(null);
    setLineOpen(true);
  };

  const onPickPlu = (opt) => {
    setLineForm((prev) => ({
      ...prev,
      plu: opt.value || opt.plu || "",
      deskripsi: opt.deskripsi || prev.deskripsi,
      harga: opt.hargaBeli != null ? String(opt.hargaBeli) : prev.harga,
    }));
  };

  const onSaveLine = async (event) => {
    event.preventDefault();
    if (!isEdit) return;
    setLineSaving(true);
    setLineError(null);
    const payload = {
      plu: lineForm.plu.trim(),
      deskripsi: lineForm.deskripsi.trim(),
      qty: Number(lineForm.qty),
      harga: Number(lineForm.harga),
    };
    try {
      const res = lineForm.id
        ? await updateFakturBahanLine(id, lineForm.id, payload)
        : await createFakturBahanLine(id, payload);
      applyHeader(res?.data || {});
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
      const res = await deleteFakturBahanLine(id, lineId);
      applyHeader(res?.data || {});
    } catch (err) {
      setLineError(err || { message: "Detail gagal dihapus." });
    }
  };

  const onSubmit = async () => {
    if (!isEdit) return;
    setActionBusy(true);
    setError(null);
    try {
      const res = await submitFakturBahan(id, { notes: "Submit" });
      navigate(appPath(`/admin/scm/md/faktur-bahan/${id}`), {
        replace: true,
        state: { flash: res?.message },
      });
    } catch (err) {
      setError(err || { message: "Submit gagal." });
    } finally {
      setActionBusy(false);
    }
  };

  const title = isEdit ? `Ubah Faktur${faktur?.noFaktur ? ` ${faktur.noFaktur}` : ""}` : "Tambah Faktur Bahan";
  const listPath = appPath("/admin/scm/md/faktur-bahan");
  const supplierList = meta?.supplierList || [];
  const canSubmit = hasFlag(faktur, "canSubmit", "can_submit");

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
                <p className="mb-0">{isEdit ? "Ubah header dan detail PLU faktur bahan." : "Buat faktur bahan baru."}</p>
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
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">No Article *</label>
                        <input
                          className={`form-control${fieldMessage(error, "noArticle") ? " error" : ""}`}
                          value={noArticle}
                          onChange={(e) => setNoArticle(e.target.value)}
                          required
                        />
                        {fieldMessage(error, "noArticle") ? <span className="invalid">{fieldMessage(error, "noArticle")}</span> : null}
                      </div>
                    </Col>
                    <Col md="5">
                      <div className="form-group">
                        <label className="form-label">Supplier *</label>
                        <select
                          className={`form-control${fieldMessage(error, "kodeSupplier") ? " error" : ""}`}
                          value={kodeSupplier}
                          onChange={(e) => setKodeSupplier(e.target.value)}
                          required
                        >
                          <option value="">Pilih supplier</option>
                          {supplierList.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </Col>
                    <Col md="3">
                      <div className="form-group">
                        <label className="form-label">Diskon</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="form-control"
                          value={diskon}
                          onChange={(e) => setDiskon(e.target.value)}
                        />
                      </div>
                    </Col>
                    <Col md="3">
                      <div className="form-group">
                        <label className="form-label">PPN *</label>
                        <select className="form-control" value={isPpn ? "1" : "0"} onChange={(e) => setIsPpn(e.target.value === "1")}>
                          <option value="1">Ya</option>
                          <option value="0">Tidak</option>
                        </select>
                      </div>
                    </Col>
                    <Col md="9">
                      <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-control" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
                      </div>
                    </Col>
                  </Row>
                  <div className="mt-3">
                    <Button color="primary" type="submit" disabled={saving || !kodeSupplier}>
                      {saving ? "Membuat..." : "Buat Faktur"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          {!loading && isEdit && faktur ? (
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
                            <label className="form-label">No Faktur</label>
                            <input className="form-control" value={faktur.noFaktur || ""} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label">Status</label>
                            <input className="form-control" value={faktur.statusName || ""} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label">No Article *</label>
                            <input
                              className={`form-control${fieldMessage(error, "noArticle") ? " error" : ""}`}
                              value={noArticle}
                              onChange={(e) => setNoArticle(e.target.value)}
                              required
                            />
                          </div>
                        </Col>
                        <Col md="5">
                          <div className="form-group">
                            <label className="form-label">Supplier *</label>
                            <select
                              className="form-control"
                              value={kodeSupplier}
                              onChange={(e) => setKodeSupplier(e.target.value)}
                              required
                            >
                              <option value="">Pilih supplier</option>
                              {supplierList.map((item) => (
                                <option key={item.value} value={item.value}>
                                  {item.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group">
                            <label className="form-label">Diskon</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="form-control"
                              value={diskon}
                              onChange={(e) => setDiskon(e.target.value)}
                            />
                          </div>
                        </Col>
                        <Col md="2">
                          <div className="form-group">
                            <label className="form-label">PPN</label>
                            <select className="form-control" value={isPpn ? "1" : "0"} onChange={(e) => setIsPpn(e.target.value === "1")}>
                              <option value="1">Ya</option>
                              <option value="0">Tidak</option>
                            </select>
                          </div>
                        </Col>
                        <Col md="12">
                          <div className="form-group">
                            <label className="form-label">Keterangan</label>
                            <input className="form-control" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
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
                      </div>
                    </form>
                  </div>
                </div>

                <DataTable className="scm-master-list">
                  <div className="card-inner py-2 d-flex align-items-center justify-content-between">
                    <h6 className="title mb-0">Detail PLU</h6>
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
                            <LookupField
                              label="PLU"
                              required
                              value={lineForm.plu}
                              display={lineForm.plu}
                              placeholder="Cari PLU..."
                              error={fieldMessage(lineError, "plu")}
                              onSearch={(term) => lookupFakturBahanPlu(term)}
                              onPick={onPickPlu}
                              onClear={() => setLineForm((prev) => ({ ...prev, plu: "", deskripsi: "", harga: "" }))}
                            />
                          </Col>
                          <Col md="8">
                            <div className="form-group">
                              <label className="form-label">Deskripsi *</label>
                              <input
                                className="form-control"
                                value={lineForm.deskripsi}
                                onChange={(e) => setLineForm((prev) => ({ ...prev, deskripsi: e.target.value }))}
                                required
                              />
                            </div>
                          </Col>
                          <Col md="3">
                            <div className="form-group">
                              <label className="form-label">Qty *</label>
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                className="form-control"
                                value={lineForm.qty}
                                onChange={(e) => setLineForm((prev) => ({ ...prev, qty: e.target.value }))}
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
                                className="form-control"
                                value={lineForm.harga}
                                onChange={(e) => setLineForm((prev) => ({ ...prev, harga: e.target.value }))}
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
                            <span className="text-soft">Belum ada detail.</span>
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
                            <span className="tb-sub">{formatNumberId(line.qty)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.harga)}</span>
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
                          <span className="data-label">Total Qty</span>
                          <span className="data-value">{formatNumberId(faktur.totalQty)}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Total</span>
                          <span className="data-value">{formatNumberId(faktur.totalHarga)}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">PPN</span>
                          <span className="data-value">{formatNumberId(faktur.ppn)}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Grand Total</span>
                          <span className="data-value">{formatNumberId(faktur.grandTotal)}</span>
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

export default ScmFakturBahanFormPage;
