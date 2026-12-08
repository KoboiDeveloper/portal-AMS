import React, { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../../../components/Component";

const MAX_THUMBS = 4;

const lineItems = (ord) => (Array.isArray(ord?.line_items) ? ord.line_items : []);

const itemQty = (it) => {
  const q = Number(it?.quantity ?? it?.sku_quantity ?? 1);
  return Number.isFinite(q) && q > 0 ? q : 1;
};

const DgsTiktokOrderProductsCell = ({ order }) => {
  const items = lineItems(order);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const popId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!items.length) return <span className="text-soft">—</span>;

  const n = items.length;
  const thumbs = items.slice(0, MAX_THUMBS);

  return (
    <div className="dgs-tt-prod-cell" ref={wrapRef}>
      <button
        type="button"
        className={`dgs-tt-prod-trigger${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-controls={popId}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <span className="dgs-tt-prod-trigger__label">
          {n} produk
          <Icon name="chevron-down" className="dgs-tt-prod-trigger__chev" />
        </span>
        <span className="dgs-tt-prod-trigger__thumbs">
          {thumbs.map((it, idx) =>
            it.sku_image ? (
              <img key={it.id || `${it.sku_id}-${idx}`} src={it.sku_image} alt="" />
            ) : (
              <span key={it.id || `${it.sku_id}-${idx}`} className="dgs-tt-prod-trigger__ph" />
            )
          )}
        </span>
      </button>

      {open ? (
        <div
          id={popId}
          className="dgs-tt-prod-pop"
          role="dialog"
          aria-label={`${n} produk`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="dgs-tt-prod-pop__head">{n} produk</div>
          <ul className="dgs-tt-prod-pop__list">
            {items.map((it, idx) => {
              const name = it.product_name || it.sku_name || "—";
              const variant =
                it.sku_name && it.product_name && it.sku_name !== it.product_name ? it.sku_name : "";
              const sku = it.seller_sku || "";
              const qty = itemQty(it);
              return (
                <li key={it.id || `${it.sku_id || "sku"}-${idx}`} className="dgs-tt-prod-pop__item">
                  <div className="dgs-tt-prod-pop__thumb">
                    {it.sku_image ? (
                      <img src={it.sku_image} alt="" />
                    ) : (
                      <span className="dgs-tt-prod-trigger__ph" />
                    )}
                  </div>
                  <div className="dgs-tt-prod-pop__body">
                    <div className="dgs-tt-prod-pop__title-row">
                      <span className="dgs-tt-prod-pop__name" title={name}>
                        {name}
                      </span>
                      <span className="dgs-tt-prod-pop__qty">× {qty}</span>
                    </div>
                    {variant ? <div className="dgs-tt-prod-pop__meta">{variant}</div> : null}
                    {sku ? <div className="dgs-tt-prod-pop__meta">SKU Penjual: {sku}</div> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

export default DgsTiktokOrderProductsCell;
