import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { appPath } from "../../../../lib/paths";
import { isSuperAdmin } from "../../../../lib/auth";
import {
  collectNavModuleCodes,
  DGS_NAV_SECTIONS,
  findNavSectionIdForPath,
} from "../sc/dgsModuleMap";
import { DGS_NAV_ICONS, IconQuick } from "./DgsNavIcons";
import useDgsNavAccess from "./useDgsNavAccess";
import TikTokAuthNavPanel from "../tiktok/TikTokAuthNavPanel";

const pathOf = (route) => appPath(route);

const groupIsActive = (group, pathname) => {
  if (group.route) return pathname === pathOf(group.route) || pathname.startsWith(`${pathOf(group.route)}/`);
  return (group.items || []).some((it) => pathname === pathOf(it.route) || pathname.startsWith(`${pathOf(it.route)}/`));
};

const canView = (allowed, moduleCodes, placeholder) => {
  if (placeholder) return true;
  if (isSuperAdmin()) return true;
  if (!moduleCodes?.length) return false;
  return moduleCodes.some((c) => allowed.has(String(c).toUpperCase()));
};

const filterGroups = (groups, allowed) => {
  const mapped = (groups || [])
    .map((g) => {
      if (g.route && !(g.items || []).length) {
        return canView(allowed, g.moduleCodes, g.placeholder) ? g : null;
      }
      const items = (g.items || []).filter((it) => canView(allowed, it.moduleCodes, it.placeholder));
      if (!items.length) return null;
      return { ...g, items };
    })
    .filter(Boolean);
  const hasMainHome = mapped.some((g) => g.id === "home");
  return mapped.filter((g) => !(g.id === "home-retur" && hasMainHome));
};

const renderGroupBlock = (g, pathname, onNavigate) => {
  const Icon = DGS_NAV_ICONS[g.icon];
  const open = groupIsActive(g, pathname);
  const items = g.items || [];

  if (g.route && !items.length) {
    return (
      <NavLink
        key={g.id}
        to={pathOf(g.route)}
        className={({ isActive }) => `dgs-subnav__item${isActive ? " is-active" : ""}`}
        onClick={onNavigate}
      >
        {Icon ? <Icon /> : null}
        <span className="dgs-subnav__text">{g.label}</span>
      </NavLink>
    );
  }

  return (
    <div key={g.id} className={`dgs-subnav__block${open ? " is-open" : ""}`}>
      <div
        className={`dgs-subnav__item dgs-subnav__item--parent${open ? " is-open" : ""}`}
        aria-current={open ? "true" : undefined}
      >
        {Icon ? <Icon /> : null}
        <span className="dgs-subnav__text">{g.label}</span>
      </div>
      <div className="dgs-subnav__children">
        {items.map((it) => (
          <NavLink
            key={it.route}
            to={pathOf(it.route)}
            className={({ isActive }) => `dgs-subnav__child${isActive ? " is-active" : ""}`}
            onClick={onNavigate}
            title={it.label}
          >
            {it.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
};

/**
 * Nav DigitalSales: master kiri (DGS / Shopee / TikTok) → list menu kanan.
 */
const DgsSubNav = ({ onQuickAccess, onNavigate }) => {
  const { pathname } = useLocation();
  const allCodes = useMemo(() => collectNavModuleCodes(DGS_NAV_SECTIONS), []);
  const { loading, allowed } = useDgsNavAccess(allCodes);

  const sections = useMemo(
    () =>
      DGS_NAV_SECTIONS.map((section) => ({
        ...section,
        groups: filterGroups(section.groups, allowed),
      })).filter((section) => section.groups.length > 0 || section.showQuickAccess),
    [allowed]
  );

  const pathSectionId = useMemo(() => {
    const id = findNavSectionIdForPath(pathname, pathOf, DGS_NAV_SECTIONS);
    const sec = DGS_NAV_SECTIONS.find((s) => s.id === id);
    if (sec?.disabled) return "dgs";
    return id;
  }, [pathname]);

  const [activeSectionId, setActiveSectionId] = useState(pathSectionId);

  useEffect(() => {
    setActiveSectionId(pathSectionId);
  }, [pathSectionId]);

  const activeSection = useMemo(() => {
    const cur = sections.find((s) => s.id === activeSectionId);
    if (cur && !cur.disabled) return cur;
    return sections.find((s) => !s.disabled) || sections[0] || null;
  }, [sections, activeSectionId]);

  if (loading) {
    return <nav className="dgs-app-nav dgs-app-nav--split" aria-label="Navigasi DigitalSales" aria-busy="true" />;
  }

  if (!activeSection) {
    return <nav className="dgs-app-nav dgs-app-nav--split" aria-label="Navigasi DigitalSales" />;
  }

  const home =
    activeSection.id === "dgs"
      ? activeSection.groups.find((g) => g.id === "home") ||
        activeSection.groups.find((g) => g.id === "home-retur")
      : null;
  const rest =
    activeSection.id === "dgs"
      ? activeSection.groups.filter((g) => g.id !== "home" && g.id !== "home-retur")
      : activeSection.groups;

  return (
    <nav className="dgs-app-nav dgs-app-nav--split" aria-label="Navigasi DigitalSales">
      <div className="dgs-subnav__masters" role="tablist" aria-label="Channel">
        {sections.map((section) => {
          const SectionIcon = DGS_NAV_ICONS[section.icon];
          const isActive = activeSection.id === section.id;
          const isDisabled = !!section.disabled;
          return (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-disabled={isDisabled}
              disabled={isDisabled}
              title={isDisabled ? section.disabledHint || "Sementara nonaktif" : section.label}
              className={`dgs-subnav__master${isActive ? " is-active" : ""}${isDisabled ? " is-disabled" : ""}`}
              onClick={() => {
                if (isDisabled) return;
                setActiveSectionId(section.id);
              }}
            >
              {SectionIcon ? <SectionIcon /> : null}
              <span className="dgs-subnav__master-text">{section.label}</span>
            </button>
          );
        })}
      </div>

      <div className="dgs-subnav__panel" role="tabpanel">
        {home ? (
          (() => {
            const HomeIcon = DGS_NAV_ICONS[home.icon];
            return (
              <NavLink
                to={pathOf(home.route)}
                className={({ isActive }) => `dgs-subnav__item${isActive ? " is-active" : ""}`}
                onClick={onNavigate}
              >
                {HomeIcon ? <HomeIcon /> : null}
                <span className="dgs-subnav__text">{home.label}</span>
              </NavLink>
            );
          })()
        ) : null}

        {activeSection.showQuickAccess ? (
          <button type="button" className="dgs-subnav__item" onClick={onQuickAccess}>
            <IconQuick />
            <span className="dgs-subnav__text">Akses cepat</span>
          </button>
        ) : null}

        {rest.length && (home || activeSection.showQuickAccess) ? (
          <div className="dgs-subnav__divider" role="separator" />
        ) : null}

        {rest.map((g) => renderGroupBlock(g, pathname, onNavigate))}

        {activeSection.id === "tiktok" ? <TikTokAuthNavPanel /> : null}
      </div>
    </nav>
  );
};

export default DgsSubNav;
