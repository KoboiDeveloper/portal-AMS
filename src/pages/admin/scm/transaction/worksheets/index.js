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
import { getWorksheetMeta, listWorksheets } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const LIST_MODES = [
  { value: "inbox", label: "Inbox" },
  { value: "all", label: "Semua" },
];

const STATUS_TONE = {
  draft: "text-warning",
  proses_sample: "text-info",
  proses_qmd: "text-primary",
  closed: "text-success",
  cancel: "text-danger",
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
    hour: "2-digit",
    minute: "2-digit",
  }).format(ts);
};

const statusLabel = (status, statusList) => {
  if (!status) return "—";
  const found = (statusList || []).find((item) => item.value === status);
  return found?.label || status;
};

const ScmWorksheetListPage = () => {
  const [meta, setMeta] = useState(null);
  const [mode, setMode] = useState("inbox");
  const [brandId, setBrandId] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const perPage = 20;

  useEffect(() => {
    getWorksheetMeta()
      .then((body) => setMeta(body?.data || null))
      .catch((err) => setError(err?.message || "Meta Development Sample gagal dimuat."));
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
    listWorksheets({
      mode,
      brandId: brandId || undefined,
      status: status || undefined,
      q: q || undefined,
      page,
      perPage,
    })
      .then((body) => {
        if (!active) return;
        setRows(Array.isArray(body?.data) ? body.data : []);
        setTotal(Number(body?.total) || 0);
        setCounts(body?.counts || {});
      })
      .catch((err) => {
        if (!active) return;
        setRows([]);
        setTotal(0);
        setCounts({});
        setError(err?.message || "Daftar Development Sample gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, brandId, status, q, page]);

  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  const brandList = meta?.brandList || [];
  const statusList = meta?.statusList || [];
  const visibleStatuses = mode === "inbox" ? statusList.filter((s) => s.value !== "closed" && s.value !== "cancel") : statusList;
  const countAll = Object.values(counts).reduce((sum, n) => sum + (Number(n) || 0), 0);

  const resetFilter = () => {
    setBrandId("");
    setStatus("");
    setQuery("");
    setPage(1);
  };

  const changeMode = (next) => {
    setMode(next);
    setStatus("");
    setPage(1);
  };

  const emptyCopy = mode === "inbox" ? "Tidak ada Development Sample di inbox Anda." : "Tidak ada data.";

  return (
    <>
      <Head title="Development Sample" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Development Sample
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Proto MDB → QMD. Dibuat otomatis saat Head Brand approve Worksheet.</p>
              </BlockDes>
            </BlockHeadContent>
            {/* Tombol Tambah disembunyikan: Development Sample kini lahir dari Worksheet (approve Head Brand). */}
          </BlockBetween>
        </BlockHead>

        <Block>
          <DataTable className="scm-master-list">
            <div className="card-inner position-relative card-tools-toggle">
              <ul className="nav nav-tabs nav-tabs-card nav-tabs-xs mb-3">
                {LIST_MODES.map((item) => (
                  <li className="nav-item" key={item.value}>
                    <button
                      type="button"
                      className={`nav-link${mode === item.value ? " active" : ""}`}
                      onClick={() => changeMode(item.value)}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>

              <div className="scm-ws-chips mb-3">
                <button type="button" className={`scm-ws-chip${status === "" ? " is-active" : ""}`} onClick={() => { setStatus(""); setPage(1); }}>
                  Semua <strong>{countAll}</strong>
                </button>
                {visibleStatuses.map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    className={`scm-ws-chip${status === item.value ? " is-active" : ""}`}
                    onClick={() => {
                      setStatus(item.value);
                      setPage(1);
                    }}
                  >
                    {item.label} <strong>{counts[item.value] || 0}</strong>
                  </button>
                ))}
              </div>

              <Row className="g-2 align-items-end">
                <Col xs="6" sm="4" md="3" xl="2">
                  <label className="form-label">Brand</label>
                  <select
                    className="form-control form-control-sm"
                    value={brandId}
                    onChange={(e) => {
                      setBrandId(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Semua</option>
                    {brandList
                      .filter((item) => mode === "all" || item.own)
                      .map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                  </select>
                </Col>
                <Col xs="12" sm="8" md="5" xl="4">
                  <label className="form-label">Cari</label>
                  <div className="form-control-wrap">
                    <div className="form-icon form-icon-left">
                      <Icon name="search" />
                    </div>
                    <input
                      className="form-control form-control-sm"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="No worksheet / designer / deskripsi / article"
                    />
                  </div>
                </Col>
                <Col xs="12" sm="4" md="2" xl="2">
                  <Button color="light" outline size="sm" className="btn-block" onClick={resetFilter}>
                    Reset
                  </Button>
                </Col>
                <Col xs="12" md="2" xl="4" className="text-md-end">
                  <span className="scm-master-count text-soft">{loading ? "Memuat..." : `${from}–${to} dari ${total}`}</span>
                </Col>
              </Row>
            </div>

            {error ? (
              <div className="card-inner py-2">
                <div className="alert alert-danger mb-0 py-2">{error}</div>
              </div>
            ) : null}

            <div className="table-responsive">
              <DataTableBody compact>
                <DataTableHead>
                  <DataTableRow className="scm-col-foto">
                    <span className="sub-text" />
                  </DataTableRow>
                  <DataTableRow className="scm-col-plu">
                    <span className="sub-text">No Worksheet</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Tgl Terima</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Brand</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-nama">
                    <span className="sub-text">Designer</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Sourcing</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-status">
                    <span className="sub-text">Status</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">No Article</span>
                  </DataTableRow>
                  <DataTableRow className="nk-tb-col-tools text-end">
                    <span className="sub-text">Aksi</span>
                  </DataTableRow>
                </DataTableHead>
                {!loading && rows.length === 0 ? (
                  <DataTableItem>
                    <DataTableRow>
                      <span className="text-soft">{emptyCopy}</span>
                    </DataTableRow>
                  </DataTableItem>
                ) : null}
                {rows.map((row) => (
                  <DataTableItem key={row.id}>
                    <DataTableRow className="scm-col-foto">
                      <span className="scm-thumb">{row.fotoUrl ? <img src={row.fotoUrl} alt="" /> : <Icon name="img" />}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-plu">
                      <span className="tb-lead">{row.worksheetNumber || "—"}</span>
                      {row.wsNo ? (
                        <span className="tb-sub">
                          <Link to={appPath(`/admin/scm/transaction/crv-worksheets/${row.wsHeaderId}`)}>
                            <Icon name="link" /> {row.wsNo}
                          </Link>
                        </span>
                      ) : null}
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatDate(row.tglTerima)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.brandName || "—"}</span>
                      {row.ownBrand === false ? <span className="tb-sub text-soft small">Brand lain · hanya lihat</span> : null}
                    </DataTableRow>
                    <DataTableRow className="scm-col-nama">
                      <span className="tb-sub">{row.designer || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.sourcingType || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-status">
                      <span className={`tb-status ${STATUS_TONE[row.status] || "text-primary"}`}>{statusLabel(row.status, statusList)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.noArticle || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="nk-tb-col-tools text-end">
                      <ul className="nk-tb-actions gx-1 justify-content-end">
                        <li>
                          <Link
                            className="btn btn-trigger btn-icon"
                            to={appPath(`/admin/scm/transaction/worksheets/${row.id}`)}
                            title="Lihat"
                          >
                            <Icon name="eye" />
                          </Link>
                        </li>
                        {row.canEdit ? (
                          <li>
                            <Link
                              className="btn btn-trigger btn-icon"
                              to={appPath(`/admin/scm/transaction/worksheets/${row.id}/edit`)}
                              title="Ubah"
                            >
                              <Icon name="edit" />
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

export default ScmWorksheetListPage;
