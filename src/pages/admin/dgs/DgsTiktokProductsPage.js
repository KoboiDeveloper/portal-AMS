import React, { useCallback, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import { getDgsTiktokItems } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const DgsTiktokProductsPage = () => {
  const [shopId, setShopId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [pageToken, setPageToken] = useState("");
  const [nextToken, setNextToken] = useState("");

  const load = useCallback(
    async (token = "") => {
      if (!shopId) {
        setError("Pilih shop TikTok dulu");
        return;
      }
      setLoading(true);
      setError("");
      try {
        const res = await getDgsTiktokItems({
          shop_id: shopId,
          page_size: 50,
          ...(token ? { page_token: token } : {}),
        });
        if (!isSuccess(res)) {
          setError(res?.responseMessage || "Gagal memuat barang TikTok");
          setRows([]);
          return;
        }
        setRows(Array.isArray(res.data?.products) ? res.data.products : []);
        setPageToken(token || "");
        setNextToken(res.data?.next_page_token || "");
      } catch (e) {
        setError(errMsg(e) || "Gagal memuat barang TikTok");
        setRows([]);
      } finally {
        setLoading(false);
      }
    },
    [shopId]
  );

  return (
    <AccessGuard moduleCodes={["DGS_ANALISA_BARANG", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Barang TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Barang TikTok"
              description="Katalog listing aktif dari TikTok Shop"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />
            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={() => load("")} disabled={loading || !shopId}>
                  <Icon name="reload" /> {loading ? "Memuat…" : "Muat barang"}
                </ScBtn>
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn
                  variant="soft"
                  onClick={() => load(nextToken)}
                  disabled={loading || !nextToken}
                >
                  Halaman berikutnya
                </ScBtn>
              </div>
              {pageToken ? (
                <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                  <span className="text-soft small">page token aktif</span>
                </div>
              ) : null}
            </div>
            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 160 }} /> : null}
            {!loading && !error && rows.length === 0 ? (
              <ScEmptyState title="Belum ada data" hint="Pilih shop lalu klik Muat barang." />
            ) : null}
            {!loading && rows.length > 0 ? (
              <div className="dgs-table-wrap">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Product ID</th>
                      <th>Nama</th>
                      <th>Status</th>
                      <th>SKU</th>
                      <th>Harga</th>
                      <th>Stok</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => {
                      const skus = Array.isArray(p.skus) ? p.skus : [];
                      const first = skus[0] || {};
                      const inv = Array.isArray(first.inventory) ? first.inventory : [];
                      const qty = inv.reduce((s, x) => s + Number(x.quantity || 0), 0);
                      return (
                        <tr key={p.id}>
                          <td>{p.id || "—"}</td>
                          <td>{p.title || "—"}</td>
                          <td>{p.status || "—"}</td>
                          <td>{first.seller_sku || first.id || "—"}</td>
                          <td>{fmtNum(first.price?.sale_price)}</td>
                          <td>{qty || "—"}</td>
                        </tr>
                      );
                    })}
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

export default DgsTiktokProductsPage;
