"use client";

import { useState, type ReactNode } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { toast } from "sonner";

export type SortableItem = { id: number; label: ReactNode };

function Row({ item }: { item: SortableItem }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 rounded-theme-sm border border-gray-100 bg-white px-3 py-2 text-sm ${isDragging ? "opacity-70 shadow-md" : ""}`}
    >
      <button type="button" className="cursor-grab text-gray-400" aria-label="Geser untuk mengurutkan" {...attributes} {...listeners}>
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">{item.label}</div>
    </li>
  );
}

export function SortableAdminList({
  items,
  persist,
  hint = "Seret ikon di kiri untuk mengubah urutan. Perubahan langsung disimpan.",
}: {
  items: SortableItem[];
  persist: (ids: number[]) => Promise<void>;
  hint?: string;
}) {
  const [list, setList] = useState(items);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = list.findIndex((i) => i.id === active.id);
    const newIndex = list.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const prev = list;
    const next = arrayMove(list, oldIndex, newIndex);
    setList(next);
    try {
      await persist(next.map((i) => i.id));
      toast.success("Urutan berhasil disimpan.");
    } catch {
      setList(prev);
      toast.error("Gagal menyimpan urutan. Perubahan dikembalikan.");
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">{hint}</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={list.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {list.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}
