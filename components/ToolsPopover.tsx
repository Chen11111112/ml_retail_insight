// 導覽列上的「Tool Calling」按鈕：點了在按鈕下方彈出 LLM 能呼叫的工具清單
"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronIcon, ToolIcon } from "@/components/Icons";
import { TOOL_INFO } from "@/components/ToolResult";

export type ToolSummary = { name: string; description: string; locked: boolean };

export default function ToolsPopover({ tools, database }: { tools: ToolSummary[]; database: boolean }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // 打開時：點外面或按 Esc 就關掉
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="tools-pop">
      <button ref={buttonRef} type="button" className="nav-link nav-tools" aria-expanded={open}
        aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
        <ToolIcon size={16} />
        <span className="nav-tools-label">Tool Calling</span>
        <span className="nav-count">{tools.length}</span>
        <ChevronIcon size={14} />
      </button>

      {open && (
        <div id={panelId} className="popover" role="dialog" aria-label="Tool Calling：AI 能用的工具">
          <div className="popover-head">
            <strong>Tool Calling</strong>
            <small>LLM 會依照問題，自己決定要呼叫哪些機器學習工具</small>
          </div>
          <ul className="popover-list">
            {tools.map((t) => {
              const info = TOOL_INFO[t.name];
              return (
                <li key={t.name} className={t.locked ? "locked" : undefined}>
                  <div className="row-between" style={{ gap: 8 }}>
                    <code>{t.name}</code>
                    {t.locked
                      ? <span className="badge">需要 retail.db</span>
                      : info && <span className="badge badge-primary">{info.model}</span>}
                  </div>
                  <small>{t.description}</small>
                </li>
              );
            })}
          </ul>
          <p className="popover-foot">
            {database
              ? `已讀到 data/retail.db，${tools.length} 個工具都能用`
              : "還沒有 data/retail.db：只有商品與族群的工具能用（匯出方式見 docs/data-export.md）"}
          </p>
        </div>
      )}
    </div>
  );
}
