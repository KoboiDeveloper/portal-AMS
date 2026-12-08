import React, { useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import { getDgsTiktokSettlement } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const DgsTiktokSalesPage = () => {
  const [shopId, setShopId] = useState("");
  const [orderId, setOrderId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  const load = async () => {
    const id = orderId.trim();
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    if (!id) {
      setError("Isi order_id TikTok");
      return;
    }
    setLoading(true);
    setError("");
    setData(null);
    try {
      const res = await getDgsTiktokSettlement({ shop_id: shopId, order_id: id });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal ambil settlement");
        return;
      }
      setData(res.data || null);
    } catch (e) {
      setError(errMsg(e) || "Gagal ambil settlement");
    } finally {
      setLoading(false);
    }
  };

  const txs = Array.isArray(data?.statement_transactions)
    ? data.statement_transactions
    : Array.isArray(data?.transactions)
      ? data.transactions
      : [];

  return (
    <AccessGuard moduleCodes={["DGS_AR_LIST", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Penjualan TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Penjualan TikTok"
              description="Rincian settlement / fee per order TikTok Shop"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />
            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item" style={{ minWidth: 260 }}>
                <label>Order ID</label>
                <input
                  className="form-control form-control-sm"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="contoh: 576462281664466148"
                  onKeyDown={(e) => e.key === "Enter" && load()}
                />
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={load} disabled={loading || !shopId}>
                  <Icon name="search" /> {loading ? "Memuat…" : "Lihat settlement"}
                </ScBtn>
              </div>
            </div>
            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 140 }} /> : null}
            {!loading && !error && !data ? (
              <ScEmptyState title="Cari order" hint="Pilih shop dan masukkan order_id TikTok." />
            ) : null}
            {!loading && data ? (
              <div className="dgs-shopee-escrow">
                <p>
                  <strong>Order:</strong> {data.order_id || orderId}
                </p>
                {txs.length === 0 ? (
                  <pre className="dgs-shopee-json">{JSON.stringify(data, null, 2)}</pre>
                ) : (
                  <div className="dgs-table-wrap">
                    <table className="table table-sm">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Amount</th>
                          <th>Currency</th>
                          <th>Detail</th>
                        </tr>
                      </thead>
                      <tbody>
                        {txs.map((t, i) => (
                          <tr key={i}>
                            <td>{t.type || t.transaction_type || "—"}</td>
                            <td>{fmtNum(t.amount ?? t.settlement_amount)}</td>
                            <td>{t.currency || "—"}</td>
                            <td>
                              <code style={{ fontSize: 11 }}>
                                {JSON.stringify(t).slice(0, 180)}
                              </code>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsTiktokSalesPage;
