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
  createMutasi,
  createMutasiLine,
  deleteMutasiLine,
  getMutasi,
  getMutasiMeta,
  lookupMutasiArticles,
  lookupMutasiCabangs,
  lookupMutasiDivisis,
  lookupMutasiPlu,
  rejectMutasi,
  submitMutasi,
  updateMutasiLine,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const emptyLine = {
  id: null,
  plu: "",
  deskripsi: "",
  idSatuan: "",
  satuan: "",
  qtyKirim: "",
  hargaBeli: "",
  roll: "",
  keterangan: "",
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

const ScmMutasiOutFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [objectId, setObjectId] = useState("2");
  const [idArticle, setIdArticle] = useState("");
  const [articleLabel, setArticleLabel] = useState("");
  const [idCabang, setIdCabang] = useState("");
  const [cabangLabel, setCabangLabel] = useState("");
  const [idDivisi, setIdDivisi] = useState("");
  const [divisiLabel, setDivisiLabel] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [mutasi, setMutasi] = useState(null);
  const [lines, setLines] = useState([]);
  const [lineForm, setLineForm] = useState(emptyLine);
  const [lineOpen, setLineOpen] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [lineSaving, setLineSaving] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMode, setActionMode] = useState(null);
  const [actionNotes, setActionNotes] = useState("");
  const [error, setError] = useState(null);
  const [lineError, setLineError] = useState(null);

  useEffect(() => {
    getMutasiMeta()
      .then((body) => setMeta(body?.data || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    setLoading(true);
    getMutasi(id)
      .then((body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "Mutasi tidak ditemukan." });
          return;
        }
        if (!hasFlag(row, "canEdit", "can_edit")) {
          navigate(appPath(`/admin/scm/md/mutasi-out/${row.id}`), { replace: true });
          return;
        }
        setMutasi(row);
        setLines(getLines(row));
      })
      .catch((err) => {
        if (active) setError(err || { message: "Mutasi gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const applyPayload = (row) => {
    setMutasi(row);
    setLines(getLines(row));
  };

  const onCreate = async (event) => {
    event.preventDefault();
    if (!idArticle || !idCabang || !idDivisi || !keterangan.trim()) {
      setError({
        errors: {
          ...(!idArticle ? { noArticle: ["Pilih article."] } : {}),
          ...(!idCabang ? { kodeCabang: ["Pilih cabang."] } : {}),
          ...(!idDivisi ? { kodeDivisi: ["Pilih divisi."] } : {}),
          ...(!keterangan.trim() ? { keterangan: ["Keterangan wajib."] } : {}),
        },
      });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await createMutasi({
        objectId: Number(objectId),
        idArticle: Number(idArticle),
        idCabang: Number(idCabang),
        idDivisi: Number(idDivisi),
        keterangan: keterangan.trim(),
      });
      navigate(appPath(`/admin/scm/md/mutasi-out/${res?.data?.id}/edit`), { replace: true });
    } catch (err) {
      setError(err || { message: "Mutasi gagal dibuat." });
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
      idSatuan: line.idSatuan != null ? String(line.idSatuan) : "",
      satuan: line.satuan || line.namaSatuan || "",
      qtyKirim: line.qtyKirim != null ? String(line.qtyKirim) : "",
      hargaBeli: line.hargaBeli != null ? String(line.hargaBeli) : "",
      roll: line.roll != null ? String(line.roll) : "",
      keterangan: line.keterangan || "",
    });
    setLineError(null);
    setLineOpen(true);
  };

  const onPickPlu = (opt) => {
    setLineForm((prev) => ({
      ...prev,
      plu: opt.value || opt.plu || "",
      deskripsi: opt.deskripsi || prev.deskripsi,
      idSatuan: opt.idSatuan != null ? String(opt.idSatuan) : prev.idSatuan,
      satuan: opt.namaSatuan || prev.satuan,
      hargaBeli: opt.hargaBeli != null ? String(opt.hargaBeli) : prev.hargaBeli,
      qtyKirim: opt.sisa != null && !prev.qtyKirim ? String(opt.sisa) : prev.qtyKirim,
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
      idSatuan: Number(lineForm.idSatuan),
      qtyKirim: Number(lineForm.qtyKirim),
      hargaBeli: Number(lineForm.hargaBeli),
      roll: lineForm.roll !== "" ? Number(lineForm.roll) : null,
      keterangan: lineForm.keterangan.trim() || null,
    };
    try {
      const res = lineForm.id
        ? await updateMutasiLine(id, lineForm.id, payload)
        : await createMutasiLine(id, payload);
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
      const res = await deleteMutasiLine(id, lineId);
      applyPayload(res?.data || {});
    } catch (err) {
      setLineError(err || { message: "Detail gagal dihapus." });
    }
  };

  const runAction = async () => {
    if (!isEdit || !actionMode) return;
    setActionBusy(true);
    setError(null);
    try {
      const body = { notes: actionNotes.trim() };
      const res = actionMode === "submit" ? await submitMutasi(id, body) : await rejectMutasi(id, body);
      navigate(appPath(`/admin/scm/md/mutasi-out/${id}`), {
        replace: true,
        state: { flash: res?.message },
      });
    } catch (err) {
      setError(err || { message: "Aksi gagal." });
    } finally {
      setActionBusy(false);
    }
  };

  const title = isEdit ? `Ubah Mutasi${mutasi?.noMutasi ? ` ${mutasi.noMutasi}` : ""}` : "Tambah Mutasi Out";
  const listPath = appPath("/admin/scm/md/mutasi-out");
  const jenisList = meta?.jenisList || [
    { value: 2, label: "Tekstil" },
    { value: 3, label: "Aksesoris" },
  ];
  const canEdit = hasFlag(mutasi, "canEdit", "can_edit");
  const canSubmit = hasFlag(mutasi, "canSubmit", "can_submit");
  const canReject = hasFlag(mutasi, "canReject", "can_reject");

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
                  {isEdit ? "Kelola detail PLU mutasi, lalu submit." : "Buat header mutasi dari article, cabang, dan divisi."}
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
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Jenis *</label>
                        <select className="form-control" value={objectId} onChange={(e) => setObjectId(e.target.value)}>
                          {jenisList.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(error, "objectId") ? (
                          <span className="invalid">{fieldMessage(error, "objectId")}</span>
                        ) : null}
                      </div>
                    </Col>
                    <Col md="8">
                      <LookupField
                        label="Article"
                        required
                        value={idArticle}
                        display={articleLabel || idArticle}
                        placeholder="Cari no article..."
                        error={fieldMessage(error, "noArticle") || fieldMessage(error, "idArticle")}
                        onSearch={(term) => lookupMutasiArticles(term)}
                        onPick={(opt) => {
                          setIdArticle(String(opt.value || opt.idArticle || ""));
                          setArticleLabel(opt.label || opt.noArticle || String(opt.value));
                        }}
                        onClear={() => {
                          setIdArticle("");
                          setArticleLabel("");
                        }}
                      />
                    </Col>
                    <Col md="6">
                      <LookupField
                        label="Cabang"
                        required
                        value={idCabang}
                        display={cabangLabel || idCabang}
                        placeholder="Cari cabang..."
                        error={fieldMessage(error, "kodeCabang") || fieldMessage(error, "idCabang")}
                        onSearch={(term) => lookupMutasiCabangs(term)}
                        onPick={(opt) => {
                          setIdCabang(String(opt.value || opt.idCabang || ""));
                          setCabangLabel(opt.label || opt.namaCabang || String(opt.value));
                        }}
                        onClear={() => {
                          setIdCabang("");
                          setCabangLabel("");
                        }}
                      />
                    </Col>
                    <Col md="6">
                      <LookupField
                        label="Divisi"
                        required
                        value={idDivisi}
                        display={divisiLabel || idDivisi}
                        placeholder="Cari divisi..."
                        error={fieldMessage(error, "kodeDivisi") || fieldMessage(error, "idDivisi")}
                        onSearch={(term) => lookupMutasiDivisis(term)}
                        onPick={(opt) => {
                          setIdDivisi(String(opt.value || opt.idDivisi || ""));
                          setDivisiLabel(opt.label || opt.namaDivisi || String(opt.value));
                        }}
                        onClear={() => {
                          setIdDivisi("");
                          setDivisiLabel("");
                        }}
                      />
                    </Col>
                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Keterangan *</label>
                        <textarea
                          className={`form-control${fieldMessage(error, "keterangan") ? " error" : ""}`}
                          rows={2}
                          value={keterangan}
                          onChange={(e) => setKeterangan(e.target.value)}
                          required
                        />
                        {fieldMessage(error, "keterangan") ? (
                          <span className="invalid">{fieldMessage(error, "keterangan")}</span>
                        ) : null}
                      </div>
                    </Col>
                  </Row>
                  <div className="mt-3">
                    <Button color="primary" type="submit" disabled={saving}>
                      {saving ? "Membuat..." : "Buat Mutasi"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          {!loading && isEdit && mutasi ? (
            <Row className="g-gs">
              <Col lg="8">
                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-3">Header</h6>
                    {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                    <Row className="g-3">
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">No Mutasi</label>
                          <input className="form-control" value={mutasi.noMutasi || ""} readOnly disabled />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Status</label>
                          <input className="form-control" value={mutasi.statusName || ""} readOnly disabled />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Article</label>
                          <input className="form-control" value={mutasi.noArticle || ""} readOnly disabled />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Jenis</label>
                          <input className="form-control" value={mutasi.jenisLabel || ""} readOnly disabled />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Cabang</label>
                          <input
                            className="form-control"
                            value={
                              mutasi.kodeCabang
                                ? `${mutasi.kodeCabang}${mutasi.namaCabang ? ` — ${mutasi.namaCabang}` : ""}`
                                : mutasi.namaCabang || ""
                            }
                            readOnly
                            disabled
                          />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Divisi</label>
                          <input className="form-control" value={mutasi.namaDivisi || ""} readOnly disabled />
                        </div>
                      </Col>
                      <Col md="12">
                        <div className="form-group">
                          <label className="form-label">Keterangan</label>
                          <textarea className="form-control" rows={2} value={mutasi.keterangan || ""} readOnly disabled />
                        </div>
                      </Col>
                    </Row>

                    <div className="mt-3 d-flex flex-wrap" style={{ gap: 8 }}>
                      {canSubmit ? (
                        <Button
                          color="success"
                          type="button"
                          disabled={actionBusy}
                          onClick={() => {
                            setActionMode("submit");
                            setActionNotes("Submit");
                          }}
                        >
                          Submit
                        </Button>
                      ) : null}
                      {canReject ? (
                        <Button
                          color="danger"
                          outline
                          type="button"
                          disabled={actionBusy}
                          onClick={() => {
                            setActionMode("reject");
                            setActionNotes("");
                          }}
                        >
                          Reject / Koreksi
                        </Button>
                      ) : null}
                    </div>

                    {actionMode ? (
                      <div className="border rounded p-3 mt-3 bg-lighter">
                        <h6 className="title mb-2">{actionMode === "submit" ? "Submit Mutasi" : "Reject / Koreksi"}</h6>
                        <div className="form-group">
                          <label className="form-label">Catatan{actionMode === "reject" ? " *" : ""}</label>
                          <textarea
                            className="form-control"
                            rows={2}
                            value={actionNotes}
                            onChange={(e) => setActionNotes(e.target.value)}
                          />
                        </div>
                        <div className="d-flex" style={{ gap: 8 }}>
                          <Button color={actionMode === "submit" ? "success" : "danger"} size="sm" disabled={actionBusy} onClick={runAction}>
                            {actionBusy ? "Memproses..." : "Ya, lanjut"}
                          </Button>
                          <Button color="light" outline size="sm" disabled={actionBusy} onClick={() => setActionMode(null)}>
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                {canEdit ? (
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
                                onSearch={(term) => lookupMutasiPlu({ q: term })}
                                onPick={onPickPlu}
                                onClear={() =>
                                  setLineForm((prev) => ({
                                    ...prev,
                                    plu: "",
                                    deskripsi: "",
                                    idSatuan: "",
                                    satuan: "",
                                    hargaBeli: "",
                                  }))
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
                              </div>
                            </Col>
                            <Col md="3">
                              <div className="form-group">
                                <label className="form-label">Qty Kirim *</label>
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  className={`form-control${fieldMessage(lineError, "qtyKirim") ? " error" : ""}`}
                                  value={lineForm.qtyKirim}
                                  onChange={(e) => setLineForm((prev) => ({ ...prev, qtyKirim: e.target.value }))}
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
                                  value={lineForm.hargaBeli}
                                  onChange={(e) => setLineForm((prev) => ({ ...prev, hargaBeli: e.target.value }))}
                                  required
                                />
                              </div>
                            </Col>
                            <Col md="3">
                              <div className="form-group">
                                <label className="form-label">Satuan</label>
                                <input className="form-control" value={lineForm.satuan} readOnly disabled />
                                {fieldMessage(lineError, "idSatuan") ? (
                                  <span className="invalid">{fieldMessage(lineError, "idSatuan")}</span>
                                ) : null}
                              </div>
                            </Col>
                            <Col md="3">
                              <div className="form-group">
                                <label className="form-label">Roll</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  className="form-control"
                                  value={lineForm.roll}
                                  onChange={(e) => setLineForm((prev) => ({ ...prev, roll: e.target.value }))}
                                />
                              </div>
                            </Col>
                            <Col md="12">
                              <div className="form-group">
                                <label className="form-label">Keterangan</label>
                                <input
                                  className="form-control"
                                  value={lineForm.keterangan}
                                  onChange={(e) => setLineForm((prev) => ({ ...prev, keterangan: e.target.value }))}
                                />
                              </div>
                            </Col>
                          </Row>
                          <div className="mt-3 d-flex" style={{ gap: 8 }}>
                            <Button color="primary" type="submit" size="sm" disabled={lineSaving || !lineForm.idSatuan}>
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
                              <span className="tb-sub">{formatNumberId(line.qtyKirim)}</span>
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
                ) : null}
              </Col>
              <Col lg="4">
                <div className="card card-bordered">
                  <div className="card-inner">
                    <h6 className="title mb-3">Ringkasan</h6>
                    <div className="nk-data data-list">
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Total Qty</span>
                          <span className="data-value">{formatNumberId(mutasi.totalQty)}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Net Total</span>
                          <span className="data-value">{formatNumberId(mutasi.netTotal)}</span>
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

export default ScmMutasiOutFormPage;
