import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
import { listMaster } from "../../../../../services/scm/scm.service";
import "../scm-master-list.css";

// Master volume besar (>200) + buyers: default aktif saja, toggle untuk nonaktif.
const AKTIF_LIST_FILTER_SLUGS = new Set([
  "buyers",
  "materials",
  "plubahans",
  "styles",
  "suppliers",
  "supplierarts",
]);

const formatNumberId = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
};

const cellText = (row, field) => {
  if (field.type === "bit") return row[field.key] ? "Aktif" : "Nonaktif";
  if (field.type === "lookup") return row[`${field.key}Label`] || row[field.key] || "—";
  if (field.type === "number") return formatNumberId(row[field.key]);
  const value = row[field.key];
  return value === null || value === undefined || value === "" ? "—" : value;
};

const fieldColClass = (field, index) => {
  if (field.type === "file") return "scm-col-foto";
  if (field.type === "hex") return "scm-col-hexa";
  if (field.type === "bit") return "scm-col-status";
  if (field.key === "plu") return "scm-col-plu";
  if (field.key === "kode") return "scm-col-kode";
  if (field.key === "nama" || field.key === "deskripsi" || index === 0 || (index === 1 && field.type !== "file")) {
    return "scm-col-nama";
  }
  return "scm-col-main";
};

const HexSwatch = ({ value }) => {
  if (!value) return <span className="text-soft">—</span>;
  return (
    <span className="d-inline-flex align-items-center" style={{ gap: 6 }}>
      <span
        aria-hidden="true"
        style={{
          width: 14,
          height: 14,
          borderRadius: 3,
          background: value,
          border: "1px solid #e5e9f2",
          flexShrink: 0,
        }}
      />
      <span className="tb-sub">{value}</span>
    </span>
  );
};

const FileThumb = ({ row }) => {
  if (row?.fileUrl) {
    return (
      <span className="scm-thumb" title="Foto">
        <img src={row.fileUrl} alt="" />
      </span>
    );
  }
  return (
    <span className="scm-thumb" title="No picture">
      <Icon name="img" />
    </span>
  );
};

const ScmMasterListPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const perPage = 20;
  const aktifListFilter = AKTIF_LIST_FILTER_SLUGS.has(slug);

  useEffect(() => {
    setQuery("");
    setQ("");
    setPage(1);
    setShowInactive(false);
  }, [slug]);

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
    const params = { q, page, perPage };
    if (aktifListFilter) params.aktif = showInactive ? "all" : "1";
    listMaster(slug, params)
      .then((body) => {
        if (!active) return;
        setRows(Array.isArray(body?.data) ? body.data : []);
        setMeta(body?.meta || null);
        setTotal(Number(body?.total) || 0);
      })
      .catch((err) => {
        if (!active) return;
        setRows([]);
        setMeta(null);
        setTotal(0);
        setError(err?.message || "Daftar gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, q, page, aktifListFilter, showInactive]);

  const fields = (meta?.fields || []).filter((field) => field.list);
  const title = meta?.title || "Master";
  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  return (
    <>
      <Head title={title} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {title}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Master data SCM.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              {error.includes("belum ada") ? null : (
                <Button color="primary" size="md" onClick={() => navigate(appPath(`/admin/scm/master/${slug}/new`))}>
                  <Icon name="plus" />
                  <span>Tambah</span>
                </Button>
              )}
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>
        <Block>
          <DataTable className="scm-master-list">
            <div className="card-inner position-relative card-tools-toggle">
              <div className="scm-master-toolbar">
                <div className="form-control-wrap scm-master-search">
                  <div className="form-icon form-icon-left">
                    <Icon name="search" />
                  </div>
                  <input
                    className="form-control form-control-sm"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari"
                  />
                </div>
                {aktifListFilter ? (
                  <div className="custom-control custom-switch">
                    <input
                      id={`show-inactive-${slug}`}
                      type="checkbox"
                      className="custom-control-input"
                      checked={showInactive}
                      onChange={(event) => {
                        setShowInactive(event.target.checked);
                        setPage(1);
                      }}
                    />
                    <label className="custom-control-label" htmlFor={`show-inactive-${slug}`}>
                      Tampilkan nonaktif
                    </label>
                  </div>
                ) : null}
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
                  {fields.map((field, index) => (
                    <DataTableRow key={field.key} className={fieldColClass(field, index)}>
                      <span className="sub-text">{field.label}</span>
                    </DataTableRow>
                  ))}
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
                    {fields.map((field, index) => (
                      <DataTableRow key={field.key} className={fieldColClass(field, index)}>
                        {field.type === "bit" ? (
                          <span className={`tb-status text-${row[field.key] ? "success" : "danger"}`}>{cellText(row, field)}</span>
                        ) : field.type === "hex" ? (
                          <HexSwatch value={row[field.key]} />
                        ) : field.type === "file" ? (
                          <FileThumb row={row} />
                        ) : field.key === "nama" || field.key === "kode" ? (
                          <span className={field.key === "nama" ? "tb-lead" : "tb-sub"}>{cellText(row, field)}</span>
                        ) : (
                          <span className="tb-sub">{cellText(row, field)}</span>
                        )}
                      </DataTableRow>
                    ))}
                    <DataTableRow className="nk-tb-col-tools text-end">
                      <ul className="nk-tb-actions gx-1 justify-content-end">
                        <li>
                          <Link
                            className="btn btn-trigger btn-icon"
                            to={appPath(`/admin/scm/master/${slug}/${row.id}`)}
                            title="Ubah"
                          >
                            <Icon name="edit" />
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
                <Button color="light" outline size="sm" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>
                  Prev
                </Button>
                <span className="text-soft small">
                  {page} / {pages}
                </span>
                <Button
                  color="light"
                  outline
                  size="sm"
                  disabled={page >= pages || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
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

export default ScmMasterListPage;
