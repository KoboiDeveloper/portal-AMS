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
import { getFakturBahan, submitFakturBahan } from "../../../../../services/scm/scm.service";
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

const ScmFakturBahanDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(location.state?.flash || "");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [notes, setNotes] = useState("Submit");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getFakturBahan(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail faktur bahan gagal dimuat.");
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

  const runSubmit = async () => {
    setActionBusy(true);
    setActionError("");
    try {
      const res = await submitFakturBahan(id, { notes: notes.trim() });
      setFlash(res?.message || "Berhasil di-submit.");
      setConfirmSubmit(false);
      setData(res?.data || null);
    } catch (err) {
      setActionError(err?.message || "Submit gagal.");
    } finally {
      setActionBusy(false);
    }
  };

  const lines = getLines(data);
  const canSubmit = hasFlag(data, "canSubmit", "can_submit");
  const canEdit = hasFlag(data, "canEdit", "can_edit");

  return (
    <>
      <Head title={data?.noFaktur ? `Faktur ${data.noFaktur}` : "Detail Faktur Bahan"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.noFaktur || "Detail Faktur Bahan"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">{data?.statusName ? `Status: ${data.statusName}` : "Detail faktur bahan."}</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {canEdit ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/md/faktur-bahan/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/md/faktur-bahan")}>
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
                {canSubmit ? (
                  <div className="card card-bordered mb-3">
                    <div className="card-inner">
                      <h6 className="title mb-2">Submit</h6>
                      {!confirmSubmit ? (
                        <Button color="success" size="sm" onClick={() => setConfirmSubmit(true)}>
                          Submit
                        </Button>
                      ) : (
                        <div>
                          {actionError ? <div className="alert alert-danger py-2">{actionError}</div> : null}
                          <div className="form-group">
                            <label className="form-label">Catatan</label>
                            <textarea className="form-control" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                          </div>
                          <div className="d-flex" style={{ gap: 8 }}>
                            <Button color="success" size="sm" disabled={actionBusy} onClick={runSubmit}>
                              {actionBusy ? "Memproses..." : "Ya, submit"}
                            </Button>
                            <Button color="light" outline size="sm" disabled={actionBusy} onClick={() => setConfirmSubmit(false)}>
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
                      <InfoItem label="No Faktur" value={data.noFaktur} />
                      <InfoItem label="No Article" value={data.noArticle} />
                      <InfoItem
                        label="Supplier"
                        value={data.kodeSupplier ? `${data.kodeSupplier} — ${data.supplierName || ""}` : data.supplierName}
                      />
                      <InfoItem label="PPN" value={data.isPpn ? "Ya" : "Tidak"} />
                      <InfoItem label="Diskon" value={formatNumberId(data.diskon)} />
                      <InfoItem label="Tgl Kirim" value={formatDate(data.tanggalKirim)} />
                      <InfoItem label="Tgl Realisasi" value={formatDate(data.tanggalRealisasi)} />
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
                            <span className="tb-sub">{line.satuan || "—"}</span>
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
                      <InfoItem label="Total" value={formatNumberId(data.totalHarga)} />
                      <InfoItem label="Diskon" value={formatNumberId(data.totalDiskon)} />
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

export default ScmFakturBahanDetailPage;
