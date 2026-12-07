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
  Icon,
} from "../../../../../components/Component";
import { appPath } from "../../../../../lib/paths";
import {
  createCrvWorksheet,
  getCrvWorksheet,
  getCrvWorksheetMeta,
  lookupArticleCombines,
  lookupArticleDepts,
  lookupArticleSizes,
  lookupArticleStyles,
  updateCrvWorksheet,
  uploadCrvWorksheetFile,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

let lineSeq = 0;
const nextKey = () => {
  lineSeq += 1;
  return `row-${lineSeq}`;
};

const emptyFabric = () => ({
  key: nextKey(),
  role: "MAIN",
  jenisTekstil: "",
  komposisi: "",
  supplier: "",
  kode: "",
  lebar: "",
  gramasi: "",
});

const emptyMeasure = () => ({
  key: nextKey(),
  label: "",
  valueCm: "",
  note: "",
});

const emptyTrim = () => ({
  key: nextKey(),
  trimType: "main_label",
  deskripsi: "",
  ukuran: "",
});

const emptyForm = {
  idBrand: "",
  kodeDept: "",
  kodeCombine: "",
  idStyle: "",
  namaStyle: "",
  classLabel: "",
  namaProduk: "",
  designer: "",
  tglDeadline: "",
  kodeSample: "",
  kodeFitting: "",
  sizeRatio: "",
  sampleSize: "",
  targetHpp: "",
  notes: "",
};

const mapFabrics = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    key: nextKey(),
    role: row.role || "MAIN",
    jenisTekstil: row.jenisTekstil || "",
    komposisi: row.komposisi || "",
    supplier: row.supplier || "",
    kode: row.kode || "",
    lebar: row.lebar || "",
    gramasi: row.gramasi || "",
  }));

const mapMeasures = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    key: nextKey(),
    label: row.label || "",
    valueCm: row.valueCm || "",
    note: row.note || "",
  }));

const mapTrims = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    key: nextKey(),
    trimType: row.trimType || "other",
    deskripsi: row.deskripsi || "",
    ukuran: row.ukuran || "",
  }));

const fabricFilled = (row) =>
  [row.jenisTekstil, row.komposisi, row.supplier, row.kode, row.lebar, row.gramasi].some((v) => String(v || "").trim());

const measureFilled = (row) => String(row.label || "").trim() !== "";

const trimFilled = (row) => [row.deskripsi, row.ukuran].some((v) => String(v || "").trim());

const asOption = (item) => {
  if (!item || item.value == null || item.value === "") return null;
  return { value: item.value, label: item.label || String(item.value) };
};

const mergeOptions = (list, current) => {
  const rows = Array.isArray(list) ? list.map(asOption).filter(Boolean) : [];
  const cur = asOption(current);
  if (cur && !rows.some((row) => String(row.value) === String(cur.value))) {
    rows.unshift(cur);
  }
  return rows;
};

const LineSection = ({ title, onAdd, children, emptyText }) => (
  <div className="card card-bordered mb-3">
    <div className="card-inner">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="title mb-0">{title}</h6>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={onAdd}>
          <Icon name="plus" />
          <span>Tambah</span>
        </button>
      </div>
      {children}
      {!React.Children.count(children) ? <p className="text-soft small mb-0">{emptyText}</p> : null}
    </div>
  </div>
);

const ScmCrvWorksheetFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [fabrics, setFabrics] = useState([]);
  const [measures, setMeasures] = useState([]);
  const [trims, setTrims] = useState([]);
  const [depts, setDepts] = useState([]);
  const [classes, setClasses] = useState([]);
  const [styles, setStyles] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [pdfFile, setPdfFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    lookupArticleSizes()
      .then((body) => setSizes(Array.isArray(body?.data) ? body.data : []))
      .catch(() => setSizes([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getCrvWorksheetMeta(), isEdit ? getCrvWorksheet(id) : Promise.resolve(null)])
      .then(([metaBody, rowBody]) => {
        if (!active) return;
        const nextMeta = metaBody?.data || null;
        setMeta(nextMeta);
        const row = rowBody?.data;
        if (isEdit) {
          if (!row) {
            setError({ message: "Worksheet tidak ditemukan." });
            return;
          }
          if (row.canEdit === false) {
            navigate(appPath(`/admin/scm/transaction/crv-worksheets/${id}`), { replace: true });
            return;
          }
          // Class: KODE_COMBINE → DT_COMBINE → ID_CLASS_PRODUK (label)
          // Style: ID_STYLE → DT_STYLE.NAMA_STYLE
          const classOpt = asOption(row.classOption) || asOption({
            value: row.kodeCombine,
            label: row.classLabel || row.kodeCombine,
          });
          const styleOpt = asOption(row.styleOption) || asOption({
            value: row.idStyle,
            label: row.namaStyle || row.styleLabel || row.idStyle,
          });
          setForm({
            idBrand: row.brandId ? String(row.brandId) : "",
            kodeDept: row.kodeDept ? String(row.kodeDept).trim() : "",
            kodeCombine: classOpt ? String(classOpt.value).trim() : "",
            idStyle: styleOpt ? String(styleOpt.value) : "",
            namaStyle: styleOpt?.label || "",
            classLabel: classOpt?.label || "",
            namaProduk: row.namaProduk || "",
            designer: row.designer || "",
            tglDeadline: row.tglDeadline || "",
            kodeSample: row.kodeSample || "",
            kodeFitting: row.kodeFitting || "",
            sizeRatio: row.sizeRatio || "",
            sampleSize: row.sampleSize || "",
            targetHpp: row.targetHpp || "",
            notes: row.notes || "",
          });
          // Seed like legacy $dataclass / $datastyle so select shows saved values immediately
          setClasses(classOpt ? [classOpt] : []);
          setStyles(styleOpt ? [styleOpt] : []);
          setFabrics(mapFabrics(row.fabrics));
          setMeasures(mapMeasures(row.measures));
          setTrims(mapTrims(row.trims));
          return;
        }

        const defaultBrand =
          nextMeta?.defaultBrandId != null
            ? String(nextMeta.defaultBrandId)
            : nextMeta?.brandList?.length === 1
              ? String(nextMeta.brandList[0].value)
              : "";
        const designerName = nextMeta?.designer?.nama || "";
        setForm((prev) => ({
          ...prev,
          idBrand: defaultBrand,
          designer: designerName,
        }));
      })
      .catch((err) => {
        if (active) setError(err || { message: "Worksheet gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  useEffect(() => {
    if (!form.idBrand) {
      setDepts([]);
      return undefined;
    }
    let active = true;
    lookupArticleDepts(form.idBrand)
      .then((body) => {
        if (active) setDepts(Array.isArray(body?.data) ? body.data : []);
      })
      .catch(() => {
        if (active) setDepts([]);
      });
    return () => {
      active = false;
    };
  }, [form.idBrand]);

  useEffect(() => {
    if (!form.kodeDept) {
      setClasses([]);
      return undefined;
    }
    let active = true;
    const current = form.kodeCombine
      ? { value: form.kodeCombine, label: form.classLabel || form.kodeCombine }
      : null;
    lookupArticleCombines(form.kodeDept)
      .then((body) => {
        if (!active) return;
        const merged = mergeOptions(body?.data, current);
        setClasses(merged.length ? merged : current ? [current] : []);
      })
      .catch(() => {
        if (active && current) setClasses([current]);
      });
    return () => {
      active = false;
    };
  }, [form.kodeDept, form.kodeCombine, form.classLabel]);

  useEffect(() => {
    if (!form.kodeCombine) {
      setStyles([]);
      return undefined;
    }
    let active = true;
    const current = form.idStyle ? { value: form.idStyle, label: form.namaStyle || form.idStyle } : null;
    lookupArticleStyles(form.kodeCombine)
      .then((body) => {
        if (!active) return;
        const merged = mergeOptions(body?.data, current);
        setStyles(merged.length ? merged : current ? [current] : []);
      })
      .catch(() => {
        if (active && current) setStyles([current]);
      });
    return () => {
      active = false;
    };
  }, [form.kodeCombine, form.idStyle, form.namaStyle]);

  const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  const patchLine = (setter, key, name, value) => {
    setter((prev) => prev.map((row) => (row.key === key ? { ...row, [name]: value } : row)));
  };

  const removeLine = (setter, key) => {
    setter((prev) => prev.filter((row) => row.key !== key));
  };

  const onBrandChange = (value) => {
    setForm((prev) => ({
      ...prev,
      idBrand: value,
      kodeDept: "",
      kodeCombine: "",
      idStyle: "",
    }));
  };

  const onDeptChange = (value) => {
    setForm((prev) => ({
      ...prev,
      kodeDept: value,
      kodeCombine: "",
      idStyle: "",
    }));
  };

  const onClassChange = (value) => {
    setForm((prev) => ({
      ...prev,
      kodeCombine: value,
      idStyle: "",
      namaStyle: "",
      classLabel: "",
    }));
  };

  const onStyleChange = (value) => {
    const selected = styles.find((item) => String(item.value) === String(value));
    setForm((prev) => ({
      ...prev,
      idStyle: value,
      namaStyle: selected?.label || "",
    }));
  };

  const brandList = meta?.brandList || [];
  const trimTypes = meta?.trimTypes || [];
  const brandLocked = Boolean(meta?.brandLocked) || brandList.length === 1;
  const designerLocked = isEdit || Boolean(meta?.designerLocked) || Boolean(meta?.designer?.nama);
  const designerMissing = !isEdit && !meta?.designer?.nama;
  const brandMissing = !isEdit && brandList.length === 0;
  const createBlocked = !isEdit && (designerMissing || brandMissing);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (createBlocked) {
      setError({
        message: designerMissing
          ? "Akun belum dipetakan ke master Buyer/Designer. Isi EMAIL di master Buyer/Designer sesuai email portal."
          : "Belum ada brand di preferensi akun CRV. Set brand di User Management.",
      });
      return;
    }
    if (!form.idBrand) {
      setError({ errors: { idBrand: ["Brand wajib dipilih."] } });
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      idBrand: Number(form.idBrand),
      kodeDept: form.kodeDept || null,
      kodeCombine: form.kodeCombine || null,
      idStyle: form.idStyle ? Number(form.idStyle) : null,
      namaProduk: form.namaProduk || null,
      tglDeadline: form.tglDeadline || null,
      kodeSample: form.kodeSample || null,
      kodeFitting: form.kodeFitting || null,
      sizeRatio: form.sizeRatio || null,
      sampleSize: form.sampleSize || null,
      targetHpp: form.targetHpp === "" ? null : form.targetHpp,
      notes: form.notes || null,
      fabrics: fabrics.filter(fabricFilled).map(({ role, jenisTekstil, komposisi, supplier, kode, lebar, gramasi }) => ({
        role: role || "MAIN",
        jenisTekstil: jenisTekstil || null,
        komposisi: komposisi || null,
        supplier: supplier || null,
        kode: kode || null,
        lebar: lebar || null,
        gramasi: gramasi || null,
      })),
      measures: measures.filter(measureFilled).map(({ label, valueCm, note }) => ({
        label: label.trim(),
        valueCm: valueCm || null,
        note: note || null,
      })),
      trims: trims.filter(trimFilled).map(({ trimType, deskripsi, ukuran }) => ({
        trimType: trimType || "other",
        deskripsi: deskripsi || null,
        ukuran: ukuran || null,
      })),
    };
    try {
      let wsId = id;
      if (isEdit) {
        await updateCrvWorksheet(id, payload);
      } else {
        const res = await createCrvWorksheet(payload);
        wsId = res?.data?.id;
      }
      if (isEdit && pdfFile && wsId) {
        const body = new FormData();
        body.append("file", pdfFile);
        body.append("role", "pdf");
        await uploadCrvWorksheetFile(wsId, body);
      }
      navigate(appPath(`/admin/scm/transaction/crv-worksheets/${wsId}`), {
        replace: true,
        state: { flash: isEdit ? "Worksheet diubah." : "Worksheet dibuat." },
      });
    } catch (err) {
      setError(err || { message: "Worksheet gagal disimpan." });
    } finally {
      setSaving(false);
    }
  };

  const title = isEdit ? "Ubah Worksheet" : "Tambah Worksheet";
  const listPath = appPath("/admin/scm/transaction/crv-worksheets");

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
                    ? "Ubah field kunci, fabric, ukuran, dan trim. PDF wajib sebelum submit ke Head Brand."
                    : "Brand & designer mengikuti akun creative. Isi fabric / ukuran / trim bila sudah ada spek."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={isEdit ? appPath(`/admin/scm/transaction/crv-worksheets/${id}`) : listPath}>
                <Icon name="arrow-left" />
                <span>{isEdit ? "Detail" : "Daftar"}</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading ? (
            <form onSubmit={onSubmit}>
              <div className="card card-bordered mb-3">
                <div className="card-inner">
                  {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                  {designerMissing ? (
                    <div className="alert alert-warning py-2">
                      Akun belum dipetakan ke master Buyer/Designer. Minta admin isi <strong>Email portal</strong> di Master Buyer /
                      Designer, lalu set <strong>brand</strong> di User Management (group CRV).
                    </div>
                  ) : null}
                  {brandMissing ? (
                    <div className="alert alert-warning py-2">
                      Belum ada brand di preferensi akun. Set brand untuk group CRV di User Management.
                    </div>
                  ) : null}
                  <Row className="g-3">
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Brand *</label>
                        <select
                          className={`form-control${fieldMessage(error, "idBrand") ? " error" : ""}`}
                          value={form.idBrand}
                          onChange={(e) => onBrandChange(e.target.value)}
                          required
                          disabled={brandLocked || brandMissing}
                        >
                          <option value="">Pilih brand</option>
                          {brandList.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        {brandLocked && !brandMissing ? (
                          <div className="form-note">Brand mengikuti preferensi akun creative.</div>
                        ) : null}
                        {fieldMessage(error, "idBrand") ? <span className="invalid">{fieldMessage(error, "idBrand")}</span> : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Designer</label>
                        <input className="form-control" value={form.designer} readOnly={designerLocked} disabled={designerMissing} />
                        {designerLocked && !designerMissing ? (
                          <div className="form-note">Terkunci ke master Buyer/Designer akun login.</div>
                        ) : null}
                        {fieldMessage(error, "designer") ? <span className="invalid">{fieldMessage(error, "designer")}</span> : null}
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Dept Produk</label>
                        <select
                          className={`form-control${fieldMessage(error, "kodeDept") ? " error" : ""}`}
                          value={form.kodeDept}
                          onChange={(e) => onDeptChange(e.target.value)}
                          disabled={!form.idBrand}
                        >
                          <option value="">{form.idBrand ? "Pilih" : "Pilih Brand dulu"}</option>
                          {depts.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(error, "kodeDept") ? <span className="invalid">{fieldMessage(error, "kodeDept")}</span> : null}
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Class</label>
                        <select
                          className={`form-control${fieldMessage(error, "kodeCombine") ? " error" : ""}`}
                          value={form.kodeCombine}
                          onChange={(e) => onClassChange(e.target.value)}
                          disabled={!form.kodeDept}
                        >
                          <option value="">{form.kodeDept ? "Pilih" : "Pilih Dept dulu"}</option>
                          {classes.map((item) => (
                            <option key={item.value} value={String(item.value)}>
                              {item.label}
                            </option>
                          ))}
                          {form.kodeCombine && !classes.some((item) => String(item.value) === String(form.kodeCombine)) ? (
                            <option value={form.kodeCombine}>{form.classLabel || form.kodeCombine}</option>
                          ) : null}
                        </select>
                        {fieldMessage(error, "kodeCombine") ? <span className="invalid">{fieldMessage(error, "kodeCombine")}</span> : null}
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Style</label>
                        <select
                          className={`form-control${fieldMessage(error, "idStyle") ? " error" : ""}`}
                          value={form.idStyle}
                          onChange={(e) => onStyleChange(e.target.value)}
                          disabled={!form.kodeCombine}
                        >
                          <option value="">{form.kodeCombine ? "Pilih" : "Pilih Class dulu"}</option>
                          {styles.map((item) => (
                            <option key={item.value} value={String(item.value)}>
                              {item.label}
                            </option>
                          ))}
                          {form.idStyle && !styles.some((item) => String(item.value) === String(form.idStyle)) ? (
                            <option value={form.idStyle}>{form.namaStyle || form.idStyle}</option>
                          ) : null}
                        </select>
                        {fieldMessage(error, "idStyle") ? <span className="invalid">{fieldMessage(error, "idStyle")}</span> : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Nama produk</label>
                        <input className="form-control" value={form.namaProduk} onChange={(e) => setField("namaProduk", e.target.value)} />
                        {fieldMessage(error, "namaProduk") ? <span className="invalid">{fieldMessage(error, "namaProduk")}</span> : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Deadline</label>
                        <input type="date" className="form-control" value={form.tglDeadline} onChange={(e) => setField("tglDeadline", e.target.value)} />
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Kode sample</label>
                        <input className="form-control" value={form.kodeSample} onChange={(e) => setField("kodeSample", e.target.value)} />
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Kode fitting</label>
                        <input className="form-control" value={form.kodeFitting} onChange={(e) => setField("kodeFitting", e.target.value)} />
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Size</label>
                        <select
                          className={`form-control${fieldMessage(error, "sampleSize") ? " error" : ""}`}
                          value={form.sampleSize}
                          onChange={(e) => setField("sampleSize", e.target.value)}
                        >
                          <option value="">Pilih</option>
                          {sizes.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                          {form.sampleSize && !sizes.some((item) => String(item.value) === String(form.sampleSize)) ? (
                            <option value={form.sampleSize}>{form.sampleSize}</option>
                          ) : null}
                        </select>
                        {fieldMessage(error, "sampleSize") ? <span className="invalid">{fieldMessage(error, "sampleSize")}</span> : null}
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Ratio</label>
                        <input
                          className={`form-control${fieldMessage(error, "sizeRatio") ? " error" : ""}`}
                          value={form.sizeRatio}
                          onChange={(e) => setField("sizeRatio", e.target.value)}
                          maxLength={80}
                          placeholder="1/1/1"
                          autoComplete="off"
                        />
                        {fieldMessage(error, "sizeRatio") ? <span className="invalid">{fieldMessage(error, "sizeRatio")}</span> : null}
                      </div>
                    </Col>
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">Target HPP</label>
                        <input className="form-control" value={form.targetHpp} onChange={(e) => setField("targetHpp", e.target.value)} />
                      </div>
                    </Col>
                    {isEdit ? (
                      <Col md="12">
                        <div className="form-group">
                          <label className="form-label">PDF design</label>
                          <input
                            type="file"
                            accept="application/pdf"
                            className="form-control"
                            onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                          />
                          {fieldMessage(error, "file") || fieldMessage(error, "pdf") ? (
                            <span className="invalid">{fieldMessage(error, "file") || fieldMessage(error, "pdf")}</span>
                          ) : null}
                        </div>
                      </Col>
                    ) : null}
                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Catatan</label>
                        <textarea className="form-control" rows={3} value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
                      </div>
                    </Col>
                  </Row>
                </div>
              </div>

              <LineSection title="Fabric" onAdd={() => setFabrics((prev) => [...prev, emptyFabric()])} emptyText="Belum ada fabric. Klik Tambah bila spek kain sudah ada.">
                {fabrics.map((row, index) => (
                  <div key={row.key} className={`${index > 0 ? "border-top pt-3 mt-3" : ""}`}>
                    <Row className="g-2 align-items-end">
                      <Col md="2">
                        <div className="form-group mb-0">
                          <label className="form-label">Role</label>
                          <select
                            className="form-control"
                            value={row.role}
                            onChange={(e) => patchLine(setFabrics, row.key, "role", e.target.value)}
                          >
                            <option value="MAIN">MAIN</option>
                            <option value="COMBO">COMBO</option>
                          </select>
                        </div>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Jenis tekstil</label>
                          <input
                            className="form-control"
                            value={row.jenisTekstil}
                            onChange={(e) => patchLine(setFabrics, row.key, "jenisTekstil", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Komposisi</label>
                          <input
                            className="form-control"
                            value={row.komposisi}
                            onChange={(e) => patchLine(setFabrics, row.key, "komposisi", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Supplier</label>
                          <input
                            className="form-control"
                            value={row.supplier}
                            onChange={(e) => patchLine(setFabrics, row.key, "supplier", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="1" className="text-end">
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeLine(setFabrics, row.key)}>
                          <Icon name="trash" />
                        </button>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Kode</label>
                          <input
                            className="form-control"
                            value={row.kode}
                            onChange={(e) => patchLine(setFabrics, row.key, "kode", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Lebar</label>
                          <input
                            className="form-control"
                            value={row.lebar}
                            onChange={(e) => patchLine(setFabrics, row.key, "lebar", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Gramasi</label>
                          <input
                            className="form-control"
                            value={row.gramasi}
                            onChange={(e) => patchLine(setFabrics, row.key, "gramasi", e.target.value)}
                          />
                        </div>
                      </Col>
                    </Row>
                  </div>
                ))}
              </LineSection>

              <LineSection title="Ukuran (Measure)" onAdd={() => setMeasures((prev) => [...prev, emptyMeasure()])} emptyText="Belum ada ukuran. Klik Tambah untuk POM / measurement.">
                {measures.map((row, index) => (
                  <div key={row.key} className={`${index > 0 ? "border-top pt-3 mt-3" : ""}`}>
                    <Row className="g-2 align-items-end">
                      <Col md="4">
                        <div className="form-group mb-0">
                          <label className="form-label">Label</label>
                          <input
                            className="form-control"
                            value={row.label}
                            onChange={(e) => patchLine(setMeasures, row.key, "label", e.target.value)}
                            placeholder="Chest / Length / ..."
                          />
                        </div>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Nilai (cm)</label>
                          <input
                            className="form-control"
                            value={row.valueCm}
                            onChange={(e) => patchLine(setMeasures, row.key, "valueCm", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group mb-0">
                          <label className="form-label">Catatan</label>
                          <input
                            className="form-control"
                            value={row.note}
                            onChange={(e) => patchLine(setMeasures, row.key, "note", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="1" className="text-end">
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeLine(setMeasures, row.key)}>
                          <Icon name="trash" />
                        </button>
                      </Col>
                    </Row>
                  </div>
                ))}
              </LineSection>

              <LineSection title="Trim / branding" onAdd={() => setTrims((prev) => [...prev, emptyTrim()])} emptyText="Belum ada trim. Klik Tambah untuk label, hangtag, zipper, dll.">
                {trims.map((row, index) => (
                  <div key={row.key} className={`${index > 0 ? "border-top pt-3 mt-3" : ""}`}>
                    <Row className="g-2 align-items-end">
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Tipe</label>
                          <select
                            className="form-control"
                            value={row.trimType}
                            onChange={(e) => patchLine(setTrims, row.key, "trimType", e.target.value)}
                          >
                            {(trimTypes.length
                              ? trimTypes
                              : [
                                  { value: "main_label", label: "Main label" },
                                  { value: "care", label: "Care label" },
                                  { value: "hangtag", label: "Hangtag" },
                                  { value: "button", label: "Button" },
                                  { value: "embroidery", label: "Embroidery / print" },
                                  { value: "zipper", label: "Zipper" },
                                  { value: "other", label: "Lainnya" },
                                ]
                            ).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="5">
                        <div className="form-group mb-0">
                          <label className="form-label">Deskripsi</label>
                          <input
                            className="form-control"
                            value={row.deskripsi}
                            onChange={(e) => patchLine(setTrims, row.key, "deskripsi", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="3">
                        <div className="form-group mb-0">
                          <label className="form-label">Ukuran</label>
                          <input
                            className="form-control"
                            value={row.ukuran}
                            onChange={(e) => patchLine(setTrims, row.key, "ukuran", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="1" className="text-end">
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeLine(setTrims, row.key)}>
                          <Icon name="trash" />
                        </button>
                      </Col>
                    </Row>
                  </div>
                ))}
              </LineSection>

              <button className="btn btn-primary" type="submit" disabled={saving || createBlocked}>
                {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat Worksheet"}
              </button>
            </form>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmCrvWorksheetFormPage;
