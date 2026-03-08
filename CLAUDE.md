# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Initial setup (install deps, generate Prisma client, run migrations)
npm run setup

# Development server (uses Turbopack)
npm run dev

# Build for production
npm run build

# Lint
npm lint

# Run all tests
npm test

# Run a single test file
npx vitest run src/lib/__tests__/file-system.test.ts

# Reset the database
npm run db:reset

# Regenerate Prisma client after schema changes
npx prisma generate

# Run a new migration after schema changes
npx prisma migrate dev
```

The app requires `ANTHROPIC_API_KEY` in `.env` to use real AI generation. Without it, a mock provider returns static code instead.

## Architecture

UIGen is an AI-powered React component generator. Users describe components in a chat, and Claude generates code into a virtual file system, which is rendered live in a sandboxed iframe preview.

### Key Data Flow

1. **User sends a chat message** → `ChatProvider` (`src/lib/contexts/chat-context.tsx`) calls `/api/chat`
2. **API route** (`src/app/api/chat/route.ts`) streams a response using Vercel AI SDK's `streamText` with two tools:
   - `str_replace_editor` — view/create/edit files via `VirtualFileSystem`
   - `file_manager` — rename/delete files
3. **Tool calls stream back to the client** → `FileSystemContext` (`src/lib/contexts/file-system-context.tsx`) handles them via `handleToolCall`, mutating the in-memory VFS and triggering a `refreshTrigger` counter increment
4. **PreviewFrame** (`src/components/preview/PreviewFrame.tsx`) reacts to `refreshTrigger`, reads all files, transpiles them client-side with Babel Standalone, creates blob URLs, builds a native `<script type="importmap">`, and writes it to an `<iframe srcdoc>`

### Virtual File System

`VirtualFileSystem` (`src/lib/file-system.ts`) is an in-memory tree of `FileNode` objects. It is **not** persisted to disk. When a project is saved, `fileSystem.serialize()` produces a plain `Record<string, FileNode>` stored as JSON in the `Project.data` column. On load, `deserializeFromNodes()` reconstructs it.

### Preview Rendering

`createImportMap` + `createPreviewHTML` in `src/lib/transform/jsx-transformer.ts` handle the client-side compilation pipeline:
- Babel transforms JSX/TSX → JS (using `@babel/standalone`)
- Third-party npm packages are resolved to `esm.sh` CDN URLs
- `@/` import aliases map to the VFS root
- Missing local imports get placeholder stub modules
- CSS files are inlined as `<style>` tags
- The preview iframe gets `allow-scripts allow-same-origin allow-forms` sandbox attributes (required for blob URL import maps)

### Authentication & Projects

- JWT-based auth via `jose` stored in an `httpOnly` cookie (`src/lib/auth.ts`)
- Prisma + SQLite (`prisma/dev.db`) with two models: `User` and `Project`
- `Project.messages` and `Project.data` are JSON strings serialized from `Message[]` and `Record<string, FileNode>` respectively
- Anonymous users can generate components without an account; work is tracked in `src/lib/anon-work-tracker.ts` via `localStorage` and offered to save on sign-up
- Authenticated users are always redirected to their most recent project at `GET /`; the project page is `src/app/[projectId]/page.tsx`

### AI Provider

`src/lib/provider.ts` exports `getLanguageModel()`:
- With `ANTHROPIC_API_KEY`: uses `claude-haiku-4-5` via `@ai-sdk/anthropic`
- Without it: returns `MockLanguageModel`, which streams static hardcoded component code (counter/form/card)

The system prompt lives in `src/lib/prompts/generation.tsx` and instructs Claude to always create `/App.jsx` as the entry point, use Tailwind for styling, and use `@/` import aliases.

### AI Tools (Server-Side)

Both tools receive a `VirtualFileSystem` instance reconstructed from the serialized `files` sent in the request body:
- `str_replace_editor` (`src/lib/tools/str-replace.ts`): supports `view`, `create`, `str_replace`, `insert` commands
- `file_manager` (`src/lib/tools/file-manager.ts`): supports `rename`, `delete`

### Layout

`MainContent` (`src/app/main-content.tsx`) wraps everything in `FileSystemProvider` → `ChatProvider` and renders a two-panel layout: chat on the left, and a tabbed Preview/Code view on the right. The Code view shows `FileTree` + Monaco `CodeEditor`.

### Testing

Tests use Vitest + jsdom + React Testing Library. Test files live alongside their source in `__tests__/` subdirectories. The `vite-tsconfig-paths` plugin resolves `@/` aliases in tests.
