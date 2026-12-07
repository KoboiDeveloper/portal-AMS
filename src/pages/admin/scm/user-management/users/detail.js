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
import { getScmUser } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const InfoItem = ({ label, value }) => (
  <div className="data-item">
    <div className="data-col">
      <span className="data-label">{label}</span>
      <span className="data-value">{value || "—"}</span>
    </div>
  </div>
);

const formatList = (items, key = "title") => {
  if (!Array.isArray(items) || items.length === 0) return "—";
  if (typeof items[0] === "string") return items.join(", ");
  return items.map((item) => item?.[key] || item?.value || item?.label || item).filter(Boolean).join(", ") || "—";
};

const ScmUserDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getScmUser(id)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail user gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <>
      <Head title={data?.name ? `User ${data.name}` : "Detail User"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.name || "Detail User"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">{data?.email || "Detail akun SCM."}</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex g-2">
                {data ? (
                  <Link className="btn btn-primary me-1" to={appPath(`/admin/scm/user-management/users/${data.id}/edit`)}>
                    <Icon name="edit" />
                    <span>Ubah</span>
                  </Link>
                ) : null}
                <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/user-management/users")}>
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
                <div className="nk-data data-list">
                  <InfoItem label="Name" value={data.name} />
                  <InfoItem label="Email" value={data.email} />
                  <InfoItem
                    label="Group"
                    value={
                      data.namaGroup
                        ? `${data.namaGroup}${data.kodeGroup ? ` (${data.kodeGroup})` : ""}`
                        : data.kodeGroup
                    }
                  />
                  <InfoItem label="Jabatan" value={data.kodeJabatan} />
                  <InfoItem label="Departement" value={data.kodeDepartement} />
                  <InfoItem label="Brands" value={formatList(data.brands)} />
                  <InfoItem label="Roles" value={formatList(data.roles)} />
                  <InfoItem label="Must Change Password" value={data.mustChangePassword ? "Ya" : "Tidak"} />
                  <InfoItem
                    label="Portal Login"
                    value={
                      data?.portal?.synced
                        ? `Ya — username ${data.portal.username || "—"} / NIK ${data.portal.nik || "—"}`
                        : "Belum tersambung RBAC_AuthUser"
                    }
                  />
                </div>
              </div>
            </div>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmUserDetailPage;
