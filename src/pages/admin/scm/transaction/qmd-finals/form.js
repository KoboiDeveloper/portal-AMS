import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Col, Row } from "reactstrap";
import Head from "../../../../../layout/head/Head";
import Content from "../../../../../layout/content/Content";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  Icon,
} from "../../../../../components/Component";
import { appPath } from "../../../../../lib/paths";
import {
  createQmdFinal,
  getQmdFinal,
  getQmdFinalMeta,
  lookupQmdClosedWorksheets,
  updateQmdFinal,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const emptyPeserta = () => ({ nama: "", jabatan: "", catatan: "" });

const ScmQmdFinalFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [header, setHeader] = useState(null);
  const [brandId, setBrandId] = useState("");
  const [tglQmdFinal, setTglQmdFinal] = useState("");
  const [worksheetIds, setWorksheetIds] = useState([]);
  const [closedWorksheets, setClosedWorksheets] = useState([]);
  const [peserta, setPeserta] = useState([emptyPeserta()]);
  const [loading, setLoading] = useState(true);
  const [wsLoading, setWsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getQmdFinalMeta()
      .then((body) => setMeta(body?.data || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!brandId) {
      setClosedWorksheets([]);
      return undefined;
    }
    let active = true;
    setWsLoading(true);
    lookupQmdClosedWorksheets(brandId)
      .then((body) => {
        if (!active) return;
        setClosedWorksheets(Array.isArray(body?.data) ? body.data : []);
      })
      .catch(() => {
        if (active) setClosedWorksheets([]);
      })
      .finally(() => {
        if (active) setWsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [brandId]);

  useEffect(() => {
    if (!isEdit) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    getQmdFinal(id)
      .then((body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "QMD Final tidak ditemukan." });
          return;
        }
        if (!row.canEdit) {
          navigate(appPath(`/admin/scm/transaction/qmd-finals/${row.id}`), { replace: true });
          return;
        }
        setHeader(row);
        setBrandId(row.brandId != null ? String(row.brandId) : "");
        setTglQmdFinal(row.tglQmdFinal || "");
        setWorksheetIds((row.worksheets || []).map((w) => Number(w.id)));
        setPeserta(
          Array.isArray(row.peserta) && row.peserta.length
            ? row.peserta.map((p) => ({
                nama: p.nama || "",
                jabatan: p.jabatan || "",
                catatan: p.catatan || "",
              }))
            : [emptyPeserta()]
        );
      })
      .catch((err) => {
        if (active) setError(err || { message: "QMD Final gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const onChangeBrand = (value) => {
    setBrandId(value);
    setWorksheetIds([]);
  };

  const toggleWorksheet = (wid) => {
    const num = Number(wid);
    setWorksheetIds((prev) => (prev.includes(num) ? prev.filter((x) => x !== num) : [...prev, num]));
  };

  const setPesertaField = (index, name, value) => {
    setPeserta((prev) => prev.map((row, i) => (i === index ? { ...row, [name]: value } : row)));
  };

  const addPeserta = () => setPeserta((prev) => [...prev, emptyPeserta()]);

  const removePeserta = (index) => {
    setPeserta((prev) => (prev.length <= 1 ? [emptyPeserta()] : prev.filter((_, i) => i !== index)));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!brandId) {
      setError({ errors: { brandId: ["Brand wajib dipilih."] } });
      return;
    }
    if (worksheetIds.length === 0) {
      setError({ errors: { worksheetIds: ["Minimal 1 worksheet harus dipilih."] } });
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      brandId: Number(brandId),
      worksheetIds: worksheetIds.map(Number),
      tglQmdFinal: tglQmdFinal || null,
      peserta: peserta
        .filter((p) => p.nama.trim())
        .map((p) => ({
          nama: p.nama.trim(),
          jabatan: p.jabatan.trim() || null,
          catatan: p.catatan.trim() || null,
        })),
    };
    try {
      if (!isEdit) {
        const res = await createQmdFinal(payload);
        navigate(appPath(`/admin/scm/transaction/qmd-finals/${res?.data?.id}`), {
          replace: true,
          state: { flash: "QMD Final berhasil dibuat." },
        });
        return;
      }
      const res = await updateQmdFinal(id, payload);
      navigate(appPath(`/admin/scm/transaction/qmd-finals/${id}`), {
        replace: true,
        state: { flash: res?.message || "QMD Final berhasil diubah." },
      });
    } catch (err) {
      setError(err || { message: "QMD Final gagal disimpan." });
      setSaving(false);
    }
  };

  const title = isEdit
    ? `Ubah QMD Final${header?.qmdFinalNumber ? ` ${header.qmdFinalNumber}` : ""}`
    : "Tambah QMD Final";
  const listPath = appPath("/admin/scm/transaction/qmd-finals");
  const brandList = meta?.brandList || [];

  return (
    <>
      <Head title={title} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {title}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">
                  {isEdit
                    ? "Ubah QMD Final draft — pilih worksheet closed & peserta."
                    : "Buat QMD Final — brand wajib, pilih worksheet closed."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link
                className="btn btn-outline-light bg-white"
                to={isEdit ? appPath(`/admin/scm/transaction/qmd-finals/${id}`) : listPath}
              >
                <Icon name="arrow-left" />
                <span>{isEdit ? "Detail" : "Daftar"}</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading ? (
            <div className="card card-bordered">
              <div className="card-inner">
                {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                <form onSubmit={onSubmit}>
                  <Row className="g-3">
                    {isEdit ? (
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">No QMD Final</label>
                          <input className="form-control" value={header?.qmdFinalNumber || ""} readOnly disabled />
                        </div>
                      </Col>
                    ) : null}
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Brand *</label>
                        <select
                          className={`form-control${fieldMessage(error, "brandId") ? " error" : ""}`}
                          value={brandId}
                          onChange={(e) => onChangeBrand(e.target.value)}
                          required
                        >
                          <option value="">Pilih brand</option>
                          {brandList.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(error, "brandId") ? <span className="invalid">{fieldMessage(error, "brandId")}</span> : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Tgl QMD Final</label>
                        <input
                          type="date"
                          className="form-control"
                          value={tglQmdFinal}
                          onChange={(e) => setTglQmdFinal(e.target.value)}
                        />
                      </div>
                    </Col>
                  </Row>

                  <div className="mt-4">
                    <h6 className="title mb-2">Worksheet Closed *</h6>
                    {fieldMessage(error, "worksheetIds") ? (
                      <div className="alert alert-danger py-2">{fieldMessage(error, "worksheetIds")}</div>
                    ) : null}
                    {!brandId ? (
                      <p className="text-soft small mb-0">Pilih brand terlebih dahulu.</p>
                    ) : wsLoading ? (
                      <p className="text-soft small mb-0">Memuat worksheet...</p>
                    ) : closedWorksheets.length === 0 ? (
                      <p className="text-soft small mb-0">Tidak ada worksheet closed untuk brand ini.</p>
                    ) : (
                      <div className="border rounded p-3" style={{ maxHeight: 240, overflowY: "auto" }}>
                        {closedWorksheets.map((ws) => {
                          const wid = Number(ws.value ?? ws.id);
                          const checked = worksheetIds.includes(wid);
                          return (
                            <div className="custom-control custom-checkbox mb-1" key={wid}>
                              <input
                                type="checkbox"
                                className="custom-control-input"
                                id={`ws-${wid}`}
                                checked={checked}
                                onChange={() => toggleWorksheet(wid)}
                              />
                              <label className="custom-control-label" htmlFor={`ws-${wid}`}>
                                {ws.label || ws.worksheetNumber || wid}
                                {ws.sourcingType ? ` · ${ws.sourcingType}` : ""}
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <h6 className="title mb-0">Peserta</h6>
                      <Button type="button" color="light" outline size="sm" onClick={addPeserta}>
                        <Icon name="plus" />
                        <span>Tambah</span>
                      </Button>
                    </div>
                    {peserta.map((row, index) => (
                      <Row className="g-2 align-items-end mb-2" key={`peserta-${index}`}>
                        <Col md="4">
                          <div className="form-group mb-0">
                            {index === 0 ? <label className="form-label">Nama</label> : null}
                            <input
                              className="form-control"
                              value={row.nama}
                              onChange={(e) => setPesertaField(index, "nama", e.target.value)}
                              placeholder="Nama"
                            />
                          </div>
                        </Col>
                        <Col md="3">
                          <div className="form-group mb-0">
                            {index === 0 ? <label className="form-label">Jabatan</label> : null}
                            <input
                              className="form-control"
                              value={row.jabatan}
                              onChange={(e) => setPesertaField(index, "jabatan", e.target.value)}
                              placeholder="Jabatan"
                            />
                          </div>
                        </Col>
                        <Col md="4">
                          <div className="form-group mb-0">
                            {index === 0 ? <label className="form-label">Catatan</label> : null}
                            <input
                              className="form-control"
                              value={row.catatan}
                              onChange={(e) => setPesertaField(index, "catatan", e.target.value)}
                              placeholder="Catatan"
                            />
                          </div>
                        </Col>
                        <Col md="1">
                          <Button
                            type="button"
                            color="light"
                            outline
                            className="btn-icon"
                            onClick={() => removePeserta(index)}
                            title="Hapus"
                          >
                            <Icon name="trash" />
                          </Button>
                        </Col>
                      </Row>
                    ))}
                  </div>

                  <div className="mt-3">
                    <Button color="primary" type="submit" disabled={saving}>
                      {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat QMD Final"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmQmdFinalFormPage;
