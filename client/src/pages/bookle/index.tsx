import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, BookOpen, Search, Clock, ArrowUpDown, MoreVertical, Trash2, Download, FileText, FileCode, FileType, File } from "lucide-react";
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
import type { Book } from "@shared/schema";

const sortOptions = [
  { value: "updated", label: "Latest Update" },
  { value: "name-asc", label: "Book Name (A-Z)" },
  { value: "name-desc", label: "Book Name (Z-A)" },
  { value: "created-desc", label: "Date Created (Newest)" },
  { value: "created-asc", label: "Date Created (Oldest)" },
];

function BookCard({ book }: { book: Book }) {
  const { toast } = useToast();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  const statusColors = {
    creating: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
    draft: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    generating: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    complete: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  };

  const bookLink = `/bookle/edit/${book.id}`;
  const safeFilename = book.title.replace(/[^a-z0-9]/gi, '_');

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/books/${book.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      toast({ title: "Book deleted successfully" });
    },
    onError: () => {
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
        // EPUB spec requires mimetype to be uncompressed and first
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
      <Card className="group cursor-pointer hover-elevate transition-all-smooth h-full relative" data-testid={`card-book-${book.id}`}>
        <Link href={bookLink} data-testid={`link-book-${book.id}`}>
          <div className="aspect-[3/4] relative overflow-hidden rounded-t-md bg-gradient-to-br from-violet-500/20 to-purple-600/20">
            {book.coverImageUrl ? (
              <img 
                src={book.coverImageUrl} 
                alt={book.title} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <BookOpen className="w-12 h-12 text-primary/40" />
              </div>
            )}
            <Badge 
              className={`absolute top-2 left-2 ${statusColors[book.status as keyof typeof statusColors] || statusColors.draft}`}
              data-testid={`badge-book-status-${book.id}`}
            >
              {book.status}
            </Badge>
          </div>
          <CardContent className="p-4">
            <h3 className="font-semibold truncate group-hover:text-primary transition-colors" data-testid={`text-book-title-${book.id}`}>
              {book.title}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1" data-testid={`text-book-date-${book.id}`}>
              <Clock className="w-3 h-3" />
              {new Date(book.updatedAt).toLocaleDateString()}
            </p>
          </CardContent>
        </Link>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => e.stopPropagation()}
              data-testid={`button-book-menu-${book.id}`}
            >
              <MoreVertical className="w-4 h-4" />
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

function EmptyState() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[400px]">
      <div className="text-center max-w-md mx-auto px-4">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <BookOpen className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-xl font-semibold mb-2">You haven't created any books yet</h2>
        <p className="text-muted-foreground mb-6">
          Create your first AI-generated book in minutes!
        </p>
        <Link href="/bookle/new">
          <Button data-testid="button-create-first-book">
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Book
          </Button>
        </Link>
      </div>
    </div>
  );
}

function BooksPageSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="flex gap-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-10 flex-1 max-w-md" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="aspect-[3/4] rounded-md" />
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

  if (isLoading) {
    return <BooksPageSkeleton />;
  }

  // Filter out books that are still in the creation wizard ("creating" status)
  const filteredBooks = (books || [])
    .filter((book) => book.status !== "creating")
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

  // Only show empty state when there are no visible books (not counting those in creation)
  // Don't show empty state when search has no results - that's a different message
  const hasAnyBooks = (books || []).some((book) => book.status !== "creating");
  
  if (!books || !hasAnyBooks) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Your Books</h1>
          <Link href="/bookle/new">
            <Button data-testid="button-new-book">
              <Plus className="w-4 h-4 mr-2" />
              New Book
            </Button>
          </Link>
        </div>
        <EmptyState />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Your Books</h1>
        <Link href="/bookle/new">
          <Button data-testid="button-new-book">
            <Plus className="w-4 h-4 mr-2" />
            New Book
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-4">
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-48" data-testid="select-sort">
            <ArrowUpDown className="w-4 h-4 mr-2" />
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

        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search books..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search"
          />
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="text-center py-12">
          <Search className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="font-medium mb-1">No results found for "{searchQuery}"</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Try adjusting your search or browse all items
          </p>
          <Button variant="outline" onClick={() => setSearchQuery("")} data-testid="button-clear-search">
            Clear Search
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}
