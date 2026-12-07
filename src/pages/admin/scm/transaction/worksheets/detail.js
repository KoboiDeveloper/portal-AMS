import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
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
  cancelWorksheet,
  closeWorksheet,
  createWorksheetLog,
  createWorksheetSample,
  createWorksheetSampleProcess,
  deleteWorksheetFile,
  downloadWorksheetFile,
  getWorksheet,
  getWorksheetFoto,
  getWorksheetMeta,
  koreksiWorksheet,
  submitWorksheetSourcing,
  updateWorksheetSample,
  updateWorksheetSampleProcess,
  uploadWorksheetFile,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const DEFAULT_SAMPLE_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "approve", label: "Approve" },
  { value: "revisi", label: "Revisi" },
  { value: "rejected", label: "Rejected" },
];

const DEFAULT_SAMPLE_PROCESS_STATUSES = [
  { value: "open", label: "Open" },
  { value: "proses_realisasi", label: "Proses Realisasi" },
  { value: "closed", label: "Closed" },
];

const emptySampleForm = {
  kodeSupplier: "",
  estDateSample: "",
  tglKirimSupplier: "",
  catatan: "",
};

const emptyRealisasiForm = {
  realisasiDateSample: "",
  status: "draft",
  catatan: "",
  tglKirimSupplier: "",
  tglDeliverySupplier: "",
};

const emptyFileForm = {
  file: null,
  description: "",
};

const emptyProcessForm = {
  sampleNumber: "",
  processtypeId: "",
  tglTerima: "",
  estDate: "",
  picName: "",
  catatan: "",
};

const emptyProcessRealisasiForm = {
  realisasiDate: "",
  status: "open",
  catatan: "",
};

const formatDate = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 16).replace("T", " ");
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: String(value).length > 10 ? "2-digit" : undefined,
    minute: String(value).length > 10 ? "2-digit" : undefined,
  }).format(ts);
};

const InfoItem = ({ label, value }) => (
  <div className="data-item">
    <div className="data-col">
      <span className="data-label">{label}</span>
      <span className="data-value">{value || "—"}</span>
    </div>
  </div>
);

const supplierLabel = (sample) => {
  if (sample?.kodeSupplier && sample?.supplierName) return `${sample.kodeSupplier} — ${sample.supplierName}`;
  return sample?.supplierName || sample?.kodeSupplier || "—";
};

const triggerBlobDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename || "download";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

const ScmWorksheetDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [sourcingTypes, setSourcingTypes] = useState([
    { value: "Local", label: "Local" },
    { value: "FOB", label: "FOB" },
    { value: "Import", label: "Import" },
  ]);
  const [sampleStatuses, setSampleStatuses] = useState(DEFAULT_SAMPLE_STATUSES);
  const [processTypes, setProcessTypes] = useState([]);
  const [sampleProcessStatuses, setSampleProcessStatuses] = useState(DEFAULT_SAMPLE_PROCESS_STATUSES);
  const [fotoUrl, setFotoUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(location.state?.flash || "");
  const [actionMode, setActionMode] = useState(null);
  const [sourcingType, setSourcingType] = useState("Local");
  const [tglQmdFinal, setTglQmdFinal] = useState("");
  const [actionNotes, setActionNotes] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const [sampleForm, setSampleForm] = useState(emptySampleForm);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [sampleError, setSampleError] = useState("");
  const [editingSampleId, setEditingSampleId] = useState(null);
  const [realisasiForm, setRealisasiForm] = useState(emptyRealisasiForm);
  const [realisasiBusy, setRealisasiBusy] = useState(false);
  const [realisasiError, setRealisasiError] = useState("");

  const [fileForm, setFileForm] = useState(emptyFileForm);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState("");
  const [downloadBusyId, setDownloadBusyId] = useState(null);
  const [deleteBusyId, setDeleteBusyId] = useState(null);

  const [commentText, setCommentText] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState("");

  const [processForm, setProcessForm] = useState(emptyProcessForm);
  const [processBusy, setProcessBusy] = useState(false);
  const [processError, setProcessError] = useState("");
  const [editingProcessId, setEditingProcessId] = useState(null);
  const [processRealisasiForm, setProcessRealisasiForm] = useState(emptyProcessRealisasiForm);
  const [processRealisasiBusy, setProcessRealisasiBusy] = useState(false);
  const [processRealisasiError, setProcessRealisasiError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    return getWorksheet(id)
      .then((body) => setData(body?.data || null))
      .catch((err) => {
        setData(null);
        setError(err?.message || "Detail worksheet gagal dimuat.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getWorksheetMeta()
      .then((body) => {
        const types = body?.data?.sourcingTypes;
        if (Array.isArray(types) && types.length) setSourcingTypes(types);
        const statuses = body?.data?.sampleStatuses;
        if (Array.isArray(statuses) && statuses.length) setSampleStatuses(statuses);
        const pTypes = body?.data?.processTypes;
        if (Array.isArray(pTypes)) setProcessTypes(pTypes);
        const spStatuses = body?.data?.sampleProcessStatuses;
        if (Array.isArray(spStatuses) && spStatuses.length) setSampleProcessStatuses(spStatuses);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getWorksheet(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail worksheet gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let objectUrl = "";
    let active = true;
    setFotoUrl("");
    if (!data?.hasFoto || !id) return undefined;
    getWorksheetFoto(id)
      .then((blob) => {
        if (!active || !(blob instanceof Blob) || blob.size === 0) return;
        objectUrl = URL.createObjectURL(blob);
        setFotoUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFotoUrl("");
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, data?.hasFoto, data?.foto, data?.updatedAt]);

  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  const openAction = (mode) => {
    setActionMode(mode);
    setActionError("");
    setActionNotes("");
    setSourcingType(data?.sourcingType || "Local");
    setTglQmdFinal(data?.tglQmdFinal || new Date().toISOString().slice(0, 10));
  };

  const runAction = async () => {
    if (!actionMode) return;
    if (actionMode === "submit" && !sourcingType) {
      setActionError("Pilih tipe sourcing.");
      return;
    }
    if (actionMode === "close" && !tglQmdFinal) {
      setActionError("Tanggal QMD Final wajib diisi.");
      return;
    }
    setActionBusy(true);
    setActionError("");
    try {
      let res;
      if (actionMode === "submit") {
        res = await submitWorksheetSourcing(id, { sourcingType });
      } else if (actionMode === "koreksi") {
        res = await koreksiWorksheet(id, {});
      } else if (actionMode === "cancel") {
        res = await cancelWorksheet(id, { notes: actionNotes.trim() });
      } else if (actionMode === "close") {
        res = await closeWorksheet(id, { tglQmdFinal });
      }
      setFlash(res?.message || "Berhasil.");
      setActionMode(null);
      setData(res?.data || null);
      if (!res?.data) await load();
    } catch (err) {
      setActionError(err?.message || err?.errors?.sourcingType?.[0] || err?.errors?.tglQmdFinal?.[0] || "Aksi gagal.");
    } finally {
      setActionBusy(false);
    }
  };

  const needsKirimSupplier = ["FOB", "Import"].includes(data?.sourcingType);

  const setSampleField = (name, value) => setSampleForm((prev) => ({ ...prev, [name]: value }));
  const setRealisasiField = (name, value) => setRealisasiForm((prev) => ({ ...prev, [name]: value }));
  const setProcessField = (name, value) => setProcessForm((prev) => ({ ...prev, [name]: value }));
  const setProcessRealisasiField = (name, value) => setProcessRealisasiForm((prev) => ({ ...prev, [name]: value }));

  const onAddSample = async (event) => {
    event.preventDefault();
    if (needsKirimSupplier && !sampleForm.tglKirimSupplier) {
      setSampleError("Tanggal kirim ke supplier wajib untuk FOB/Import.");
      return;
    }
    setSampleBusy(true);
    setSampleError("");
    try {
      const body = {
        kodeSupplier: sampleForm.kodeSupplier.trim() || null,
        estDateSample: sampleForm.estDateSample || null,
        tglKirimSupplier: sampleForm.tglKirimSupplier || null,
        catatan: sampleForm.catatan.trim() || null,
      };
      const res = await createWorksheetSample(id, body);
      setFlash(res?.message || "Sample berhasil ditambah.");
      setSampleForm(emptySampleForm);
      if (res?.data) setData(res.data);
      else await load();
    } catch (err) {
      setSampleError(
        err?.message ||
          err?.errors?.tglKirimSupplier?.[0] ||
          err?.errors?.kodeSupplier?.[0] ||
          err?.errors?.sequence?.[0] ||
          "Sample gagal ditambah."
      );
    } finally {
      setSampleBusy(false);
    }
  };

  const openRealisasi = (sample) => {
    setEditingSampleId(sample.id);
    setRealisasiError("");
    setRealisasiForm({
      realisasiDateSample: sample.realisasiDateSample || "",
      status: sample.status || "draft",
      catatan: sample.catatan || "",
      tglKirimSupplier: sample.tglKirimSupplier || "",
      tglDeliverySupplier: sample.tglDeliverySupplier || "",
    });
  };

  const cancelRealisasi = () => {
    setEditingSampleId(null);
    setRealisasiForm(emptyRealisasiForm);
    setRealisasiError("");
  };

  const onSaveRealisasi = async (event) => {
    event.preventDefault();
    if (!editingSampleId) return;
    if (needsKirimSupplier && !realisasiForm.tglKirimSupplier) {
      setRealisasiError("Tanggal kirim ke supplier wajib untuk FOB/Import.");
      return;
    }
    setRealisasiBusy(true);
    setRealisasiError("");
    try {
      const body = {
        realisasiDateSample: realisasiForm.realisasiDateSample || null,
        status: realisasiForm.status || null,
        catatan: realisasiForm.catatan.trim() || null,
        tglKirimSupplier: realisasiForm.tglKirimSupplier || null,
        tglDeliverySupplier: realisasiForm.tglDeliverySupplier || null,
      };
      const res = await updateWorksheetSample(id, editingSampleId, body);
      setFlash(res?.message || "Sample berhasil diubah.");
      cancelRealisasi();
      if (res?.data) setData(res.data);
      else await load();
    } catch (err) {
      setRealisasiError(
        err?.message ||
          err?.errors?.status?.[0] ||
          err?.errors?.tglKirimSupplier?.[0] ||
          err?.errors?.realisasiDateSample?.[0] ||
          "Sample gagal diubah."
      );
    } finally {
      setRealisasiBusy(false);
    }
  };

  const onUploadFile = async (event) => {
    event.preventDefault();
    if (!fileForm.file) {
      setFileError("Pilih file terlebih dahulu.");
      return;
    }
    setFileBusy(true);
    setFileError("");
    try {
      const body = new FormData();
      body.append("file", fileForm.file);
      if (fileForm.description.trim()) body.append("description", fileForm.description.trim());
      const res = await uploadWorksheetFile(id, body);
      setFlash(res?.message || "File berhasil diupload.");
      setFileForm(emptyFileForm);
      if (event.target?.reset) event.target.reset();
      if (res?.data) setData(res.data);
      else await load();
    } catch (err) {
      setFileError(err?.message || err?.errors?.file?.[0] || "Upload file gagal.");
    } finally {
      setFileBusy(false);
    }
  };

  const onDownloadFile = async (file) => {
    setDownloadBusyId(file.id);
    try {
      const blob = await downloadWorksheetFile(id, file.id);
      if (!(blob instanceof Blob) || blob.size === 0) throw new Error("File kosong atau gagal diunduh.");
      const name = file.description || file.fileName || `worksheet-file-${file.id}`;
      triggerBlobDownload(blob, name);
    } catch (err) {
      setFileError(err?.message || "Unduh file gagal.");
    } finally {
      setDownloadBusyId(null);
    }
  };

  const onDeleteFile = async (file) => {
    if (!window.confirm("Hapus lampiran ini?")) return;
    setDeleteBusyId(file.id);
    setFileError("");
    try {
      const res = await deleteWorksheetFile(id, file.id);
      setFlash(res?.message || "File dihapus.");
      if (res?.data) setData(res.data);
      else await load();
    } catch (err) {
      setFileError(err?.message || "Hapus file gagal.");
    } finally {
      setDeleteBusyId(null);
    }
  };

  const onSubmitComment = async (event) => {
    event.preventDefault();
    if (!commentText.trim()) {
      setCommentError("Komentar wajib diisi.");
      return;
    }
    setCommentBusy(true);
    setCommentError("");
    try {
      const res = await createWorksheetLog(id, { comment: commentText.trim() });
      setFlash(res?.message || "Komentar ditambahkan.");
      setCommentText("");
      if (res?.data) setData(res.data);
      else await load();
    } catch (err) {
      setCommentError(err?.message || err?.errors?.comment?.[0] || "Komentar gagal dikirim.");
    } finally {
      setCommentBusy(false);
    }
  };

  const onAddSampleProcess = async (event) => {
    event.preventDefault();
    if (!processForm.sampleNumber) {
      setProcessError("Pilih nomor sample.");
      return;
    }
    if (!processForm.processtypeId) {
      setProcessError("Pilih process type.");
      return;
    }
    setProcessBusy(true);
    setProcessError("");
    try {
      const body = {
        sampleNumber: processForm.sampleNumber,
        processtypeId: Number(processForm.processtypeId),
        tglTerima: processForm.tglTerima || null,
        estDate: processForm.estDate || null,
        picName: processForm.picName.trim() || null,
        catatan: processForm.catatan.trim() || null,
      };
      const res = await createWorksheetSampleProcess(id, body);
      setFlash(res?.message || "Sample Process berhasil ditambahkan.");
      setProcessForm(emptyProcessForm);
      if (res?.data) setData(res.data);
      else await load();
    } catch (err) {
      setProcessError(
        err?.message ||
          err?.errors?.sampleNumber?.[0] ||
          err?.errors?.processtypeId?.[0] ||
          "Sample Process gagal ditambah."
      );
    } finally {
      setProcessBusy(false);
    }
  };

  const openProcessRealisasi = (process) => {
    setEditingProcessId(process.id);
    setProcessRealisasiError("");
    setProcessRealisasiForm({
      realisasiDate: process.realisasiDate || "",
      status: process.status || "open",
      catatan: process.catatan || "",
    });
  };

  const cancelProcessRealisasi = () => {
    setEditingProcessId(null);
    setProcessRealisasiForm(emptyProcessRealisasiForm);
    setProcessRealisasiError("");
  };

  const onSaveProcessRealisasi = async (event) => {
    event.preventDefault();
    if (!editingProcessId) return;
    setProcessRealisasiBusy(true);
    setProcessRealisasiError("");
    try {
      const body = {
        realisasiDate: processRealisasiForm.realisasiDate || null,
        status: processRealisasiForm.status || null,
        catatan: processRealisasiForm.catatan.trim() || null,
      };
      const res = await updateWorksheetSampleProcess(id, editingProcessId, body);
      setFlash(res?.message || "Sample Process berhasil diupdate.");
      cancelProcessRealisasi();
      if (res?.data) setData(res.data);
      else await load();
    } catch (err) {
      setProcessRealisasiError(
        err?.message ||
          err?.errors?.status?.[0] ||
          err?.errors?.realisasiDate?.[0] ||
          "Sample Process gagal diupdate."
      );
    } finally {
      setProcessRealisasiBusy(false);
    }
  };

  const logs = Array.isArray(data?.logs) ? data.logs : [];
  const samples = Array.isArray(data?.samples) ? data.samples : [];
  const files = Array.isArray(data?.files) ? data.files : [];
  const sampleProcesses = Array.isArray(data?.sampleProcesses) ? data.sampleProcesses : [];
  const draftSamples = samples.filter((sample) => (sample.status || "") === "draft" && sample.sampleNumber);
  const isLocal = String(data?.sourcingType || "").toLowerCase() === "local";
  const showSampleProcess = isLocal && (data?.canManageSampleProcess || sampleProcesses.length > 0);
  const hasActions = data && (data.canSubmit || data.canKoreksi || data.canCancel || data.canClose);

  return (
    <>
      <Head title={data?.worksheetNumber ? `Development Sample ${data.worksheetNumber}` : "Detail Development Sample"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.worksheetNumber || "Detail Development Sample"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">
                  {data?.status ? `Status: ${data.status}` : "Detail Development Sample."}
                  {data?.sampleNumberApprove ? ` · Sample approve: ${data.sampleNumberApprove}` : ""}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {data?.canEdit ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/transaction/worksheets/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/transaction/worksheets")}>
                  <Icon name="arrow-left" />
                  <span>Daftar</span>
                </Link>
              </div>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading && error ? <div className="alert alert-danger">{error}</div> : null}
          {!loading && flash ? <div className="alert alert-success py-2">{flash}</div> : null}
          {!loading && data ? (
            <Row className="g-gs">
              <Col lg="8">
                {hasActions ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Aksi</h6>
                      {!actionMode ? (
                        <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                          {data.canSubmit ? (
                            <Button color="success" size="sm" onClick={() => openAction("submit")}>
                              Submit Sourcing
                            </Button>
                          ) : null}
                          {data.canKoreksi ? (
                            <Button color="warning" size="sm" onClick={() => openAction("koreksi")}>
                              Koreksi
                            </Button>
                          ) : null}
                          {data.canClose ? (
                            <Button color="primary" size="sm" onClick={() => openAction("close")}>
                              Close
                            </Button>
                          ) : null}
                          {data.canCancel ? (
                            <Button color="danger" outline size="sm" onClick={() => openAction("cancel")}>
                              Cancel
                            </Button>
                          ) : null}
                        </div>
                      ) : (
                        <div>
                          {actionError ? <div className="alert alert-danger py-2">{actionError}</div> : null}
                          {actionMode === "submit" ? (
                            <div className="form-group">
                              <label className="form-label">Tipe Sourcing *</label>
                              <select className="form-control" value={sourcingType} onChange={(e) => setSourcingType(e.target.value)}>
                                {sourcingTypes.map((item) => (
                                  <option key={item.value} value={item.value}>
                                    {item.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : null}
                          {actionMode === "close" ? (
                            <div className="form-group">
                              <label className="form-label">Tgl QMD Final *</label>
                              <input
                                type="date"
                                className="form-control"
                                value={tglQmdFinal}
                                onChange={(e) => setTglQmdFinal(e.target.value)}
                              />
                            </div>
                          ) : null}
                          {actionMode === "cancel" ? (
                            <div className="form-group">
                              <label className="form-label">Alasan</label>
                              <textarea
                                className="form-control"
                                rows={2}
                                value={actionNotes}
                                onChange={(e) => setActionNotes(e.target.value)}
                                placeholder="Opsional"
                              />
                            </div>
                          ) : null}
                          {actionMode === "koreksi" ? (
                            <p className="text-soft small mb-2">Kembalikan worksheet ke Draft untuk ubah sourcing.</p>
                          ) : null}
                          <div className="d-flex" style={{ gap: 8 }}>
                            <Button
                              color={actionMode === "cancel" ? "danger" : actionMode === "koreksi" ? "warning" : "primary"}
                              size="sm"
                              disabled={actionBusy}
                              onClick={runAction}
                            >
                              {actionBusy ? "Memproses..." : "Ya, lanjut"}
                            </Button>
                            <Button color="light" outline size="sm" disabled={actionBusy} onClick={() => setActionMode(null)}>
                              Batal
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-3">Header</h6>
                    {fotoUrl ? (
                      <div className="mb-3">
                        <img
                          src={fotoUrl}
                          alt="Foto worksheet"
                          style={{ maxWidth: "100%", maxHeight: 220, objectFit: "contain", borderRadius: 4 }}
                        />
                      </div>
                    ) : null}
                    <div className="nk-data data-list">
                      <InfoItem label="No Worksheet" value={data.worksheetNumber} />
                      {data.wsHeaderId ? (
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Worksheet CRV</span>
                            <span className="data-value">
                              <Link to={appPath(`/admin/scm/transaction/crv-worksheets/${data.wsHeaderId}`)}>
                                Buka #{data.wsHeaderId}
                              </Link>
                            </span>
                          </div>
                        </div>
                      ) : null}
                      <InfoItem
                        label="Brand"
                        value={data.brandKode ? `${data.brandKode} — ${data.brandName || ""}` : data.brandName}
                      />
                      <InfoItem label="Tgl Terima" value={formatDate(data.tglTerima)} />
                      <InfoItem label="Designer" value={data.designer} />
                      <InfoItem label="Grafis" value={data.grafis} />
                      <InfoItem
                        label="Dept"
                        value={data.kodeDept ? `${data.kodeDept}${data.deptName ? ` — ${data.deptName}` : ""}` : data.deptName}
                      />
                      <InfoItem label="Traffic" value={data.trafficName} />
                      <InfoItem label="Thema" value={data.themaName} />
                      {data.styleName ? <InfoItem label="Style" value={data.styleName} /> : null}
                      {data.kodeCombine ? <InfoItem label="Kode Combine" value={data.kodeCombine} /> : null}
                      <InfoItem label="Sourcing" value={data.sourcingType} />
                      <InfoItem label="No Article" value={data.noArticle} />
                      <InfoItem label="Sample Approve" value={data.sampleNumberApprove} />
                      <InfoItem label="Tgl QMD" value={formatDate(data.tglQmd)} />
                      <InfoItem label="Tgl Serah Sourcing" value={formatDate(data.tglSerahSourcing)} />
                      <InfoItem label="Tgl QMD Final" value={formatDate(data.tglQmdFinal)} />
                      <InfoItem label="Deskripsi" value={data.deskripsi} />
                      <InfoItem label="Remark" value={data.remark} />
                    </div>
                  </div>
                </div>

                <div className="card card-bordered mb-3">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Samples</h6>
                  </div>
                  <DataTable className="scm-master-list">
                    <div className="table-responsive">
                      <DataTableBody compact>
                        <DataTableHead>
                          <DataTableRow className="scm-col-status">
                            <span className="sub-text">Seq</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">No Sample</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-nama">
                            <span className="sub-text">Supplier</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Est Date</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Realisasi</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Tgl Kirim</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-status">
                            <span className="sub-text">Status</span>
                          </DataTableRow>
                          {data.canManageSamples ? (
                            <DataTableRow className="scm-col-status">
                              <span className="sub-text">Aksi</span>
                            </DataTableRow>
                          ) : null}
                        </DataTableHead>
                        {samples.length === 0 ? (
                          <DataTableItem>
                            <DataTableRow>
                              <span className="text-soft">Belum ada sample.</span>
                            </DataTableRow>
                          </DataTableItem>
                        ) : null}
                        {samples.map((sample) => (
                          <React.Fragment key={sample.id}>
                            <DataTableItem>
                              <DataTableRow className="scm-col-status">
                                <span className="tb-sub">{sample.sequence ?? "—"}</span>
                              </DataTableRow>
                              <DataTableRow className="scm-col-main">
                                <span className="tb-lead">{sample.sampleNumber || "—"}</span>
                              </DataTableRow>
                              <DataTableRow className="scm-col-nama">
                                <span className="tb-sub">{supplierLabel(sample)}</span>
                              </DataTableRow>
                              <DataTableRow className="scm-col-main">
                                <span className="tb-sub">{formatDate(sample.estDateSample)}</span>
                              </DataTableRow>
                              <DataTableRow className="scm-col-main">
                                <span className="tb-sub">{formatDate(sample.realisasiDateSample)}</span>
                              </DataTableRow>
                              <DataTableRow className="scm-col-main">
                                <span className="tb-sub">{formatDate(sample.tglKirimSupplier)}</span>
                              </DataTableRow>
                              <DataTableRow className="scm-col-status">
                                <span className="tb-sub">{sample.status || "—"}</span>
                              </DataTableRow>
                              {data.canManageSamples ? (
                                <DataTableRow className="scm-col-status">
                                  {editingSampleId === sample.id ? null : (
                                    <Button color="primary" outline size="sm" onClick={() => openRealisasi(sample)}>
                                      Realisasi
                                    </Button>
                                  )}
                                </DataTableRow>
                              ) : null}
                            </DataTableItem>
                            {editingSampleId === sample.id ? (
                              <DataTableItem>
                                <DataTableRow className="scm-col-nama" size="md">
                                  <form onSubmit={onSaveRealisasi} className="p-2 border rounded bg-white w-100">
                                    {realisasiError ? <div className="alert alert-danger py-2">{realisasiError}</div> : null}
                                    <Row className="g-2">
                                      <Col md="4">
                                        <div className="form-group mb-2">
                                          <label className="form-label">Tgl Realisasi</label>
                                          <input
                                            type="date"
                                            className="form-control"
                                            value={realisasiForm.realisasiDateSample}
                                            onChange={(e) => setRealisasiField("realisasiDateSample", e.target.value)}
                                          />
                                        </div>
                                      </Col>
                                      <Col md="4">
                                        <div className="form-group mb-2">
                                          <label className="form-label">Status</label>
                                          <select
                                            className="form-control"
                                            value={realisasiForm.status}
                                            onChange={(e) => setRealisasiField("status", e.target.value)}
                                          >
                                            {sampleStatuses.map((item) => (
                                              <option key={item.value} value={item.value}>
                                                {item.label}
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      </Col>
                                      <Col md="4">
                                        <div className="form-group mb-2">
                                          <label className="form-label">
                                            Tgl Kirim Supplier{needsKirimSupplier ? " *" : ""}
                                          </label>
                                          <input
                                            type="date"
                                            className="form-control"
                                            value={realisasiForm.tglKirimSupplier}
                                            onChange={(e) => setRealisasiField("tglKirimSupplier", e.target.value)}
                                            required={needsKirimSupplier}
                                          />
                                        </div>
                                      </Col>
                                      <Col md="4">
                                        <div className="form-group mb-2">
                                          <label className="form-label">Tgl Delivery Supplier</label>
                                          <input
                                            type="date"
                                            className="form-control"
                                            value={realisasiForm.tglDeliverySupplier}
                                            onChange={(e) => setRealisasiField("tglDeliverySupplier", e.target.value)}
                                          />
                                        </div>
                                      </Col>
                                      <Col md="8">
                                        <div className="form-group mb-2">
                                          <label className="form-label">Catatan</label>
                                          <input
                                            className="form-control"
                                            value={realisasiForm.catatan}
                                            onChange={(e) => setRealisasiField("catatan", e.target.value)}
                                          />
                                        </div>
                                      </Col>
                                    </Row>
                                    <div className="d-flex" style={{ gap: 8 }}>
                                      <Button color="primary" size="sm" type="submit" disabled={realisasiBusy}>
                                        {realisasiBusy ? "Menyimpan..." : "Simpan"}
                                      </Button>
                                      <Button color="light" outline size="sm" type="button" disabled={realisasiBusy} onClick={cancelRealisasi}>
                                        Batal
                                      </Button>
                                    </div>
                                  </form>
                                </DataTableRow>
                              </DataTableItem>
                            ) : null}
                          </React.Fragment>
                        ))}
                      </DataTableBody>
                    </div>
                  </DataTable>
                  {data.canAddSample ? (
                    <div className="card-inner border-top">
                      <h6 className="title mb-2">Tambah Sample</h6>
                      {sampleError ? <div className="alert alert-danger py-2">{sampleError}</div> : null}
                      <form onSubmit={onAddSample}>
                        <Row className="g-2">
                          <Col md="4">
                            <div className="form-group mb-2">
                              <label className="form-label">Kode Supplier</label>
                              <input
                                className="form-control"
                                value={sampleForm.kodeSupplier}
                                onChange={(e) => setSampleField("kodeSupplier", e.target.value)}
                                maxLength={50}
                              />
                            </div>
                          </Col>
                          <Col md="4">
                            <div className="form-group mb-2">
                              <label className="form-label">Est Date Sample</label>
                              <input
                                type="date"
                                className="form-control"
                                value={sampleForm.estDateSample}
                                onChange={(e) => setSampleField("estDateSample", e.target.value)}
                              />
                            </div>
                          </Col>
                          <Col md="4">
                            <div className="form-group mb-2">
                              <label className="form-label">
                                Tgl Kirim Supplier{needsKirimSupplier ? " *" : ""}
                              </label>
                              <input
                                type="date"
                                className="form-control"
                                value={sampleForm.tglKirimSupplier}
                                onChange={(e) => setSampleField("tglKirimSupplier", e.target.value)}
                                required={needsKirimSupplier}
                              />
                              {needsKirimSupplier ? (
                                <span className="form-note text-soft">Wajib untuk FOB/Import.</span>
                              ) : null}
                            </div>
                          </Col>
                          <Col md="12">
                            <div className="form-group mb-2">
                              <label className="form-label">Catatan</label>
                              <textarea
                                className="form-control"
                                rows={2}
                                value={sampleForm.catatan}
                                onChange={(e) => setSampleField("catatan", e.target.value)}
                              />
                            </div>
                          </Col>
                        </Row>
                        <Button color="primary" size="sm" type="submit" disabled={sampleBusy}>
                          {sampleBusy ? "Menyimpan..." : "Tambah Sample"}
                        </Button>
                      </form>
                    </div>
                  ) : null}
                </div>

                {showSampleProcess ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner py-2">
                      <h6 className="title mb-0">Sample Process (Local)</h6>
                    </div>
                    <DataTable className="scm-master-list">
                      <div className="table-responsive">
                        <DataTableBody compact>
                          <DataTableHead>
                            <DataTableRow className="scm-col-main">
                              <span className="sub-text">No Process</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="sub-text">Sample</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-nama">
                              <span className="sub-text">Type</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="sub-text">Est Date</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="sub-text">Realisasi</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-status">
                              <span className="sub-text">Status</span>
                            </DataTableRow>
                            {data.canManageSampleProcess ? (
                              <DataTableRow className="scm-col-status">
                                <span className="sub-text">Aksi</span>
                              </DataTableRow>
                            ) : null}
                          </DataTableHead>
                          {sampleProcesses.length === 0 ? (
                            <DataTableItem>
                              <DataTableRow>
                                <span className="text-soft">Belum ada sample process.</span>
                              </DataTableRow>
                            </DataTableItem>
                          ) : null}
                          {sampleProcesses.map((process) => (
                            <React.Fragment key={process.id}>
                              <DataTableItem>
                                <DataTableRow className="scm-col-main">
                                  <span className="tb-lead">{process.processNumber || "—"}</span>
                                </DataTableRow>
                                <DataTableRow className="scm-col-main">
                                  <span className="tb-sub">{process.sampleNumber || "—"}</span>
                                </DataTableRow>
                                <DataTableRow className="scm-col-nama">
                                  <span className="tb-sub">{process.processtypeName || "—"}</span>
                                </DataTableRow>
                                <DataTableRow className="scm-col-main">
                                  <span className="tb-sub">{formatDate(process.estDate)}</span>
                                </DataTableRow>
                                <DataTableRow className="scm-col-main">
                                  <span className="tb-sub">{formatDate(process.realisasiDate)}</span>
                                </DataTableRow>
                                <DataTableRow className="scm-col-status">
                                  <span className="tb-sub">{process.status || "—"}</span>
                                </DataTableRow>
                                {data.canManageSampleProcess ? (
                                  <DataTableRow className="scm-col-status">
                                    {editingProcessId === process.id ? null : (
                                      <Button color="primary" outline size="sm" onClick={() => openProcessRealisasi(process)}>
                                        Realisasi
                                      </Button>
                                    )}
                                  </DataTableRow>
                                ) : null}
                              </DataTableItem>
                              {editingProcessId === process.id ? (
                                <DataTableItem>
                                  <DataTableRow className="scm-col-nama" size="md">
                                    <form onSubmit={onSaveProcessRealisasi} className="p-2 border rounded bg-white w-100">
                                      {processRealisasiError ? (
                                        <div className="alert alert-danger py-2">{processRealisasiError}</div>
                                      ) : null}
                                      <Row className="g-2">
                                        <Col md="4">
                                          <div className="form-group mb-2">
                                            <label className="form-label">Tgl Realisasi</label>
                                            <input
                                              type="date"
                                              className="form-control"
                                              value={processRealisasiForm.realisasiDate}
                                              onChange={(e) => setProcessRealisasiField("realisasiDate", e.target.value)}
                                            />
                                          </div>
                                        </Col>
                                        <Col md="4">
                                          <div className="form-group mb-2">
                                            <label className="form-label">Status</label>
                                            <select
                                              className="form-control"
                                              value={processRealisasiForm.status}
                                              onChange={(e) => setProcessRealisasiField("status", e.target.value)}
                                            >
                                              {sampleProcessStatuses.map((item) => (
                                                <option key={item.value} value={item.value}>
                                                  {item.label}
                                                </option>
                                              ))}
                                            </select>
                                          </div>
                                        </Col>
                                        <Col md="4">
                                          <div className="form-group mb-2">
                                            <label className="form-label">Catatan</label>
                                            <input
                                              className="form-control"
                                              value={processRealisasiForm.catatan}
                                              onChange={(e) => setProcessRealisasiField("catatan", e.target.value)}
                                            />
                                          </div>
                                        </Col>
                                      </Row>
                                      <div className="d-flex" style={{ gap: 8 }}>
                                        <Button color="primary" size="sm" type="submit" disabled={processRealisasiBusy}>
                                          {processRealisasiBusy ? "Menyimpan..." : "Simpan"}
                                        </Button>
                                        <Button
                                          color="light"
                                          outline
                                          size="sm"
                                          type="button"
                                          disabled={processRealisasiBusy}
                                          onClick={cancelProcessRealisasi}
                                        >
                                          Batal
                                        </Button>
                                      </div>
                                    </form>
                                  </DataTableRow>
                                </DataTableItem>
                              ) : null}
                            </React.Fragment>
                          ))}
                        </DataTableBody>
                      </div>
                    </DataTable>
                    {data.canManageSampleProcess ? (
                      <div className="card-inner border-top">
                        <h6 className="title mb-2">Tambah Sample Process</h6>
                        {processError ? <div className="alert alert-danger py-2">{processError}</div> : null}
                        <form onSubmit={onAddSampleProcess}>
                          <Row className="g-2">
                            <Col md="4">
                              <div className="form-group mb-2">
                                <label className="form-label">No Sample *</label>
                                <select
                                  className="form-control"
                                  value={processForm.sampleNumber}
                                  onChange={(e) => setProcessField("sampleNumber", e.target.value)}
                                  required
                                >
                                  <option value="">Pilih sample draft</option>
                                  {draftSamples.map((sample) => (
                                    <option key={sample.id} value={sample.sampleNumber}>
                                      {sample.sampleNumber}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </Col>
                            <Col md="4">
                              <div className="form-group mb-2">
                                <label className="form-label">Process Type *</label>
                                <select
                                  className="form-control"
                                  value={processForm.processtypeId}
                                  onChange={(e) => setProcessField("processtypeId", e.target.value)}
                                  required
                                >
                                  <option value="">Pilih type</option>
                                  {processTypes.map((item) => (
                                    <option key={item.value} value={item.value}>
                                      {item.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </Col>
                            <Col md="4">
                              <div className="form-group mb-2">
                                <label className="form-label">PIC</label>
                                <input
                                  className="form-control"
                                  value={processForm.picName}
                                  onChange={(e) => setProcessField("picName", e.target.value)}
                                  maxLength={100}
                                />
                              </div>
                            </Col>
                            <Col md="4">
                              <div className="form-group mb-2">
                                <label className="form-label">Tgl Terima</label>
                                <input
                                  type="date"
                                  className="form-control"
                                  value={processForm.tglTerima}
                                  onChange={(e) => setProcessField("tglTerima", e.target.value)}
                                />
                              </div>
                            </Col>
                            <Col md="4">
                              <div className="form-group mb-2">
                                <label className="form-label">Est Date</label>
                                <input
                                  type="date"
                                  className="form-control"
                                  value={processForm.estDate}
                                  onChange={(e) => setProcessField("estDate", e.target.value)}
                                />
                              </div>
                            </Col>
                            <Col md="4">
                              <div className="form-group mb-2">
                                <label className="form-label">Catatan</label>
                                <input
                                  className="form-control"
                                  value={processForm.catatan}
                                  onChange={(e) => setProcessField("catatan", e.target.value)}
                                />
                              </div>
                            </Col>
                          </Row>
                          <Button color="primary" size="sm" type="submit" disabled={processBusy || draftSamples.length === 0}>
                            {processBusy ? "Menyimpan..." : "Tambah Process"}
                          </Button>
                          {draftSamples.length === 0 ? (
                            <span className="form-note text-soft d-block mt-1">Tidak ada sample draft.</span>
                          ) : null}
                        </form>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="card card-bordered mb-3">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Lampiran</h6>
                  </div>
                  <DataTable className="scm-master-list">
                    <div className="table-responsive">
                      <DataTableBody compact>
                        <DataTableHead>
                          <DataTableRow className="scm-col-nama">
                            <span className="sub-text">Deskripsi</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Oleh</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="sub-text">Waktu</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-status">
                            <span className="sub-text">Aksi</span>
                          </DataTableRow>
                        </DataTableHead>
                        {files.length === 0 ? (
                          <DataTableItem>
                            <DataTableRow>
                              <span className="text-soft">Belum ada lampiran.</span>
                            </DataTableRow>
                          </DataTableItem>
                        ) : null}
                        {files.map((file) => (
                          <DataTableItem key={file.id}>
                            <DataTableRow className="scm-col-nama">
                              <span className="tb-lead">{file.description || file.fileName || "—"}</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="tb-sub">{file.createdBy || "—"}</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-main">
                              <span className="tb-sub">{formatDate(file.createdAt)}</span>
                            </DataTableRow>
                            <DataTableRow className="scm-col-status">
                              <div className="d-flex flex-wrap" style={{ gap: 6 }}>
                                <Button
                                  color="primary"
                                  outline
                                  size="sm"
                                  disabled={downloadBusyId === file.id}
                                  onClick={() => onDownloadFile(file)}
                                >
                                  {downloadBusyId === file.id ? "..." : "Unduh"}
                                </Button>
                                <Button
                                  color="danger"
                                  outline
                                  size="sm"
                                  disabled={deleteBusyId === file.id}
                                  onClick={() => onDeleteFile(file)}
                                >
                                  {deleteBusyId === file.id ? "..." : "Hapus"}
                                </Button>
                              </div>
                            </DataTableRow>
                          </DataTableItem>
                        ))}
                      </DataTableBody>
                    </div>
                  </DataTable>
                  {data.canAttach ? (
                    <div className="card-inner border-top">
                      <h6 className="title mb-2">Upload Lampiran</h6>
                      {fileError ? <div className="alert alert-danger py-2">{fileError}</div> : null}
                      <form onSubmit={onUploadFile}>
                        <Row className="g-2">
                          <Col md="6">
                            <div className="form-group mb-2">
                              <label className="form-label">File *</label>
                              <input
                                type="file"
                                className="form-control"
                                onChange={(e) => setFileForm((prev) => ({ ...prev, file: e.target.files?.[0] || null }))}
                                required
                              />
                            </div>
                          </Col>
                          <Col md="6">
                            <div className="form-group mb-2">
                              <label className="form-label">Deskripsi</label>
                              <input
                                className="form-control"
                                value={fileForm.description}
                                onChange={(e) => setFileForm((prev) => ({ ...prev, description: e.target.value }))}
                                maxLength={255}
                                placeholder="Opsional"
                              />
                            </div>
                          </Col>
                        </Row>
                        <Button color="primary" size="sm" type="submit" disabled={fileBusy}>
                          {fileBusy ? "Mengunggah..." : "Upload"}
                        </Button>
                      </form>
                    </div>
                  ) : fileError ? (
                    <div className="card-inner border-top">
                      <div className="alert alert-danger py-2 mb-0">{fileError}</div>
                    </div>
                  ) : null}
                </div>

                {data.canComment ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Komentar</h6>
                      {commentError ? <div className="alert alert-danger py-2">{commentError}</div> : null}
                      <form onSubmit={onSubmitComment}>
                        <div className="form-group mb-2">
                          <textarea
                            className="form-control"
                            rows={3}
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Tulis komentar..."
                            maxLength={2000}
                          />
                        </div>
                        <Button color="primary" size="sm" type="submit" disabled={commentBusy}>
                          {commentBusy ? "Mengirim..." : "Kirim Komentar"}
                        </Button>
                      </form>
                    </div>
                  </div>
                ) : null}

                <DataTable className="scm-master-list">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Log</h6>
                  </div>
                  <div className="table-responsive">
                    <DataTableBody compact>
                      <DataTableHead>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Waktu</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">User</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Role</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-nama">
                          <span className="sub-text">Komentar</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-status">
                          <span className="sub-text">Status</span>
                        </DataTableRow>
                      </DataTableHead>
                      {logs.length === 0 ? (
                        <DataTableItem>
                          <DataTableRow>
                            <span className="text-soft">Belum ada log.</span>
                          </DataTableRow>
                        </DataTableItem>
                      ) : null}
                      {logs.map((log) => (
                        <DataTableItem key={log.id}>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatDate(log.createdAt)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{log.userName || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{log.roleType || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-nama">
                            <span className="tb-sub">{log.comment || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-status">
                            <span className="tb-sub">{log.statusUpdate || "—"}</span>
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
                    {fotoUrl ? (
                      <div className="mb-3 text-center">
                        <img
                          src={fotoUrl}
                          alt="Foto worksheet"
                          style={{ maxWidth: "100%", maxHeight: 180, objectFit: "contain", borderRadius: 4 }}
                        />
                      </div>
                    ) : data.hasFoto ? (
                      <p className="text-soft small mb-3">Foto tersedia, gagal dimuat.</p>
                    ) : null}
                    <div className="nk-data data-list">
                      <InfoItem label="Status" value={data.status} />
                      <InfoItem label="Sample Approve" value={data.sampleNumberApprove} />
                      {data.styleName ? <InfoItem label="Style" value={data.styleName} /> : null}
                      {data.kodeCombine ? <InfoItem label="Kode Combine" value={data.kodeCombine} /> : null}
                      <InfoItem label="Created" value={`${formatDate(data.createdAt)} / ${data.createdBy || "—"}`} />
                      <InfoItem label="Updated" value={`${formatDate(data.updatedAt)} / ${data.updatedBy || "—"}`} />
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

export default ScmWorksheetDetailPage;
