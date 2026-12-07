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
  getMaster,
  getMasterFieldOptions,
  getMasterFile,
  getMasterMeta,
  saveMaster,
} from "../../../../../services/scm/scm.service";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const blankValue = (field, isEdit) => {
  if (field.type === "bit") return !isEdit;
  return "";
};

const normalizeHexInput = (value) => {
  const raw = String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-F#]/g, "");
  if (!raw) return "";
  const digits = raw.replace(/#/g, "").slice(0, 6);
  return digits ? `#${digits}` : "";
};

const pickerValue = (value) => (/^#[0-9A-F]{6}$/i.test(value || "") ? value : "#6576FF");

const fieldDisabled = (field, isEdit, updateOnly, usageLocked) => {
  if (usageLocked) return true;
  if (field.readonly || field.generated) return true;
  if (isEdit && field.lockedOnEdit) return true;
  if (isEdit && Array.isArray(updateOnly) && updateOnly.length > 0 && !updateOnly.includes(field.key)) return true;
  return false;
};

const visibleOnForm = (field, isEdit) => {
  if (!isEdit && field.create === false) return false;
  return true;
};

const ScmMasterFormPage = () => {
  const { slug, id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState({});
  const [fieldOptions, setFieldOptions] = useState({});
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [hasFile, setHasFile] = useState(false);
  const [audit, setAudit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let objectUrl = "";
    let active = true;
    setLoading(true);
    setError(null);
    setFile(null);
    setPreview("");
    setFieldOptions({});
    getMasterMeta(slug)
      .then(async (body) => {
        const nextMeta = body?.data;
        if (!active || !nextMeta) return;
        setMeta(nextMeta);
        const initial = {};
        const optionsMap = {};
        (nextMeta.fields || []).forEach((field) => {
          if (field.type !== "file") initial[field.key] = blankValue(field, isEdit);
          if (field.type === "lookup") optionsMap[field.key] = field.options || [];
        });
        if (!isEdit) {
          setForm(initial);
          setFieldOptions(optionsMap);
          setAudit(null);
          setHasFile(false);
          return;
        }
        const record = await getMaster(slug, id);
        const row = record?.data || {};
        if (!active) return;
        (nextMeta.fields || []).forEach((field) => {
          if (field.type === "file") return;
          if (field.type === "bit") initial[field.key] = !!row[field.key];
          else initial[field.key] = row[field.key] ?? "";
          if (field.type === "lookup" && row[field.key]) {
            const current = String(row[field.key]);
            const label = row[`${field.key}Label`] || current;
            const list = optionsMap[field.key] || [];
            if (!list.some((option) => String(option.value) === current)) {
              optionsMap[field.key] = [...list, { value: current, label }];
            }
          }
        });
        setForm(initial);
        setFieldOptions(optionsMap);
        setAudit(row);
        setHasFile(!!row.hasFile);
        if (row.fileUrl) {
          setPreview(row.fileUrl);
        } else if (row.hasFile) {
          const blob = await getMasterFile(slug, id);
          if (!active || !(blob instanceof Blob) || blob.size === 0) return;
          objectUrl = URL.createObjectURL(blob);
          setPreview(objectUrl);
        }
      })
      .catch((err) => {
        if (active) setError(err || { message: "Data gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [slug, id, isEdit]);

  const loadDependentOptions = async (field, parentValue) => {
    if (!field?.dependsOn) return;
    if (!parentValue) {
      setFieldOptions((current) => ({ ...current, [field.key]: [] }));
      setForm((current) => ({ ...current, [field.key]: "" }));
      return;
    }
    try {
      const body = await getMasterFieldOptions(slug, field.key, { parent: parentValue });
      const options = Array.isArray(body?.data) ? body.data : [];
      setFieldOptions((current) => ({ ...current, [field.key]: options }));
      setForm((current) => {
        const stillValid = options.some((option) => String(option.value) === String(current[field.key]));
        return stillValid ? current : { ...current, [field.key]: "" };
      });
    } catch (err) {
      setFieldOptions((current) => ({ ...current, [field.key]: [] }));
      setError(err || { message: "Opsi gagal dimuat." });
    }
  };

  const onFieldChange = (field, value) => {
    setForm((current) => ({ ...current, [field.key]: value }));
    (meta?.fields || [])
      .filter((item) => item.dependsOn === field.key)
      .forEach((dependent) => {
        loadDependentOptions(dependent, value);
      });
  };

  const onFile = (event) => {
    const next = event.target.files?.[0] || null;
    setFile(next);
    if (!next) return;
    const reader = new FileReader();
    reader.onload = () => setPreview(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(next);
  };

  const usageLock = audit?.usageLock || null;
  const usageLocked = Boolean(isEdit && usageLock?.locked);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (usageLocked) {
      setError({ message: usageLock?.message || "Data master terkunci." });
      return;
    }
    setSaving(true);
    setError(null);
    const body = new FormData();
    const updateOnly = Array.isArray(meta?.updateOnly) ? meta.updateOnly : null;
    (meta?.fields || []).forEach((field) => {
      if (!visibleOnForm(field, isEdit)) return;
      if (isEdit && updateOnly && !updateOnly.includes(field.key)) return;
      if (field.type === "file") {
        if (file) body.append(field.key, file);
        return;
      }
      if (field.generated && !isEdit) return;
      if (field.type === "bit") {
        body.append(field.key, form[field.key] ? "1" : "0");
        return;
      }
      body.append(field.key, form[field.key] ?? "");
    });
    try {
      await saveMaster(slug, isEdit ? id : null, body);
      navigate(appPath(`/admin/scm/master/${slug}`));
    } catch (err) {
      setError(err || { message: "Data gagal disimpan." });
      setSaving(false);
    }
  };

  const title = `${isEdit ? "Ubah" : "Tambah"} ${meta?.title || "Master"}`;
  const fields = (meta?.fields || []).filter((field) => visibleOnForm(field, isEdit));

  return (
    <>
      <Head title={title} />
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page>{title}</BlockTitle>
              <BlockDes className="text-soft">
                <p>
                  {slug === "plubahans"
                    ? isEdit
                      ? usageLocked
                        ? "Master terkunci karena sudah dipakai transaksi."
                        : "PLU, dept, class, supplier, dan kode supplier terkunci. Warna/satuan/qty/harga/aktif bisa diubah."
                      : "PLU digenerate dari class (tanpa warna/satuan). Deskripsi otomatis setelah simpan."
                    : "Field mengikuti kolom master di database kantor."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={appPath(`/admin/scm/master/${slug}`)}>
                <Icon name="arrow-left" />
                <span>Daftar</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>
        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading && error?.message && !meta ? <div className="alert alert-danger">{error.message}</div> : null}
          {!loading && meta ? (
            <Row className="g-gs">
              <Col lg="8">
                <div className="card card-bordered">
                  <div className="card-inner">
                    <form onSubmit={onSubmit}>
                      {error?.message && !error?.errors ? <div className="alert alert-danger">{error.message}</div> : null}
                      {usageLocked ? (
                        <div className={`alert ${usageLock?.reason === "open_po" ? "alert-warning" : "alert-danger"}`}>
                          <div>{usageLock?.message || "Data master terkunci."}</div>
                          {usageLock?.reason === "open_po" && Array.isArray(usageLock?.openPurchaseOrders) && usageLock.openPurchaseOrders.length > 0 ? (
                            <div className="mt-1 small">
                              PO terkait: {usageLock.openPurchaseOrders.join(", ")}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                      <Row className="g-4">
                        {fields.map((field) => {
                          const disabled = fieldDisabled(field, isEdit, meta.updateOnly, usageLocked);
                          const options = fieldOptions[field.key] || field.options || [];
                          return (
                            <Col key={field.key} md={field.type === "textarea" ? "12" : "6"}>
                              <div className="form-group">
                                {field.type === "bit" ? (
                                  <div className="custom-control custom-switch">
                                    <input
                                      id={field.key}
                                      className="custom-control-input"
                                      type="checkbox"
                                      checked={!!form[field.key]}
                                      disabled={disabled}
                                      onChange={(event) => onFieldChange(field, event.target.checked)}
                                    />
                                    <label className="custom-control-label" htmlFor={field.key}>
                                      {field.label}
                                    </label>
                                  </div>
                                ) : (
                                  <>
                                    <label className="form-label" htmlFor={field.key}>
                                      {field.label} {field.required && !disabled ? <span className="text-danger">*</span> : null}
                                    </label>
                                    <div className="form-control-wrap">
                                      {field.type === "textarea" ? (
                                        <textarea
                                          id={field.key}
                                          className="form-control"
                                          rows={3}
                                          maxLength={field.max || undefined}
                                          value={form[field.key] ?? ""}
                                          onChange={(event) => onFieldChange(field, event.target.value)}
                                          required={field.required && !disabled}
                                          disabled={disabled}
                                          readOnly={disabled}
                                          placeholder={field.generated && !isEdit ? "Otomatis setelah simpan" : undefined}
                                        />
                                      ) : null}
                                      {field.type === "lookup" ? (
                                        <select
                                          id={field.key}
                                          className="form-control"
                                          value={form[field.key] ?? ""}
                                          onChange={(event) => onFieldChange(field, event.target.value)}
                                          required={field.required && !disabled}
                                          disabled={disabled || (field.dependsOn && !form[field.dependsOn] && !isEdit)}
                                        >
                                          <option value="">
                                            {field.dependsOn && !form[field.dependsOn] && !isEdit
                                              ? `Pilih ${meta.fields.find((item) => item.key === field.dependsOn)?.label || "induk"} dulu`
                                              : "Pilih"}
                                          </option>
                                          {options.map((option) => (
                                            <option key={option.value} value={option.value}>
                                              {option.label}
                                            </option>
                                          ))}
                                        </select>
                                      ) : null}
                                      {field.type === "number" ? (
                                        <input
                                          id={field.key}
                                          className="form-control"
                                          type="number"
                                          step="any"
                                          value={form[field.key] ?? ""}
                                          onChange={(event) => onFieldChange(field, event.target.value)}
                                          required={field.required && !disabled}
                                          disabled={disabled}
                                          readOnly={disabled}
                                        />
                                      ) : null}
                                      {field.type === "text" ? (
                                        <input
                                          id={field.key}
                                          className="form-control"
                                          maxLength={field.max || undefined}
                                          value={form[field.key] ?? ""}
                                          onChange={(event) => {
                                            const next =
                                              field.max && field.max <= 3 ? event.target.value.toUpperCase() : event.target.value;
                                            onFieldChange(field, next);
                                          }}
                                          required={field.required && !disabled}
                                          disabled={disabled}
                                          readOnly={disabled}
                                          placeholder={field.generated && !isEdit ? "Otomatis setelah simpan" : undefined}
                                        />
                                      ) : null}
                                      {field.type === "hex" ? (
                                        <div className="d-flex align-items-center" style={{ gap: 12 }}>
                                          <input
                                            type="color"
                                            className="form-control"
                                            value={pickerValue(form[field.key])}
                                            onChange={(event) => onFieldChange(field, event.target.value.toUpperCase())}
                                            title="Pilih dari palette"
                                            disabled={disabled}
                                            style={{ width: 56, height: 38, padding: 4, cursor: disabled ? "not-allowed" : "pointer" }}
                                          />
                                          <input
                                            id={field.key}
                                            className="form-control"
                                            maxLength={7}
                                            placeholder="#FFAA00"
                                            value={form[field.key] ?? ""}
                                            onChange={(event) => onFieldChange(field, normalizeHexInput(event.target.value))}
                                            required={field.required && !disabled}
                                            disabled={disabled}
                                            readOnly={disabled}
                                          />
                                          <span
                                            aria-hidden="true"
                                            style={{
                                              width: 38,
                                              height: 38,
                                              borderRadius: 8,
                                              background: pickerValue(form[field.key]),
                                              border: "1px solid #e5e9f2",
                                              flexShrink: 0,
                                            }}
                                          />
                                        </div>
                                      ) : null}
                                      {field.type === "file" ? (
                                        <input
                                          id={field.key}
                                          className="form-control"
                                          type="file"
                                          accept="image/jpeg,image/png,image/bmp"
                                          onChange={onFile}
                                          disabled={disabled}
                                        />
                                      ) : null}
                                    </div>
                                    {field.generated && !isEdit ? (
                                      <div className="form-note">Digenerate otomatis oleh sistem.</div>
                                    ) : null}
                                    {field.type === "hex" ? (
                                      <div className="form-note">Ketik #RRGGBB atau pilih dari colour palette di kiri.</div>
                                    ) : null}
                                    {field.type === "file" ? (
                                      <div className="form-note">
                                        {hasFile ? "Kosongkan jika berkas tidak diganti. " : ""}
                                        JPEG, PNG, atau BMP, maksimal 2 MB.
                                      </div>
                                    ) : null}
                                    {field.type === "file" ? (
                                      <div className="user-card mt-2">
                                        <div className="user-avatar lg sq bg-lighter" style={{ width: 80, height: 80 }}>
                                          {preview ? (
                                            <img src={preview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                          ) : (
                                            <span
                                              className="d-flex flex-column align-items-center justify-content-center text-soft"
                                              style={{ fontSize: 11, gap: 4 }}
                                            >
                                              <Icon name="img" />
                                              No picture
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    ) : null}
                                    {fieldMessage(error, field.key) ? <span className="invalid">{fieldMessage(error, field.key)}</span> : null}
                                  </>
                                )}
                              </div>
                            </Col>
                          );
                        })}
                      </Row>
                      <div className="form-group mt-2">
                        <Button color="primary" type="submit" disabled={saving || usageLocked}>
                          {saving ? "Menyimpan..." : usageLocked ? "Terkunci" : "Simpan"}
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              </Col>
              {isEdit ? (
                <Col lg="4">
                  <div className="card card-bordered">
                    <div className="card-inner">
                      <h6 className="title mb-3">Informasi</h6>
                      <div className="nk-data data-list">
                        {[
                          ["Created At", audit?.createdAt],
                          ["Created By", audit?.createdBy],
                          ["Updated At", audit?.updatedAt],
                          ["Updated By", audit?.updatedBy],
                        ].map(([label, value]) => (
                          <div className="data-item" key={label}>
                            <div className="data-col">
                              <span className="data-label">{label}</span>
                              <span className="data-value">{value || "—"}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Col>
              ) : null}
            </Row>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmMasterFormPage;
