import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  const [coords, setCoords] = useState(null);
  const wrapRef = useRef(null);
  const popRef = useRef(null);
  const popId = useId();

  const updateCoords = () => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(360, Math.max(280, window.innerWidth - 24));
    let left = r.left;
    if (left + width > window.innerWidth - 12) left = Math.max(12, window.innerWidth - width - 12);
    let top = r.bottom + 6;
    const estHeight = Math.min(320, 56 + items.length * 72);
    if (top + estHeight > window.innerHeight - 12) {
      top = Math.max(12, r.top - estHeight - 6);
    }
    setCoords({ top, left, width });
  };

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return undefined;
    }
    updateCoords();
    const onWin = () => updateCoords();
    window.addEventListener("scroll", onWin, true);
    window.addEventListener("resize", onWin);
    return () => {
      window.removeEventListener("scroll", onWin, true);
      window.removeEventListener("resize", onWin);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recalc when open/items change
  }, [open, items.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      const t = e.target;
      if (wrapRef.current?.contains(t)) return;
      if (popRef.current?.contains(t)) return;
      setOpen(false);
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

  const popover =
    open && coords
      ? createPortal(
          <div
            ref={popRef}
            id={popId}
            className="dgs-tt-prod-pop"
            role="dialog"
            aria-label={`${n} produk`}
            style={{ top: coords.top, left: coords.left, width: coords.width }}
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
          </div>,
          document.body
        )
      : null;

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
      {popover}
    </div>
  );
};

export default DgsTiktokOrderProductsCell;
