import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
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
  Icon,
} from "../../../../../components/Component";
import { appPath } from "../../../../../lib/paths";
import {
  approveCrvWorksheet,
  cancelCrvWorksheet,
  deleteCrvWorksheetPhoto,
  getCrvWorksheet,
  getCrvWorksheetPdf,
  rejectCrvWorksheet,
  submitCrvWorksheet,
  uploadCrvWorksheetFile,
  uploadCrvWorksheetPhoto,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const InfoItem = ({ label, value }) => (
  <div className="data-item">
    <div className="data-col">
      <span className="data-label">{label}</span>
      <span className="data-value">{value || "—"}</span>
    </div>
  </div>
);

const formatStamp = (value) => {
  if (!value) return "—";
  return String(value).replace("T", " ").slice(0, 16);
};

const approveLabel = (log) => {
  if (log.aksi !== "APPROVE") return log.aksiLabel || log.aksi;
  if (log.toStatus === "APPROVED") return "Approve GM Brand";
  return "Approve Head Brand";
};

const ScmCrvWorksheetDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(location.state?.flash || "");
  const [actionMode, setActionMode] = useState("");
  const [actionNotes, setActionNotes] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfInputKey, setPdfInputKey] = useState(0);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfUploadError, setPdfUploadError] = useState("");
  const [pdfPreview, setPdfPreview] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const hasPdf = Boolean(data?.pdfPath || data?.pdfUrl || data?.pdfHistory?.length);
  const latestPdfId = data?.pdfHistory?.[0]?.id || null;
  const frameRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pdfFileId, setPdfFileId] = useState(null); // null = PDF terbaru (default)
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      frameRef.current?.requestFullscreen?.();
    }
  };

  useEffect(() => {
    if (!hasPdf || !id) {
      setPdfPreview("");
      setPdfError("");
      return undefined;
    }
    let active = true;
    let objectUrl = "";
    setPdfLoading(true);
    setPdfError("");
    getCrvWorksheetPdf(id, pdfFileId || latestPdfId)
      .then((blob) => {
        if (!active) return;
        const pdfBlob = blob instanceof Blob ? blob : new Blob([blob], { type: "application/pdf" });
        objectUrl = URL.createObjectURL(new Blob([pdfBlob], { type: "application/pdf" }));
        setPdfPreview(objectUrl);
      })
      .catch(() => {
        if (active) {
          setPdfPreview("");
          setPdfError("PDF gagal dimuat untuk preview.");
        }
      })
      .finally(() => {
        if (active) setPdfLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, hasPdf, latestPdfId, pdfFileId]);

  const load = () => {
    setLoading(true);
    setError("");
    return getCrvWorksheet(id)
      .then((body) => setData(body?.data || null))
      .catch((err) => {
        setData(null);
        setError(err?.message || "Detail worksheet gagal dimuat.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const openAction = (mode) => {
    setActionMode(mode);
    setActionNotes("");
    setActionError("");
  };

  const runAction = async () => {
    setBusy(true);
    setActionError("");
    try {
      const body = { notes: actionNotes };
      let res;
      if (actionMode === "submit") res = await submitCrvWorksheet(id, body);
      else if (actionMode === "approve") res = await approveCrvWorksheet(id, body);
      else if (actionMode === "koreksi") res = await rejectCrvWorksheet(id, body);
      else if (actionMode === "cancel") res = await cancelCrvWorksheet(id, body);
      setFlash(res?.message || "Aksi berhasil.");
      setActionMode("");
      setData(res?.data || data);
    } catch (err) {
      setActionError(err?.errors?.aksi?.[0] || err?.errors?.notes?.[0] || err?.errors?.pdf?.[0] || err?.message || "Aksi gagal.");
    } finally {
      setBusy(false);
    }
  };

  const uploadPdf = async () => {
    if (!pdfFile) return;
    setPdfUploading(true);
    setPdfProgress(0);
    setPdfUploadError("");
    try {
      const body = new FormData();
      body.append("file", pdfFile);
      body.append("role", "pdf");
      await uploadCrvWorksheetFile(id, body, setPdfProgress);
      setPdfFile(null);
      setPdfInputKey((k) => k + 1);
      setPdfFileId(null);
      // Refresh senyap: hanya preview PDF, riwayat, dan timeline yang berubah.
      const fresh = await getCrvWorksheet(id);
      if (fresh?.data) setData(fresh.data);
      setFlash("PDF diunggah. PDF terbaru kini tampil sebagai preview.");
    } catch (err) {
      setPdfUploadError(err?.errors?.file?.[0] || err?.message || "Upload PDF gagal.");
    } finally {
      setPdfUploading(false);
    }
  };

  const uploadPhoto = async () => {
    if (!photoFile) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      const body = new FormData();
      body.append("file", photoFile);
      if (photoCaption.trim()) body.append("caption", photoCaption.trim());
      const res = await uploadCrvWorksheetPhoto(id, body);
      const photos = res?.data?.photos || [];
      setData((prev) => ({ ...prev, photos }));
      setPhotoIndex(Math.max(photos.length - 1, 0));
      setPhotoFile(null);
      setPhotoCaption("");
      setPhotoInputKey((k) => k + 1);
      await refreshLogs();
    } catch (err) {
      setPhotoError(err?.errors?.file?.[0] || err?.errors?.caption?.[0] || err?.message || "Upload foto gagal.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async (photo) => {
    if (!photo || !window.confirm("Hapus foto ini dari carousel? Jejaknya tetap tercatat di audit.")) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      const res = await deleteCrvWorksheetPhoto(id, photo.id);
      const photos = res?.data?.photos || [];
      setData((prev) => ({ ...prev, photos }));
      setPhotoIndex((i) => Math.min(i, Math.max(photos.length - 1, 0)));
      await refreshLogs();
    } catch (err) {
      setPhotoError(err?.message || "Hapus foto gagal.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const refreshLogs = () =>
    getCrvWorksheet(id)
      .then((body) => {
        if (body?.data) setData((prev) => ({ ...prev, logs: body.data.logs }));
      })
      .catch(() => {});

  const lastReject = [...(Array.isArray(data?.logs) ? data.logs : [])].reverse().find((l) => l.aksi === "REJECT") || null;
  const isRejected = data?.status === "REJECTED";
  const photos = Array.isArray(data?.photos) ? data.photos : [];
  const pdfHistory = Array.isArray(data?.pdfHistory) ? data.pdfHistory : [];
  const activePhoto = photos[Math.min(photoIndex, Math.max(photos.length - 1, 0))] || null;
  const activePdfId = pdfFileId || pdfHistory[0]?.id || null;

  const steps = Array.isArray(data?.laneSteps) ? data.laneSteps : [];
  const logs = Array.isArray(data?.logs) ? data.logs : [];
  const fabrics = Array.isArray(data?.fabrics) ? data.fabrics : [];
  const measures = Array.isArray(data?.measures) ? data.measures : [];
  const trims = Array.isArray(data?.trims) ? data.trims : [];
  const hasActions = Boolean(data?.canSubmit || data?.canApprove || data?.canReject || data?.canCancel);

  return (
    <>
      <Head title={data?.noWs ? `Worksheet ${data.noWs}` : "Detail Worksheet"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.noWs || "Detail Worksheet"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">{data?.statusLabel ? `Status: ${data.statusLabel}` : "Kanvas design CRV."}</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              {data?.canEdit ? (
                <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/transaction/crv-worksheets/${data.id}/edit`)}>
                  <Icon name="edit" />
                  <span>Ubah</span>
                </Link>
              ) : null}
              <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/transaction/crv-worksheets")}>
                <Icon name="arrow-left" />
                <span>Daftar</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading && error ? <div className="alert alert-danger">{error}</div> : null}
          {!loading && flash ? <div className="alert alert-success py-2">{flash}</div> : null}
          {!loading && data && lastReject ? (
            <div className={`alert ${isRejected ? "alert-warning" : "alert-light border"} scm-ws-reject`} role="alert">
              <div className="d-flex align-items-start" style={{ gap: 10 }}>
                <Icon name="alert-circle" className={isRejected ? "text-warning" : "text-soft"} />
                <div>
                  <div className="fw-bold">
                    {isRejected ? "Dikoreksi Head Brand — perbaiki lalu submit ulang" : "Catatan koreksi Head Brand sebelumnya"}
                    <span className={`badge ms-2 ${isRejected ? "bg-warning" : "bg-light text-soft"}`}>Koreksi terakhir</span>
                  </div>
                  <div className="mt-1" style={{ whiteSpace: "pre-wrap" }}>
                    {lastReject.notes || "Tanpa catatan."}
                  </div>
                  <div className="text-soft small mt-1">
                    {lastReject.actor || "Head Brand"} · {formatStamp(lastReject.createdAt)}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
          {!loading && data ? (
            <Row className="g-gs scm-ws-canvas">
              <Col lg="8">
                <div className="card card-bordered scm-ws-preview">
                  <div className="card-inner">
                    {hasPdf ? (
                      pdfPreview && !pdfLoading ? (
                        <div className="scm-ws-frame" ref={frameRef}>
                          <div className="scm-ws-frame-bar">
                            <a className="btn btn-sm btn-dim btn-outline-light bg-white" href={`${pdfPreview}#navpanes=0`} target="_blank" rel="noreferrer">
                              <Icon name="external" />
                              <span>Tab baru</span>
                            </a>
                            <Button size="sm" color="primary" onClick={toggleFullscreen}>
                              <Icon name={isFullscreen ? "minimize" : "maximize"} />
                              <span>{isFullscreen ? "Keluar fullscreen" : "Fullscreen"}</span>
                            </Button>
                          </div>
                          <iframe title="PDF design" src={`${pdfPreview}#navpanes=0&pagemode=none`} />
                        </div>
                      ) : (
                        <div className="scm-ws-preview-empty">
                          <Icon name="file-pdf" className="mb-2" />
                          <p className="mb-0">{pdfLoading ? "Memuat preview PDF..." : pdfError || "Preview PDF tidak tersedia."}</p>
                        </div>
                      )
                    ) : (
                      <div className="scm-ws-preview-empty">
                        <Icon name="file-pdf" className="mb-2" />
                        <p className="mb-0">Belum ada PDF design. Unggah dari panel kanan atau form ubah.</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="card card-bordered mt-3">
                  <div className="card-inner">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="title mb-0">Riwayat PDF (audit trail)</h6>
                      {pdfFileId && pdfHistory[0] && pdfFileId !== pdfHistory[0].id ? (
                        <Button size="sm" color="primary" outline onClick={() => setPdfFileId(null)}>
                          Kembali ke terbaru
                        </Button>
                      ) : null}
                    </div>
                    {pdfHistory.length === 0 ? (
                      <p className="text-soft small mb-0">
                        {hasPdf ? "PDF lama (sebelum audit trail), tidak ada riwayat versi." : "Belum ada PDF yang diunggah."}
                      </p>
                    ) : (
                      <ul className="scm-ws-pdf-history">
                        {pdfHistory.map((item) => (
                          <li key={item.id} className={item.id === activePdfId ? "is-active" : ""}>
                            <div className="scm-ws-pdf-meta">
                              <span className="fw-bold">v{item.version}</span>
                              {item.isCurrent ? <span className="badge bg-success ms-1">Terbaru</span> : null}
                              <span className="ms-2">{item.originalName || "PDF"}</span>
                              <div className="text-soft small">
                                {item.createdBy || "—"} · {formatStamp(item.createdAt)}
                              </div>
                            </div>
                            {item.id === activePdfId ? (
                              <span className="text-primary small">Sedang dipreview</span>
                            ) : (
                              <Button size="sm" color="light" onClick={() => setPdfFileId(item.isCurrent ? null : item.id)}>
                                Lihat
                              </Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="card card-bordered mt-3">
                  <div className="card-inner">
                    <h6 className="title mb-2">Foto preview / referensi</h6>
                    {photos.length === 0 ? (
                      <div className="scm-ws-preview-empty" style={{ minHeight: 160 }}>
                        <Icon name="img" className="mb-2" />
                        <p className="mb-0">Belum ada foto referensi.</p>
                      </div>
                    ) : (
                      <div className="scm-ws-carousel">
                        <div className="scm-ws-carousel-stage">
                          {activePhoto?.url ? (
                            <img src={activePhoto.url} alt={activePhoto.caption || activePhoto.originalName || "Foto referensi"} />
                          ) : (
                            <span className="text-soft">Foto tidak bisa dimuat.</span>
                          )}
                          {photos.length > 1 ? (
                            <>
                              <button
                                type="button"
                                className="scm-ws-carousel-nav is-prev"
                                aria-label="Sebelumnya"
                                onClick={() => setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                              >
                                <Icon name="chevron-left" />
                              </button>
                              <button
                                type="button"
                                className="scm-ws-carousel-nav is-next"
                                aria-label="Berikutnya"
                                onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                              >
                                <Icon name="chevron-right" />
                              </button>
                            </>
                          ) : null}
                        </div>
                        <div className="d-flex justify-content-between align-items-start mt-2">
                          <div>
                            <div className="small">{activePhoto?.caption || activePhoto?.originalName || "—"}</div>
                            <div className="text-soft small">
                              {Math.min(photoIndex, photos.length - 1) + 1} / {photos.length} · {activePhoto?.createdBy || "—"} ·{" "}
                              {formatStamp(activePhoto?.createdAt)}
                            </div>
                          </div>
                          {data.canEdit ? (
                            <Button size="sm" color="danger" outline disabled={photoBusy} onClick={() => removePhoto(activePhoto)}>
                              Hapus
                            </Button>
                          ) : null}
                        </div>
                        {photos.length > 1 ? (
                          <div className="scm-ws-carousel-thumbs">
                            {photos.map((photo, idx) => (
                              <button
                                type="button"
                                key={photo.id}
                                className={idx === Math.min(photoIndex, photos.length - 1) ? "is-active" : ""}
                                onClick={() => setPhotoIndex(idx)}
                              >
                                {photo.url ? <img src={photo.url} alt="" /> : null}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    )}
                    {photoError ? <div className="alert alert-danger py-2 mt-2 mb-0">{photoError}</div> : null}
                    {data.canEdit ? (
                      <div className="scm-ws-photo-upload mt-3">
                        <input
                          key={photoInputKey}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="form-control"
                          onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                        />
                        <input
                          type="text"
                          className="form-control"
                          maxLength={250}
                          placeholder="Keterangan (opsional)"
                          value={photoCaption}
                          onChange={(e) => setPhotoCaption(e.target.value)}
                        />
                        <Button color="primary" size="sm" disabled={!photoFile || photoBusy} onClick={uploadPhoto}>
                          {photoBusy ? "Mengunggah..." : "Tambah foto"}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </Col>
              <Col lg="4">
                <div className="card card-bordered mb-3 scm-ws-side">
                  <div className="card-inner py-3">
                    <ol className="scm-stepper">
                      {steps.map((step) => (
                        <li key={step.key} className={`scm-stepper-item is-${step.state || "upcoming"}`}>
                          <span className="scm-stepper-dot" />
                          <span className="scm-stepper-label">{step.label}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {hasActions ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Aksi</h6>
                      {!actionMode ? (
                        <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                          {data.canSubmit ? (
                            <Button color="success" size="sm" onClick={() => openAction("submit")}>
                              Submit
                            </Button>
                          ) : null}
                          {data.canApprove ? (
                            <Button color="primary" size="sm" onClick={() => openAction("approve")}>
                              Approve
                            </Button>
                          ) : null}
                          {data.canReject ? (
                            <Button color="warning" size="sm" onClick={() => openAction("koreksi")}>
                              Koreksi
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
                          <div className="form-group">
                            <label className="form-label">
                              {actionMode === "koreksi" || actionMode === "cancel" ? "Catatan *" : "Catatan"}
                            </label>
                            <textarea
                              className="form-control"
                              rows={2}
                              value={actionNotes}
                              onChange={(e) => setActionNotes(e.target.value)}
                              placeholder={
                                actionMode === "koreksi"
                                  ? "Alasan koreksi — akan tampil di timeline Creative"
                                  : "Catatan (opsional)"
                              }
                            />
                          </div>
                          <div className="d-flex" style={{ gap: 8 }}>
                            <Button
                              color={actionMode === "cancel" ? "danger" : actionMode === "koreksi" ? "warning" : "primary"}
                              size="sm"
                              disabled={busy}
                              onClick={runAction}
                            >
                              {busy ? "Memproses..." : "Konfirmasi"}
                            </Button>
                            <Button color="light" size="sm" disabled={busy} onClick={() => setActionMode("")}>
                              Batal
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                {data.canEdit ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Unggah PDF</h6>
                      <input
                        key={pdfInputKey}
                        type="file"
                        accept="application/pdf"
                        className="form-control mb-2"
                        disabled={pdfUploading}
                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                      />
                      <p className="text-soft small mb-2">
                        PDF baru otomatis jadi preview default. Versi lama tetap tersimpan di riwayat dan tidak bisa dihapus.
                      </p>
                      {pdfUploading ? (
                        <div className="mb-2">
                          <div className="progress" style={{ height: 8 }}>
                            <div
                              className={`progress-bar${pdfProgress >= 100 ? " progress-bar-striped progress-bar-animated" : ""}`}
                              role="progressbar"
                              style={{ width: `${pdfProgress}%` }}
                              aria-valuenow={pdfProgress}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            />
                          </div>
                          <div className="text-soft small mt-1">
                            {pdfProgress < 100 ? `Mengunggah ${pdfProgress}%` : "Menyimpan ke Dropbox..."}
                          </div>
                        </div>
                      ) : null}
                      {pdfUploadError ? <div className="alert alert-danger py-2 mb-2">{pdfUploadError}</div> : null}
                      <Button color="primary" size="sm" disabled={!pdfFile || pdfUploading} onClick={uploadPdf}>
                        {pdfUploading ? "Mengunggah..." : "Upload"}
                      </Button>
                    </div>
                  </div>
                ) : null}

                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-2">Field kunci</h6>
                    <div className="nk-data data-list">
                      <InfoItem label="Brand" value={data.brandKode ? `${data.brandKode} — ${data.brandName || ""}` : data.brandName} />
                      <InfoItem label="Class" value={data.classLabel || data.classOption?.label || data.kodeCombine} />
                      <InfoItem label="Style" value={data.namaStyle || data.styleOption?.label || data.styleLabel} />
                      <InfoItem label="Nama produk" value={data.namaProduk} />
                      <InfoItem label="Designer" value={data.designer} />
                      <InfoItem label="Deadline" value={data.tglDeadline} />
                      <InfoItem label="Kode sample" value={data.kodeSample} />
                      <InfoItem label="Kode fitting" value={data.kodeFitting} />
                      <InfoItem label="Size" value={data.sampleSize} />
                      <InfoItem label="Ratio" value={data.sizeRatio} />
                      <InfoItem label="Target HPP" value={data.targetHpp} />
                    </div>
                    {data.developmentSampleId ? (
                      <Link className="btn btn-sm btn-outline-primary mt-2" to={appPath(`/admin/scm/transaction/worksheets/${data.developmentSampleId}`)}>
                        Buka Development Sample
                      </Link>
                    ) : null}
                  </div>
                </div>

                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-2">Fabric</h6>
                    {fabrics.length === 0 ? <p className="text-soft small mb-0">Belum ada fabric.</p> : null}
                    {fabrics.map((row) => (
                      <p className="small mb-1" key={row.id}>
                        <strong>{row.role}</strong> {row.jenisTekstil || "—"}
                        {row.komposisi ? ` · ${row.komposisi}` : ""}
                        {row.supplier ? ` · ${row.supplier}` : ""}
                        {row.kode ? ` · ${row.kode}` : ""}
                        {row.lebar ? ` · lebar ${row.lebar}` : ""}
                        {row.gramasi ? ` · ${row.gramasi}` : ""}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-2">Ukuran (Measure)</h6>
                    {measures.length === 0 ? <p className="text-soft small mb-0">Belum ada ukuran.</p> : null}
                    {measures.map((row) => (
                      <p className="small mb-1" key={row.id}>
                        {row.label}: {row.valueCm || "—"}
                        {row.note ? ` · ${row.note}` : ""}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-2">Trim / branding</h6>
                    {trims.length === 0 ? <p className="text-soft small mb-0">Belum ada trim.</p> : null}
                    {trims.map((row) => (
                      <p className="small mb-1" key={row.id}>
                        {row.trimType}: {row.deskripsi || "—"}
                        {row.ukuran ? ` · ${row.ukuran}` : ""}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="card card-bordered">
                  <div className="card-inner">
                    <h6 className="title mb-2">Timeline audit</h6>
                    {logs.length === 0 ? <p className="text-soft small mb-0">Belum ada log.</p> : null}
                    <ul className="scm-ws-timeline">
                      {logs.map((log) => (
                        <li key={log.id}>
                          <span className="scm-ws-time-dot" />
                          <div className="fw-bold">{approveLabel(log)}</div>
                          <div className="text-soft small">
                            {log.actor || "—"} · {formatStamp(log.createdAt)}
                          </div>
                          {log.notes ? <div className="small">{log.notes}</div> : null}
                        </li>
                      ))}
                    </ul>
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

export default ScmCrvWorksheetDetailPage;
