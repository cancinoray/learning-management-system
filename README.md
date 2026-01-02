# Learning Management System

A modern learning management system built with **Next.js** and **Supabase**.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp env.local.example .env.local
```
Fill in your Supabase credentials (see `SUPABASE_SETUP.md`)

3. **Set up Supabase:**
- Follow instructions in `SUPABASE_SETUP.md`
- Run database migrations from `supabase/migrations/001_initial_schema.sql`
- Create storage bucket named "materials"

4. **Run development server:**
```bash
npm run dev
```

Visit `http://localhost:3000`

## 📚 Documentation

- **Supabase Setup**: See `SUPABASE_SETUP.md` for database configuration
- **Quick Start**: See `SETUP_QUICKSTART.md` for troubleshooting common setup issues

## 🏗️ Architecture

- **Framework**: Next.js 14 (App Router)
- **Database & Auth**: Supabase
- **File Storage**: Supabase Storage
- **Styling**: Tailwind CSS
- **Language**: TypeScript

## ✨ Features

- ✅ Student and Admin authentication
- ✅ Material upload and management (with bulk upload)
- ✅ Exercise creation (input-based and multiple choice)
- ✅ Exercise taking and automatic scoring
- ✅ Progress tracking for students and admins
- ✅ Content management interface (CRM)
- ✅ Search and filter materials
- ✅ Role-based access control

## 📁 Project Structure

```
learning-management-system/
├── app/
│   ├── admin/          # Admin dashboard pages
│   ├── student/        # Student dashboard pages
│   ├── login/          # Authentication
│   ├── api/            # API routes (replaces FastAPI)
│   └── page.tsx        # Root page
├── lib/
│   └── supabase/       # Supabase client utilities
├── components/         # React components
├── supabase/
│   └── migrations/     # Database migrations (SQL)
└── middleware.ts       # Auth middleware
```

## 🔐 Environment Variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 🚢 Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy!

The app will be live automatically.

### Other Platforms

Next.js can be deployed to:
- Netlify
- Railway
- AWS Amplify
- DigitalOcean App Platform
- Any Node.js hosting

## 📝 API Routes

All API routes are in `app/api/`:

- `GET /api/materials` - List all materials
- `POST /api/materials` - Upload material (admin)
- `DELETE /api/materials/[id]` - Delete material (admin)
- `GET /api/exercises` - List all exercises
- `POST /api/exercises` - Create exercise (admin)
- `GET /api/exercises/[id]` - Get exercise with questions
- `DELETE /api/exercises/[id]` - Delete exercise (admin)
- `POST /api/exercises/[id]/submit` - Submit exercise answers
- `GET /api/exercises/[id]/submission` - Get user's submission

## 🔒 Security

- Row Level Security (RLS) policies in Supabase
- JWT-based authentication
- Role-based access control
- File upload validation
- Server-side rendering for security

## 📖 Usage

### Admin Features
- Upload learning materials (single or bulk)
- Create exercises with multiple questions
- View all student submissions and progress
- Organize materials by category
- Search and filter materials

### Student Features
- View and download learning materials
- Take exercises (input-based or multiple choice)
- View exercise results and scores
- Track personal progress

## 🤝 Contributing

This is a learning project. Feel free to fork and modify!

## 📄 License

MIT

## 🆘 Support

For setup issues, check:
1. `SUPABASE_SETUP.md` - Database and Supabase configuration
2. `SETUP_QUICKSTART.md` - Quick troubleshooting guide for common issues

---

**Note**: This project uses Next.js 14 with App Router. The old FastAPI + Vite version has been replaced with this Next.js implementation for better performance and simpler deployment.
