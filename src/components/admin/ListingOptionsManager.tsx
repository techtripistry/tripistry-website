"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

export interface PresetOptionRow {
  id: string;
  listingType: "stay" | "experience" | "rental";
  optionKind: "highlight" | "inclusion";
  label: string;
  isActive: boolean;
  sortOrder: number;
}

export function ListingOptionsManager({
  onOptionsChangedAction,
}: {
  onOptionsChangedAction?: () => void;
}) {
  const [options, setOptions] = useState<PresetOptionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<
    "stay" | "experience" | "rental"
  >("stay");
  const [selectedKind, setSelectedKind] = useState<"highlight" | "inclusion">(
    "highlight"
  );
  const [newLabel, setNewLabel] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/listing-options", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setOptions((data.options || []) as PresetOptionRow[]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/listing-options", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setOptions((data.options || []) as PresetOptionRow[]);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/listing-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingType: selectedType,
          optionKind: selectedKind,
          label: newLabel.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Unable to add option.",
        });
        return;
      }
      setNewLabel("");
      setFeedback({ tone: "success", text: "Predefined option added." });
      await loadOptions();
      onOptionsChangedAction?.();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(id: string) {
    if (!editingLabel.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/listing-options", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, label: editingLabel.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        setFeedback({
          tone: "error",
          text: data.error || "Unable to update option.",
        });
        return;
      }
      setEditingId(null);
      setEditingLabel("");
      setFeedback({ tone: "success", text: "Option updated." });
      await loadOptions();
      onOptionsChangedAction?.();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleActive(row: PresetOptionRow) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/listing-options", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, isActive: !row.isActive }),
      });
      if (res.ok) {
        await loadOptions();
        onOptionsChangedAction?.();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/listing-options?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setFeedback({ tone: "success", text: "Option removed." });
        await loadOptions();
        onOptionsChangedAction?.();
      }
    } finally {
      setBusy(false);
    }
  }

  const visible = options.filter(
    (o) => o.listingType === selectedType && o.optionKind === selectedKind
  );

  return (
    <div className="space-y-5">
      <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-4">
        <div>
          <h2 className="text-[19px] font-bold text-[#171717]">
            Manage Key Highlights &amp; Amenities / Inclusions
          </h2>
          <p className="text-[13px] text-[#666666]">
            Predefined options configured here automatically appear in the
            multi-select dropdowns whenever a Host or Admin adds a property or
            service.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-1">
            {(
              [
                ["stay", "Stays / Villas"],
                ["experience", "Experiences"],
                ["rental", "Rentals & Yachts"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSelectedType(val)}
                className={cn(
                  "rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer",
                  selectedType === val
                    ? "bg-[#056CB9] text-white"
                    : "text-[#666666] hover:text-[#171717]"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-1">
            {(
              [
                ["highlight", "Key Highlights"],
                ["inclusion", "Amenities / Inclusions"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSelectedKind(val)}
                className={cn(
                  "rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer",
                  selectedKind === val
                    ? "bg-[#056CB9] text-white"
                    : "text-[#666666] hover:text-[#171717]"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            className={cn(
              "rounded-[10px] border px-3.5 py-2 text-[13px] font-medium",
              feedback.tone === "success"
                ? "border-[#23865A]/30 bg-[#23865A]/10 text-[#23865A]"
                : "border-[#D64545]/30 bg-[#D64545]/10 text-[#D64545]"
            )}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label={`Add New ${
                selectedKind === "highlight"
                  ? "Key Highlight"
                  : "Amenity / Inclusion"
              } (${selectedType})`}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={
                selectedKind === "highlight"
                  ? "e.g. Heated Infinity Pool"
                  : "e.g. Complimentary Airport Transfer"
              }
              required
            />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={busy}>
            <Plus className="h-4 w-4" />
            Add Option
          </Button>
        </form>
      </div>

      <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between pb-2">
          <h3 className="text-[15px] font-bold text-[#171717]">
            Configured Options ({visible.length})
          </h3>
          <Badge tone="blue" className="uppercase">
            {selectedType} · {selectedKind}
          </Badge>
        </div>

        {loading ? (
          <p className="py-6 text-center text-[13px] text-[#666666]">
            Loading options...
          </p>
        ) : visible.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#666666]">
            No options configured yet for this category.
          </p>
        ) : (
          <div className="divide-y divide-[#E8E7E2]">
            {visible.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5"
              >
                {editingId === row.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input
                      value={editingLabel}
                      onChange={(e) => setEditingLabel(e.target.value)}
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleSaveEdit(row.id)}
                    >
                      Save
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "text-[14px] font-medium",
                          row.isActive
                            ? "text-[#171717]"
                            : "text-[#929292] line-through"
                        )}
                      >
                        {row.label}
                      </span>
                      {!row.isActive && <Badge tone="neutral">Hidden</Badge>}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => handleToggleActive(row)}
                      >
                        {row.isActive ? "Hide" : "Show"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingId(row.id);
                          setEditingLabel(row.label);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-[#D64545]/40 text-[#D64545] hover:bg-[#D64545]/10"
                        disabled={busy}
                        onClick={() => handleDelete(row.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
