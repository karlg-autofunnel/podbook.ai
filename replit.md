# Podbook.ai

## Overview

Podbook.ai is a full-stack web application for creating AI-generated books and podcasts. Users can create content through guided multi-step wizards, manage their library of books and podcasts, and track usage through a credit-based system. The platform supports user authentication, subscription tiers (Free, Plus, Pro), and provides a modern dashboard experience.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode support)
- **Build Tool**: Vite for development and production builds
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js 5 with TypeScript
- **Runtime**: Node.js with tsx for TypeScript execution
- **API Pattern**: RESTful JSON API with session-based authentication
- **Session Management**: express-session with cookie-based storage

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit for database migrations (`db:push` command)

### Authentication
- **Method**: Session-based authentication with cookies
- **Password Storage**: bcrypt with salt rounds of 10
- **Session**: 7-day cookie expiration, httpOnly, secure in production
- **Validation**: Zod schemas for registration (name min 2 chars, valid email, password min 6 chars) and login (valid email, password required)
- **Demo User**: demo@podbook.ai / demo123 (plaintext for backward compatibility, new users get hashed passwords)

### Project Structure
```
├── client/           # React frontend
│   ├── src/
│   │   ├── components/  # UI components (shadcn/ui)
│   │   ├── pages/       # Page components
│   │   ├── hooks/       # Custom React hooks
│   │   └── lib/         # Utilities and query client
├── server/           # Express backend
│   ├── index.ts      # Server entry point
│   ├── routes.ts     # API route definitions
│   ├── storage.ts    # Database access layer
│   └── db.ts         # Database connection
├── shared/           # Shared code between client/server
│   └── schema.ts     # Drizzle schema definitions
└── migrations/       # Database migrations
```

### Build System
- **Development**: Vite dev server with HMR, tsx for server
- **Production**: esbuild bundles server, Vite builds client
- **Output**: `dist/` contains `index.cjs` (server) and `public/` (client assets)

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **pg**: Node.js PostgreSQL client library

### UI Framework
- **Radix UI**: Headless component primitives (dialogs, menus, forms, etc.)
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library

### Development Tools
- **Vite**: Frontend build tool with React plugin
- **Drizzle Kit**: Database migration tool
- **esbuild**: Server bundler for production

### Session/Auth
- **express-session**: Session middleware
- **connect-pg-simple**: PostgreSQL session store (available but not currently configured)

### Form/Validation
- **Zod**: Schema validation for both client and server
- **React Hook Form**: Form state management
- **drizzle-zod**: Generate Zod schemas from Drizzle tables