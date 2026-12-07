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
import { getArticleMeta, listArticles } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const formatDate = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 10);
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return value;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(ts);
};

const LIST_MODES = [
  { value: "inbox", label: "Inbox" },
  { value: "all", label: "Semua" },
];

const ScmArticleListPage = () => {
  const yearNow = new Date().getFullYear();
  const [meta, setMeta] = useState(null);
  const [mode, setMode] = useState("inbox");
  const [tahunAwal, setTahunAwal] = useState(String(yearNow - 1));
  const [tahunAkhir, setTahunAkhir] = useState(String(yearNow));
  const [brandId, setBrandId] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const perPage = 20;

  useEffect(() => {
    getArticleMeta()
      .then((body) => {
        const data = body?.data || null;
        setMeta(data);
        if (data?.tahunAwalDefault != null) setTahunAwal(String(data.tahunAwalDefault));
        if (data?.tahunAkhirDefault != null) setTahunAkhir(String(data.tahunAkhirDefault));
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
    const controller = new AbortController();
    setLoading(true);
    setError("");
    listArticles(
      {
        mode,
        tahunAwal,
        tahunAkhir,
        brandId: brandId || undefined,
        status: status || undefined,
        q: q || undefined,
        page,
        perPage,
      },
      { signal: controller.signal }
    )
      .then((body) => {
        if (!active) return;
        setRows(Array.isArray(body?.data) ? body.data : []);
        setTotal(Number(body?.total) || 0);
      })
      .catch((err) => {
        if (!active || err?.code === "ERR_CANCELED" || err?.name === "CanceledError") return;
        setRows([]);
        setTotal(0);
        setError(err?.message || "Daftar article gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [mode, tahunAwal, tahunAkhir, brandId, status, q, page]);

  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  const tahunList = meta?.tahunList || [yearNow - 1, yearNow];
  const brandList = meta?.brandList || [];
  const statusList = meta?.statusList || [];

  const resetFilter = () => {
    setTahunAwal(String(meta?.tahunAwalDefault ?? yearNow - 1));
    setTahunAkhir(String(meta?.tahunAkhirDefault ?? yearNow));
    setBrandId("");
    setStatus("");
    setQuery("");
    setPage(1);
  };

  const emptyCopy = mode === "inbox" ? "Tidak ada tugas di antrian Anda." : "Tidak ada data.";
  const canCreate = meta?.canCreate !== false;

  return (
    <>
      <Head title="Article" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Article
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Inbox = tugas group Anda. Jalur: MDB → HBR → AIC → (MMD/IMD) → PLU.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              {canCreate ? (
                <Link className="btn btn-primary" to={appPath("/admin/scm/transaction/articles/new")}>
                  <Icon name="plus" />
                  <span>Tambah</span>
                </Link>
              ) : null}
            </BlockHeadContent>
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
                      onClick={() => {
                        setMode(item.value);
                        setPage(1);
                        if (item.value === "inbox") {
                          setTahunAwal(String(meta?.tahunAwalDefault ?? yearNow - 1));
                          setTahunAkhir(String(meta?.tahunAkhirDefault ?? yearNow));
                        } else {
                          setTahunAwal(String(yearNow));
                          setTahunAkhir(String(yearNow));
                        }
                      }}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
              <Row className="g-2 align-items-end">
                <Col xs="6" sm="4" md="2" xl="1">
                  <label className="form-label">Thn Awal</label>
                  <select
                    className="form-control form-control-sm"
                    value={tahunAwal}
                    onChange={(e) => {
                      setTahunAwal(e.target.value);
                      setPage(1);
                    }}
                  >
                    {tahunList.map((th) => (
                      <option key={th} value={th}>
                        {th}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="6" sm="4" md="2" xl="1">
                  <label className="form-label">Thn Akhir</label>
                  <select
                    className="form-control form-control-sm"
                    value={tahunAkhir}
                    onChange={(e) => {
                      setTahunAkhir(e.target.value);
                      setPage(1);
                    }}
                  >
                    {tahunList.map((th) => (
                      <option key={th} value={th}>
                        {th}
                      </option>
                    ))}
                  </select>
                </Col>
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
                    {brandList.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="6" sm="4" md="3" xl="2">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control form-control-sm"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Semua</option>
                    {statusList.map((item) => (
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
                      placeholder="No article / designer / brand"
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
                    <span className="sub-text">No Article</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Tgl Buat</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Brand</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-nama">
                    <span className="sub-text">Designer</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Jalur</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Section</span>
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
                      <span className="text-soft">{emptyCopy}</span>
                    </DataTableRow>
                  </DataTableItem>
                ) : null}
                {rows.map((row) => (
                  <DataTableItem key={row.id}>
                    <DataTableRow className="scm-col-plu">
                      <span className="tb-lead">{row.noArticle || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatDate(row.tglBuat)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.brandName || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-nama">
                      <span className="tb-sub">{row.designer || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.sourceLaneLabel || row.sourceName || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.sectionName || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-status">
                      <span className={`tb-status ${row.canReject || /koreksi/i.test(row.statusName || "") ? "text-danger" : "text-primary"}`}>
                        {row.statusName || "—"}
                      </span>
                    </DataTableRow>
                    <DataTableRow className="nk-tb-col-tools text-end">
                      <ul className="nk-tb-actions gx-1 justify-content-end">
                        <li>
                          <Link
                            className="btn btn-trigger btn-icon"
                            to={appPath(`/admin/scm/transaction/articles/${row.id}`)}
                            title="Lihat"
                          >
                            <Icon name="eye" />
                          </Link>
                        </li>
                        {row.canEdit ? (
                          <li>
                            <Link
                              className="btn btn-trigger btn-icon"
                              to={appPath(`/admin/scm/transaction/articles/${row.id}/edit`)}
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

export default ScmArticleListPage;
