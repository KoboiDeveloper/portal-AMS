import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../../context/AuthContext";
import { appPath } from "../../../../lib/paths";
import { isScmAppPath } from "./scmMenu";
import { getScmProfile } from "../../../../services/scm/scm.service";
import { storage } from "../../../../lib/storage";

const isProfilePath = (pathname = "") => {
  const raw = String(pathname || "").split("?")[0].toLowerCase();
  return /\/admin\/scm\/profile\/?$/.test(raw) || raw.endsWith("/scm/profile");
};

/** Kunci navigasi SCM selain /admin/scm/profile jika wajib ganti password. */
const ScmMustChangeGuard = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const onScm = isScmAppPath(location.pathname);
  const [checking, setChecking] = useState(onScm);
  const [mustChange, setMustChange] = useState(
    Boolean(user?.mustChangePassword || user?.forceChangePassword)
  );

  useEffect(() => {
    if (!onScm) {
      setChecking(false);
      return undefined;
    }
    let alive = true;
    setChecking(true);
    getScmProfile()
      .then((body) => {
        if (!alive) return;
        const flag = Boolean(body?.data?.mustChangePassword || body?.data?.forceChangePassword);
        setMustChange(flag);
        const stored = storage.getUser() || {};
        storage.setUser({
          ...stored,
          mustChangePassword: flag,
          forceChangePassword: flag,
        });
      })
      .catch(() => {
        if (!alive) return;
        setMustChange(Boolean(user?.mustChangePassword || user?.forceChangePassword));
      })
      .finally(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, [onScm, location.pathname, user?.nik, user?.mustChangePassword, user?.forceChangePassword]);

  if (!onScm) return children;
  if (checking) return <p className="p-4 text-soft">Memeriksa sesi...</p>;
  if (mustChange && !isProfilePath(location.pathname)) {
    return <Navigate to={appPath("/admin/scm/profile")} replace state={{ from: location.pathname }} />;
  }
  return children;
};

export default ScmMustChangeGuard;
