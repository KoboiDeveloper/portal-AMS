import React, { useCallback, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import { getDgsShopeeReturns } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { addDaysYmd, errMsg, todayYmd } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import ShopeeTokenBanner from "./shopee/ShopeeTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const DgsShopeeReturnsPage = () => {
  const [from, setFrom] = useState(() => addDaysYmd(todayYmd(), -14));
  const [to, setTo] = useState(() => todayYmd());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getDgsShopeeReturns({ from, to });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat retur Shopee");
        setRows([]);
        return;
      }
      setRows(Array.isArray(res.data?.returns) ? res.data.returns : []);
    } catch (e) {
      setError(errMsg(e) || "Gagal memuat retur Shopee");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  return (
    <AccessGuard moduleCodes={["DGS_RETUR_LIST", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Retur Shopee | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Retur Shopee"
              description="Daftar return/refund langsung dari Shopee API"
            />
            <ShopeeTokenBanner />
            <div className="dgs-filters" style={{ marginTop: 12 }}>
              <div className="reg-ar-f-item">
                <label>Periode create</label>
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
              <div className="reg-ar-f-item" style={{ alignSelf: "flex-end" }}>
                <ScBtn onClick={load} disabled={loading}>
                  <Icon name="search" /> {loading ? "Memuat…" : "Cari"}
                </ScBtn>
              </div>
            </div>
            {error ? <ScError message={error} /> : null}
            {loading ? <ScSkeletonBlock style={{ height: 160 }} /> : null}
            {!loading && !error && rows.length === 0 ? (
              <ScEmptyState title="Tidak ada retur" hint="Coba perluas periode atau pastikan token aktif." />
            ) : null}
            {!loading && rows.length > 0 ? (
              <div className="dgs-table-wrap">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Return SN</th>
                      <th>Order SN</th>
                      <th>Status</th>
                      <th>Alasan</th>
                      <th>Jumlah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.return_sn || r.order_sn || i}>
                        <td>{r.return_sn || "—"}</td>
                        <td>{r.order_sn || "—"}</td>
                        <td>{r.status || r.negotiation_status || "—"}</td>
                        <td>{r.reason || r.text_reason || "—"}</td>
                        <td>{r.refund_amount ?? r.amount_before_discount ?? "—"}</td>
                      </tr>
                    ))}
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

export default DgsShopeeReturnsPage;
