import React, { useEffect, useMemo, useState } from "react";
import { Modal, ModalBody } from "reactstrap";
import { Icon } from "../../../components/Component";
import { getDgsTiktokOrderDetail } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { errMsg, fmtNum } from "./dgsUtils";

const unixToLocal = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return "—";
  try {
    return new Date(n * 1000).toLocaleString("id-ID");
  } catch {
    return "—";
  }
};

const orderHistory = (ord) => {
  if (!ord) return [];
  const raw = [
    { key: "create", label: "Pembeli memesan", ts: Number(ord.create_time) || 0 },
    { key: "paid", label: "Pesanan sudah dibayar", ts: Number(ord.paid_time) || 0 },
    { key: "rts", label: "Pesanan siap dikirim", ts: Number(ord.rts_time) || 0 },
    { key: "collect", label: "Paket diserahkan ke kurir", ts: Number(ord.collection_time) || 0 },
    {
      key: "delivered",
      label: "Pesanan telah diterima dan ditandatangani",
      ts: Number(ord.delivery_time) || 0,
    },
    {
      key: "cancel",
      label: ord.cancel_reason ? `Pesanan dibatalkan (${ord.cancel_reason})` : "Pesanan dibatalkan",
      ts: Number(ord.cancel_time) || 0,
    },
  ].filter((e) => e.ts > 0);
  raw.sort((a, b) => b.ts - a.ts);
  return raw;
};

const lineItems = (ord) => (Array.isArray(ord?.line_items) ? ord.line_items : []);

const itemQty = (it) => {
  const q = Number(it?.quantity ?? it?.sku_quantity ?? 1);
  return Number.isFinite(q) && q > 0 ? q : 1;
};

const itemPrice = (it) => {
  const raw =
    it?.sale_price ??
    it?.sku_sale_price ??
    it?.original_price ??
    it?.sku_original_price ??
    "";
  return raw === "" || raw == null ? null : raw;
};

const itemCatalogPrice = (it, skuPrices) => {
  const map = skuPrices || {};
  const entry =
    (it?.sku_id && map[String(it.sku_id)]) ||
    (it?.seller_sku && map[String(it.seller_sku)]) ||
    null;
  const fromCatalog = entry?.sale_price ?? entry?.tax_exclusive_price ?? null;
  if (fromCatalog != null && fromCatalog !== "") return fromCatalog;
  const fallback = it?.original_price ?? it?.sku_original_price ?? null;
  return fallback != null && fallback !== "" ? fallback : null;
};

