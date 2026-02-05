import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, BookOpen, Search, Clock, ArrowUpDown, MoreVertical, Trash2, Download, FileText, FileCode, FileType, File, Sparkles, Zap, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { jsPDF } from "jspdf";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import JSZip from "jszip";
import type { Book, User } from "@shared/schema";

const sortOptions = [
  { value: "updated", label: "Recently Updated" },
  { value: "name-asc", label: "Name (A-Z)" },
  { value: "name-desc", label: "Name (Z-A)" },
  { value: "created-desc", label: "Newest First" },
  { value: "created-asc", label: "Oldest First" },
];

const statusConfig = {
  creating: { bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-600 dark:text-slate-400", label: "Creating" },
  draft: { bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-700 dark:text-amber-400", label: "Draft" },
  generating: { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-400", label: "Generating" },
  complete: { bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-700 dark:text-emerald-400", label: "Complete" },
};

function BookCard({ book }: { book: Book }) {
  const { toast } = useToast();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  const status = statusConfig[book.status as keyof typeof statusConfig] || statusConfig.draft;
  const bookLink = `/bookle/edit/${book.id}`;
  const safeFilename = book.title.replace(/[^a-z0-9]/gi, '_');

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/books/${book.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to delete");
      }
      return response.json();
    },
    onSuccess: () => {
      setShowDeleteDialog(false);
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      toast({ title: "Book deleted successfully" });
    },
    onError: (error) => {
      console.error("Delete error:", error);
      toast({ title: "Failed to delete book", variant: "destructive" });
    },
  });

  const handleExport = async (format: string) => {
    toast({ title: `Preparing ${format.toUpperCase()} export...` });
    
    try {
      const response = await fetch(`/api/books/${book.id}/export`, { credentials: 'include' });
      const exportData = await response.json();
      
      if (format === 'txt') {
        let content = `${exportData.title}\nby ${exportData.author}\n\n${'='.repeat(50)}\n\n`;
        for (const chapter of exportData.chapters) {
          content += `Chapter ${chapter.number}: ${chapter.title}\n\n${chapter.content}\n\n${'-'.repeat(30)}\n\n`;
        }
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFilename}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast({ title: `Exported as TXT` });
      } else if (format === 'html') {
        let html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${exportData.title}</title>
<style>body{font-family:Georgia,serif;max-width:800px;margin:0 auto;padding:40px;line-height:1.8}h1{text-align:center}h2{margin-top:40px;border-bottom:1px solid #ddd;padding-bottom:10px}p{text-indent:1.5em;margin:0 0 1em 0}.author{text-align:center;color:#666;margin-bottom:40px}</style></head>
<body><h1>${exportData.title}</h1><p class="author">by ${exportData.author}</p>`;
        for (const chapter of exportData.chapters) {
          html += `<h2>Chapter ${chapter.number}: ${chapter.title}</h2>`;
          html += chapter.content.split('\n\n').filter((p: string) => p.trim()).map((p: string) => `<p>${p}</p>`).join('');
        }
        html += `</body></html>`;
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFilename}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast({ title: `Exported as HTML` });
      } else if (format === 'pdf') {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 20;
        let yPos = 30;
        doc.setFontSize(24);
        doc.text(exportData.title, pageWidth / 2, yPos, { align: 'center' });
        yPos += 15;
        doc.setFontSize(14);
        doc.setTextColor(100);
        doc.text(`by ${exportData.author}`, pageWidth / 2, yPos, { align: 'center' });
        doc.setTextColor(0);
        yPos += 30;
        for (const chapter of exportData.chapters) {
          if (yPos > 250) { doc.addPage(); yPos = 30; }
          doc.setFontSize(16);
          doc.text(`Chapter ${chapter.number}: ${chapter.title}`, margin, yPos);
          yPos += 15;
          doc.setFontSize(11);
          const lines = doc.splitTextToSize(chapter.content, pageWidth - margin * 2);
          for (const line of lines) {
            if (yPos > 280) { doc.addPage(); yPos = 30; }
            doc.text(line, margin, yPos);
            yPos += 7;
          }
          yPos += 15;
        }
        doc.save(`${safeFilename}.pdf`);
        toast({ title: `Exported as PDF` });
      } else if (format === 'doc') {
        const children: Paragraph[] = [
          new Paragraph({ text: exportData.title, heading: HeadingLevel.TITLE, alignment: 'center' as any }),
          new Paragraph({ children: [new TextRun({ text: `by ${exportData.author}`, color: "666666" })], alignment: 'center' as any }),
          new Paragraph({ text: "" })
        ];
        for (const chapter of exportData.chapters) {
          children.push(new Paragraph({ text: `Chapter ${chapter.number}: ${chapter.title}`, heading: HeadingLevel.HEADING_1 }));
          const paragraphs = chapter.content.split('\n\n').filter((p: string) => p.trim());
          for (const para of paragraphs) {
            children.push(new Paragraph({ text: para }));
          }
          children.push(new Paragraph({ text: "" }));
        }
        const docFile = new Document({ sections: [{ children }] });
        const blob = await Packer.toBlob(docFile);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFilename}.docx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast({ title: `Exported as DOCX` });
      } else if (format === 'epub') {
        const zip = new JSZip();
        zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
        zip.folder("META-INF")?.file("container.xml", `<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
        let manifest = '', spine = '', tocItems = '';
        for (let i = 0; i < exportData.chapters.length; i++) {
          const chapter = exportData.chapters[i];
          const chapterContent = `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter ${chapter.number}</title></head><body><h1>Chapter ${chapter.number}: ${chapter.title}</h1>${chapter.content.split('\n\n').map((p: string) => `<p>${p}</p>`).join('')}</body></html>`;
          zip.folder("OEBPS")?.file(`chapter${i + 1}.xhtml`, chapterContent);
          manifest += `<item id="chapter${i + 1}" href="chapter${i + 1}.xhtml" media-type="application/xhtml+xml"/>`;
          spine += `<itemref idref="chapter${i + 1}"/>`;
          tocItems += `<li><a href="chapter${i + 1}.xhtml">Chapter ${chapter.number}: ${chapter.title}</a></li>`;
        }
        zip.folder("OEBPS")?.file("content.opf", `<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:${crypto.randomUUID()}</dc:identifier><dc:title>${exportData.title}</dc:title><dc:creator>${exportData.author}</dc:creator><dc:language>en</dc:language><meta property="dcterms:modified">${new Date().toISOString().split('.')[0]}Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${manifest}</manifest><spine>${spine}</spine></package>`);
        zip.folder("OEBPS")?.file("nav.xhtml", `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Table of Contents</title></head><body><nav epub:type="toc"><h1>Table of Contents</h1><ol>${tocItems}</ol></nav></body></html>`);
        const blob = await zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFilename}.epub`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast({ title: `Exported as EPUB` });
      }
    } catch (error) {
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  return (
    <>
      <Card className="group cursor-pointer h-full relative border-border hover-elevate" data-testid={`card-book-${book.id}`}>
        <Link href={bookLink} data-testid={`link-book-${book.id}`}>
          <div className="aspect-[3/4] relative overflow-hidden rounded-t-lg bg-gradient-to-br from-primary/10 via-violet-500/10 to-purple-500/10">
            {book.coverImageUrl ? (
              <img 
                src={book.coverImageUrl} 
                alt={book.title} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-16 rounded-2xl bg-card/80 backdrop-blur flex items-center justify-center">
                  <BookOpen className="w-7 h-7 text-primary/60" />
                </div>
              </div>
            )}
            <Badge 
              className={`absolute top-3 left-3 ${status.bg} ${status.text} border-0 font-medium text-xs`}
              data-testid={`badge-book-status-${book.id}`}
            >
              {status.label}
            </Badge>
          </div>
          <CardContent className="p-4">
            <h3 className="font-semibold text-[15px] truncate group-hover:text-primary transition-colors" data-testid={`text-book-title-${book.id}`}>
              {book.title}
            </h3>
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5" data-testid={`text-book-date-${book.id}`}>
              <Clock className="w-3 h-3" />
              {new Date(book.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </CardContent>
        </Link>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="secondary" 
              size="icon" 
              className="absolute top-3 right-3 bg-background/90 hover:bg-background border border-border shadow-md opacity-70 group-hover:opacity-100 transition-all"
              onClick={(e) => e.stopPropagation()}
              data-testid={`button-book-menu-${book.id}`}
            >
              <MoreVertical className="w-4 h-4 text-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger data-testid={`menu-export-${book.id}`}>
                <Download className="w-4 h-4 mr-2" />
                Export
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onClick={() => handleExport('pdf')} data-testid={`menu-export-pdf-${book.id}`}>
                  <File className="w-4 h-4 mr-2" />
                  PDF Document
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('epub')} data-testid={`menu-export-epub-${book.id}`}>
                  <FileText className="w-4 h-4 mr-2" />
                  EPUB Ebook
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('doc')} data-testid={`menu-export-doc-${book.id}`}>
                  <FileType className="w-4 h-4 mr-2" />
                  Word Document
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('txt')} data-testid={`menu-export-txt-${book.id}`}>
                  <FileText className="w-4 h-4 mr-2" />
                  Text File
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('html')} data-testid={`menu-export-html-${book.id}`}>
                  <FileCode className="w-4 h-4 mr-2" />
                  HTML File
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => setShowDeleteDialog(true)}
              className="text-destructive focus:text-destructive"
              data-testid={`menu-delete-book-${book.id}`}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Card>
      
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{book.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your book and all its chapters.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid={`button-cancel-delete-${book.id}`}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteMutation.mutate()}
              className="bg-destructive text-destructive-foreground"
              data-testid={`button-confirm-delete-${book.id}`}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function WelcomeSection({ userName }: { userName?: string }) {
  const firstName = userName?.split(' ')[0] || 'there';
  
  return (
    <Card className="border-border bg-gradient-to-br from-primary/5 via-violet-500/5 to-purple-500/5">
      <CardContent className="p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight mb-2">
              Welcome back, {firstName}
            </h1>
            <p className="text-muted-foreground max-w-lg">
              Ready to create something amazing? Start a new book or continue working on your drafts.
            </p>
          </div>
          <Link href="/bookle/new">
            <Button size="lg" className="h-12 px-6 shrink-0" data-testid="button-create-book-welcome">
              <Sparkles className="w-4 h-4 mr-2" />
              Create New Book
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState({ userName }: { userName?: string }) {
  const firstName = userName?.split(' ')[0] || 'there';
  
  return (
    <div className="flex-1 flex items-center justify-center min-h-[400px]">
      <div className="text-center max-w-lg mx-auto px-6">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center mx-auto mb-6">
          <Sparkles className="w-9 h-9 text-primary" />
        </div>
        <h2 className="text-2xl font-semibold mb-3">Welcome to Podbook, {firstName}!</h2>
        <p className="text-muted-foreground mb-8 leading-relaxed">
          You're all set to create your first AI-generated book. Just describe your idea and we'll handle the rest.
        </p>
        <Link href="/bookle/new">
          <Button size="lg" className="h-12 px-6" data-testid="button-create-first-book">
            <Sparkles className="w-4 h-4 mr-2" />
            Create Your First Book
          </Button>
        </Link>
        
        <div className="mt-12 grid grid-cols-3 gap-6 text-left">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-medium text-sm">AI-Powered</h3>
            <p className="text-xs text-muted-foreground">Generate complete chapters in seconds</p>
          </div>
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-medium text-sm">Your Voice</h3>
            <p className="text-xs text-muted-foreground">Upload samples to match your style</p>
          </div>
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Crown className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-medium text-sm">Pro Quality</h3>
            <p className="text-xs text-muted-foreground">Export to PDF, EPUB, and more</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function BooksPageSkeleton() {
  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="flex gap-4">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-10 flex-1 max-w-sm" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="aspect-[3/4] rounded-lg" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BookleLibraryPage() {
  const [sortBy, setSortBy] = useState("updated");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: books, isLoading } = useQuery<Book[]>({
    queryKey: ["/api/books"],
  });

  const { data: user } = useQuery<User>({
    queryKey: ["/api/user/profile"],
  });

  if (isLoading) {
    return <BooksPageSkeleton />;
  }

  const visibleBooks = (books || []).filter((book) => book.status !== "creating");
  
  const filteredBooks = visibleBooks
    .filter((book) =>
      book.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return a.title.localeCompare(b.title);
        case "name-desc":
          return b.title.localeCompare(a.title);
        case "created-desc":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "created-asc":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

  const hasAnyBooks = visibleBooks.length > 0;
  
  // Empty state for new users
  if (!hasAnyBooks) {
    return (
      <div className="p-6 lg:p-8">
        <EmptyState userName={user?.name} />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-8">
      {/* Welcome header */}
      <WelcomeSection userName={user?.name} />

      {/* Library section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-lg font-semibold">Your Library</h2>
          
          <div className="flex flex-wrap gap-3">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-44 bg-card" data-testid="select-sort">
                <ArrowUpDown className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value} data-testid={`select-option-${option.value}`}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search books..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-card"
                data-testid="input-search"
              />
            </div>
          </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-2">No results found</h3>
            <p className="text-muted-foreground mb-6">
              No books match "{searchQuery}"
            </p>
            <Button variant="outline" onClick={() => setSearchQuery("")} data-testid="button-clear-search">
              Clear Search
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {filteredBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
