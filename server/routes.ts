import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import bcrypt from "bcryptjs";
import multer from "multer";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");
import mammoth from "mammoth";
import { storage } from "./storage";
import { insertUserSchema, insertBookSchema, insertPodcastSchema, insertEpisodeSchema } from "@shared/schema";
import { z } from "zod";
import * as openaiService from "./services/openai";
import * as geminiService from "./services/gemini";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['text/plain', 'application/msword', 
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Supported formats: TXT, DOC, DOCX'));
    }
  }
});

// Validation schemas
const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
});

const createBookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  audience: z.string().optional(),
  tone: z.string().optional(),
  customTonePrompt: z.string().optional(),
  authorName: z.string().optional(),
  structurePreferences: z.string().optional(),
  status: z.string().optional(),
  chapters: z.array(z.object({
    title: z.string(),
    chapterNumber: z.number().optional(),
    userNotes: z.string().optional(),
    displayOrder: z.number().optional(),
  })).optional(),
});

const createPodcastSchema = z.object({
  name: z.string().min(1, "Podcast name is required"),
  hostName: z.string().optional(),
  coverStyle: z.string().optional(),
  episode: z.object({
    name: z.string().min(1, "Episode name is required"),
    tone: z.string().optional(),
    description: z.string().optional(),
    musicStyle: z.string().optional(),
    musicTrackId: z.string().optional(),
    voiceId: z.string().optional(),
    sections: z.array(z.object({
      title: z.string(),
      sectionNumber: z.number().optional(),
      userNotes: z.string().optional(),
      displayOrder: z.number().optional(),
    })).optional(),
  }).optional(),
});

const createEpisodeSchema = z.object({
  name: z.string().min(1, "Episode name is required"),
  tone: z.string().optional(),
  description: z.string().optional(),
  musicStyle: z.string().optional(),
  musicTrackId: z.string().optional(),
  voiceId: z.string().optional(),
  sections: z.array(z.object({
    title: z.string(),
    sectionNumber: z.number().optional(),
    userNotes: z.string().optional(),
    displayOrder: z.number().optional(),
  })).optional(),
});

const createEpisodeSectionSchema = z.object({
  title: z.string().min(1, "Section title is required"),
  sectionNumber: z.number().optional(),
  userNotes: z.string().optional(),
  displayOrder: z.number().optional(),
});

// Session user type
declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

