import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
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
  DataTable,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
} from "../../../../../components/Component";
import { appPath } from "../../../../../lib/paths";
import { getInventory } from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const formatDate = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 10);
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return value;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(ts);
};

const formatNumberId = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
};

const getLines = (data) => {
  if (!data) return [];
  if (Array.isArray(data.lines)) return data.lines;
  if (Array.isArray(data.ledger)) return data.ledger;
  if (Array.isArray(data.details)) return data.details;
  return [];
};

const InfoItem = ({ label, value }) => (
  <div className="data-item">
    <div className="data-col">
      <span className="data-label">{label}</span>
      <span className="data-value">{value || "—"}</span>
    </div>
  </div>
);

const ScmInventoryDetailPage = () => {
  const { key } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getInventory(key)
      .then((body) => {
        if (!active) return;
        setData(body?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(err?.message || "Detail inventory gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [key]);

  const lines = getLines(data);

  return (
    <>
      <Head title={data?.plu ? `Inventory ${data.plu}` : "Detail Inventory"} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {data?.plu || "Detail Inventory"}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">{data?.deskripsi || "Ledger mutasi stok bahan."}</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/md/inventory")}>
                <Icon name="arrow-left" />
                <span>Daftar</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading && error ? <div className="alert alert-danger">{error}</div> : null}
          {!loading && data ? (
            <Row className="g-gs">
              <Col lg="4">
                <div className="card card-bordered">
                  <div className="card-inner">
                    <h6 className="title mb-3">Header</h6>
                    <div className="nk-data data-list">
                      <InfoItem label="PLU" value={data.plu} />
                      <InfoItem label="Deskripsi" value={data.deskripsi} />
                      <InfoItem label="Dept" value={data.deptName || data.dept} />
                      <InfoItem label="Class" value={data.className || data.class} />
                      <InfoItem label="Cost" value={formatNumberId(data.inventoryCost ?? data.cost)} />
                      <InfoItem label="Sisa" value={formatNumberId(data.sisa)} />
                      <InfoItem label="Total" value={formatNumberId(data.totalInventory ?? data.total)} />
                      <InfoItem label="Cabang" value={data.kodeCabang} />
                      <InfoItem label="Last Update" value={data.lastUpdate || formatDate(data.updatedAt)} />
                    </div>
                  </div>
                </div>
              </Col>
              <Col lg="8">
                <DataTable className="scm-master-list">
                  <div className="card-inner py-2">
                    <h6 className="title mb-0">Ledger Stok</h6>
                  </div>
                  <div className="table-responsive">
                    <DataTableBody compact>
                      <DataTableHead>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Tanggal</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">No Doc</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Article</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-nama">
                          <span className="sub-text">Object</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Masuk</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Keluar</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Cost</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="sub-text">Total Cost</span>
                        </DataTableRow>
                      </DataTableHead>
                      {lines.length === 0 ? (
                        <DataTableItem>
                          <DataTableRow>
                            <span className="text-soft">Belum ada ledger.</span>
                          </DataTableRow>
                        </DataTableItem>
                      ) : null}
                      {lines.map((line, idx) => (
                        <DataTableItem key={line.id || `${line.noDoc || "doc"}-${idx}`}>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatDate(line.tanggal || line.createdAt)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{line.noDoc || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{line.noArticle || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-nama">
                            <span className="tb-sub">{line.objectName || "—"}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.qtyMasuk)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.qtyKeluar)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.cost)}</span>
                          </DataTableRow>
                          <DataTableRow className="scm-col-main">
                            <span className="tb-sub">{formatNumberId(line.totalCost)}</span>
                          </DataTableRow>
                        </DataTableItem>
                      ))}
                    </DataTableBody>
                  </div>
                </DataTable>
              </Col>
            </Row>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmInventoryDetailPage;
