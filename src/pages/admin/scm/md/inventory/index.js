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
import { getInventoryMeta, listInventory } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const formatNumberId = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
};

const ScmInventoryListPage = () => {
  const [meta, setMeta] = useState(null);
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [showZero, setShowZero] = useState(false);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const perPage = 20;

  useEffect(() => {
    getInventoryMeta()
      .then((body) => {
        const data = body?.data || null;
        setMeta(data);
        if (data?.showZeroDefault != null) setShowZero(Boolean(data.showZeroDefault));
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
    listInventory({
      q: q || undefined,
      showZero: showZero ? 1 : 0,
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
        setError(err?.message || "Daftar inventory gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, showZero, page]);

  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  const resetFilter = () => {
    setQuery("");
    setShowZero(Boolean(meta?.showZeroDefault));
    setPage(1);
  };

  const detailKey = (row) => row.id || row.plu;

  return (
    <>
      <Head title="Inventory Stock" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Inventory Stock
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Stok bahan baku terakhir per PLU.</p>
              </BlockDes>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          <DataTable className="scm-master-list">
            <div className="card-inner position-relative card-tools-toggle">
              <Row className="g-2 align-items-end">
                <Col xs="12" sm="6" md="5" xl="4">
                  <label className="form-label">Cari</label>
                  <div className="form-control-wrap">
                    <div className="form-icon form-icon-left">
                      <Icon name="search" />
                    </div>
                    <input
                      className="form-control form-control-sm"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="PLU / deskripsi"
                    />
                  </div>
                </Col>
                <Col xs="6" sm="3" md="3" xl="2">
                  <label className="form-label d-block">Tampilkan 0</label>
                  <div className="custom-control custom-switch">
                    <input
                      type="checkbox"
                      className="custom-control-input"
                      id="inv-show-zero"
                      checked={showZero}
                      onChange={(e) => {
                        setShowZero(e.target.checked);
                        setPage(1);
                      }}
                    />
                    <label className="custom-control-label" htmlFor="inv-show-zero">
                      {showZero ? "Ya" : "Tidak"}
                    </label>
                  </div>
                </Col>
                <Col xs="6" sm="3" md="2" xl="2">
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
                    <span className="sub-text">PLU</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-nama">
                    <span className="sub-text">Deskripsi</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Dept</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Class</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Cost</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Sisa</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Total</span>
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
                  <DataTableItem key={detailKey(row)}>
                    <DataTableRow className="scm-col-plu">
                      <Link className="tb-lead" to={appPath(`/admin/scm/md/inventory/${encodeURIComponent(detailKey(row))}`)}>
                        {row.plu || "—"}
                      </Link>
                    </DataTableRow>
                    <DataTableRow className="scm-col-nama">
                      <span className="tb-sub">{row.deskripsi || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.deptName || row.dept || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.className || row.class || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatNumberId(row.inventoryCost ?? row.cost)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatNumberId(row.sisa)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatNumberId(row.totalInventory ?? row.total)}</span>
                    </DataTableRow>
                    <DataTableRow className="nk-tb-col-tools text-end">
                      <ul className="nk-tb-actions gx-1 justify-content-end">
                        <li>
                          <Link
                            className="btn btn-trigger btn-icon"
                            to={appPath(`/admin/scm/md/inventory/${encodeURIComponent(detailKey(row))}`)}
                            title="Lihat"
                          >
                            <Icon name="eye" />
                          </Link>
                        </li>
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

export default ScmInventoryListPage;
