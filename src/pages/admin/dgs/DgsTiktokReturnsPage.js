import React, { useCallback, useState } from "react";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Icon } from "../../../components/Component";
import AccessGuard from "../../../components/admin/AccessGuard";
import AppDateRangePicker from "../../../components/AppDateRangePicker";
import { getDgsTiktokReturns } from "../../../services/dgs/dgs.service";
import { isSuccess } from "../../../lib/response";
import { addDaysYmd, errMsg, todayYmd } from "./dgsUtils";
import { ScBtn, ScEmptyState, ScError, ScPageHeader, ScSkeletonBlock } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import TikTokTokenBanner from "./tiktok/TikTokTokenBanner";
import "../regional/reg-mp-ar-list.css";
import "./dgs.css";

const unixToLocal = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return "—";
  try {
    return new Date(n * 1000).toLocaleString("id-ID");
  } catch {
    return "—";
  }
};

const DgsTiktokReturnsPage = () => {
  const [shopId, setShopId] = useState("");
  const [from, setFrom] = useState(() => addDaysYmd(todayYmd(), -14));
  const [to, setTo] = useState(() => todayYmd());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);

  const load = useCallback(async () => {
    if (!shopId) {
      setError("Pilih shop TikTok dulu");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await getDgsTiktokReturns({ shop_id: shopId, from, to });
      if (!isSuccess(res)) {
        setError(res?.responseMessage || "Gagal memuat retur TikTok");
        setRows([]);
        return;
      }
      setRows(Array.isArray(res.data?.returns) ? res.data.returns : []);
    } catch (e) {
      setError(errMsg(e) || "Gagal memuat retur TikTok");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [shopId, from, to]);

  return (
    <AccessGuard moduleCodes={["DGS_RETUR_LIST", "DGS_DASH", "DGS_PRASALES"]} permission="VIEW">
      <DgsContentShell>
        <Head title="Retur TikTok | DigitalSales" />
        <Content>
          <div className="reg-ar-wrap dgs-dash sc-scope">
            <ScPageHeader
              title="Retur TikTok"
              description="Daftar return/refund dari TikTok Shop API"
            />
            <TikTokTokenBanner shopId={shopId} onShopChange={setShopId} />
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
                <ScBtn onClick={load} disabled={loading || !shopId}>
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
                      <th>Return ID</th>
                      <th>Order ID</th>
                      <th>Status</th>
                      <th>Type</th>
                      <th>Create</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.return_id || r.id || i}>
                        <td>{r.return_id || r.id || "—"}</td>
                        <td>{r.order_id || "—"}</td>
                        <td>{r.return_status || r.status || "—"}</td>
                        <td>{r.return_type || r.type || "—"}</td>
                        <td>{unixToLocal(r.create_time)}</td>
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

export default DgsTiktokReturnsPage;
