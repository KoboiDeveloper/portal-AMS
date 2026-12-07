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
import { getCrvWorksheetMeta, listCrvWorksheets } from "../../../../../services/scm/scm.service";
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

const ScmCrvWorksheetListPage = () => {
  const [meta, setMeta] = useState(null);
  const [mode, setMode] = useState("inbox");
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
    getCrvWorksheetMeta()
      .then((body) => setMeta(body?.data || null))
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
    listCrvWorksheets(
      {
        mode,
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
        setError(err?.message || "Daftar worksheet gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [mode, brandId, status, q, page]);

  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  const brandList = meta?.brandList || [];
  const statusList = meta?.statusList || [];
  const canCreate = Boolean(meta?.canCreate);
  const emptyCopy = mode === "inbox" ? "Tidak ada worksheet di antrian Anda" : "Tidak ada data.";

  return (
    <>
      <Head title="Worksheet" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Worksheet
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Design CRV. Antrian: Creative → Head Brand → Development Sample.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              {canCreate ? (
                <Link className="btn btn-primary" to={appPath("/admin/scm/transaction/crv-worksheets/new")}>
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
                      }}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
              <Row className="g-2 align-items-end">
                <Col xs="6" sm="4" md="3" xl="2">
                  <label className="form-label">Brand</label>
                  <select className="form-control" value={brandId} onChange={(e) => { setBrandId(e.target.value); setPage(1); }}>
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
                  <select className="form-control" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                    <option value="">Semua</option>
                    {statusList.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="12" sm="4" md="4" xl="3">
                  <label className="form-label">Cari</label>
                  <input
                    className="form-control"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="No / nama produk / designer"
                  />
                </Col>
                <Col xs="12" sm="auto">
                  <Button
                    color="light"
                    outline
                    onClick={() => {
                      setBrandId("");
                      setStatus("");
                      setQuery("");
                      setPage(1);
                    }}
                  >
                    Reset
                  </Button>
                </Col>
                <Col className="text-end">
                  <span className="text-soft small">
                    {loading ? "Memuat..." : `${from}–${to} dari ${total}`}
                  </span>
                </Col>
              </Row>
            </div>
            {error ? <div className="alert alert-danger mx-3">{error}</div> : null}
            <DataTableBody compact>
              <DataTableHead>
                <DataTableRow className="scm-col-foto">
                  <span>PDF</span>
                </DataTableRow>
                <DataTableRow>
                  <span>No</span>
                </DataTableRow>
                <DataTableRow>
                  <span>Brand</span>
                </DataTableRow>
                <DataTableRow>
                  <span>Nama produk</span>
                </DataTableRow>
                <DataTableRow>
                  <span>Designer</span>
                </DataTableRow>
                <DataTableRow>
                  <span>Deadline</span>
                </DataTableRow>
                <DataTableRow>
                  <span>Status</span>
                </DataTableRow>
                <DataTableRow>
                  <span>Group</span>
                </DataTableRow>
                <DataTableRow className="nk-tb-col-tools text-end">
                  <span>Aksi</span>
                </DataTableRow>
              </DataTableHead>
              {!loading && rows.length === 0 ? (
                <DataTableItem>
                  <DataTableRow colSpan="9">
                    <span className="text-soft">{emptyCopy}</span>
                  </DataTableRow>
                </DataTableItem>
              ) : null}
              {rows.map((row) => (
                <DataTableItem key={row.id}>
                  <DataTableRow className="scm-col-foto">
                    <span className="scm-thumb" title={row.hasPdf ? "Ada PDF" : "Belum ada PDF"}>
                      <Icon name={row.hasPdf ? "file-pdf" : "file"} />
                    </span>
                  </DataTableRow>
                  <DataTableRow>
                    <span className="tb-lead">{row.noWs || "—"}</span>
                  </DataTableRow>
                  <DataTableRow>
                    <span>{row.brandKode || row.brandName || "—"}</span>
                  </DataTableRow>
                  <DataTableRow>
                    <span>{row.namaProduk || "—"}</span>
                  </DataTableRow>
                  <DataTableRow>
                    <span>{row.designer || "—"}</span>
                  </DataTableRow>
                  <DataTableRow>
                    <span>{formatDate(row.tglDeadline)}</span>
                  </DataTableRow>
                  <DataTableRow>
                    <span className="tb-status">{row.statusLabel || row.status || "—"}</span>
                  </DataTableRow>
                  <DataTableRow>
                    <span>{row.currentGroup || "—"}</span>
                  </DataTableRow>
                  <DataTableRow className="nk-tb-col-tools text-end">
                    <Link className="btn btn-sm btn-primary" to={appPath(`/admin/scm/transaction/crv-worksheets/${row.id}`)}>
                      Buka
                    </Link>
                  </DataTableRow>
                </DataTableItem>
              ))}
            </DataTableBody>
            {pages > 1 ? (
              <div className="card-inner scm-master-pager">
                <div className="d-flex justify-content-between align-items-center">
                  <Button size="sm" color="light" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                    Prev
                  </Button>
                  <span className="text-soft small">
                    Hal {page} / {pages}
                  </span>
                  <Button
                    size="sm"
                    color="light"
                    disabled={page >= pages}
                    onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </DataTable>
        </Block>
      </Content>
    </>
  );
};

export default ScmCrvWorksheetListPage;
