import React, { useState } from "react";
import { X } from "lucide-react";
import type { Language } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";
import { KAIRO_TEMPLATES, type TemplateDefinition } from "../utils/excalidrawBuilders";

interface TemplatesModalProps {
  t: TranslationDictionary;
  language: Language;
  onClose: () => void;
  onSelectTemplate: (template: TemplateDefinition, replaceBoard: boolean) => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  t,
  language,
  onClose,
  onSelectTemplate,
}) => {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");

  const categories = [
    { id: "all", label: t.templatesModal.categories.all },
    { id: "agile", label: t.templatesModal.categories.agile },
    { id: "design", label: t.templatesModal.categories.design },
    { id: "strategy", label: t.templatesModal.categories.strategy },
    { id: "planning", label: t.templatesModal.categories.planning },
  ];

  const filtered = KAIRO_TEMPLATES.filter((tpl) => {
    const matchesCat = category === "all" || tpl.category === category;
    const q = search.trim().toLowerCase();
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
          <button className="kairo-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="kairo-modal-body">
          <aside className="kairo-modal-sidebar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={`kairo-submenu-item ${category === cat.id ? "active" : ""}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </aside>

          <div className="kairo-modal-grid">
            {filtered.map((tpl) => (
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
                  <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                    {tpl.description[language]}
                  </div>
                </div>
                <div className="kairo-template-actions">
                  <button
                    className="kairo-btn-primary"
                    onClick={() => onSelectTemplate(tpl, false)}
                  >
                    {t.templatesModal.addToBoard}
                  </button>
                  <button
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
