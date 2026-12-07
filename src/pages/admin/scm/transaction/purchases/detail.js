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
  approvePurchase,
  getPurchase,
  rejectPurchase,
  updatePurchaseReceivedDate,
  updatePurchaseRealisasiLine,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const formatDate = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 10);
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return value;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(ts);
};

const formatNumberId = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
};

const InfoItem = ({ label, value }) => (
  <div className="data-item">
    <div className="data-col">
      <span className="data-label">{label}</span>
      <span className="data-value">{value || "—"}</span>
    </div>
  </div>
);

const ScmPurchaseDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(location.state?.flash || "");
  const [actionMode, setActionMode] = useState(null);
  const [actionNotes, setActionNotes] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [realisasiDraft, setRealisasiDraft] = useState({});
  const [realisasiBusy, setRealisasiBusy] = useState(null);
  const [realisasiError, setRealisasiError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    return getPurchase(id)
      .then((body) => setData(body?.data || null))
      .catch((err) => {
        setData(null);
        setError(err?.message || "Detail PO gagal dimuat.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getPurchase(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail PO gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!data) return;
    setReceivedDate(data.tanggalDiterima || "");
    const draft = {};
    (data.lines || []).forEach((line) => {
      draft[line.id] = line.qtyRealisasi != null ? String(line.qtyRealisasi) : String(line.qtyPesan || "");
    });
    setRealisasiDraft(draft);
  }, [data]);

  const openAction = (mode) => {
    setActionMode(mode);
    setActionNotes(mode === "approve" ? "Ok" : "");
    setActionError("");
  };

  const runAction = async () => {
    if (!actionMode) return;
    if (!actionNotes.trim()) {
      setActionError("Catatan wajib diisi.");
      return;
    }
    setActionBusy(true);
    setActionError("");
    try {
      const body = { notes: actionNotes.trim() };
      const res = actionMode === "approve" ? await approvePurchase(id, body) : await rejectPurchase(id, body);
      setFlash(res?.message || "Berhasil.");
      setActionMode(null);
      setActionNotes("");
      setData(res?.data || null);
      if (!res?.data) await load();
    } catch (err) {
      setActionError(err?.message || "Aksi gagal.");
    } finally {
      setActionBusy(false);
    }
  };

  const lines = Array.isArray(data?.lines) ? data.lines : [];

  const saveReceivedDate = async () => {
    if (!receivedDate) {
      setRealisasiError("Tanggal terima wajib diisi.");
      return;
    }
    setRealisasiBusy("date");
    setRealisasiError("");
    try {
      const res = await updatePurchaseReceivedDate(id, { tanggalDiterima: receivedDate });
      setData(res?.data || null);
      setFlash("Tanggal terima tersimpan.");
    } catch (err) {
      setRealisasiError(err?.message || "Gagal simpan tanggal terima.");
    } finally {
      setRealisasiBusy(null);
    }
  };

  const saveRealisasiLine = async (lineId) => {
    const qty = Number(realisasiDraft[lineId]);
    if (!qty || qty <= 0) {
      setRealisasiError("Qty realisasi harus > 0.");
      return;
    }
    setRealisasiBusy(lineId);
    setRealisasiError("");
    try {
      const res = await updatePurchaseRealisasiLine(id, lineId, { qtyRealisasi: qty });
      setData(res?.data || null);
      setFlash("Qty realisasi tersimpan.");
    } catch (err) {
      setRealisasiError(err?.errors?.qtyRealisasi?.[0] || err?.message || "Gagal simpan realisasi.");
    } finally {
      setRealisasiBusy(null);
    }
  };

  return (
    <>
      <Head title={data?.noPo ? `PO ${data.noPo}` : "Detail PO"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.noPo || "Detail Purchase Order"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">{data?.statusName ? `Status: ${data.statusName}` : "Detail purchase order."}</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {data?.canEdit ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/transaction/purchases/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/transaction/purchases")}>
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
                {data.rejectReason ? (
                  <div className="alert alert-warning py-2">
                    Reject{data.rejectedBy ? ` dari ${data.rejectedBy}` : ""}: {data.rejectReason}
                  </div>
                ) : null}

                {(data.canApprove || data.canReject) && (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Approval</h6>
                      <p className="text-soft small mb-3">Proses status berikutnya atau kembalikan ke koreksi.</p>
                      {!actionMode ? (
                        <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                          {data.canApprove ? (
                            <Button color="primary" size="sm" onClick={() => openAction("approve")}>
                              Approve / Next
                            </Button>
                          ) : null}
                          {data.canReject ? (
                            <Button color="warning" size="sm" onClick={() => openAction("reject")}>
                              Reject
                            </Button>
                          ) : null}
                        </div>
                      ) : (
                        <div>
                          {actionError ? <div className="alert alert-danger py-2">{actionError}</div> : null}
                          <div className="form-group">
                            <label className="form-label">Catatan *</label>
                            <textarea
                              className="form-control"
                              rows={2}
                              value={actionNotes}
                              onChange={(e) => setActionNotes(e.target.value)}
                              placeholder={actionMode === "reject" ? "Alasan reject" : "Catatan approve"}
                            />
                          </div>
                          <div className="d-flex" style={{ gap: 8 }}>
                            <Button
                              color={actionMode === "approve" ? "primary" : "warning"}
                              size="sm"
                              disabled={actionBusy}
                              onClick={runAction}
                            >
                              {actionBusy ? "Memproses..." : actionMode === "approve" ? "Ya, approve" : "Ya, reject"}
                            </Button>
                            <Button
                              color="light"
                              outline
                              size="sm"
                              disabled={actionBusy}
                              onClick={() => {
                                setActionMode(null);
                                setActionNotes("");
                                setActionError("");
                              }}
                            >
                              Batal
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {data.canRealisasi ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Realisasi</h6>
                      <p className="text-soft small mb-3">
                        Isi tanggal terima & qty realisasi per PLU (toleransi ±5%). Setelah lengkap, Approve/Next untuk lanjut.
                      </p>
                      {realisasiError ? <div className="alert alert-danger py-2">{realisasiError}</div> : null}
                      <Row className="g-2 align-items-end mb-3">
                        <Col sm="6" md="4">
                          <label className="form-label">Tanggal Terima Barang *</label>
                          <input
                            type="date"
                            className="form-control"
                            value={receivedDate}
                            onChange={(e) => setReceivedDate(e.target.value)}
                          />
                        </Col>
                        <Col sm="6" md="3">
                          <Button color="primary" size="sm" disabled={realisasiBusy === "date"} onClick={saveReceivedDate}>
                            {realisasiBusy === "date" ? "Menyimpan..." : "Simpan Tgl Terima"}
                          </Button>
                        </Col>
                      </Row>
                    </div>
                  </div>
                ) : null}

                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-3">Header</h6>
                    <div className="nk-data data-list">
                      <InfoItem label="No PO" value={data.noPo} />
                      <InfoItem label="Jenis" value={data.objectName} />
                      <InfoItem label="No Article" value={data.noArticle} />
                      <InfoItem
                        label="Supplier"
                        value={data.kodeSupplier ? `${data.kodeSupplier} — ${data.supplierName || ""}` : data.supplierName}
                      />
                      <InfoItem label="Cabang" value={data.cabangName} />
                      <InfoItem label="Term" value={data.termName} />
                      <InfoItem label="Syarat Bayar" value={data.syaratBayar} />
                      <InfoItem label="QC" value={data.qc} />
                      <InfoItem label="PPN" value={data.isPpn ? "Ya" : "Tidak"} />
                      <InfoItem label="Tgl Shipping" value={formatDate(data.tanggalShipping)} />
                      <InfoItem label="Tgl QC" value={formatDate(data.tanggalQc)} />
                      <InfoItem label="Tgl Kirim" value={formatDate(data.tanggalKirim)} />
                      <InfoItem label="Tgl Diterima" value={formatDate(data.tanggalDiterima)} />
                      <InfoItem label="Notes" value={data.notes} />
                    </div>
                  </div>
                </div>

                <DataTable className="scm-master-list">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Detail PLU</h6>
                  </div>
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
                          <span className="sub-text">Satuan</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Qty Pesan</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Qty Realisasi</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Harga</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Subtotal</span>
                        </DataTableRow>
                        {data.canRealisasi ? (
                          <DataTableRow className="nk-tb-col-tools text-end">
                            <span className="sub-text">Aksi</span>
                          </DataTableRow>
                        ) : null}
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
                            <span className="tb-sub">{line.satuan || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.qtyPesan)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            {data.canRealisasi ? (
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                className="form-control form-control-sm"
                                value={realisasiDraft[line.id] ?? ""}
                                onChange={(e) =>
                                  setRealisasiDraft((prev) => ({ ...prev, [line.id]: e.target.value }))
                                }
                              />
                            ) : (
                              <span className="tb-sub">{formatNumberId(line.qtyRealisasi)}</span>
                            )}
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.hargaBeli)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.subtotal)}</span>
                          </DataTableRow>
                          {data.canRealisasi ? (
                            <DataTableRow className="nk-tb-col-tools text-end">
                              <Button
                                color="primary"
                                size="sm"
                                disabled={realisasiBusy === line.id}
                                onClick={() => saveRealisasiLine(line.id)}
                              >
                                {realisasiBusy === line.id ? "..." : "Simpan"}
                              </Button>
                            </DataTableRow>
                          ) : null}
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
                      <InfoItem label="Status" value={data.statusName} />
                      <InfoItem label="Total Harga" value={formatNumberId(data.totalHarga)} />
                      <InfoItem label="Diskon" value={formatNumberId(data.totalDiskon)} />
                      <InfoItem label="DPP" value={formatNumberId(data.dpp)} />
                      <InfoItem label="PPN" value={formatNumberId(data.ppn)} />
                      <InfoItem label="Grand Total" value={formatNumberId(data.grandTotal)} />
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

export default ScmPurchaseDetailPage;
