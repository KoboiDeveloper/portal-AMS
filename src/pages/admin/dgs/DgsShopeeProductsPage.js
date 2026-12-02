import React, { useCallback, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import { getDgsShopeeItems } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import ShopeeTokenBanner from "./shopee/ShopeeTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const DgsShopeeProductsPage = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [offset, setOffset] = useState(0);

  const load = useCallback(
    async (nextOffset = 0) => {
      setLoading(true);
      setError("");
      try {
        const res = await getDgsShopeeItems({ offset: nextOffset, page_size: 50 });
        if (!isSuccess(res)) {
          setError(res?.responseMessage || "Gagal memuat barang Shopee");
          setRows([]);
          return;
        }
        const details = Array.isArray(res.data?.details) ? res.data.details : [];
        setRows(details);
        setOffset(nextOffset);
      } catch (e) {
        setError(errMsg(e) || "Gagal memuat barang Shopee");
        setRows([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return (
    <AccessGuard moduleCodes={["DGS_ANALISA_BARANG", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Barang Shopee | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Barang Shopee"
              description="Katalog listing NORMAL dari Shopee (SKU / harga / stok)"
            />
            <ShopeeTokenBanner />
            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={() => load(0)} disabled={loading}>
                  <Icon name="reload" /> {loading ? "Memuat…" : "Muat barang"}
                </ScBtn>
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn variant="soft" onClick={() => load(offset + 50)} disabled={loading || rows.length < 50}>
                  Halaman berikutnya
                </ScBtn>
              </div>
            </div>
            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 160 }} /> : null}
            {!loading && !error && rows.length === 0 ? (
              <ScEmptyState title="Belum ada data" hint="Klik Muat barang untuk ambil listing dari Shopee." />
            ) : null}
            {!loading && rows.length > 0 ? (
              <div className="dgs-table-wrap">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Item ID</th>
                      <th>Nama</th>
                      <th>SKU</th>
                      <th>Harga</th>
                      <th>Stok</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((it) => (
                      <tr key={it.item_id}>
                        <td>{it.item_id}</td>
                        <td>{it.item_name || "—"}</td>
                        <td>{it.item_sku || "—"}</td>
                        <td>{fmtNum(it.price_info?.[0]?.current_price ?? it.price)}</td>
                        <td>{it.stock_info_v2?.summary_info?.total_available_stock ?? it.stock ?? "—"}</td>
                        <td>{it.item_status || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsShopeeProductsPage;
