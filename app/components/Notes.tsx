
"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  Plus,
  Search,
  Pin,
  PinOff,
  Trash2,
  X,
  FileText,
  Folder,
  FolderOpen,
  Clock3,
  ArrowLeft,
  Save,
  Sparkles,
  BookOpen,
  Lightbulb,
  BriefcaseBusiness,
  Heart,
  MoreHorizontal,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import {
  createNote as createNoteAction,
  updateNote as updateNoteAction,
  toggleNotePin as toggleNotePinAction,
  deleteNote as deleteNoteAction,
} from "@/app/notes/actions";

type NoteCategory =
  | "Personal"
  | "Work"
  | "Ideas"
  | "Learning"
  | "Journal";

type Note = {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  color: string;
  pinned: boolean;
  updatedAt: string;
};

const categories: {
  name: NoteCategory;
  icon: typeof Folder;
  color: string;
}[] = [
  { name: "Personal", icon: Heart, color: "var(--green)" },
  { name: "Work", icon: BriefcaseBusiness, color: "var(--ink)" },
  { name: "Ideas", icon: Lightbulb, color: "var(--muted)" },
  { name: "Learning", icon: BookOpen, color: "var(--green)" },
  { name: "Journal", icon: FileText, color: "var(--green)" },
];

const noteColors = [
  "#a8c7fa",
  "#8dd9b0",
  "#f4bd83",
  "#c5a6ef",
  "#f18e96",
];

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function mapNote(row: any): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content ?? "",
    category: row.category as NoteCategory,
    color: row.color,
    pinned: row.pinned,
    updatedAt: formatDate(row.updated_at),
  };
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<
    NoteCategory | "All"
  >("All");

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<NoteCategory>("Personal");
  const [color, setColor] = useState(noteColors[0]);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const selectedNote = notes.find(
    (note) => note.id === selectedNoteId
  );

  // Load the user's notes from Supabase.
  useEffect(() => {
    let active = true;

    async function loadNotes() {
      setLoading(true);
      setError("");

      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("notes")
          .select(
            "id, title, content, category, color, pinned, updated_at"
          )
          .order("updated_at", { ascending: false });

        if (error) throw error;

        if (active) {
          setNotes((data ?? []).map(mapNote));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your notes."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadNotes();

    return () => {
      active = false;
    };
  }, []);

  const filteredNotes = useMemo(() => {
    const query = search.toLowerCase().trim();

    return notes
      .filter((note) => {
        const matchesCategory =
          activeCategory === "All" || note.category === activeCategory;

        const matchesSearch =
          !query ||
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query);

        return matchesCategory && matchesSearch;
      })
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) ||
          new Date(b.updatedAt).getTime() -
            new Date(a.updatedAt).getTime()
      );
  }, [notes, search, activeCategory]);

  const openNewNote = () => {
    setSelectedNoteId(null);
    setTitle("");
    setContent("");
    setCategory("Personal");
    setColor(noteColors[0]);
    setIsCreating(true);
    setShowDeleteConfirm(false);
    setError("");
  };

  const openNote = (note: Note) => {
    setSelectedNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category);
    setColor(note.color);
    setIsCreating(false);
    setShowDeleteConfirm(false);
    setError("");
  };

  const closeEditor = () => {
    setSelectedNoteId(null);
    setIsCreating(false);
    setShowDeleteConfirm(false);
    setError("");
  };

  // Create or update a note in Supabase.
  const saveNote = async () => {
    if ((!title.trim() && !content.trim()) || saving) return;

    setSaving(true);
    setError("");

    const cleanTitle = title.trim() || "Untitled note";

    try {
      const noteData = {
        title: cleanTitle,
        content: content.trim(),
        category,
        color,
      };

      if (isCreating) {
        const created = await createNoteAction(noteData);
        const newNote = mapNote(created);

        setNotes((current) => [newNote, ...current]);
        setSelectedNoteId(newNote.id);
        setIsCreating(false);
      } else if (selectedNoteId) {
        const updated = await updateNoteAction(
          selectedNoteId,
          noteData
        );

        const updatedNote = mapNote(updated);

        setNotes((current) =>
          current.map((note) =>
            note.id === selectedNoteId ? updatedNote : note
          )
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your note."
      );
    } finally {
      setSaving(false);
    }
  };

  // Pin or unpin a note and persist the change.
  const togglePin = async (id: string) => {
    const existingNote = notes.find((note) => note.id === id);
    if (!existingNote) return;

    const newPinnedState = !existingNote.pinned;

    setError("");

    setNotes((current) =>
      current.map((note) =>
        note.id === id
          ? { ...note, pinned: newPinnedState }
          : note
      )
    );

    try {
      await toggleNotePinAction(id, newPinnedState);
    } catch (err) {
      setNotes((current) =>
        current.map((note) =>
          note.id === id
            ? { ...note, pinned: existingNote.pinned }
            : note
        )
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update pin status."
      );
    }
  };

  // Delete the selected note permanently.
  const deleteNote = async () => {
    if (!selectedNoteId || saving) return;

    setSaving(true);
    setError("");

    try {
      await deleteNoteAction(selectedNoteId);

      setNotes((current) =>
        current.filter((note) => note.id !== selectedNoteId)
      );

      closeEditor();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete your note."
      );
    } finally {
      setSaving(false);
    }
  };

  const pinnedCount = notes.filter((note) => note.pinned).length;

  if (loading) {
    return (
      <section className="notes-page">
        <div className="notes-empty">
          <div><BookOpen size={25} /></div>
          <h3>Loading your notes...</h3>
          <p>Your personal library is being prepared.</p>
        </div>
      </section>
    );
  }

  if (selectedNote || isCreating) {
    return (
      <section className="notes-page">
        <div className="notes-editor-topbar">
          <button className="notes-back-button" onClick={closeEditor}>
            <ArrowLeft size={16} />
            Back to notes
          </button>

          <div className="notes-editor-actions">
            {!isCreating && selectedNote && (
              <button
                className="notes-icon-button"
                onClick={() => togglePin(selectedNote.id)}
                title={selectedNote.pinned ? "Unpin note" : "Pin note"}
              >
                {selectedNote.pinned ? (
                  <PinOff size={17} />
                ) : (
                  <Pin size={17} />
                )}
              </button>
            )}

            {!isCreating && (
              <button
                className="notes-icon-button danger"
                onClick={() => setShowDeleteConfirm(true)}
                title="Delete note"
              >
                <Trash2 size={17} />
              </button>
            )}

            <button
              className="notes-save-button"
              onClick={saveNote}
              disabled={
                saving || (!title.trim() && !content.trim())
              }
            >
              <Save size={15} />
              {saving ? "Saving..." : "Save note"}
            </button>
          </div>
        </div>

        {showDeleteConfirm && (
          <div className="notes-confirm-bar">
            <span>Delete this note permanently?</span>
            <div>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="confirm-delete"
                onClick={deleteNote}
                disabled={saving}
              >
                {saving ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="notes-confirm-bar">
            <span>{error}</span>
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}

        <div className="notes-editor">
          <div className="notes-editor-meta">
            <span className="notes-editor-label">
              {isCreating ? "NEW NOTE" : "EDITING NOTE"}
            </span>
            <span>
              <Clock3 size={12} />
              {selectedNote?.updatedAt ?? "Just now"}
            </span>
          </div>

          <input
            className="notes-title-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Give your note a title..."
            maxLength={100}
          />

          <div className="notes-editor-options">
            <label>
              <span>Category</span>
              <select
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as NoteCategory)
                }
              >
                {categories.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="notes-color-picker">
              <span>Accent</span>
              {noteColors.map((item) => (
                <button
                  key={item}
                  className={color === item ? "selected" : ""}
                  style={{ background: item }}
                  onClick={() => setColor(item)}
                  aria-label={`Select ${item} accent`}
                />
              ))}
            </div>
          </div>

          <div
            className="notes-editor-divider"
            style={{ background: color }}
          />

          <textarea
            className="notes-content-input"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={"Start writing...\n\nCapture your thoughts, ideas, plans and everything in between."}
            spellCheck
          />

          <div className="notes-editor-footer">
            <span>
              {content.trim()
                ? content.trim().split(/\s+/).length
                : 0}{" "}
              words
            </span>
            <span>Changes are saved when you press Save note</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="notes-page">
      {error && (
        <div className="notes-confirm-bar">
          <span>{error}</span>
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      <div className="notes-hero">
        <div>
          <div className="section-eyebrow">
            <BookOpen size={14} />
            YOUR THOUGHTS, IN ONE PLACE
          </div>
          <h1>Notes<span>.</span></h1>
          <p>
            A little space for big ideas, plans, reminders and everything
            worth remembering.
          </p>
        </div>

        <button className="notes-create-button" onClick={openNewNote}>
          <Plus size={17} />
          New note
        </button>
      </div>

      <div className="notes-stats">
        <div>
          <div className="notes-stat-icon blue">
            <FileText size={17} />
          </div>
          <span>Total notes</span>
          <strong>{notes.length}</strong>
        </div>

        <div>
          <div className="notes-stat-icon orange">
            <Pin size={17} />
          </div>
          <span>Pinned notes</span>
          <strong>{pinnedCount}</strong>
        </div>

        <div>
          <div className="notes-stat-icon green">
            <FolderOpen size={17} />
          </div>
          <span>Categories</span>
          <strong>
            {new Set(notes.map((note) => note.category)).size}
          </strong>
        </div>
      </div>

      <div className="notes-workspace">
        <aside className="notes-sidebar">
          <div className="notes-sidebar-heading">YOUR LIBRARY</div>

          <button
            className={`notes-category-button ${
              activeCategory === "All" ? "active" : ""
            }`}
            onClick={() => setActiveCategory("All")}
          >
            <Folder size={16} />
            <span>All notes</span>
            <b>{notes.length}</b>
          </button>

          <div className="notes-sidebar-divider" />

          <div className="notes-sidebar-heading">CATEGORIES</div>

          {categories.map((item) => {
            const Icon = item.icon;
            const count = notes.filter(
              (note) => note.category === item.name
            ).length;

            return (
              <button
                key={item.name}
                className={`notes-category-button ${
                  activeCategory === item.name ? "active" : ""
                }`}
                onClick={() => setActiveCategory(item.name)}
              >
                <Icon size={16} style={{ color: item.color }} />
                <span>{item.name}</span>
                <b>{count}</b>
              </button>
            );
          })}

          <div className="notes-sidebar-tip">
            <Sparkles size={15} />
            <p>Write it down. Make room for your next idea.</p>
          </div>
        </aside>

        <div className="notes-library">
          <div className="notes-library-top">
            <div>
              <h2>
                {activeCategory === "All" ? "All notes" : activeCategory}
              </h2>
              <p>
                {filteredNotes.length}{" "}
                {filteredNotes.length === 1 ? "note" : "notes"} in your
                library
              </p>
            </div>

            <div className="notes-search">
              <Search size={15} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search notes..."
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {filteredNotes.length > 0 ? (
            <div className="notes-grid">
              {filteredNotes.map((note) => (
                <article
                  className="note-card"
                  key={note.id}
                  onClick={() => openNote(note)}
                  style={
                    { "--note-accent": note.color } as CSSProperties
                  }
                >
                  <div className="note-card-accent" />

                  <div className="note-card-top">
                    <span className="note-category-tag">
                      {note.category}
                    </span>

                    <button
                      className={`note-pin-button ${
                        note.pinned ? "pinned" : ""
                      }`}
                      onClick={(event) => {
                        event.stopPropagation();
                        togglePin(note.id);
                      }}
                      aria-label={
                        note.pinned ? "Unpin note" : "Pin note"
                      }
                    >
                      <Pin size={15} />
                    </button>
                  </div>

                  <h3>{note.title}</h3>

                  <p className="note-card-content">
                    {note.content || "No content yet..."}
                  </p>

                  <div className="note-card-footer">
                    <span>
                      <Clock3 size={12} /> {note.updatedAt}
                    </span>
                    <MoreHorizontal size={17} />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="notes-empty">
              <div>
                <FileText size={25} />
              </div>
              <h3>No notes found</h3>
              <p>
                {search
                  ? "Try a different search term."
                  : "This category is empty. Create a note to get started."}
              </p>
              {!search && (
                <button onClick={openNewNote}>
                  <Plus size={15} />
                  Create a note
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
