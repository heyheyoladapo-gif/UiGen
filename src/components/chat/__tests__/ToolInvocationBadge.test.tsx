import { render, screen, cleanup } from "@testing-library/react";
import { describe, it, expect, afterEach } from "vitest";
import { ToolInvocationBadge } from "../ToolInvocationBadge";

afterEach(() => {
  cleanup();
});

describe("ToolInvocationBadge", () => {
  describe("str_replace_editor", () => {
    it("shows 'Creating' for create command", () => {
      render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "create", path: "/App.jsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Creating App.jsx")).toBeDefined();
    });

    it("shows 'Editing' for str_replace command", () => {
      render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "str_replace", path: "/components/Button.tsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Editing Button.tsx")).toBeDefined();
    });

    it("shows 'Editing' for insert command", () => {
      render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "insert", path: "/components/Card.tsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Editing Card.tsx")).toBeDefined();
    });

    it("shows 'Reading' for view command", () => {
      render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "view", path: "/App.jsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Reading App.jsx")).toBeDefined();
    });

    it("shows 'Undoing edit' for undo_edit command", () => {
      render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "undo_edit", path: "/App.jsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Undoing edit in App.jsx")).toBeDefined();
    });

    it("uses only the filename from a nested path", () => {
      render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "create", path: "/src/components/ui/Button.tsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Creating Button.tsx")).toBeDefined();
    });
  });

  describe("file_manager", () => {
    it("shows 'Renaming' with old and new filename", () => {
      render(
        <ToolInvocationBadge
          toolName="file_manager"
          args={{ command: "rename", path: "/OldName.tsx", new_path: "/NewName.tsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Renaming OldName.tsx to NewName.tsx")).toBeDefined();
    });

    it("shows 'Deleting' for delete command", () => {
      render(
        <ToolInvocationBadge
          toolName="file_manager"
          args={{ command: "delete", path: "/App.jsx" }}
          state="call"
        />
      );
      expect(screen.getByText("Deleting App.jsx")).toBeDefined();
    });
  });

  describe("state indicator", () => {
    it("shows a spinner when state is 'call'", () => {
      const { container } = render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "create", path: "/App.jsx" }}
          state="call"
        />
      );
      expect(container.querySelector(".animate-spin")).toBeDefined();
    });

    it("shows a green dot when state is 'result'", () => {
      const { container } = render(
        <ToolInvocationBadge
          toolName="str_replace_editor"
          args={{ command: "create", path: "/App.jsx" }}
          state="result"
        />
      );
      expect(container.querySelector(".bg-emerald-500")).toBeDefined();
      expect(container.querySelector(".animate-spin")).toBeNull();
    });
  });

  describe("unknown tool fallback", () => {
    it("falls back to the raw tool name", () => {
      render(
        <ToolInvocationBadge
          toolName="unknown_tool"
          args={{ command: "create", path: "/App.jsx" }}
          state="call"
        />
      );
      expect(screen.getByText("unknown_tool")).toBeDefined();
    });
  });
});
