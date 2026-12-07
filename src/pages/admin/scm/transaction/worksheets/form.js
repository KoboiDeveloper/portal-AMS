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
  createWorksheet,
  getWorksheet,
  getWorksheetFoto,
  getWorksheetMeta,
  lookupWorksheetDepts,
  lookupWorksheetStyles,
  lookupWorksheetThemas,
  lookupWorksheetTraffics,
  updateWorksheet,
  uploadWorksheetFoto,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const toDateTimeLocal = (value) => {
  if (!value) return "";
  const raw = String(value).replace("T", " ").slice(0, 16);
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw)) {
    return `${raw.slice(0, 10)}T${raw.slice(11, 16)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return `${raw}T00:00`;
  }
  return "";
};

const toDateOnly = (value) => {
  if (!value) return "";
  const raw = String(value).replace("T", " ").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
};

const emptyForm = {
  brandId: "",
  tglTerima: "",
  designer: "",
  grafis: "",
  kodeDept: "",
  idTraffic: "",
  idThema: "",
  tglQmd: "",
  kodeCombine: "",
  idStyle: "",
  deskripsi: "",
  remark: "",
};

const ScmWorksheetFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [worksheet, setWorksheet] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState("");
  const [depts, setDepts] = useState([]);
  const [traffics, setTraffics] = useState([]);
  const [themas, setThemas] = useState([]);
  const [styles, setStyles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getWorksheetMeta()
      .then((body) => setMeta(body?.data || null))
      .catch(() => {});
    lookupWorksheetTraffics()
      .then((body) => setTraffics(Array.isArray(body?.data) ? body.data : []))
      .catch(() => setTraffics([]));
    lookupWorksheetStyles()
      .then((body) => setStyles(Array.isArray(body?.data) ? body.data : []))
      .catch(() => setStyles([]));
  }, []);

  useEffect(() => {
    if (!form.brandId) {
      setDepts([]);
      return undefined;
    }
    let active = true;
    lookupWorksheetDepts(form.brandId)
      .then((body) => {
        if (active) setDepts(Array.isArray(body?.data) ? body.data : []);
      })
      .catch(() => {
        if (active) setDepts([]);
      });
    return () => {
      active = false;
    };
  }, [form.brandId]);

  useEffect(() => {
    if (!form.idTraffic) {
      setThemas([]);
      return undefined;
    }
    let active = true;
    lookupWorksheetThemas(form.idTraffic)
      .then((body) => {
        if (active) setThemas(Array.isArray(body?.data) ? body.data : []);
      })
      .catch(() => {
        if (active) setThemas([]);
      });
    return () => {
      active = false;
    };
  }, [form.idTraffic]);

  useEffect(() => {
    if (!isEdit) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    let objectUrl = "";
    setLoading(true);
    setFotoFile(null);
    setFotoPreview("");
    getWorksheet(id)
      .then(async (body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "Worksheet tidak ditemukan." });
          return;
        }
        if (!row.canEdit) {
          navigate(appPath(`/admin/scm/transaction/worksheets/${row.id}`), { replace: true });
          return;
        }
        setWorksheet(row);
        setForm({
          brandId: row.brandId != null ? String(row.brandId) : "",
          tglTerima: toDateTimeLocal(row.tglTerima),
          designer: row.designer || "",
          grafis: row.grafis || "",
          kodeDept: row.kodeDept || "",
          idTraffic: row.idTraffic != null ? String(row.idTraffic) : "",
          idThema: row.idThema != null ? String(row.idThema) : "",
          tglQmd: toDateOnly(row.tglQmd),
          kodeCombine: row.kodeCombine || "",
          idStyle: row.idStyle != null ? String(row.idStyle) : "",
          deskripsi: row.deskripsi || "",
          remark: row.remark || "",
        });
        if (row.hasFoto) {
          try {
            const blob = await getWorksheetFoto(id);
            if (!active || !(blob instanceof Blob) || blob.size === 0) return;
            objectUrl = URL.createObjectURL(blob);
            setFotoPreview(objectUrl);
          } catch {
            /* preview opsional */
          }
        }
      })
      .catch((err) => {
        if (active) setError(err || { message: "Worksheet gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, isEdit, navigate]);

  const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  const onFotoChange = (event) => {
    const next = event.target.files?.[0] || null;
    setFotoFile(next);
    if (!next) return;
    const reader = new FileReader();
    reader.onload = () => setFotoPreview(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(next);
  };

  const uploadFotoIfNeeded = async (worksheetId) => {
    if (!fotoFile || !worksheetId) return;
    const body = new FormData();
    body.append("foto", fotoFile);
    await uploadWorksheetFoto(worksheetId, body);
  };

  const onChangeBrand = (value) => {
    setForm((prev) => ({ ...prev, brandId: value, kodeDept: "" }));
  };

  const onChangeTraffic = (value) => {
    setForm((prev) => ({ ...prev, idTraffic: value, idThema: "" }));
  };

  const buildPayload = () => {
    const tgl = form.tglTerima ? form.tglTerima.replace("T", " ") : "";
    return {
      tglTerima: tgl,
      designer: form.designer.trim() || null,
      grafis: form.grafis.trim() || null,
      kodeDept: form.kodeDept || null,
      idTraffic: form.idTraffic ? Number(form.idTraffic) : null,
      idThema: form.idThema ? Number(form.idThema) : null,
      tglQmd: form.tglQmd || null,
      kodeCombine: form.kodeCombine.trim() || null,
      idStyle: form.idStyle ? Number(form.idStyle) : null,
      deskripsi: form.deskripsi.trim() || null,
      remark: form.remark.trim() || null,
    };
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!form.tglTerima) {
      setError({ errors: { tglTerima: ["Tanggal terima wajib diisi."] } });
      return;
    }
    if (!isEdit && !form.brandId) {
      setError({ errors: { idBrand: ["Brand wajib dipilih."] } });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (!isEdit) {
        const payload = { ...buildPayload(), idBrand: Number(form.brandId) };
        const res = await createWorksheet(payload);
        const newId = res?.data?.id;
        if (newId && fotoFile) {
          try {
            await uploadFotoIfNeeded(newId);
          } catch (fotoErr) {
            navigate(appPath(`/admin/scm/transaction/worksheets/${newId}`), {
              replace: true,
              state: {
                flash: "Worksheet dibuat, tetapi upload foto gagal: " + (fotoErr?.message || "error"),
              },
            });
            return;
          }
        }
        navigate(appPath(`/admin/scm/transaction/worksheets/${newId}`), {
          replace: true,
          state: { flash: "Worksheet berhasil dibuat." },
        });
        return;
      }
      const res = await updateWorksheet(id, buildPayload());
      if (fotoFile) {
        try {
          await uploadFotoIfNeeded(id);
        } catch (fotoErr) {
          navigate(appPath(`/admin/scm/transaction/worksheets/${id}`), {
            replace: true,
            state: {
              flash: "Header disimpan, tetapi upload foto gagal: " + (fotoErr?.message || "error"),
            },
          });
          return;
        }
      }
      navigate(appPath(`/admin/scm/transaction/worksheets/${id}`), {
        replace: true,
        state: { flash: res?.message || "Worksheet berhasil diubah." },
      });
    } catch (err) {
      setError(err || { message: "Worksheet gagal disimpan." });
      setSaving(false);
    }
  };

  const title = isEdit
    ? `Ubah Development Sample${worksheet?.worksheetNumber ? ` ${worksheet.worksheetNumber}` : ""}`
    : "Tambah Development Sample";
  const listPath = appPath("/admin/scm/transaction/worksheets");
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
                  {isEdit ? "Ubah draft Development Sample." : "Buat draft Development Sample — brand & tanggal terima wajib."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link
                className="btn btn-outline-light bg-white"
                to={isEdit ? appPath(`/admin/scm/transaction/worksheets/${id}`) : listPath}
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
                      <>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">No Worksheet</label>
                            <input className="form-control" value={worksheet?.worksheetNumber || ""} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Status</label>
                            <input className="form-control" value={worksheet?.status || ""} readOnly disabled />
                          </div>
                        </Col>
                      </>
                    ) : null}
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Brand *</label>
                        <select
                          className={`form-control${fieldMessage(error, "idBrand") || fieldMessage(error, "brandId") ? " error" : ""}`}
                          value={form.brandId}
                          onChange={(e) => onChangeBrand(e.target.value)}
                          required
                          disabled={isEdit}
                        >
                          <option value="">Pilih brand</option>
                          {brandList.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(error, "idBrand") || fieldMessage(error, "brandId") ? (
                          <span className="invalid">{fieldMessage(error, "idBrand") || fieldMessage(error, "brandId")}</span>
                        ) : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Tgl Terima *</label>
                        <input
                          type="datetime-local"
                          className={`form-control${fieldMessage(error, "tglTerima") ? " error" : ""}`}
                          value={form.tglTerima}
                          onChange={(e) => setField("tglTerima", e.target.value)}
                          required
                        />
                        {fieldMessage(error, "tglTerima") ? <span className="invalid">{fieldMessage(error, "tglTerima")}</span> : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Designer</label>
                        <input
                          className="form-control"
                          value={form.designer}
                          onChange={(e) => setField("designer", e.target.value)}
                          maxLength={50}
                        />
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Grafis</label>
                        <input className="form-control" value={form.grafis} onChange={(e) => setField("grafis", e.target.value)} maxLength={50} />
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Kode Dept</label>
                        <select
                          className="form-control"
                          value={form.kodeDept}
                          onChange={(e) => setField("kodeDept", e.target.value)}
                          disabled={!form.brandId}
                        >
                          <option value="">—</option>
                          {depts.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Traffic</label>
                        <select className="form-control" value={form.idTraffic} onChange={(e) => onChangeTraffic(e.target.value)}>
                          <option value="">—</option>
                          {traffics.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Thema</label>
                        <select
                          className="form-control"
                          value={form.idThema}
                          onChange={(e) => setField("idThema", e.target.value)}
                          disabled={!form.idTraffic}
                        >
                          <option value="">—</option>
                          {themas.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Tgl QMD</label>
                        <input
                          type="date"
                          className={`form-control${fieldMessage(error, "tglQmd") ? " error" : ""}`}
                          value={form.tglQmd}
                          onChange={(e) => setField("tglQmd", e.target.value)}
                        />
                        {fieldMessage(error, "tglQmd") ? <span className="invalid">{fieldMessage(error, "tglQmd")}</span> : null}
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Kode Combine</label>
                        <input
                          className={`form-control${fieldMessage(error, "kodeCombine") ? " error" : ""}`}
                          value={form.kodeCombine}
                          onChange={(e) => setField("kodeCombine", e.target.value.slice(0, 3))}
                          maxLength={3}
                        />
                        {fieldMessage(error, "kodeCombine") ? (
                          <span className="invalid">{fieldMessage(error, "kodeCombine")}</span>
                        ) : null}
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Style</label>
                        <select
                          className={`form-control${fieldMessage(error, "idStyle") ? " error" : ""}`}
                          value={form.idStyle}
                          onChange={(e) => setField("idStyle", e.target.value)}
                        >
                          <option value="">—</option>
                          {styles.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(error, "idStyle") ? <span className="invalid">{fieldMessage(error, "idStyle")}</span> : null}
                      </div>
                    </Col>
                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Deskripsi</label>
                        <textarea className="form-control" rows={2} value={form.deskripsi} onChange={(e) => setField("deskripsi", e.target.value)} />
                      </div>
                    </Col>
                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Remark</label>
                        <textarea className="form-control" rows={2} value={form.remark} onChange={(e) => setField("remark", e.target.value)} />
                      </div>
                    </Col>
                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Foto</label>
                        <input
                          type="file"
                          className={`form-control${fieldMessage(error, "foto") ? " error" : ""}`}
                          accept="image/*"
                          onChange={onFotoChange}
                        />
                        <span className="form-note text-soft">Opsional. JPEG/PNG, maks. 5 MB. Diunggah setelah header disimpan.</span>
                        {fieldMessage(error, "foto") ? <span className="invalid">{fieldMessage(error, "foto")}</span> : null}
                        {fotoPreview ? (
                          <div className="mt-2">
                            <img
                              src={fotoPreview}
                              alt="Preview foto"
                              style={{ maxWidth: 220, maxHeight: 160, objectFit: "contain", borderRadius: 4 }}
                            />
                          </div>
                        ) : null}
                      </div>
                    </Col>
                  </Row>
                  <div className="mt-3">
                    <Button color="primary" type="submit" disabled={saving}>
                      {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat Development Sample"}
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

export default ScmWorksheetFormPage;
