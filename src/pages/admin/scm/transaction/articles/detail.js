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
import { cancelArticle, getArticle, holdArticle, rejectArticle, submitArticle } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const formatDate = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 10);
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return value;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(ts);
};

const formatStamp = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 16).replace("T", " ");
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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

const ScmArticleDetailPage = () => {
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
    getArticle(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail article gagal dimuat.");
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

  const openAction = (mode) => {
    setActionMode(mode);
    setActionNotes("");
    setActionError("");
  };

  const runAction = async () => {
    if (!actionNotes.trim()) {
      setActionError("Komentar wajib diisi.");
      return;
    }
    setActionBusy(true);
    setActionError("");
    try {
      const body = { notes: actionNotes.trim() };
      let res;
      if (actionMode === "submit") res = await submitArticle(id, body);
      else if (actionMode === "koreksi") res = await rejectArticle(id, body);
      else if (actionMode === "cancel") res = await cancelArticle(id, body);
      else if (actionMode === "hold") res = await holdArticle(id, body);
      setFlash(res?.message || "Berhasil.");
      setActionMode(null);
      if (res?.data) setData(res.data);
    } catch (err) {
      setActionError(err?.message || "Aksi gagal.");
    } finally {
      setActionBusy(false);
    }
  };

  const logs = Array.isArray(data?.logs) ? data.logs : [];
  const steps = Array.isArray(data?.laneSteps) ? data.laneSteps : [];
  const timeline = Array.isArray(data?.productionTimeline) ? data.productionTimeline : [];
  const canReject = Boolean(data?.canReject || data?.canKoreksi);
  const hasActions = data && (data.canSubmit || canReject || data.canCancel || data.canHold);
  const actionTitle = {
    submit: "Submit",
    koreksi: "Koreksi",
    cancel: "Cancel",
    hold: "Hold",
  }[actionMode];

  return (
    <>
      <Head title={data?.noArticle ? `Article ${data.noArticle}` : "Detail Article"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.noArticle || "Detail Article"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">
                  {data?.statusName ? `Status: ${data.statusName}` : "Detail article."}
                  {data?.sourceLaneLabel ? ` · ${data.sourceLaneLabel}` : ""}
                  {data?.statusGroup ? ` · Group ${data.statusGroup}` : ""}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {data?.canEdit ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/transaction/articles/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/transaction/articles")}>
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
                {steps.length > 0 ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner py-3">
                      <h6 className="title mb-2">Jalur {data.sourceLaneLabel || ""}</h6>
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
                ) : null}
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
                          {canReject ? (
                            <Button color="warning" size="sm" onClick={() => openAction("koreksi")}>
                              Koreksi
                            </Button>
                          ) : null}
                          {data.canHold ? (
                            <Button color="warning" outline size="sm" onClick={() => openAction("hold")}>
                              Hold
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
                            <label className="form-label">Komentar *</label>
                            <textarea
                              className="form-control"
                              rows={2}
                              value={actionNotes}
                              onChange={(e) => setActionNotes(e.target.value)}
                              placeholder={actionMode === "submit" ? "Catatan submit" : "Alasan"}
                            />
                          </div>
                          <div className="d-flex" style={{ gap: 8 }}>
                            <Button
                              color={actionMode === "cancel" ? "danger" : actionMode === "koreksi" || actionMode === "hold" ? "warning" : "primary"}
                              size="sm"
                              disabled={actionBusy}
                              onClick={runAction}
                            >
                              {actionBusy ? "Memproses..." : actionTitle}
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
                      <InfoItem label="No Article" value={data.noArticle} />
                      <InfoItem
                        label="Brand"
                        value={data.brandKode ? `${data.brandKode} — ${data.brandName || ""}` : data.brandName}
                      />
                      <InfoItem label="Designer" value={data.designer} />
                      <InfoItem label="Grafis" value={data.grafis} />
                      <InfoItem label="Jalur" value={data.sourceLaneLabel || data.sourceName} />
                      <InfoItem label="Source" value={data.sourceName} />
                      <InfoItem label="Section" value={data.sectionName} />
                      <InfoItem label="Kategori" value={data.trafficKode ? `${data.trafficKode} — ${data.trafficName || ""}` : data.trafficName} />
                      <InfoItem label="Thema" value={data.theme} />
                      <InfoItem label="Tagline" value={data.taglineBrand} />
                      <InfoItem label="In Store" value={data.tglInStore} />
                      <InfoItem label="Departement" value={data.kodeDept} />
                      <InfoItem label="Class" value={data.kodeCombine} />
                      <InfoItem label="Style" value={data.styleName} />
                      <InfoItem label="Size" value={data.size} />
                      <InfoItem label="Ratio" value={data.ratio} />
                      <InfoItem label="Product Name" value={data.productName} />
                      <InfoItem label="Qty Order" value={data.qtyOrder} />
                      <InfoItem label="Consumption" value={data.consumption} />
                      <InfoItem label="Supplier" value={data.supplierName} />
                      <InfoItem label="Supplier Article" value={data.supplierArticleName} />
                      <InfoItem label="Tgl Buat" value={formatDate(data.tglBuat)} />
                      <InfoItem label="Description" value={data.description} />
                      <InfoItem label="Notes" value={data.notes} />
                      {data.imageUrl ? (
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Foto depan</span>
                            <span className="data-value">
                              <img src={data.imageUrl} alt="Foto depan" style={{ maxHeight: 140, borderRadius: 4 }} />
                            </span>
                          </div>
                        </div>
                      ) : (
                        <InfoItem label="Foto depan" value={data.imageFront} />
                      )}
                    </div>
                  </div>
                </div>

                {data.showProductionMonitor ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Monitor produksi</h6>
                      <p className="text-soft small mb-3">
                        Setelah PLU, pekerjaan AMS selesai. Tahap cutting–finishing diisi aplikasi produksi (baca saja).
                      </p>
                      {timeline.length === 0 ? (
                        <p className="text-soft mb-0">Belum ada jejak produksi.</p>
                      ) : (
                        <div className="table-responsive">
                          <table className="table table-sm mb-0">
                            <thead>
                              <tr>
                                <th>Tahap</th>
                                <th>Mulai</th>
                                <th>Selesai</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {timeline.map((row) => (
                                <tr key={row.key}>
                                  <td>{row.label}</td>
                                  <td>{formatStamp(row.tglMulai)}</td>
                                  <td>{formatStamp(row.tglSelesai)}</td>
                                  <td>
                                    <span className={row.done ? "text-success" : "text-soft"}>
                                      {row.done ? "Selesai" : row.tglMulai ? row.statusName || "Berjalan" : "Belum"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                <DataTable className="scm-master-list">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Log status</h6>
                  </div>
                  <div className="table-responsive">
                    <DataTableBody compact>
                      <DataTableHead>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Mulai</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-status">
                          <span className="sub-text">Status</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-nama">
                          <span className="sub-text">Komentar</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">User</span>
                        </DataTableRow>
                      </DataTableHead>
                      {logs.length === 0 ? (
                        <DataTableItem>
                          <DataTableRow>
                            <span className="text-soft">Belum ada log.</span>
                          </DataTableRow>
                        </DataTableItem>
                      ) : (
                        logs.map((row) => (
                          <DataTableItem key={row.id}>
                            <DataTableRow>
                              <span>{formatDate(row.tglMulai)}</span>
                            </DataTableRow>
                            <DataTableRow>
                              <span className={row.isReject ? "text-danger" : ""}>{row.statusName || "—"}</span>
                            </DataTableRow>
                            <DataTableRow>
                              <span>{row.notes || "—"}</span>
                            </DataTableRow>
                            <DataTableRow>
                              <span>{row.updatedBy || "—"}</span>
                            </DataTableRow>
                          </DataTableItem>
                        ))
                      )}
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
                      <InfoItem label="Group status" value={data.statusGroup} />
                      <InfoItem label="Jalur" value={data.sourceLaneLabel} />
                      <InfoItem label="Est. HPP" value={data.estHpp} />
                      <InfoItem label="Est. Harga Jual" value={data.estHargaJual} />
                      <InfoItem label="Difficulty" value={data.difficulty} />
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

export default ScmArticleDetailPage;