const DgsTiktokOrderDetailModal = ({ isOpen, shopId, order: seedOrder, onClose }) => {
  const [order, setOrder] = useState(seedOrder || null);
  const [skuPrices, setSkuPrices] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setOrder(seedOrder || null);
    setSkuPrices({});
    setError("");
    const orderId = seedOrder?.id || seedOrder?.order_id;
    if (!shopId || !orderId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await getDgsTiktokOrderDetail({ shop_id: shopId, order_id: orderId });
        if (cancelled) return;
        if (!isSuccess(res)) {
          setError(res?.responseMessage || "Gagal memuat detail pesanan");
          return;
        }
        if (res.data?.order) setOrder(res.data.order);
        if (res.data?.sku_prices && typeof res.data.sku_prices === "object") {
          setSkuPrices(res.data.sku_prices);
        }
      } catch (e) {
        if (!cancelled) setError(errMsg(e) || "Gagal memuat detail pesanan");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, shopId, seedOrder]);

  const items = useMemo(() => lineItems(order), [order]);
  const history = useMemo(() => orderHistory(order), [order]);
  const pay = order?.payment || {};
  const buyer =
    order?.buyer_email ||
    order?.buyer_message ||
    order?.recipient_address?.name ||
    order?.user_id ||
    "";

  const shipping =
    order?.delivery_option_name ||
    order?.shipping_provider ||
    order?.shipping_provider_name ||
    order?.shipping_type ||
    "";

  return (
    <Modal
      isOpen={isOpen}
      toggle={onClose}
      size="lg"
      className="modal-dialog-centered rsd-detail-modal dgs-modal-xl"
      contentClassName="dgs-modal-content"
    >
      <div className="rsd-detail-hero">
        <div>
          <h5 className="rsd-detail-title">Detail pesanan</h5>
          <p className="rsd-detail-sub">
            {order?.id || order?.order_id || "—"} · {unixToLocal(order?.create_time || order?.update_time)}
          </p>
        </div>
        <button type="button" className="btn btn-icon btn-trigger" onClick={onClose} aria-label="Tutup">
          <Icon name="cross" />
        </button>
      </div>
      <ModalBody className="rsd-detail-body dgs-modal-body">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {loading ? <div className="text-soft small mb-2">Memuat detail dari TikTok…</div> : null}

        <div className="dgs-tt-od-layout">
          <div className="dgs-tt-od-main">
            <div className="dgs-tt-od-meta">
              <div>
                <span>Status</span>
                <strong>{order?.status || order?.order_status || "—"}</strong>
              </div>
              <div>
                <span>Pembeli</span>
                <strong>{buyer || "—"}</strong>
              </div>
              <div>
                <span>Pengiriman</span>
                <strong>{shipping || "—"}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>
                  {pay.currency || "IDR"} {fmtNum(pay.total_amount)}
                </strong>
              </div>
            </div>

            <div className="dgs-tt-od-products-head">
              <strong>{items.length} produk</strong>
            </div>
            <div className="dgs-tt-od-items">
              {items.length === 0 ? (
                <div className="text-soft">Tidak ada line item.</div>
              ) : (
                items.map((it, idx) => {
                  const qty = itemQty(it);
                  const price = itemPrice(it);
                  const skuPrice = itemCatalogPrice(it, skuPrices);
                  const sku = it.seller_sku || it.sku_name || "—";
                  const skuId = it.sku_id || "";
                  return (
                    <div className="dgs-tt-od-item" key={it.id || `${it.sku_id || "sku"}-${idx}`}>
                      <div className="dgs-tt-od-item__thumb">
                        {it.sku_image ? (
                          <img src={it.sku_image} alt="" />
                        ) : (
                          <span className="dgs-tt-thumb dgs-tt-thumb--empty" />
                        )}
                      </div>
                      <div className="dgs-tt-od-item__body">
                        <div className="dgs-tt-od-item__sku">SKU: {sku}</div>
                        <div className="dgs-tt-od-item__name">{it.product_name || it.sku_name || "—"}</div>
                        {skuId ? <div className="dgs-tt-od-item__id">ID SKU: {skuId}</div> : null}
                      </div>
                      <div className="dgs-tt-od-item__sku-price">
                        <span>Harga SKU</span>
                        <strong>{skuPrice != null ? `Rp${fmtNum(skuPrice)}` : "—"}</strong>
                      </div>
                      <div className="dgs-tt-od-item__price">
                        <span>Harga pesanan</span>
                        <strong>
                          {price != null ? fmtNum(price) : "—"} × {qty}
                        </strong>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <aside className="dgs-tt-od-history">
            <h6 className="dgs-tt-od-history__title">Riwayat pesanan</h6>
            {history.length === 0 ? (
              <div className="text-soft small">Belum ada riwayat waktu.</div>
            ) : (
              <ol className="dgs-tt-od-timeline">
                {history.map((h, idx) => (
                  <li
                    key={h.key}
                    className={`dgs-tt-od-timeline__item${idx === 0 ? " is-latest" : ""}`}
                  >
                    <span className="dgs-tt-od-timeline__dot" aria-hidden="true" />
                    <div className="dgs-tt-od-timeline__body">
                      <div className="dgs-tt-od-timeline__label">{h.label}</div>
                      <div className="dgs-tt-od-timeline__time">{unixToLocal(h.ts)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </div>
      </ModalBody>
      <div className="dgs-modal-foot">
        <button type="button" className="btn btn-dim btn-secondary" onClick={onClose}>
          Tutup
        </button>
      </div>
    </Modal>
  );
};

export default DgsTiktokOrderDetailModal;
