import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
import { getPurchaseMeta, listPurchases } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const MONTHS = [
  { value: "", label: "Semua" },
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const formatDate = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 10);
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return value;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(ts);
};

const ScmPurchaseListPage = () => {
  const yearNow = new Date().getFullYear();
  const [meta, setMeta] = useState(null);
  const [tahun, setTahun] = useState(String(yearNow));
  const [bulan, setBulan] = useState(String(new Date().getMonth() + 1).padStart(2, "0"));
  const [status, setStatus] = useState("");
  const [objectId, setObjectId] = useState("");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const perPage = 20;

  useEffect(() => {
    getPurchaseMeta()
      .then((body) => {
        const data = body?.data || null;
        setMeta(data);
        if (data?.tahunDefault) setTahun(String(data.tahunDefault));
        if (data?.bulanDefault) setBulan(String(data.bulanDefault).padStart(2, "0"));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listPurchases({
      tahun,
      bulan: bulan || undefined,
      status: status || undefined,
      objectId: objectId || undefined,
      q: q || undefined,
      page,
      perPage,
    })
      .then((body) => {
        if (!active) return;
        setRows(Array.isArray(body?.data) ? body.data : []);
        setTotal(Number(body?.total) || 0);
      })
      .catch((err) => {
        if (!active) return;
        setRows([]);
        setTotal(0);
        setError(err?.message || "Daftar PO gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tahun, bulan, status, objectId, q, page]);

  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  const tahunList = meta?.tahunList || [yearNow];
  const statusList = meta?.statusList || [];
  const jenisList = meta?.jenisList || [];

  const resetFilter = () => {
    setTahun(String(meta?.tahunDefault || yearNow));
    setBulan(String(meta?.bulanDefault || new Date().getMonth() + 1).padStart(2, "0"));
    setStatus("");
    setObjectId("");
    setQuery("");
    setPage(1);
  };

  return (
    <>
      <Head title="Purchase Order" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Purchase Order
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Daftar purchase order bahan baku.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-primary" to={appPath("/admin/scm/transaction/purchases/new")}>
                <Icon name="plus" />
                <span>Tambah PO</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          <DataTable className="scm-master-list">
            <div className="card-inner position-relative card-tools-toggle">
              <Row className="g-2 align-items-end">
                <Col xs="6" sm="4" md="2" xl="1">
                  <label className="form-label">Tahun</label>
                  <select className="form-control form-control-sm" value={tahun} onChange={(e) => { setTahun(e.target.value); setPage(1); }}>
                    {tahunList.map((th) => (
                      <option key={th} value={th}>
                        {th}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="6" sm="4" md="2" xl="2">
                  <label className="form-label">Bulan</label>
                  <select className="form-control form-control-sm" value={bulan} onChange={(e) => { setBulan(e.target.value); setPage(1); }}>
                    {MONTHS.map((m) => (
                      <option key={m.value || "all"} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="6" sm="4" md="3" xl="2">
                  <label className="form-label">Status</label>
                  <select className="form-control form-control-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                    <option value="">Semua</option>
                    {statusList.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="6" sm="4" md="3" xl="2">
                  <label className="form-label">Jenis PO</label>
                  <select className="form-control form-control-sm" value={objectId} onChange={(e) => { setObjectId(e.target.value); setPage(1); }}>
                    <option value="">Semua</option>
                    {jenisList.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="12" sm="8" md="4" xl="3">
                  <label className="form-label">Cari</label>
                  <div className="form-control-wrap">
                    <div className="form-icon form-icon-left">
                      <Icon name="search" />
                    </div>
                    <input
                      className="form-control form-control-sm"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="No PO / article / supplier"
                    />
                  </div>
                </Col>
                <Col xs="12" sm="4" md="2" xl="2">
                  <Button color="light" outline size="sm" className="btn-block" onClick={resetFilter}>
                    Reset
                  </Button>
                </Col>
              </Row>
              <div className="d-flex justify-content-end mt-2">
                <span className="scm-master-count text-soft">{loading ? "Memuat..." : `${from}–${to} dari ${total}`}</span>
              </div>
            </div>

            {error ? (
              <div className="card-inner py-2">
                <div className="alert alert-danger mb-0 py-2">{error}</div>
              </div>
            ) : null}

            <div className="table-responsive">
              <DataTableBody compact>
                <DataTableHead>
                  <DataTableRow className="scm-col-plu">
                    <span className="sub-text">No PO</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Tgl Buat</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">No Article</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">QC</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-nama">
                    <span className="sub-text">Supplier</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Tgl Kirim</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-status">
                    <span className="sub-text">Status</span>
                  </DataTableRow>
                  <DataTableRow className="nk-tb-col-tools text-end">
                    <span className="sub-text">Aksi</span>
                  </DataTableRow>
                </DataTableHead>
                {!loading && rows.length === 0 ? (
                  <DataTableItem>
                    <DataTableRow>
                      <span className="text-soft">Tidak ada data.</span>
                    </DataTableRow>
                  </DataTableItem>
                ) : null}
                {rows.map((row) => (
                  <DataTableItem key={row.id}>
                    <DataTableRow className="scm-col-plu">
                      <span className="tb-lead">{row.noPo || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatDate(row.createdAt)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.noArticle || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.qc || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-nama">
                      <span className="tb-sub">{row.supplierName || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatDate(row.tanggalKirim)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-status">
                      <span className="tb-status text-primary">{row.statusName || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="nk-tb-col-tools text-end">
                      <ul className="nk-tb-actions gx-1 justify-content-end">
                        <li>
                          <Link
                            className="btn btn-trigger btn-icon"
                            to={appPath(`/admin/scm/transaction/purchases/${row.id}`)}
                            title="Lihat"
                          >
                            <Icon name="eye" />
                          </Link>
                        </li>
                        {row.canEdit ? (
                          <li>
                            <Link
                              className="btn btn-trigger btn-icon"
                              to={appPath(`/admin/scm/transaction/purchases/${row.id}/edit`)}
                              title="Ubah"
                            >
                              <Icon name="edit" />
                            </Link>
                          </li>
                        ) : null}
                        {row.canApprove ? (
                          <li>
                            <Link
                              className="btn btn-trigger btn-icon"
                              to={appPath(`/admin/scm/transaction/purchases/${row.id}`)}
                              title="Approval"
                            >
                              <Icon name="check" />
                            </Link>
                          </li>
                        ) : null}
                      </ul>
                    </DataTableRow>
                  </DataTableItem>
                ))}
              </DataTableBody>
            </div>

            <div className="card-inner border-top scm-master-pager">
              <div className="d-flex align-items-center justify-content-between">
                <Button color="light" outline size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
                  Prev
                </Button>
                <span className="text-soft small">
                  {page} / {pages}
                </span>
                <Button color="light" outline size="sm" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          </DataTable>
        </Block>
      </Content>
    </>
  );
};

export default ScmPurchaseListPage;
