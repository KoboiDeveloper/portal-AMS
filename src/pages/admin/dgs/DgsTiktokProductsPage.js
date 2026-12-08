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

const productThumb = (p) => {
  const imgs = Array.isArray(p?.main_images) ? p.main_images : Array.isArray(p?.images) ? p.images : [];
  const first = imgs[0];
  if (!first) return "";
  if (typeof first === "string") return first;
  const urls = Array.isArray(first?.urls) ? first.urls : Array.isArray(first?.url_list) ? first.url_list : [];
  return urls[0] || first?.url || first?.thumb_url || "";
};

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
              <div className="reg-ar-f-item dgs-tt-fin-actions">
                <label className="dgs-tt-fin-actions__spacer">&nbsp;</label>
                <div className="dgs-tt-fin-actions__row">
                  <ScBtn onClick={() => load("")} disabled={loading || !shopId}>
                    <Icon name="reload" /> {loading ? "Memuat…" : "Muat barang"}
                  </ScBtn>
                  <ScBtn variant="soft" onClick={() => load(nextToken)} disabled={loading || !nextToken}>
                    Halaman berikutnya
                  </ScBtn>
                  {pageToken ? <span className="text-soft small">token halaman aktif</span> : null}
                </div>
              </div>
            </div>
            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 160 }} /> : null}
            {!loading && !error && rows.length === 0 ? (
              <ScEmptyState title="Belum ada data" hint="Pilih shop lalu klik Muat barang." />
            ) : null}
            {!loading && rows.length > 0 ? (
              <div className="dgs-tt-table-shell">
                <div className="dgs-table-wrap dgs-tt-table-wrap">
                  <table className="dgs-table dgs-tt-orders-table">
                    <thead>
                      <tr>
                        <th style={{ width: 56 }}>Foto</th>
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
                        const thumb = productThumb(p);
                        return (
                          <tr key={p.id}>
                            <td>
                              {thumb ? (
                                <img className="dgs-tt-thumb" src={thumb} alt="" />
                              ) : (
                                <span className="dgs-tt-thumb dgs-tt-thumb--empty" />
                              )}
                            </td>
                            <td>
                              <code>{p.id || "—"}</code>
                            </td>
                            <td>{p.title || "—"}</td>
                            <td>{p.status || "—"}</td>
                            <td>{first.seller_sku || first.id || "—"}</td>
                            <td>{fmtNum(first.price?.sale_price ?? first.price?.tax_exclusive_price)}</td>
                            <td>{qty || "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsTiktokProductsPage;
