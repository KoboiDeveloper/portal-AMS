import React, { useEffect, useRef, useState } from "react";
import { Col, Row } from "reactstrap";
import Head from "../../../../layout/head/Head";
import Content from "../../../../layout/content/Content";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  Icon,
} from "../../../../components/Component";
import {
  changeScmProfilePassword,
  getScmProfile,
  uploadScmProfilePhoto,
} from "../../../../services/scm/scm.service";
import { storage } from "../../../../lib/storage";
import "../master/scm-master-list.css";

const ScmProfilePage = () => {
  const fileRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const load = () => {
    setLoading(true);
    setError("");
    getScmProfile()
      .then((body) => {
        const data = body?.data || null;
        setProfile(data);
        if (data) {
          const stored = storage.getUser() || {};
          storage.setUser({
            ...stored,
            forceChangePassword: Boolean(data.forceChangePassword || data.mustChangePassword),
            mustChangePassword: Boolean(data.mustChangePassword),
            email: data.email || stored.email,
            employeeName: data.name || stored.employeeName,
            username: data.username || stored.username,
            nik: data.nik || stored.nik,
            fotoUrl: data.fotoUrl || "",
          });
          window.dispatchEvent(new Event("ams-user-updated"));
        }
      })
      .catch((err) => {
        setProfile(null);
        setError(err?.message || "Profil gagal dimuat.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const mustChange = Boolean(profile?.mustChangePassword || profile?.forceChangePassword);

  const onChangePassword = async (e) => {
    e.preventDefault();
    setFlash("");
    setError("");
    setFieldErrors({});
    if (!password || password.length < 8) {
      setFieldErrors({ password: ["Password baru minimal 8 karakter."] });
      return;
    }
    if (password !== password2) {
      setFieldErrors({ password2: ["Konfirmasi password tidak sama."] });
      return;
    }
    if (!mustChange && !currentPassword) {
      setFieldErrors({ currentPassword: ["Password saat ini wajib."] });
      return;
    }
    setPwBusy(true);
    try {
      const body = { password };
      if (!mustChange) body.currentPassword = currentPassword;
      else if (currentPassword) body.currentPassword = currentPassword;
      const res = await changeScmProfilePassword(body);
      setFlash(res?.message || "Password diubah.");
      setCurrentPassword("");
      setPassword("");
      setPassword2("");
      setProfile(res?.data || profile);
      const stored = storage.getUser() || {};
      storage.setUser({
        ...stored,
        forceChangePassword: false,
        mustChangePassword: false,
      });
      window.dispatchEvent(new Event("ams-user-updated"));
    } catch (err) {
      if (err?.errors) setFieldErrors(err.errors);
      else setError(err?.message || "Ganti password gagal.");
    } finally {
      setPwBusy(false);
    }
  };

  const onPickPhoto = () => fileRef.current?.click();

  const onPhotoSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setFlash("");
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadScmProfilePhoto(fd);
      setFlash(res?.message || "Foto diubah.");
      setProfile(res?.data || profile);
      const stored = storage.getUser() || {};
      storage.setUser({ ...stored, fotoUrl: res?.data?.fotoUrl || "" });
      window.dispatchEvent(new Event("ams-user-updated"));
    } catch (err) {
      setError(err?.message || err?.errors?.file?.[0] || "Upload foto gagal.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const initials = String(profile?.name || profile?.username || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <>
      <Head title="Profil SCM" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Profil
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Informasi akun SCM dan login portal.</p>
              </BlockDes>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat profil...</p> : null}
          {error ? <div className="alert alert-danger py-2">{error}</div> : null}
          {flash ? <div className="alert alert-success py-2">{flash}</div> : null}
          {mustChange ? (
            <div className="alert alert-warning py-2">
              <strong>Wajib ganti password.</strong> Akses menu SCM lain dikunci sampai password diganti.
            </div>
          ) : null}

          {!loading && profile ? (
            <Row className="g-3">
              <Col md="5" lg="4">
                <div className="card card-bordered">
                  <div className="card-inner text-center">
                    <div className="mb-3 d-flex justify-content-center">
                      {profile.fotoUrl ? (
                        <img
                          src={profile.fotoUrl}
                          alt=""
                          style={{ width: 120, height: 120, objectFit: "cover", borderRadius: "50%" }}
                        />
                      ) : (
                        <div
                          className="user-avatar bg-primary"
                          style={{ width: 120, height: 120, fontSize: 36, lineHeight: "120px" }}
                        >
                          <span>{initials || "U"}</span>
                        </div>
                      )}
                    </div>
                    <h5 className="mb-1">{profile.name || "—"}</h5>
                    <p className="text-soft mb-3">{profile.email || "—"}</p>
                    <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPhotoSelected} />
                    <Button color="light" outline size="sm" disabled={photoBusy} onClick={onPickPhoto}>
                      <Icon name="camera" />
                      <span>{photoBusy ? "Mengunggah..." : "Ganti Foto"}</span>
                    </Button>
                  </div>
                </div>
              </Col>

              <Col md="7" lg="8">
                <div className="card card-bordered mb-3">
                  <div className="card-inner">
                    <h6 className="title mb-3">Informasi akun</h6>
                    <div className="nk-data data-list">
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Nama</span>
                          <span className="data-value">{profile.name || "—"}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Email</span>
                          <span className="data-value">{profile.email || "—"}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">Username</span>
                          <span className="data-value">{profile.username || "—"}</span>
                        </div>
                      </div>
                      <div className="data-item">
                        <div className="data-col">
                          <span className="data-label">NIK</span>
                          <span className="data-value">{profile.nik || "—"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card card-bordered">
                  <div className="card-inner">
                    <h6 className="title mb-3">Ganti password</h6>
                    <form onSubmit={onChangePassword}>
                      <Row className="g-3">
                        {!mustChange ? (
                          <Col md="12">
                            <div className="form-group">
                              <label className="form-label">Password saat ini *</label>
                              <input
                                type="password"
                                className={`form-control${fieldErrors.currentPassword ? " error" : ""}`}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                autoComplete="current-password"
                              />
                              {fieldErrors.currentPassword ? (
                                <span className="invalid">{fieldErrors.currentPassword[0]}</span>
                              ) : null}
                            </div>
                          </Col>
                        ) : null}
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Password baru *</label>
                            <input
                              type="password"
                              className={`form-control${fieldErrors.password ? " error" : ""}`}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              autoComplete="new-password"
                              required
                            />
                            {fieldErrors.password ? <span className="invalid">{fieldErrors.password[0]}</span> : null}
                          </div>
                        </Col>
                        <Col md="6">
                          <div className="form-group">
                            <label className="form-label">Konfirmasi password *</label>
                            <input
                              type="password"
                              className={`form-control${fieldErrors.password2 ? " error" : ""}`}
                              value={password2}
                              onChange={(e) => setPassword2(e.target.value)}
                              autoComplete="new-password"
                              required
                            />
                            {fieldErrors.password2 ? <span className="invalid">{fieldErrors.password2[0]}</span> : null}
                          </div>
                        </Col>
                      </Row>
                      <div className="mt-3">
                        <Button color="primary" type="submit" disabled={pwBusy}>
                          {pwBusy ? "Menyimpan..." : "Simpan Password"}
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              </Col>
            </Row>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmProfilePage;
