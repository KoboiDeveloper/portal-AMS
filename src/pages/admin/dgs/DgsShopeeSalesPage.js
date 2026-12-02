import React, { useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import { getDgsShopeeEscrow } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import ShopeeTokenBanner from "./shopee/ShopeeTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const DgsShopeeSalesPage = () => {
  const [orderSn, setOrderSn] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  const load = async () => {
    const sn = orderSn.trim();
    if (!sn) {
      setError("Isi order_sn / invoice Shopee");
      return;
    }
    setLoading(true);
    setError("");
    setData(null);
    try {
      const res = await getDgsShopeeEscrow(sn);
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal ambil escrow");
        return;
      }
      setData(res.data || null);
    } catch (e) {
      setError(errMsg(e) || "Gagal ambil escrow");
    } finally {
      setLoading(false);
    }
  };

  const income = data?.order_income || {};

  return (
    <AccessGuard moduleCodes={["DGS_AR_LIST", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Penjualan Shopee | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Penjualan Shopee"
              description="Rincian escrow / pendapatan per order (banding AR tanpa buka Seller Center)"
            />
            <ShopeeTokenBanner />
            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item" style={{ minWidth: 260 }}>
                <label>Order SN</label>
                <input
                  className="form-control form-control-sm"
                  value={orderSn}
                  onChange={(e) => setOrderSn(e.target.value)}
                  placeholder="contoh: 250101ABCDEF"
                  onKeyDown={(e) => e.key === "Enter" && load()}
                />
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={load} disabled={loading}>
                  <Icon name="search" /> {loading ? "Memuat…" : "Lihat escrow"}
                </ScBtn>
              </div>
            </div>
            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 140 }} /> : null}
            {!loading && !error && !data ? (
              <ScEmptyState title="Cari order" hint="Masukkan order_sn Shopee untuk melihat escrow detail." />
            ) : null}
            {!loading && data ? (
              <div className="dgs-shopee-escrow">
                <p>
                  <strong>Order:</strong> {data.order_sn || orderSn}
                  {data.buyer_user_name ? ` · ${data.buyer_user_name}` : ""}
                </p>
                <div className="dgs-mini-kpis">
                  <div>
                    <span>Escrow</span>
                    <strong>{fmtNum(income.escrow_amount ?? data.escrow_amount)}</strong>
                  </div>
                  <div>
                    <span>Buyer total</span>
                    <strong>{fmtNum(income.buyer_total_amount)}</strong>
                  </div>
                  <div>
                    <span>Commission</span>
                    <strong>{fmtNum(income.commission_fee)}</strong>
                  </div>
                  <div>
                    <span>Service fee</span>
                    <strong>{fmtNum(income.service_fee)}</strong>
                  </div>
                  <div>
                    <span>Seller discount</span>
                    <strong>{fmtNum(income.seller_discount ?? income.order_seller_discount)}</strong>
                  </div>
                  <div>
                    <span>Shopee discount</span>
                    <strong>{fmtNum(income.shopee_discount)}</strong>
                  </div>
                </div>
                <details style={{ marginTop: 12 }}>
                  <summary>Raw JSON</summary>
                  <pre className="dgs-shopee-json">{JSON.stringify(data, null, 2)}</pre>
                </details>
              </div>
            ) : null}
          </div>
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsShopeeSalesPage;