// Auth middleware
function requireAuth(req: Request, res: Response, next: Function) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Trust proxy for production (Replit deployments)
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  // Session setup
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "podbook-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: process.env.NODE_ENV === "production" ? "lax" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      },
    })
  );

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validation = registerSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: validation.error.errors[0].message });
      }

      const { name, email, password } = validation.data;
      
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // Hash password before storing
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ 
        name, 
        email, 
        password: hashedPassword, 
        planType: "free", 
        creditsRemaining: 20 
      });
      req.session.userId = user.id;
      
      res.json({ id: user.id, name: user.name, email: user.email });
    } catch (error) {
      console.error("Register error:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const validation = loginSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: validation.error.errors[0].message });
      }

      const { email, password } = validation.data;
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Check if password is hashed (starts with $2) or plaintext (for demo user)
      const isHashed = user.password.startsWith('$2');
      const isPasswordValid = isHashed 
        ? await bcrypt.compare(password, user.password)
        : user.password === password;
      
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Rehash plaintext passwords on login for security migration
      if (!isHashed) {
        const hashedPassword = await bcrypt.hash(password, 10);
        await storage.updateUser(user.id, { password: hashedPassword });
      }

      req.session.userId = user.id;
      res.json({ id: user.id, name: user.name, email: user.email });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    // Simulated password reset
    res.json({ message: "Password reset link sent" });
  });

  // User profile routes
  app.get("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const stats = await storage.getUserStats(user.id);
      
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        planType: user.planType,
        creditsRemaining: user.creditsRemaining,
        creditsResetDate: user.creditsResetDate,
        ...stats,
      });
    } catch (error) {
      console.error("Profile error:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Dashboard route
  app.get("/api/dashboard", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const books = await storage.getBooks(user.id);
      const podcasts = await storage.getPodcasts(user.id);

      res.json({
        user: {
          id: user.id,
          name: user.name,
          creditsRemaining: user.creditsRemaining,
        },
        books: books.slice(0, 4),
        podcasts: podcasts.slice(0, 4),
      });
    } catch (error) {
      console.error("Dashboard error:", error);
      res.status(500).json({ message: "Failed to fetch dashboard" });
    }
  });

  // Books routes
  app.get("/api/books", requireAuth, async (req, res) => {
    try {
      const books = await storage.getBooks(req.session.userId!);
      res.json(books);
    } catch (error) {
      console.error("Get books error:", error);
      res.status(500).json({ message: "Failed to fetch books" });
    }
  });

  app.get("/api/books/:id", requireAuth, async (req, res) => {
    try {
      const book = await storage.getBook(req.params.id);
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }
      const chapters = await storage.getBookChapters(book.id);
      res.json({ ...book, chapters });
    } catch (error) {
      console.error("Get book error:", error);
      res.status(500).json({ message: "Failed to fetch book" });
    }
  });

  app.post("/api/books", requireAuth, async (req, res) => {
    try {
      const validation = createBookSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: validation.error.errors[0].message });
      }

      const { title, description, audience, tone, customTonePrompt, authorName, structurePreferences, status, chapters } = validation.data;
      
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Only deduct credits for full book generation (not drafts)
      const bookStatus = status || "generating";
      if (bookStatus === "generating" && user.creditsRemaining < 10) {
        return res.status(400).json({ message: "Insufficient credits" });
      }

      const book = await storage.createBook({
        userId: user.id,
        title,
        description: description || "",
        audience,
        tone,
        customTonePrompt,
        authorName,
        structurePreferences,
        status: bookStatus,
      });

      // Create chapters
      if (chapters && Array.isArray(chapters)) {
        const chapterData = chapters.map((ch, idx) => ({
          bookId: book.id,
          chapterNumber: ch.chapterNumber || idx + 1,
          title: ch.title,
          userNotes: ch.userNotes || null,
          displayOrder: ch.displayOrder || idx + 1,
        }));
        await storage.createBookChapters(chapterData);
      }

      // Deduct credits only for generating status (not drafts)
      if (bookStatus === "generating") {
        await storage.updateUser(user.id, {
          creditsRemaining: user.creditsRemaining - 10,
        });

        // Simulate generation completion for legacy flow
        setTimeout(async () => {
          await storage.updateBook(book.id, { status: "complete" });
        }, 3000);
      }

      res.json(book);
    } catch (error) {
      console.error("Create book error:", error);
      res.status(500).json({ message: "Failed to create book" });
    }
  });

  app.put("/api/books/:id", requireAuth, async (req, res) => {
    try {
      const book = await storage.updateBook(req.params.id, req.body);
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }
      res.json(book);
    } catch (error) {
      console.error("Update book error:", error);
      res.status(500).json({ message: "Failed to update book" });
    }
  });

  app.delete("/api/books/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteBook(req.params.id);
      res.json({ message: "Book deleted" });
    } catch (error) {
      console.error("Delete book error:", error);
      res.status(500).json({ message: "Failed to delete book" });
    }
  });

  // Podcasts routes
  app.get("/api/podcasts", requireAuth, async (req, res) => {
    try {
      const podcasts = await storage.getPodcasts(req.session.userId!);
      res.json(podcasts);
    } catch (error) {
      console.error("Get podcasts error:", error);
      res.status(500).json({ message: "Failed to fetch podcasts" });
    }
  });

  app.get("/api/podcasts/:id", requireAuth, async (req, res) => {
    try {
      const podcast = await storage.getPodcast(req.params.id);
      if (!podcast) {
        return res.status(404).json({ message: "Podcast not found" });
      }
      const episodes = await storage.getEpisodes(podcast.id);
      res.json({ ...podcast, episodes });
    } catch (error) {
      console.error("Get podcast error:", error);
      res.status(500).json({ message: "Failed to fetch podcast" });
    }
  });

  app.post("/api/podcasts", requireAuth, async (req, res) => {
    try {
      const validation = createPodcastSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: validation.error.errors[0].message });
      }

      const { name, hostName, coverStyle, episode } = validation.data;
      
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.creditsRemaining < 15) {
        return res.status(400).json({ message: "Insufficient credits" });
      }

      const podcast = await storage.createPodcast({
        userId: user.id,
        name,
        hostName,
        coverStyle,
      });

      // Create first episode if provided
      if (episode) {
        const newEpisode = await storage.createEpisode({
          podcastId: podcast.id,
          name: episode.name,
          tone: episode.tone,
          description: episode.description,
          musicStyle: episode.musicStyle,
          musicTrackId: episode.musicTrackId,
          voiceId: episode.voiceId,
          status: "generating",
        });

        // Create sections
        if (episode.sections && Array.isArray(episode.sections)) {
          const sectionData = episode.sections.map((s, idx) => ({
            episodeId: newEpisode.id,
            sectionNumber: s.sectionNumber || idx + 1,
            title: s.title,
            userNotes: s.userNotes || null,
            displayOrder: s.displayOrder || idx + 1,
          }));
          await storage.createEpisodeSections(sectionData);
        }

        // Simulate generation completion
        setTimeout(async () => {
          await storage.updateEpisode(newEpisode.id, { status: "complete" });
        }, 3000);
      }

      // Deduct credits
      await storage.updateUser(user.id, {
        creditsRemaining: user.creditsRemaining - 15,
      });

      res.json(podcast);
    } catch (error) {
      console.error("Create podcast error:", error);
      res.status(500).json({ message: "Failed to create podcast" });
    }
  });

  app.put("/api/podcasts/:id", requireAuth, async (req, res) => {
    try {
      const podcast = await storage.updatePodcast(req.params.id, req.body);
      if (!podcast) {
        return res.status(404).json({ message: "Podcast not found" });
      }
      res.json(podcast);
    } catch (error) {
      console.error("Update podcast error:", error);
      res.status(500).json({ message: "Failed to update podcast" });
    }
  });

  app.delete("/api/podcasts/:id", requireAuth, async (req, res) => {
    try {
      await storage.deletePodcast(req.params.id);
      res.json({ message: "Podcast deleted" });
    } catch (error) {
      console.error("Delete podcast error:", error);
      res.status(500).json({ message: "Failed to delete podcast" });
    }
  });

  // Episodes routes
  app.get("/api/podcasts/:id/episodes", requireAuth, async (req, res) => {
    try {
      const episodes = await storage.getEpisodes(req.params.id);
      res.json(episodes);
    } catch (error) {
      console.error("Get episodes error:", error);
      res.status(500).json({ message: "Failed to fetch episodes" });
    }
  });

  app.post("/api/podcasts/:id/episodes", requireAuth, async (req, res) => {
    try {
      const validation = createEpisodeSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: validation.error.errors[0].message });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.creditsRemaining < 15) {
        return res.status(400).json({ message: "Insufficient credits" });
      }

      const { sections, ...episodeData } = validation.data;
      const episode = await storage.createEpisode({
        podcastId: req.params.id,
        ...episodeData,
        status: "generating",
      });

      // Create sections if provided
      if (sections && Array.isArray(sections)) {
        const sectionData = sections.map((s, idx) => ({
          episodeId: episode.id,
          sectionNumber: s.sectionNumber || idx + 1,
          title: s.title,
          userNotes: s.userNotes || null,
          displayOrder: s.displayOrder || idx + 1,
        }));
        await storage.createEpisodeSections(sectionData);
      }

      // Deduct credits
      await storage.updateUser(user.id, {
        creditsRemaining: user.creditsRemaining - 15,
      });

      // Simulate generation completion
      setTimeout(async () => {
        await storage.updateEpisode(episode.id, { status: "complete" });
      }, 3000);

      res.json(episode);
    } catch (error) {
      console.error("Create episode error:", error);
      res.status(500).json({ message: "Failed to create episode" });
    }
  });

  // Voices routes
  app.get("/api/voices", requireAuth, async (req, res) => {
    try {
      const presetVoices = await storage.getPresetVoices();
      res.json(presetVoices);
    } catch (error) {
      console.error("Get voices error:", error);
      res.status(500).json({ message: "Failed to fetch voices" });
    }
  });

  app.get("/api/voices/custom", requireAuth, async (req, res) => {
    try {
      const customVoices = await storage.getUserVoices(req.session.userId!);
      res.json(customVoices);
    } catch (error) {
      console.error("Get custom voices error:", error);
      res.status(500).json({ message: "Failed to fetch custom voices" });
    }
  });

  // Episode update and delete
  app.put("/api/episodes/:id", requireAuth, async (req, res) => {
    try {
      const episode = await storage.updateEpisode(req.params.id, req.body);
      if (!episode) {
        return res.status(404).json({ message: "Episode not found" });
      }
      res.json(episode);
    } catch (error) {
      console.error("Update episode error:", error);
      res.status(500).json({ message: "Failed to update episode" });
    }
  });

  app.delete("/api/episodes/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteEpisode(req.params.id);
      res.json({ message: "Episode deleted" });
    } catch (error) {
      console.error("Delete episode error:", error);
      res.status(500).json({ message: "Failed to delete episode" });
    }
  });

  // Episode sections
  app.get("/api/episodes/:id/sections", requireAuth, async (req, res) => {
    try {
      const sections = await storage.getEpisodeSections(req.params.id);
      res.json(sections);
    } catch (error) {
      console.error("Get sections error:", error);
      res.status(500).json({ message: "Failed to fetch sections" });
    }
  });

  app.post("/api/episodes/:id/sections", requireAuth, async (req, res) => {
    try {
      const validation = createEpisodeSectionSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: validation.error.errors[0].message });
      }

      const section = await storage.createEpisodeSection({
        episodeId: req.params.id,
        ...validation.data,
      });
      res.json(section);
    } catch (error) {
      console.error("Create section error:", error);
      res.status(500).json({ message: "Failed to create section" });
    }
  });

  app.put("/api/sections/:id", requireAuth, async (req, res) => {
    try {
      const section = await storage.updateEpisodeSection(req.params.id, req.body);
      if (!section) {
        return res.status(404).json({ message: "Section not found" });
      }
      res.json(section);
    } catch (error) {
      console.error("Update section error:", error);
      res.status(500).json({ message: "Failed to update section" });
    }
  });

  app.delete("/api/sections/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteEpisodeSection(req.params.id);
      res.json({ message: "Section deleted" });
    } catch (error) {
      console.error("Delete section error:", error);
      res.status(500).json({ message: "Failed to delete section" });
    }
  });

  // Music routes
  app.get("/api/music/styles", requireAuth, async (req, res) => {
    const styles = [
      "Energetic", "Slow", "Uplifting", "Rhythmic", "Smooth",
      "Atmospheric", "Dreamy", "Cinematic", "Relaxed", "Vibrant",
      "Flowing", "Intense", "Soulful", "Powerful", "Gritty"
    ];
    res.json(styles);
  });

  app.get("/api/music/tracks", requireAuth, async (req, res) => {
    try {
      const style = req.query.style as string;
      if (style) {
        const tracks = await storage.getMusicTracksByStyle(style);
        res.json(tracks);
      } else {
        const tracks = await storage.getMusicTracks();
        res.json(tracks);
      }
    } catch (error) {
      console.error("Get music tracks error:", error);
      res.status(500).json({ message: "Failed to fetch music tracks" });
    }
  });

  // User profile update
  app.put("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const validation = updateProfileSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: validation.error.errors[0].message });
      }

      const user = await storage.updateUser(req.session.userId!, validation.data);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        planType: user.planType,
        creditsRemaining: user.creditsRemaining,
      });
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Password change
  app.put("/api/user/password", requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check current password
      const isPasswordValid = user.password.startsWith('$2')
        ? await bcrypt.compare(currentPassword, user.password)
        : user.password === currentPassword;

      if (!isPasswordValid) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }

      // Hash and update new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUser(user.id, { password: hashedPassword });

      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // ============= BOOKLE EXTENDED API ROUTES =============

  // Upload writing samples
  app.post("/api/books/:id/writing-samples", requireAuth, upload.array('files', 5), async (req, res) => {
    try {
      const bookId = req.params.id;
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ message: "No files uploaded" });
      }

      const samples = [];
      for (const file of files) {
        let extractedText = "";
        
        if (file.mimetype === 'text/plain') {
          extractedText = file.buffer.toString('utf-8');
        } else if (file.mimetype === 'application/pdf') {
          try {
            const pdfData = await pdfParse(file.buffer);
            extractedText = pdfData.text;
            if (!extractedText || extractedText.trim().length === 0) {
              throw new Error(`Could not extract text from "${file.originalname}". The PDF may be image-based or protected.`);
            }
          } catch (pdfError: any) {
            console.error("PDF parsing error:", pdfError);
            throw new Error(`Could not process "${file.originalname}": ${pdfError.message || 'The PDF may be corrupted or in an unsupported format.'}`);
          }
        } else if (file.mimetype.includes('wordprocessingml') || file.mimetype === 'application/msword') {
          const result = await mammoth.extractRawText({ buffer: file.buffer });
          extractedText = result.value;
        }

        // Allow more text for larger PDFs - truncate to 100k characters per file
        // This gives the AI plenty of content to analyze the writing style
        const sample = await storage.createWritingSample({
          bookId,
          fileName: file.originalname,
          fileSize: file.size,
          extractedText: extractedText.slice(0, 100000),
          analysisComplete: false,
        });
        samples.push(sample);
      }

      res.json(samples);
    } catch (error: any) {
      console.error("Upload writing samples error:", error);
      res.status(500).json({ message: error.message || "Failed to upload writing samples" });
    }
  });

  // Get writing samples for a book
  app.get("/api/books/:id/writing-samples", requireAuth, async (req, res) => {
    try {
      const samples = await storage.getWritingSamples(req.params.id);
      res.json(samples);
    } catch (error) {
      console.error("Get writing samples error:", error);
      res.status(500).json({ message: "Failed to get writing samples" });
    }
  });

  // Delete a writing sample
  app.delete("/api/writing-samples/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteWritingSample(req.params.id);
      res.json({ message: "Sample deleted" });
    } catch (error) {
      console.error("Delete writing sample error:", error);
      res.status(500).json({ message: "Failed to delete writing sample" });
    }
  });

  // Analyze writing style
  app.post("/api/books/:id/analyze-style", requireAuth, async (req, res) => {
    try {
      const bookId = req.params.id;
      const samples = await storage.getWritingSamples(bookId);
      
      if (samples.length === 0) {
        return res.status(400).json({ message: "No writing samples to analyze" });
      }

      const texts = samples
        .filter(s => s.extractedText)
        .map(s => s.extractedText!)
        .slice(0, 5);

      const analysis = await openaiService.analyzeWritingStyle(texts);
      
      await storage.updateBook(bookId, {
        writingStyleAnalysis: analysis,
        writingSamplesAnalyzed: true,
      });

      for (const sample of samples) {
        await storage.updateWritingSample(sample.id, { analysisComplete: true });
      }

      res.json({ analysis });
    } catch (error) {
      console.error("Analyze style error:", error);
      res.status(500).json({ message: "Failed to analyze writing style" });
    }
  });

  // Generate chapter outline
  app.post("/api/books/:id/generate-outline", requireAuth, async (req, res) => {
    try {
      const bookId = req.params.id;
      const book = await storage.getBook(bookId);
      
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      // Use custom tone prompt if tone is Custom, otherwise use the standard tone
      const effectiveTone = book.tone === "Custom" && book.customTonePrompt 
        ? book.customTonePrompt 
        : (book.tone || "Professional");
        
      const outline = await openaiService.generateChapterOutline(
        book.title,
        book.description,
        book.audience || "",
        effectiveTone,
        book.writingStyleAnalysis || undefined
      );

      // Clear existing chapters
      await storage.deleteBookChaptersByBookId(bookId);

      // Create new chapters
      const chapters = await storage.createBookChapters(
        outline.map((ch, idx) => ({
          bookId,
          chapterNumber: ch.chapterNumber,
          title: ch.title,
          description: ch.description,
          displayOrder: idx + 1,
          status: "pending",
        }))
      );

      await storage.updateBook(bookId, { currentStep: 3 });

      res.json(chapters);
    } catch (error) {
      console.error("Generate outline error:", error);
      res.status(500).json({ message: "Failed to generate chapter outline" });
    }
  });

  // Update chapters (for reordering, editing)
  app.put("/api/books/:id/chapters", requireAuth, async (req, res) => {
    try {
      const bookId = req.params.id;
      const { chapters } = req.body;

      // Delete existing and recreate
      await storage.deleteBookChaptersByBookId(bookId);
      
      const newChapters = await storage.createBookChapters(
        chapters.map((ch: any, idx: number) => ({
          bookId,
          chapterNumber: idx + 1,
          title: ch.title,
          description: ch.description || "",
          userNotes: ch.userNotes || null,
          displayOrder: idx + 1,
          status: ch.status || "pending",
          generatedContent: ch.generatedContent || null,
          synopsis: ch.synopsis || null,
        }))
      );

      res.json(newChapters);
    } catch (error) {
      console.error("Update chapters error:", error);
      res.status(500).json({ message: "Failed to update chapters" });
    }
  });

  // Generate book covers
  app.post("/api/books/:id/generate-covers", requireAuth, async (req, res) => {
    try {
      const bookId = req.params.id;
      const book = await storage.getBook(bookId);
      
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      const chapters = await storage.getBookChapters(bookId);
      const chapterTitles = chapters.map(ch => ch.title);

      // Use custom tone prompt if tone is Custom
      const effectiveTone = book.tone === "Custom" && book.customTonePrompt 
        ? book.customTonePrompt 
        : (book.tone || "Professional");

      // Generate cover prompts using OpenAI
      const prompts = await openaiService.generateCoverPrompts(
        book.title,
        book.description,
        book.audience || "",
        effectiveTone,
        chapterTitles,
        book.authorName || "Unknown Author"
      );

      // Delete existing covers
      await storage.deleteBookCovers(bookId);

      // Generate covers using Gemini
      const coverResults = await geminiService.generateMultipleCovers(
        prompts,
        book.title,
        book.authorName || "Anonymous"
      );

      // Save covers
      const covers = await storage.createBookCovers(
        coverResults.map(result => ({
          bookId,
          optionNumber: result.optionNumber,
          imageData: result.imageData,
          promptUsed: result.promptUsed,
        }))
      );

      await storage.updateBook(bookId, { currentStep: 4 });

      res.json(covers);
    } catch (error) {
      console.error("Generate covers error:", error);
      res.status(500).json({ message: "Failed to generate book covers" });
    }
  });

  // Get book covers
  app.get("/api/books/:id/covers", requireAuth, async (req, res) => {
    try {
      const covers = await storage.getBookCovers(req.params.id);
      res.json(covers);
    } catch (error) {
      console.error("Get covers error:", error);
      res.status(500).json({ message: "Failed to get book covers" });
    }
  });

  // Select a cover
  app.post("/api/books/:id/select-cover", requireAuth, async (req, res) => {
    try {
      const { optionNumber } = req.body;
      const bookId = req.params.id;
      
      const covers = await storage.getBookCovers(bookId);
      const selectedCover = covers.find(c => c.optionNumber === optionNumber);
      
      if (!selectedCover) {
        return res.status(404).json({ message: "Cover not found" });
      }

      await storage.updateBook(bookId, {
        selectedCoverOption: optionNumber,
        coverImageUrl: selectedCover.imageData,
        currentStep: 5,
      });

      res.json({ message: "Cover selected" });
    } catch (error) {
      console.error("Select cover error:", error);
      res.status(500).json({ message: "Failed to select cover" });
    }
  });

  // Generate a single chapter
  app.post("/api/chapters/:id/generate", requireAuth, async (req, res) => {
    try {
      const chapterId = req.params.id;
      const chapter = await storage.getBookChapter(chapterId);
      
      if (!chapter) {
        return res.status(404).json({ message: "Chapter not found" });
      }

      const book = await storage.getBook(chapter.bookId);
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      // Get previous chapter synopses
      const allChapters = await storage.getBookChapters(book.id);
      const previousChapters = allChapters
        .filter(ch => ch.displayOrder < chapter.displayOrder)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      
      const previousSynopses = previousChapters
        .filter(ch => ch.synopsis)
        .map(ch => ch.synopsis!);

      await storage.updateBookChapter(chapterId, { status: "generating" });

      // Use custom tone prompt if tone is Custom
      const effectiveTone = book.tone === "Custom" && book.customTonePrompt 
        ? book.customTonePrompt 
        : (book.tone || "Professional");

      const result = await openaiService.generateChapterContent(
        {
          title: book.title,
          authorName: book.authorName || "Anonymous",
          description: book.description,
          audience: book.audience || "",
          tone: effectiveTone,
          writingStyleAnalysis: book.writingStyleAnalysis || undefined,
        },
        chapter.title,
        chapter.description || "",
        chapter.userNotes,
        previousSynopses
      );

      const updatedChapter = await storage.updateBookChapter(chapterId, {
        generatedContent: result.content,
        synopsis: result.synopsis,
        status: "complete",
      });

      res.json(updatedChapter);
    } catch (error) {
      console.error("Generate chapter error:", error);
      res.status(500).json({ message: "Failed to generate chapter" });
    }
  });

  // Start generating all chapters (background task)
  app.post("/api/books/:id/generate-all-chapters", requireAuth, async (req, res) => {
    try {
      const bookId = req.params.id;
      const book = await storage.getBook(bookId);
      
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      const chapters = await storage.getBookChapters(bookId);
      
      // Mark book as generating
      await storage.updateBook(bookId, { status: "generating" });

      // Start generation in background
      (async () => {
        try {
          for (const chapter of chapters.sort((a, b) => a.displayOrder - b.displayOrder)) {
            if (chapter.status === "complete" && chapter.generatedContent) continue;

            const allChapters = await storage.getBookChapters(bookId);
            const previousChapters = allChapters
              .filter(ch => ch.displayOrder < chapter.displayOrder)
              .sort((a, b) => a.displayOrder - b.displayOrder);
            
            const previousSynopses = previousChapters
              .filter(ch => ch.synopsis)
              .map(ch => ch.synopsis!);

            await storage.updateBookChapter(chapter.id, { status: "generating" });

            // Use custom tone prompt if tone is Custom
            const effectiveTone = book.tone === "Custom" && book.customTonePrompt 
              ? book.customTonePrompt 
              : (book.tone || "Professional");

            const result = await openaiService.generateChapterContent(
              {
                title: book.title,
                authorName: book.authorName || "Anonymous",
                description: book.description,
                audience: book.audience || "",
                tone: effectiveTone,
                writingStyleAnalysis: book.writingStyleAnalysis || undefined,
              },
              chapter.title,
              chapter.description || "",
              chapter.userNotes,
              previousSynopses
            );

            await storage.updateBookChapter(chapter.id, {
              generatedContent: result.content,
              synopsis: result.synopsis,
              status: "complete",
            });
          }

          await storage.updateBook(bookId, { status: "complete" });
        } catch (error) {
          console.error("Background generation error:", error);
          await storage.updateBook(bookId, { status: "draft" });
        }
      })();

      res.json({ message: "Chapter generation started" });
    } catch (error) {
      console.error("Start generation error:", error);
      res.status(500).json({ message: "Failed to start chapter generation" });
    }
  });

  // Update book settings (style, text size)
  app.put("/api/books/:id/settings", requireAuth, async (req, res) => {
    try {
      const { styleTemplate, textSize, authorName } = req.body;
      const book = await storage.updateBook(req.params.id, {
        styleTemplate,
        textSize,
        authorName,
      });
      res.json(book);
    } catch (error) {
      console.error("Update settings error:", error);
      res.status(500).json({ message: "Failed to update book settings" });
    }
  });

  // Update chapter content
  app.put("/api/chapters/:id/content", requireAuth, async (req, res) => {
    try {
      const { title, generatedContent } = req.body;
      const chapter = await storage.updateBookChapter(req.params.id, {
        title,
        generatedContent,
      });
      res.json(chapter);
    } catch (error) {
      console.error("Update chapter content error:", error);
      res.status(500).json({ message: "Failed to update chapter content" });
    }
  });

  // Export book as plain text (for PDF/EPUB client-side generation)
  app.get("/api/books/:id/export", requireAuth, async (req, res) => {
    try {
      const bookId = req.params.id;
      const book = await storage.getBook(bookId);
      
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      const chapters = await storage.getBookChapters(bookId);
      
      const exportData = {
        title: book.title,
        author: book.authorName || "Anonymous",
        description: book.description,
        coverImageUrl: book.coverImageUrl,
        styleTemplate: book.styleTemplate || "modern",
        textSize: book.textSize || "medium",
        chapters: chapters.map(ch => ({
          number: ch.chapterNumber,
          title: ch.title,
          content: ch.generatedContent || "",
        })),
      };

      res.json(exportData);
    } catch (error) {
      console.error("Export book error:", error);
      res.status(500).json({ message: "Failed to export book" });
    }
  });

  return httpServer;
}
