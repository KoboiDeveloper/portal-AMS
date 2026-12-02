import React, { useCallback, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon, RSelect } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import { getDgsShopeeOrders } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum, monthStartYmd, todayYmd } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import ShopeeTokenBanner from "./shopee/ShopeeTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const STATUS_OPTS = [
  { value: "READY_TO_SHIP", label: "READY_TO_SHIP" },
  { value: "PROCESSED", label: "PROCESSED" },
  { value: "SHIPPED", label: "SHIPPED" },
  { value: "COMPLETED", label: "COMPLETED" },
  { value: "UNPAID", label: "UNPAID" },
  { value: "IN_CANCEL", label: "IN_CANCEL" },
  { value: "CANCELLED", label: "CANCELLED" },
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

const DgsShopeeOrdersPage = () => {
  const [from, setFrom] = useState(() => monthStartYmd());
  const [to, setTo] = useState(() => todayYmd());
  const [status, setStatus] = useState("READY_TO_SHIP");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState([]);
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getDgsShopeeOrders({ from, to, status });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat pesanan Shopee");
        setOrders([]);
        setCount(0);
        return;
      }
      const data = res.data || {};
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setCount(Number(data.count) || 0);
    } catch (e) {
      setError(errMsg(e) || "Gagal memuat pesanan Shopee");
      setOrders([]);
      setCount(0);
    } finally {
      setLoading(false);
    }
  }, [from, to, status]);

  return (
    <AccessGuard moduleCodes={["DGS_PRASALES", "DGS_DASH"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Pesanan Shopee | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Pesanan Shopee"
              description="Antrian order langsung dari Shopee Open API (tanpa buka Seller Center)"
            />
            <ShopeeTokenBanner />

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
                  onChange={(o) => setStatus(o?.value || "READY_TO_SHIP")}
                />
              </div>
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={load} disabled={loading}>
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
              <ScEmptyState title="Belum ada data" hint="Pilih periode & status, lalu Cari." />
            ) : null}

            <div className="dgs-shopee-orders">
              {orders.map((ord) => {
                const items = Array.isArray(ord.item_list) ? ord.item_list : [];
                const total = items.reduce(
                  (s, it) => s + Number(it.model_original_price || it.model_discounted_price || 0),
                  0
                );
                return (
                  <article key={ord.order_sn} className="dgs-shopee-order-card">
                    <header className="dgs-shopee-order-card__head">
                      <div>
                        <strong>{ord.buyer_username || "—"}</strong>
                        <span className="text-soft"> · {ord.order_sn}</span>
                      </div>
                      <div className="text-soft">{unixToLocal(ord.update_time)}</div>
                    </header>
                    <div className="dgs-shopee-order-card__meta">
                      <span>{ord.order_status || "—"}</span>
                      <span>{ord.payment_method || "—"}</span>
                      <span>{ord.shipping_carrier || "—"}</span>
                      <span>Ship by {unixToLocal(ord.ship_by_date)}</span>
                      <span>Total ~ Rp {fmtNum(total || ord.total_amount)}</span>
                    </div>
                    <table className="table table-sm">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Qty</th>
                          <th>Harga</th>
                          <th>SKU</th>
                          <th>Model</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((it, idx) => (
                          <tr key={`${ord.order_sn}-${idx}`}>
                            <td>
                              <div className="dgs-shopee-order-card__item">
                                {it.image_info?.image_url ? (
                                  <img src={it.image_info.image_url} alt="" width={40} height={40} />
                                ) : null}
                                <span>{it.item_name || "—"}</span>
                              </div>
                            </td>
                            <td>{it.model_quantity_purchased ?? "—"}</td>
                            <td>{fmtNum(it.model_original_price || it.model_discounted_price)}</td>
                            <td>{it.item_sku || "—"}</td>
                            <td>{it.model_sku || "—"}</td>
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

export default DgsShopeeOrdersPage;
