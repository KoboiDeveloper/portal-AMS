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
import { getMutasi, rejectMutasi, submitMutasi } from "../../../../../services/scm/scm.service";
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

const getLines = (data) => {
  if (!data) return [];
  if (Array.isArray(data.lines)) return data.lines;
  if (Array.isArray(data.details)) return data.details;
  return [];
};

const hasFlag = (data, ...keys) => keys.some((k) => Boolean(data?.[k]));

const InfoItem = ({ label, value }) => (
  <div className="data-item">
    <div className="data-col">
      <span className="data-label">{label}</span>
      <span className="data-value">{value || "—"}</span>
    </div>
  </div>
);

const ScmMutasiOutDetailPage = () => {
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getMutasi(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail mutasi gagal dimuat.");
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

  const runAction = async () => {
    if (!actionMode) return;
    if (actionMode === "reject" && !actionNotes.trim()) {
      setActionError("Catatan wajib diisi.");
      return;
    }
    setActionBusy(true);
    setActionError("");
    try {
      const body = { notes: actionNotes.trim() };
      const res = actionMode === "submit" ? await submitMutasi(id, body) : await rejectMutasi(id, body);
      setFlash(res?.message || "Berhasil.");
      setActionMode(null);
      setActionNotes("");
      setData(res?.data || null);
    } catch (err) {
      setActionError(err?.message || "Aksi gagal.");
    } finally {
      setActionBusy(false);
    }
  };

  const lines = getLines(data);
  const canSubmit = hasFlag(data, "canSubmit", "can_submit");
  const canReject = hasFlag(data, "canReject", "can_reject");
  const canEdit = hasFlag(data, "canEdit", "can_edit");

  return (
    <>
      <Head title={data?.noMutasi ? `Mutasi ${data.noMutasi}` : "Detail Mutasi Out"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.noMutasi || data?.noMutasiOut || "Detail Mutasi Out"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">{data?.statusName ? `Status: ${data.statusName}` : "Detail mutasi keluar."}</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {canEdit ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/md/mutasi-out/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/md/mutasi-out")}>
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
                {canSubmit || canReject ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Proses Status</h6>
                      {!actionMode ? (
                        <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                          {canSubmit ? (
                            <Button
                              color="success"
                              size="sm"
                              onClick={() => {
                                setActionMode("submit");
                                setActionNotes("Submit");
                                setActionError("");
                              }}
                            >
                              Submit
                            </Button>
                          ) : null}
                          {canReject ? (
                            <Button
                              color="warning"
                              size="sm"
                              onClick={() => {
                                setActionMode("reject");
                                setActionNotes("");
                                setActionError("");
                              }}
                            >
                              Reject / Koreksi
                            </Button>
                          ) : null}
                        </div>
                      ) : (
                        <div>
                          {actionError ? <div className="alert alert-danger py-2">{actionError}</div> : null}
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
                            <Button
                              color={actionMode === "submit" ? "success" : "warning"}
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
                    <div className="nk-data data-list">
                      <InfoItem label="No Mutasi" value={data.noMutasi || data.noMutasiOut} />
                      <InfoItem label="No Article" value={data.noArticle} />
                      <InfoItem label="Jenis" value={data.jenisLabel || data.objectMutasi} />
                      <InfoItem
                        label="Cabang"
                        value={
                          data.kodeCabang
                            ? `${data.kodeCabang}${data.namaCabang ? ` — ${data.namaCabang}` : ""}`
                            : data.namaCabang
                        }
                      />
                      <InfoItem label="Divisi" value={data.namaDivisi} />
                      <InfoItem label="Tgl Kirim" value={formatDate(data.tanggalKirim)} />
                      <InfoItem label="No Surat Jalan" value={data.noSuratJalan} />
                      <InfoItem label="Keterangan" value={data.keterangan} />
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
                          <span className="sub-text">Qty</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Harga</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Subtotal</span>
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
                            <span className="tb-sub">{line.satuan || line.namaSatuan || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.qtyKirim ?? line.qty)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.hargaBeli ?? line.harga)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.subtotal)}</span>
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
                      <InfoItem label="Status" value={data.statusName} />
                      <InfoItem label="Total Qty" value={formatNumberId(data.totalQty)} />
                      <InfoItem label="Net Total" value={formatNumberId(data.netTotal)} />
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

export default ScmMutasiOutDetailPage;
