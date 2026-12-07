import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Head from "../../../../../layout/head/Head";
import Content from "../../../../../layout/content/Content";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Icon,
} from "../../../../../components/Component";
import { appPath } from "../../../../../lib/paths";
import { getScmRole } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const InfoItem = ({ label, value }) => (
  <div className="data-item">
    <div className="data-col">
      <span className="data-label">{label}</span>
      <span className="data-value">{value || "—"}</span>
    </div>
  </div>
);

const ScmRoleDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getScmRole(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail role gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const permissions = Array.isArray(data?.permissions) ? data.permissions : [];

  return (
    <>
      <Head title={data?.title ? `Role ${data.title}` : "Detail Role"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.title || "Detail Role"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Detail role dan daftar permission.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {data ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/user-management/roles/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/user-management/roles")}>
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
          {!loading && data ? (
            <div className="card card-bordered">
              <div className="card-inner">
                <div className="nk-data data-list mb-3">
                  <InfoItem label="ID" value={data.id} />
                  <InfoItem label="Title" value={data.title} />
                  <InfoItem label="Jumlah Permission" value={String(data.permissionCount ?? permissions.length)} />
                  <InfoItem label="Jumlah User" value={String(data.userCount ?? 0)} />
                </div>
                <h6 className="title mb-2">Permissions</h6>
                {permissions.length === 0 ? (
                  <p className="text-soft mb-0">Belum ada permission.</p>
                ) : (
                  <ul className="list-group list-group-flush">
                    {permissions.map((perm) => (
                      <li key={perm.id} className="list-group-item px-0 py-2">
                        {perm.title}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmRoleDetailPage;
