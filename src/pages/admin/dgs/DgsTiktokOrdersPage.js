import React, { useCallback, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon, RSelect } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import { getDgsTiktokOrders } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum, monthStartYmd, todayYmd } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const STATUS_OPTS = [
  { value: "AWAITING_SHIPMENT", label: "AWAITING_SHIPMENT" },
  { value: "AWAITING_COLLECTION", label: "AWAITING_COLLECTION" },
  { value: "IN_TRANSIT", label: "IN_TRANSIT" },
  { value: "DELIVERED", label: "DELIVERED" },
  { value: "COMPLETED", label: "COMPLETED" },
  { value: "CANCELLED", label: "CANCELLED" },
  { value: "UNPAID", label: "UNPAID" },
  { value: "ALL", label: "ALL STATUS" },
];

const selectStyles = {
  control: (base) => ({
    ...base,
    minHeight: 34,
    height: 34,
    fontSize: "0.8125rem",
    borderColor: "var(--sc-border, #e3e5e7)",
    borderRadius: 4,
  }),
  valueContainer: (base) => ({ ...base, padding: "0 8px", height: 32 }),
  indicatorsContainer: (base) => ({ ...base, height: 32 }),
  menu: (base) => ({ ...base, zIndex: 40, fontSize: "0.8125rem" }),
};

const unixToLocal = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return "—";
  try {
    return new Date(n * 1000).toLocaleString("id-ID");
  } catch {
    return "—";
  }
};

const DgsTiktokOrdersPage = () => {
  const [shopId, setShopId] = useState("");
  const [from, setFrom] = useState(() => monthStartYmd());
  const [to, setTo] = useState(() => todayYmd());
  const [status, setStatus] = useState("AWAITING_SHIPMENT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState([]);
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await getDgsTiktokOrders({ shop_id: shopId, from, to, status });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat pesanan TikTok");
        setOrders([]);
        setCount(0);
        return;
      }
      const data = res.data || {};
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setCount(Number(data.count) || 0);
    } catch (e) {
      setError(errMsg(e) || "Gagal memuat pesanan TikTok");
      setOrders([]);
      setCount(0);
    } finally {
      setLoading(false);
    }
  }, [shopId, from, to, status]);

  return (
    <AccessGuard moduleCodes={["DGS_PRASALES", "DGS_DASH"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Pesanan TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Pesanan TikTok"
              description="Order dari TikTok Shop Open API (Celcius / Celcius Woman / Mississippi / Queensland)"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />

            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item">
                <label>Periode update</label>
                <AppDateRangePicker
                  startDate={from}
                  endDate={to}
                  className="form-control form-control-sm reg-ar-ctl"
                  onChange={(f, t) => {
                    setFrom(f || "");
                    setTo(t || "");
                  }}
                />
              </div>
              <div className="reg-ar-f-item" style={{ minWidth: 180 }}>
                <label>Status</label>
                <RSelect
                  styles={selectStyles}
                  options={STATUS_OPTS}
                  value={STATUS_OPTS.find((o) => o.value === status) || STATUS_OPTS[0]}
                  onChange={(o) => setStatus(o?.value || "AWAITING_SHIPMENT")}
                />
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={load} disabled={loading || !shopId}>
                  <Icon name="search" /> {loading ? "Memuat…" : "Cari"}
                </ScBtn>
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end", marginLeft: "auto" }}>
                <strong>{count} PESANAN</strong>
              </div>
            </div>

            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 180 }} /> : null}

            {!loading && !error && orders.length === 0 ? (
              <ScEmptyState title="Belum ada data" hint="Pilih shop, periode & status, lalu Cari." />
            ) : null}

            <div className="dgs-shopee-orders">
              {orders.map((ord) => {
                const items = Array.isArray(ord.line_items) ? ord.line_items : [];
                const pay = ord.payment || {};
                return (
                  <article key={ord.id || ord.order_id} className="dgs-shopee-order-card">
                    <header className="dgs-shopee-order-card__head">
                      <div>
                        <strong>{ord.id || ord.order_id || "—"}</strong>
                        <span className="text-soft"> · {ord.status || "—"}</span>
                      </div>
                      <div className="text-soft">{unixToLocal(ord.update_time)}</div>
                    </header>
                    <div className="dgs-shopee-order-card__meta">
                      <span>{ord.payment_method_name || "—"}</span>
                      <span>{ord.shipping_type || "—"}</span>
                      <span>{ord.fulfillment_type || "—"}</span>
                      <span>Total {pay.currency || "IDR"} {fmtNum(pay.total_amount)}</span>
                      <span>{items.length} line</span>
                    </div>
                    <table className="table table-sm">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>SKU</th>
                          <th>Harga</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((it, idx) => (
                          <tr key={`${ord.id}-${it.id || idx}`}>
                            <td>
                              <div className="dgs-shopee-order-card__item">
                                {it.sku_image ? (
                                  <img src={it.sku_image} alt="" width={40} height={40} />
                                ) : null}
                                <span>{it.product_name || it.sku_name || "—"}</span>
                              </div>
                            </td>
                            <td>{it.seller_sku || it.sku_id || "—"}</td>
                            <td>{fmtNum(it.sale_price || it.original_price)}</td>
                            <td>{it.display_status || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </article>
                );
              })}
            </div>
          </div>
        </Content>
      </DgsContentShell>
    </AccessGuard>
  );
};

export default DgsTiktokOrdersPage;
