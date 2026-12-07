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
import { deleteScmUser, listScmUsers } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const formatList = (items, key = "title") => {
  if (!Array.isArray(items) || items.length === 0) return "—";
  if (typeof items[0] === "string") return items.join(", ");
  return items.map((item) => item?.[key] || item?.value || item?.label || item).filter(Boolean).join(", ") || "—";
};

const ScmUserListPage = () => {
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const perPage = 25;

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
    listScmUsers({ q: q || undefined, page, perPage })
      .then((body) => {
        if (!active) return;
        setRows(Array.isArray(body?.data) ? body.data : []);
        setTotal(Number(body?.total) || 0);
      })
      .catch((err) => {
        if (!active) return;
        setRows([]);
        setTotal(0);
        setError(err?.message || "Daftar user gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, page]);

  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  const onDelete = async (row) => {
    if (!window.confirm(`Hapus user "${row.name || row.email}"?`)) return;
    setBusyId(row.id);
    setError("");
    try {
      await deleteScmUser(row.id);
      setRows((prev) => prev.filter((item) => item.id !== row.id));
      setTotal((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err?.message || err?.errors?.user?.[0] || "User gagal dihapus.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Head title="Users" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Users
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Kelola role, group, dan brand. Sync login portal dilakukan per-user di form edit.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-primary" to={appPath("/admin/scm/user-management/users/new")}>
                <Icon name="plus" />
                <span>Tambah</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          <DataTable className="scm-master-list">
            <div className="card-inner position-relative card-tools-toggle">
              <Row className="g-2 align-items-end">
                <Col xs="12" sm="8" md="6" xl="4">
                  <label className="form-label">Cari</label>
                  <div className="form-control-wrap">
                    <div className="form-icon form-icon-left">
                      <Icon name="search" />
                    </div>
                    <input
                      className="form-control form-control-sm"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Nama / email"
                    />
                  </div>
                </Col>
                <Col xs="6" sm="3" md="2">
                  <Button
                    color="light"
                    outline
                    size="sm"
                    className="btn-block"
                    onClick={() => {
                      setQuery("");
                      setPage(1);
                    }}
                  >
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
                  <DataTableRow className="scm-col-nama">
                    <span className="sub-text">Name</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Email</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-status">
                    <span className="sub-text">Portal</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Group</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Brands</span>
                  </DataTableRow>
                  <DataTableRow className="scm-col-main">
                    <span className="sub-text">Roles</span>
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
                    <DataTableRow className="scm-col-nama">
                      <span className="tb-lead">{row.name || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{row.email || "—"}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-status">
                      {row?.portal?.synced ? (
                        <span className="badge badge-dim bg-outline-success" title={row.portal.username || ""}>
                          OK
                        </span>
                      ) : (
                        <span className="badge badge-dim bg-outline-warning">Belum</span>
                      )}
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">
                        {row.namaGroup
                          ? `${row.namaGroup}${row.kodeGroup ? ` (${row.kodeGroup})` : ""}`
                          : row.kodeGroup || "—"}
                      </span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatList(row.brands)}</span>
                    </DataTableRow>
                    <DataTableRow className="scm-col-main">
                      <span className="tb-sub">{formatList(row.roles)}</span>
                    </DataTableRow>
                    <DataTableRow className="nk-tb-col-tools text-end">
                      <ul className="nk-tb-actions gx-1 justify-content-end">
                        <li>
                          <Link
                            className="btn btn-trigger btn-icon"
                            to={appPath(`/admin/scm/user-management/users/${row.id}`)}
                            title="Lihat"
                          >
                            <Icon name="eye" />
                          </Link>
                        </li>
                        <li>
                          <Link
                            className="btn btn-trigger btn-icon"
                            to={appPath(`/admin/scm/user-management/users/${row.id}/edit`)}
                            title="Ubah"
                          >
                            <Icon name="edit" />
                          </Link>
                        </li>
                        <li>
                          <button
                            type="button"
                            className="btn btn-trigger btn-icon"
                            title="Hapus"
                            disabled={busyId === row.id}
                            onClick={() => onDelete(row)}
                          >
                            <Icon name="trash" />
                          </button>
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

export default ScmUserListPage;
