import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Col, Modal, ModalBody, ModalFooter, ModalHeader, Row } from "reactstrap";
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
  createScmUser,
  getScmUser,
  getScmUserMeta,
  setScmUserMustChangePassword,
  syncScmUserRbac,
  updateScmUser,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const ScmUserFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleIds, setRoleIds] = useState([]);
  const [kodeGroup, setKodeGroup] = useState("");
  const [kodeJabatan, setKodeJabatan] = useState("");
  const [brands, setBrands] = useState([]);
  const [mustChangePassword, setMustChangePassword] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [portalUsername, setPortalUsername] = useState("");
  const [portalNik, setPortalNik] = useState("");
  const [portalEmail, setPortalEmail] = useState("");
  const [portalPassword, setPortalPassword] = useState("");
  const [syncFormError, setSyncFormError] = useState(null);
  const [portal, setPortal] = useState({ synced: false });
  const [error, setError] = useState(null);
  const [flash, setFlash] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getScmUserMeta(), isEdit ? getScmUser(id) : Promise.resolve(null)])
      .then(([metaBody, userBody]) => {
        if (!active) return;
        setMeta(metaBody?.data || null);
        if (isEdit) {
          const row = userBody?.data;
          if (!row) {
            setError({ message: "User tidak ditemukan." });
            return;
          }
          setName(row.name || "");
          setEmail(row.email || "");
          setRoleIds(Array.isArray(row.roleIds) ? row.roleIds.map(Number) : []);
          setKodeGroup(row.kodeGroup || "");
          setKodeJabatan(row.kodeJabatan || "");
          setBrands(Array.isArray(row.brands) ? row.brands.map((b) => String(b).toUpperCase()) : []);
          setMustChangePassword(Boolean(row.mustChangePassword));
          setPortal(row.portal || { synced: false });
        }
      })
      .catch((err) => {
        if (active) setError(err || { message: "User gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const roles = meta?.roles || [];
  const groups = meta?.groups || [];
  const brandOptions = meta?.brands || [];

  const selectedGroup = useMemo(
    () => groups.find((g) => String(g.value).toUpperCase() === String(kodeGroup).toUpperCase()) || null,
    [groups, kodeGroup]
  );
  const brandsRequired = Boolean(selectedGroup?.brandsRequired);
  const jabatanAll = meta?.jabatans || [];
  const jabatanByGroup = meta?.jabatanByGroup || {};
  const jabatanAllowed = jabatanByGroup[String(kodeGroup).toUpperCase()] || null;
  const jabatanOptions = jabatanAllowed
    ? jabatanAll.filter((item) => jabatanAllowed.includes(String(item.value).toUpperCase()))
    : jabatanAll;

  const toggleRole = (roleId) => {
    setRoleIds((prev) => (prev.includes(roleId) ? prev.filter((x) => x !== roleId) : [...prev, roleId]));
  };

  const toggleBrand = (code) => {
    const value = String(code).toUpperCase();
    setBrands((prev) => (prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!isEdit && (!name.trim() || !email.trim() || !password)) {
      setError({
        errors: {
          ...(!name.trim() ? { name: ["Username (name) wajib."] } : {}),
          ...(!email.trim() ? { email: ["Email wajib."] } : {}),
          ...(!password ? { password: ["Password wajib."] } : {}),
        },
      });
      return;
    }
    if (roleIds.length === 0) {
      setError({ errors: { roleIds: ["Pilih minimal 1 role."] } });
      return;
    }
    if (!kodeGroup) {
      setError({ errors: { kodeGroup: ["Group wajib dipilih."] } });
      return;
    }
    if (jabatanAllowed && !kodeJabatan) {
      setError({ errors: { kodeJabatan: ["Jabatan wajib dipilih untuk group ini."] } });
      return;
    }
    if (brandsRequired && brands.length === 0) {
      setError({ errors: { brands: [`Group ${kodeGroup} wajib punya minimal 1 brand.`] } });
      return;
    }

    setSaving(true);
    setError(null);
    setFlash("");
    try {
      if (isEdit) {
        const body = {
          roleIds,
          kodeGroup,
          kodeJabatan: kodeJabatan || null,
          brands: brandsRequired ? brands : [],
        };
        if (password) {
          body.password = password;
          body.mustChangePassword = mustChangePassword;
        }
        await updateScmUser(id, body);
        navigate(appPath(`/admin/scm/user-management/users/${id}`), { replace: true });
      } else {
        const res = await createScmUser({
          name: name.trim(),
          email: email.trim(),
          password,
          roleIds,
          kodeGroup,
          kodeJabatan: kodeJabatan || null,
          brands: brandsRequired ? brands : [],
          mustChangePassword,
        });
        navigate(appPath(`/admin/scm/user-management/users/${res?.data?.id || ""}`), { replace: true });
      }
    } catch (err) {
      setError(err || { message: "User gagal disimpan." });
    } finally {
      setSaving(false);
    }
  };

  const onResetMustChange = async () => {
    if (!isEdit) return;
    if (!window.confirm("Reset password & set wajib ganti password?")) return;
    setResetBusy(true);
    setError(null);
    setFlash("");
    try {
      const res = await setScmUserMustChangePassword(id, { mustChange: true });
      setMustChangePassword(Boolean(res?.data?.mustChangePassword));
      setPortal(res?.data?.portal || portal);
      setFlash(res?.message || "Password di-reset.");
    } catch (err) {
      setError(err || { message: "Reset password gagal." });
    } finally {
      setResetBusy(false);
    }
  };

  const openSyncModal = () => {
    if (!isEdit) return;
    setSyncFormError(null);
    setPortalUsername(portal?.synced && portal?.username ? portal.username : name || "");
    setPortalNik(portal?.synced && portal?.nik ? portal.nik : "");
    setPortalEmail(portal?.synced && portal?.email ? portal.email : email || "");
    setPortalPassword(password || "");
    setSyncFormError(null);
    setSyncModalOpen(true);
  };

  const closeSyncModal = () => {
    if (syncBusy) return;
    setSyncModalOpen(false);
    setSyncFormError(null);
  };

  const onConfirmSyncPortal = async (event) => {
    event.preventDefault();
    if (!isEdit) return;
    const u = portalUsername.trim();
    const n = portalNik.trim();
    const e = portalEmail.trim();
    if (!u || !n || !e) {
      setSyncFormError({
        errors: {
          ...(!u ? { username: ["Username wajib."] } : {}),
          ...(!n ? { nik: ["NIK wajib."] } : {}),
          ...(!e ? { email: ["Email wajib."] } : {}),
        },
      });
      return;
    }
    setSyncBusy(true);
    setSyncFormError(null);
    setError(null);
    setFlash("");
    try {
      const body = {
        username: u,
        nik: n,
        email: e,
      };
      const pw = (portalPassword || password || "").trim();
      if (pw) {
        body.password = pw;
        body.mustChangePassword = mustChangePassword;
      } else if (!portal?.synced) {
        // akun baru: biarkan API pakai default + force change
        body.mustChangePassword = true;
      } else if (portal?.synced && !pw) {
        setSyncFormError({ errors: { password: ["Isi password portal untuk update."] } });
        setSyncBusy(false);
        return;
      }
      const res = await syncScmUserRbac(id, body);
      const nextPortal = res?.data?.portal || { synced: true, username: u, nik: n, email: e };
      setPortal(nextPortal);
      if (res?.data?.email) setEmail(res.data.email);
      else setEmail(e);
      setFlash(res?.message || "Sync portal berhasil.");
      if (pw) {
        setPassword("");
        setPortalPassword("");
      }
      setSyncModalOpen(false);
    } catch (err) {
      setSyncFormError(err || { message: "Sync portal gagal." });
    } finally {
      setSyncBusy(false);
    }
  };

  const pageTitle = isEdit ? "Ubah User" : "Tambah User";
  const listPath = appPath("/admin/scm/user-management/users");

  return (
    <>
      <Head title={pageTitle} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {pageTitle}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">
                  {isEdit
                    ? "Name/email tidak bisa diubah. Sync Portal membuat/menghubungkan akun login RBAC untuk user ini saja."
                    : "Buat user SCM beserta role, group, dan brand scope."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={listPath}>
                <Icon name="arrow-left" />
                <span>Daftar</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading ? (
            <div className="card card-bordered">
              <div className="card-inner">
                {flash ? <div className="alert alert-success py-2">{flash}</div> : null}
                {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                <form onSubmit={onSubmit}>
                  <Row className="g-3">
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Name *</label>
                        <input
                          className={`form-control${fieldMessage(error, "name") ? " error" : ""}`}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          readOnly={isEdit}
                          disabled={isEdit}
                          required={!isEdit}
                        />
                        {fieldMessage(error, "name") ? <span className="invalid">{fieldMessage(error, "name")}</span> : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Email *</label>
                        <input
                          type="email"
                          className={`form-control${fieldMessage(error, "email") ? " error" : ""}`}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          readOnly={isEdit}
                          disabled={isEdit}
                          required={!isEdit}
                        />
                        {fieldMessage(error, "email") ? <span className="invalid">{fieldMessage(error, "email")}</span> : null}
                      </div>
                    </Col>
                    {isEdit && portal?.synced ? (
                      <>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Portal Username</label>
                            <input className="form-control" value={portal.username || "—"} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Portal NIK</label>
                            <input className="form-control" value={portal.nik || "—"} readOnly disabled />
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Portal Email</label>
                            <input className="form-control" value={portal.email || email || "—"} readOnly disabled />
                          </div>
                        </Col>
                      </>
                    ) : null}
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Password{isEdit ? "" : " *"}</label>
                        <input
                          type="password"
                          className={`form-control${fieldMessage(error, "password") ? " error" : ""}`}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required={!isEdit}
                          autoComplete="new-password"
                          placeholder={isEdit ? "Kosongkan jika tidak diganti" : ""}
                        />
                        {fieldMessage(error, "password") ? (
                          <span className="invalid">{fieldMessage(error, "password")}</span>
                        ) : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Group *</label>
                        <select
                          className={`form-control${fieldMessage(error, "kodeGroup") ? " error" : ""}`}
                          value={kodeGroup}
                          onChange={(e) => {
                            setKodeGroup(e.target.value);
                            setKodeJabatan("");
                            setBrands([]);
                          }}
                          required
                        >
                          <option value="">Pilih group</option>
                          {groups.map((group) => (
                            <option key={group.value} value={group.value}>
                              {group.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(error, "kodeGroup") ? (
                          <span className="invalid">{fieldMessage(error, "kodeGroup")}</span>
                        ) : null}
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Jabatan{jabatanAllowed ? " *" : ""}</label>
                        <select
                          className={`form-control${fieldMessage(error, "kodeJabatan") ? " error" : ""}`}
                          value={kodeJabatan}
                          onChange={(e) => setKodeJabatan(e.target.value)}
                          required={Boolean(jabatanAllowed)}
                        >
                          <option value="">Pilih jabatan</option>
                          {jabatanOptions.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(error, "kodeJabatan") ? (
                          <span className="invalid">{fieldMessage(error, "kodeJabatan")}</span>
                        ) : null}
                      </div>
                    </Col>

                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Roles *</label>
                        {fieldMessage(error, "roleIds") ? (
                          <span className="invalid d-block mb-2">{fieldMessage(error, "roleIds")}</span>
                        ) : null}
                        <div className="border rounded p-3">
                          <Row className="g-2">
                            {roles.map((role) => (
                              <Col md="6" lg="4" key={role.id}>
                                <div className="custom-control custom-checkbox">
                                  <input
                                    type="checkbox"
                                    className="custom-control-input"
                                    id={`role-${role.id}`}
                                    checked={roleIds.includes(Number(role.id))}
                                    onChange={() => toggleRole(Number(role.id))}
                                  />
                                  <label className="custom-control-label" htmlFor={`role-${role.id}`}>
                                    {role.title}
                                  </label>
                                </div>
                              </Col>
                            ))}
                          </Row>
                        </div>
                      </div>
                    </Col>

                    {brandsRequired ? (
                      <Col md="12">
                        <div className="form-group">
                          <label className="form-label">Brands *</label>
                          {fieldMessage(error, "brands") ? (
                            <span className="invalid d-block mb-2">{fieldMessage(error, "brands")}</span>
                          ) : null}
                          <div className="border rounded p-3" style={{ maxHeight: 240, overflowY: "auto" }}>
                            <Row className="g-2">
                              {brandOptions.map((brand) => (
                                <Col md="6" lg="4" key={brand.value}>
                                  <div className="custom-control custom-checkbox">
                                    <input
                                      type="checkbox"
                                      className="custom-control-input"
                                      id={`brand-${brand.value}`}
                                      checked={brands.includes(String(brand.value).toUpperCase())}
                                      onChange={() => toggleBrand(brand.value)}
                                    />
                                    <label className="custom-control-label" htmlFor={`brand-${brand.value}`}>
                                      {brand.label}
                                    </label>
                                  </div>
                                </Col>
                              ))}
                            </Row>
                          </div>
                        </div>
                      </Col>
                    ) : null}

                    {!isEdit || password ? (
                      <Col md="12">
                        <div className="custom-control custom-checkbox">
                          <input
                            type="checkbox"
                            className="custom-control-input"
                            id="must-change-password"
                            checked={mustChangePassword}
                            onChange={(e) => setMustChangePassword(e.target.checked)}
                          />
                          <label className="custom-control-label" htmlFor="must-change-password">
                            Wajib ganti password saat login
                          </label>
                        </div>
                      </Col>
                    ) : null}
                  </Row>

                  {isEdit ? (
                    <div className="mt-3 p-3 border rounded bg-lighter">
                      <div className="d-flex flex-wrap align-items-center justify-content-between" style={{ gap: 8 }}>
                        <div>
                          <div className="fw-bold">Login Portal (RBAC)</div>
                          <div className="text-soft small">
                            {portal?.synced
                              ? `Tersambung — username ${portal.username || "—"} / NIK ${portal.nik || "—"}`
                              : "Belum tersambung. Tekan Sync Portal, isi NIK, lalu submit."}
                          </div>
                        </div>
                        <Button color="light" outline type="button" disabled={syncBusy} onClick={openSyncModal}>
                          <Icon name="reload" />
                          <span>{portal?.synced ? "Update Sync Portal" : "Sync Portal"}</span>
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-3 d-flex flex-wrap" style={{ gap: 8 }}>
                    <Button color="primary" type="submit" disabled={saving}>
                      {saving ? "Menyimpan..." : "Simpan"}
                    </Button>
                    {isEdit ? (
                      <Button color="warning" outline type="button" disabled={resetBusy} onClick={onResetMustChange}>
                        {resetBusy ? "Memproses..." : "Reset & Wajib Ganti Password"}
                      </Button>
                    ) : null}
                  </div>
                </form>
              </div>
            </div>
          ) : null}
        </Block>

        <Modal isOpen={syncModalOpen} toggle={closeSyncModal} backdrop="static">
          <form onSubmit={onConfirmSyncPortal}>
            <ModalHeader toggle={closeSyncModal}>Sync Portal Login</ModalHeader>
            <ModalBody>
              {syncFormError?.message && !syncFormError?.errors ? (
                <div className="alert alert-danger py-2">{syncFormError.message}</div>
              ) : null}
              <p className="text-soft small mb-3">
                Username dari name SCM; NIK wajib; email boleh diganti ke email kantor. Password portal diisi di bawah.
              </p>
              <div className="form-group">
                <label className="form-label">Username *</label>
                <input
                  className={`form-control${fieldMessage(syncFormError, "username") ? " error" : ""}`}
                  value={portalUsername}
                  onChange={(e) => setPortalUsername(e.target.value)}
                  disabled={Boolean(portal?.synced)}
                  required
                />
                {fieldMessage(syncFormError, "username") ? (
                  <span className="invalid">{fieldMessage(syncFormError, "username")}</span>
                ) : null}
              </div>
              <div className="form-group">
                <label className="form-label">NIK *</label>
                <input
                  className={`form-control${fieldMessage(syncFormError, "nik") ? " error" : ""}`}
                  value={portalNik}
                  onChange={(e) => setPortalNik(e.target.value)}
                  disabled={Boolean(portal?.synced)}
                  placeholder="Wajib isi NIK"
                  required
                />
                {fieldMessage(syncFormError, "nik") ? (
                  <span className="invalid">{fieldMessage(syncFormError, "nik")}</span>
                ) : null}
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className={`form-control${fieldMessage(syncFormError, "email") ? " error" : ""}`}
                  value={portalEmail}
                  onChange={(e) => setPortalEmail(e.target.value)}
                  placeholder="Boleh diganti ke email kantor"
                  required
                />
                {fieldMessage(syncFormError, "email") ? (
                  <span className="invalid">{fieldMessage(syncFormError, "email")}</span>
                ) : null}
              </div>
              <div className="form-group mb-0">
                <label className="form-label">
                  Password portal{portal?.synced ? " *" : ""}
                </label>
                <input
                  type="password"
                  className={`form-control${fieldMessage(syncFormError, "password") ? " error" : ""}`}
                  value={portalPassword}
                  onChange={(e) => setPortalPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder={
                    portal?.synced
                      ? "Password baru untuk login portal"
                      : "Kosongkan = password default + wajib ganti"
                  }
                  required={Boolean(portal?.synced)}
                />
                {fieldMessage(syncFormError, "password") ? (
                  <span className="invalid">{fieldMessage(syncFormError, "password")}</span>
                ) : null}
              </div>
            </ModalBody>
            <ModalFooter>
              <Button color="light" outline type="button" disabled={syncBusy} onClick={closeSyncModal}>
                Batal
              </Button>
              <Button color="primary" type="submit" disabled={syncBusy}>
                {syncBusy ? "Sync..." : "Submit Sync"}
              </Button>
            </ModalFooter>
          </form>
        </Modal>
      </Content>
    </>
  );
};

export default ScmUserFormPage;
