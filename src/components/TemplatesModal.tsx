import React, { useState } from "react";
import { BookmarkPlus, Trash2, X } from "lucide-react";
import type { KairoCustomTemplate, Language } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";
import { KAIRO_TEMPLATES, type TemplateDefinition } from "../utils/excalidrawBuilders";

interface TemplatesModalProps {
  t: TranslationDictionary;
  language: Language;
  customTemplates: KairoCustomTemplate[];
  onClose: () => void;
  onSelectTemplate: (template: TemplateDefinition, replaceBoard: boolean) => void;
  onSelectCustomTemplate: (
    template: KairoCustomTemplate,
    replaceBoard: boolean
  ) => void;
  onSaveCurrentAsTemplate: () => void;
  onDeleteCustomTemplate: (id: string) => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  t,
  language,
  customTemplates,
  onClose,
  onSelectTemplate,
  onSelectCustomTemplate,
  onSaveCurrentAsTemplate,
  onDeleteCustomTemplate,
}) => {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");

  const categories = [
    { id: "all", label: t.templatesModal.categories.all },
    {
      id: "mine",
      label: `${t.templatesModal.categories.mine} (${customTemplates.length})`,
    },
    { id: "investigation", label: t.templatesModal.categories.investigation },
    { id: "agile", label: t.templatesModal.categories.agile },
    { id: "design", label: t.templatesModal.categories.design },
    { id: "strategy", label: t.templatesModal.categories.strategy },
    { id: "planning", label: t.templatesModal.categories.planning },
  ];

  const q = search.trim().toLowerCase();

  const filteredCustom = customTemplates.filter((tpl) => {
    if (category !== "all" && category !== "mine") return false;
    return (
      !q ||
      tpl.name.toLowerCase().includes(q) ||
      tpl.description.toLowerCase().includes(q)
    );
  });

  const filteredBuiltIn = KAIRO_TEMPLATES.filter((tpl) => {
    if (category === "mine") return false;
    const matchesCat = category === "all" || tpl.category === category;
    const matchesSearch =
      !q ||
      tpl.name[language].toLowerCase().includes(q) ||
      tpl.description[language].toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="kairo-modal-backdrop" onClick={onClose}>
      <div className="kairo-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kairo-modal-header">
          <div style={{ fontWeight: 700, fontSize: 16 }}>{t.templatesModal.title}</div>
          <input
            className="kairo-modal-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.templatesModal.searchPlaceholder}
            autoFocus
          />
          <button
            type="button"
            className="kairo-btn-primary"
            style={{
              flex: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 12px",
            }}
            onClick={onSaveCurrentAsTemplate}
          >
            <BookmarkPlus size={15} />
            {t.templatesModal.saveCurrentAsTemplate}
          </button>
          <button
            type="button"
            className="kairo-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="kairo-modal-body">
          <aside className="kairo-modal-sidebar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`kairo-submenu-item ${category === cat.id ? "active" : ""}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </aside>

          <div className="kairo-modal-grid">
            {category === "mine" && filteredCustom.length === 0 && (
              <div
                style={{
                  gridColumn: "1 / -1",
                  textAlign: "center",
                  padding: "40px 20px",
                  color: "var(--kairo-text-muted)",
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                {t.templatesModal.noCustomTemplates}
              </div>
            )}

            {filteredCustom.map((tpl) => (
              <div key={tpl.id} className="kairo-template-card">
                <div
                  className="kairo-template-preview"
                  style={{
                    background: tpl.backgroundColor || "#1e293b",
                    color:
                      tpl.backgroundColor === "#ffffff" ||
                      tpl.backgroundColor === "#f8fafc"
                        ? "#0f172a"
                        : "#ffffff",
                    border: "1px solid var(--kairo-border)",
                    position: "relative",
                  }}
                >
                  <span>{tpl.name}</span>
                  <button
                    type="button"
                    className="kairo-icon-btn"
                    style={{
                      position: "absolute",
                      top: 6,
                      right: 6,
                      width: 26,
                      height: 26,
                      background: "rgba(15,23,42,0.55)",
                      color: "#ffffff",
                    }}
                    onClick={() => onDeleteCustomTemplate(tpl.id)}
                    title={t.boardsDrawer.delete}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                    {tpl.name}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--kairo-text-muted)", lineHeight: 1.4 }}>
                    {tpl.elementCount} {t.boardsDrawer.elementsCount}
                  </div>
                </div>
                <div className="kairo-template-actions">
                  <button
                    type="button"
                    className="kairo-btn-primary"
                    onClick={() => onSelectCustomTemplate(tpl, false)}
                  >
                    {t.templatesModal.addToBoard}
                  </button>
                  <button
                    type="button"
                    className="kairo-btn-secondary"
                    onClick={() => onSelectCustomTemplate(tpl, true)}
                  >
                    {t.templatesModal.replaceBoard}
                  </button>
                </div>
              </div>
            ))}

            {filteredBuiltIn.map((tpl) => (
              <div key={tpl.id} className="kairo-template-card">
                <div
                  className="kairo-template-preview"
                  style={{
                    background: `linear-gradient(135deg, ${tpl.accent}, #0f172a)`,
                  }}
                >
                  {tpl.name[language]}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                    {tpl.name[language]}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--kairo-text-muted)", lineHeight: 1.4 }}>
                    {tpl.description[language]}
                  </div>
                </div>
                <div className="kairo-template-actions">
                  <button
                    type="button"
                    className="kairo-btn-primary"
                    onClick={() => onSelectTemplate(tpl, false)}
                  >
                    {t.templatesModal.addToBoard}
                  </button>
                  <button
                    type="button"
                    className="kairo-btn-secondary"
                    onClick={() => onSelectTemplate(tpl, true)}
                  >
                    {t.templatesModal.replaceBoard}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
