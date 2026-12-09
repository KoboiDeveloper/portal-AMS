import React, { useMemo } from "react";
import { Modal, ModalBody } from "reactstrap";
import { Icon } from "../../../components/Component";
import { fmtNum } from "./dgsUtils";

/** Label status retur (return_status dari TikTok Return & Refund API 202309). */
export const STATUS_LABEL = {
  RETURN_OR_REFUND_REQUEST_PENDING: "Permintaan menunggu",
  BUYER_SHIPPED_ITEM: "Pembeli sudah mengirim",
  AWAITING_BUYER_SHIP: "Menunggu pembeli kirim",
  AWAITING_BUYER_RESPONSE: "Menunggu respons pembeli",
  REFUND_OR_RETURN_REQUEST_REJECT: "Ditolak",
  REJECT_RECEIVE_PACKAGE: "Paket ditolak",
  RETURN_OR_REFUND_REQUEST_SUCCESS: "Berhasil",
  RETURN_OR_REFUND_REQUEST_COMPLETE: "Selesai",
  RETURN_OR_REFUND_REQUEST_CANCEL: "Dibatalkan",
};

export const TYPE_LABEL = {
  REFUND: "Dana saja",
  RETURN_AND_REFUND: "Barang & dana",
  REPLACEMENT: "Tukar produk",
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

const money = (amount) => {
  if (!amount) return "—";
  const total = Number(amount.refund_total);
  if (!Number.isFinite(total)) return "—";
  return `${amount.currency || "IDR"} ${fmtNum(total)}`;
};

const deadlineOf = (r) => {
  const list = Array.isArray(r?.seller_next_action_response) ? r.seller_next_action_response : [];
  const found = list.map((x) => Number(x?.deadline) || 0).find((n) => n > 0);
  return found || 0;
};

const DgsTiktokReturnDetailModal = ({ isOpen, row, onClose }) => {
  const items = useMemo(() => (Array.isArray(row?.return_line_items) ? row.return_line_items : []), [row]);
  const st = String(row?.return_status || "").toUpperCase();
  const ty = String(row?.return_type || "").toUpperCase();
  const deadline = deadlineOf(row);
  const warehouse = row?.return_warehouse_address?.full_address || "";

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
          <h5 className="rsd-detail-title">Detail retur</h5>
          <p className="rsd-detail-sub">
            {row?.return_id || "—"} · Order {row?.order_id || "—"} · {unixToLocal(row?.create_time)}
          </p>
        </div>
        <button type="button" className="btn btn-icon btn-trigger" onClick={onClose} aria-label="Tutup">
          <Icon name="cross" />
        </button>
      </div>
      <ModalBody className="rsd-detail-body dgs-modal-body">
        <div className="dgs-tt-od-meta">
          <div>
            <span>Status</span>
            <strong>{STATUS_LABEL[st] || st || "—"}</strong>
          </div>
          <div>
            <span>Tipe</span>
            <strong>{TYPE_LABEL[ty] || ty || "—"}</strong>
          </div>
          <div>
            <span>Total refund</span>
            <strong>{money(row?.refund_amount)}</strong>
          </div>
          <div>
            <span>Tenggat aksi seller</span>
            <strong>{deadline ? unixToLocal(deadline) : "—"}</strong>
          </div>
        </div>

        <div className="dgs-tt-od-meta">
          <div>
            <span>Alasan</span>
            <strong>{row?.return_reason_text || row?.return_reason || "—"}</strong>
          </div>
          <div>
            <span>Pengiriman retur</span>
            <strong>{row?.shipment_type || "—"}</strong>
          </div>
          <div>
            <span>Provider / resi</span>
            <strong>
              {row?.return_provider_name || "—"}
              {row?.return_tracking_number ? ` · ${row.return_tracking_number}` : ""}
            </strong>
          </div>
          <div>
            <span>Arbitrase</span>
            <strong>{row?.arbitration_status || "Tidak ada"}</strong>
          </div>
        </div>

        {warehouse ? (
          <div className="dgs-tt-ret-warehouse">
            <span>Alamat gudang retur</span>
            <div>{warehouse}</div>
          </div>
        ) : null}

        <div className="dgs-tt-od-products-head">
          <strong>{items.length} item</strong>
        </div>
        <div className="dgs-tt-od-items">
          {items.length === 0 ? (
            <div className="text-soft">Tidak ada item.</div>
          ) : (
            items.map((it, idx) => (
              <div className="dgs-tt-od-item" key={it.return_line_item_id || `ret-item-${idx}`}>
                <div className="dgs-tt-od-item__thumb">
                  {it?.product_image?.url ? (
                    <img src={it.product_image.url} alt="" />
                  ) : (
                    <span className="dgs-tt-thumb dgs-tt-thumb--empty" />
                  )}
                </div>
                <div className="dgs-tt-od-item__body">
                  <div className="dgs-tt-od-item__sku">SKU penjual: {it?.seller_sku || "—"}</div>
                  <div className="dgs-tt-od-item__name">{it?.product_name || it?.sku_name || "—"}</div>
                  {it?.sku_id ? <div className="dgs-tt-od-item__id">ID SKU: {it.sku_id}</div> : null}
                </div>
                <div className="dgs-tt-od-item__price">
                  <span>Refund item</span>
                  <strong>{money(it?.refund_amount)}</strong>
                </div>
              </div>
            ))
          )}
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

export default DgsTiktokReturnDetailModal;
