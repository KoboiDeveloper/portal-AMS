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
import { closeQmdFinal, getQmdFinal } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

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

const ScmQmdFinalDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(location.state?.flash || "");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    return getQmdFinal(id)
      .then((body) => setData(body?.data || null))
      .catch((err) => {
        setData(null);
        setError(err?.message || "Detail QMD Final gagal dimuat.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getQmdFinal(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail QMD Final gagal dimuat.");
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

  const onClose = async () => {
    setActionBusy(true);
    setActionError("");
    try {
      const res = await closeQmdFinal(id, {});
      setFlash(res?.message || "QMD Final berhasil di-close.");
      setConfirmClose(false);
      setData(res?.data || null);
      if (!res?.data) await load();
    } catch (err) {
      setActionError(err?.message || "Close gagal.");
    } finally {
      setActionBusy(false);
    }
  };

  const worksheets = Array.isArray(data?.worksheets) ? data.worksheets : [];
  const peserta = Array.isArray(data?.peserta) ? data.peserta : [];

  return (
    <>
      <Head title={data?.qmdFinalNumber ? `QMD Final ${data.qmdFinalNumber}` : "Detail QMD Final"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.qmdFinalNumber || "Detail QMD Final"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">{data?.status ? `Status: ${data.status}` : "Detail QMD Final."}</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {data?.canEdit ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/transaction/qmd-finals/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/transaction/qmd-finals")}>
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
                {data.canClose ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Aksi</h6>
                      {!confirmClose ? (
                        <Button color="primary" size="sm" onClick={() => { setConfirmClose(true); setActionError(""); }}>
                          Close
                        </Button>
                      ) : (
                        <div>
                          {actionError ? <div className="alert alert-danger py-2">{actionError}</div> : null}
                          <p className="text-soft small mb-2">Tutup QMD Final draft ini?</p>
                          <div className="d-flex" style={{ gap: 8 }}>
                            <Button color="primary" size="sm" disabled={actionBusy} onClick={onClose}>
                              {actionBusy ? "Memproses..." : "Ya, close"}
                            </Button>
                            <Button color="light" outline size="sm" disabled={actionBusy} onClick={() => setConfirmClose(false)}>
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
                      <InfoItem label="No QMD Final" value={data.qmdFinalNumber} />
                      <InfoItem
                        label="Brand"
                        value={data.brandKode ? `${data.brandKode} — ${data.brandName || ""}` : data.brandName}
                      />
                      <InfoItem label="Tgl QMD Final" value={formatDate(data.tglQmdFinal)} />
                      <InfoItem label="Status" value={data.status} />
                    </div>
                  </div>
                </div>

                <DataTable className="scm-master-list mb-3">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Worksheet</h6>
                  </div>
                  <div className="table-responsive">
                    <DataTableBody compact>
                      <DataTableHead>
                        <DataTableRow className="scm-col-plu">
                          <span className="sub-text">No Worksheet</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-nama">
                          <span className="sub-text">Designer</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Sourcing</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Tgl QMD Final</span>
                        </DataTableRow>
                      </DataTableHead>
                      {worksheets.length === 0 ? (
                        <DataTableItem>
                          <DataTableRow>
                            <span className="text-soft">Belum ada worksheet.</span>
                          </DataTableRow>
                        </DataTableItem>
                      ) : null}
                      {worksheets.map((row) => (
                        <DataTableItem key={row.id}>
                          <DataTableRow className="scm-col-plu">
                            <span className="tb-sub">{row.worksheetNumber || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-nama">
                            <span className="tb-sub">{row.designer || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{row.sourcingType || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatDate(row.tglQmdFinal)}</span>
                          </DataTableRow>
                        </DataTableItem>
                      ))}
                    </DataTableBody>
                  </div>
                </DataTable>

                <DataTable className="scm-master-list">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Peserta</h6>
                  </div>
                  <div className="table-responsive">
                    <DataTableBody compact>
                      <DataTableHead>
                        <DataTableRow className="scm-col-nama">
                          <span className="sub-text">Nama</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Jabatan</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-nama">
                          <span className="sub-text">Catatan</span>
                        </DataTableRow>
                      </DataTableHead>
                      {peserta.length === 0 ? (
                        <DataTableItem>
                          <DataTableRow>
                            <span className="text-soft">Belum ada peserta.</span>
                          </DataTableRow>
                        </DataTableItem>
                      ) : null}
                      {peserta.map((row) => (
                        <DataTableItem key={row.id || `${row.nama}-${row.jabatan}`}>
                          <DataTableRow className="scm-col-nama">
                            <span className="tb-sub">{row.nama || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{row.jabatan || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-nama">
                            <span className="tb-sub">{row.catatan || "—"}</span>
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
                      <InfoItem label="Jumlah Worksheet" value={String(worksheets.length)} />
                      <InfoItem label="Jumlah Peserta" value={String(peserta.length)} />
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

export default ScmQmdFinalDetailPage;
