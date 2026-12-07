import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
import { getBrandLogo, listBrands } from "../../../../../services/scm/scm.service";

const BrandMark = ({ id, kode, hasLogo }) => {
  const [src, setSrc] = useState("");

  useEffect(() => {
    if (!hasLogo) return undefined;
    let objectUrl = "";
    let active = true;
    getBrandLogo(id)
      .then((blob) => {
        if (!active || !(blob instanceof Blob) || blob.size === 0) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [hasLogo, id]);

  if (src) {
    return (
      <div className="user-avatar sq bg-lighter">
        <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </div>
    );
  }

  return (
    <div className="user-avatar bg-primary">
      <span>{String(kode || "BR").slice(0, 2)}</span>
    </div>
  );
};

const ScmBrandListPage = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listBrands()
      .then((body) => {
        if (active) setRows(Array.isArray(body?.data) ? body.data : []);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Daftar brand gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      [row.kode, row.nama, row.deskripsi].some((value) => String(value || "").toLowerCase().includes(needle))
    );
  }, [query, rows]);

  return (
    <>
      <Head title="Brand" />
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page>Brand</BlockTitle>
              <BlockDes className="text-soft">
                <p>Master merek untuk article dan pembelian.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Button color="primary" onClick={() => navigate(appPath("/admin/scm/master/brands/new"))}>
                <Icon name="plus" />
                <span>Tambah Brand</span>
              </Button>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>
        <Block>
          <DataTable>
            <div className="card-inner position-relative card-tools-toggle">
              <div className="card-title-group">
                <div className="card-tools">
                  <div className="form-inline flex-nowrap gx-3">
                    <div className="form-wrap" style={{ minWidth: 240 }}>
                      <div className="form-control-wrap">
                        <div className="form-icon form-icon-left">
                          <Icon name="search" />
                        </div>
                        <input
                          className="form-control"
                          value={query}
                          onChange={(event) => setQuery(event.target.value)}
                          placeholder="Cari kode, nama, atau deskripsi"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="card-tools me-n1">
                  <span className="text-soft">{loading ? "Memuat..." : `${visible.length} brand`}</span>
                </div>
              </div>
            </div>
            {error ? (
              <div className="card-inner">
                <div className="alert alert-danger mb-0">{error}</div>
              </div>
            ) : null}
            <DataTableBody>
              <DataTableHead>
                <DataTableRow>
                  <span className="sub-text">Brand</span>
                </DataTableRow>
                <DataTableRow size="mb">
                  <span className="sub-text">Deskripsi</span>
                </DataTableRow>
                <DataTableRow size="md">
                  <span className="sub-text">Status</span>
                </DataTableRow>
                <DataTableRow className="nk-tb-col-tools text-end">
                  <span className="sub-text">Aksi</span>
                </DataTableRow>
              </DataTableHead>
              {!loading && visible.length === 0 ? (
                <DataTableItem>
                  <DataTableRow>
                    <span className="text-soft">Tidak ada brand.</span>
                  </DataTableRow>
                </DataTableItem>
              ) : null}
              {visible.map((row) => (
                <DataTableItem key={row.id}>
                  <DataTableRow>
                    <div className="user-card">
                      <BrandMark id={row.id} kode={row.kode} hasLogo={row.hasLogo} />
                      <div className="user-info">
                        <span className="tb-lead">{row.nama}</span>
                        <span>{row.kode}</span>
                      </div>
                    </div>
                  </DataTableRow>
                  <DataTableRow size="mb">
                    <span className="tb-sub">{row.deskripsi}</span>
                  </DataTableRow>
                  <DataTableRow size="md">
                    <span className={`tb-status text-${row.aktif ? "success" : "danger"}`}>
                      {row.aktif ? "Aktif" : "Nonaktif"}
                    </span>
                  </DataTableRow>
                  <DataTableRow className="nk-tb-col-tools">
                    <ul className="nk-tb-actions gx-1">
                      <li>
                        <Link className="btn btn-trigger btn-icon" to={appPath(`/admin/scm/master/brands/${row.id}`)} title="Ubah">
                          <Icon name="edit" />
                        </Link>
                      </li>
                    </ul>
                  </DataTableRow>
                </DataTableItem>
              ))}
            </DataTableBody>
          </DataTable>
        </Block>
      </Content>
    </>
  );
};

export default ScmBrandListPage;
