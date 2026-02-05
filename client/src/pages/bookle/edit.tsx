import { useState, useEffect, useCallback } from "react";
import { useLocation, Link, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Save,
  Download,
  Image,
  ArrowLeft,
  Loader2,
  Check,
  BookOpen,
  RefreshCw,
  ChevronDown,
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Eye,
  Edit3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { jsPDF } from "jspdf";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, convertInchesToTwip } from "docx";
import JSZip from "jszip";
import { marked } from "marked";
import type { Book, BookChapter, BookCover } from "@shared/schema";

const styleTemplates = [
  { value: "classic", label: "Classic", font: "Georgia, serif", headingFont: "Georgia, serif", pdfFont: "times", textColor: "#000000" },
  { value: "modern", label: "Modern", font: "Inter, sans-serif", headingFont: "Inter, sans-serif", pdfFont: "helvetica", textColor: "#000000" },
  { value: "elegant", label: "Elegant", font: "Garamond, Palatino, serif", headingFont: "Garamond, Palatino, serif", pdfFont: "times", textColor: "#333333" },
  { value: "minimal", label: "Minimal", font: "Open Sans, Arial, sans-serif", headingFont: "Open Sans, Arial, sans-serif", pdfFont: "helvetica", textColor: "#444444" },
];

const textSizes = [
  { value: "small", label: "Small", multiplier: 0.85 },
  { value: "medium", label: "Medium", multiplier: 1 },
  { value: "large", label: "Large", multiplier: 1.2 },
];

const baseFontSizes = {
  h1: 28,
  h2: 22,
  h3: 18,
  body: 12,
  lineHeight: 1.6,
};

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/^### (.+)$/gm, '$1')
    .replace(/^## (.+)$/gm, '$1')
    .replace(/^# (.+)$/gm, '$1')
    .replace(/^- (.+)$/gm, '  • $1')
    .replace(/^\d+\. (.+)$/gm, '  $1')
    .replace(/^> (.+)$/gm, '  "$1"')
    .replace(/---/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

function markdownToHtml(text: string): string {
  return marked.parse(text, { async: false }) as string;
}

interface DocxTextElement {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

function parseMarkdownForDocx(content: string, templateColor: string, bodySize: number, sizeMultiplier: number): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  const lines = content.split('\n');
  let inList = false;
  let listType: 'bullet' | 'number' | null = null;
  let listCounter = 0;
  
  const h1Size = Math.round(baseFontSizes.h1 * sizeMultiplier);
  const h2Size = Math.round(baseFontSizes.h2 * sizeMultiplier);
  const h3Size = Math.round(baseFontSizes.h3 * sizeMultiplier);
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    
    if (!trimmedLine) {
      if (inList) {
        inList = false;
        listType = null;
        listCounter = 0;
      }
      continue;
    }
    
    if (trimmedLine.startsWith('### ')) {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ 
          text: trimmedLine.slice(4), 
          bold: true, 
          size: h3Size * 2,
          color: templateColor.replace('#', '')
        })],
        spacing: { before: 240, after: 120 },
      }));
    } else if (trimmedLine.startsWith('## ')) {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ 
          text: trimmedLine.slice(3), 
          bold: true, 
          size: h2Size * 2,
          color: templateColor.replace('#', '')
        })],
        spacing: { before: 240, after: 120 },
      }));
    } else if (trimmedLine.startsWith('# ')) {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ 
          text: trimmedLine.slice(2), 
          bold: true, 
          size: h1Size * 2,
          color: templateColor.replace('#', '')
        })],
        spacing: { before: 240, after: 120 },
      }));
    } else if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
      paragraphs.push(new Paragraph({
        children: parseInlineMarkdown(trimmedLine.slice(2), templateColor, bodySize),
        bullet: { level: 0 },
      }));
      inList = true;
      listType = 'bullet';
    } else if (/^\d+\. /.test(trimmedLine)) {
      listCounter++;
      const listText = trimmedLine.replace(/^\d+\. /, '');
      paragraphs.push(new Paragraph({
        children: [
          new TextRun({ text: `${listCounter}. `, bold: true, size: bodySize * 2, color: templateColor.replace('#', '') }),
          ...parseInlineMarkdown(listText, templateColor, bodySize)
        ],
        indent: { left: convertInchesToTwip(0.25) },
        spacing: { after: 60 },
      }));
      inList = true;
      listType = 'number';
    } else if (trimmedLine.startsWith('> ')) {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ 
          text: trimmedLine.slice(2), 
          italics: true, 
          size: bodySize * 2,
          color: templateColor.replace('#', '')
        })],
        indent: { left: convertInchesToTwip(0.5) },
        spacing: { before: 120, after: 120 },
      }));
    } else if (trimmedLine === '---') {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ text: '―'.repeat(30), color: "CCCCCC" })],
        alignment: AlignmentType.CENTER,
      }));
    } else {
      paragraphs.push(new Paragraph({
        children: parseInlineMarkdown(trimmedLine, templateColor, bodySize),
        spacing: { after: 120 },
      }));
    }
  }
  
  return paragraphs;
}

function parseInlineMarkdown(text: string, color: string, size: number): TextRun[] {
  const runs: TextRun[] = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|([^*]+))/g;
  let match;
  
  while ((match = regex.exec(text)) !== null) {
    if (match[2]) {
      runs.push(new TextRun({ text: match[2], bold: true, size: size * 2, color: color.replace('#', '') }));
    } else if (match[3]) {
      runs.push(new TextRun({ text: match[3], italics: true, size: size * 2, color: color.replace('#', '') }));
    } else if (match[4]) {
      runs.push(new TextRun({ text: match[4], size: size * 2, color: color.replace('#', '') }));
    }
  }
  
  return runs.length > 0 ? runs : [new TextRun({ text, size: size * 2, color: color.replace('#', '') })];
}

interface BookWithChapters extends Book {
  chapters: BookChapter[];
}

export default function BookEditorPage() {
  const params = useParams<{ id: string }>();
  const bookId = params.id;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [styleTemplate, setStyleTemplate] = useState("modern");
  const [textSize, setTextSize] = useState("medium");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<Record<string, string>>({});
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [selectedCoverOption, setSelectedCoverOption] = useState<number | null>(null);
  const [editorMode, setEditorMode] = useState<Record<string, "write" | "preview">>({});
  const [textareaRefs] = useState<Record<string, HTMLTextAreaElement | null>>({});

  const { data: book, isLoading: bookLoading, refetch: refetchBook } = useQuery<BookWithChapters>({
    queryKey: ["/api/books", bookId],
    refetchInterval: (query) => {
      const bookData = query.state.data;
      if (bookData?.status === "generating") return 3000;
      return false;
    },
  });

  const { data: covers } = useQuery<BookCover[]>({
    queryKey: ["/api/books", bookId, "covers"],
  });

  useEffect(() => {
    if (book) {
      setStyleTemplate(book.styleTemplate || "modern");
      setTextSize(book.textSize || "medium");
      setSelectedCoverOption(book.selectedCoverOption || null);
    }
  }, [book]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: { styleTemplate?: string; textSize?: string }) => {
      return apiRequest("PUT", `/api/books/${bookId}/settings`, settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
    },
  });

  const updateChapterMutation = useMutation({
    mutationFn: async ({ chapterId, content }: { chapterId: string; content: string }) => {
      return apiRequest("PUT", `/api/chapters/${chapterId}/content`, { generatedContent: content });
    },
    onSuccess: () => {
      setSaveStatus("saved");
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
    },
  });

  const selectCoverMutation = useMutation({
    mutationFn: async (optionNumber: number) => {
      return apiRequest("POST", `/api/books/${bookId}/select-cover`, { optionNumber });
    },
    onSuccess: () => {
      setShowCoverModal(false);
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
      toast({ title: "Cover updated!" });
    },
  });

  const regenerateChapterMutation = useMutation({
    mutationFn: async (chapterId: string) => {
      return apiRequest("POST", `/api/chapters/${chapterId}/generate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
      toast({ title: "Chapter regenerated!" });
    },
  });

  const handleStyleChange = (value: string) => {
    setStyleTemplate(value);
    updateSettingsMutation.mutate({ styleTemplate: value });
  };

  const handleSizeChange = (value: string) => {
    setTextSize(value);
    updateSettingsMutation.mutate({ textSize: value });
  };

  const handleContentEdit = (chapterId: string, content: string) => {
    setEditedContent(prev => ({ ...prev, [chapterId]: content }));
    setSaveStatus("unsaved");
  };

  const handleSave = async () => {
    setSaveStatus("saving");
    try {
      const entries = Object.entries(editedContent);
      for (const [chapterId, content] of entries) {
        await updateChapterMutation.mutateAsync({ chapterId, content });
      }
      setEditedContent({});
      setSaveStatus("saved");
      toast({ title: "Changes saved!" });
    } catch (error) {
      setSaveStatus("unsaved");
      toast({ title: "Failed to save changes", variant: "destructive" });
    }
  };

  const scrollToChapter = (chapterId: string) => {
    const element = document.getElementById(`chapter-${chapterId}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const getStyleConfig = () => {
    const template = styleTemplates.find(t => t.value === styleTemplate) || styleTemplates[1];
    const size = textSizes.find(s => s.value === textSize) || textSizes[1];
    return { template, size };
  };

  const { template, size } = getStyleConfig();

  // Markdown toolbar helper
  const insertMarkdown = (chapterId: string, prefix: string, suffix: string = "") => {
    const textarea = textareaRefs[chapterId];
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const content = editedContent[chapterId] ?? "";
    const selectedText = content.substring(start, end);
    const newContent = content.substring(0, start) + prefix + selectedText + suffix + content.substring(end);
    
    handleContentEdit(chapterId, newContent);
    
    // Reset cursor position after the inserted text
    setTimeout(() => {
      textarea.focus();
      const newPos = start + prefix.length + selectedText.length + suffix.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };

  const getChapterMode = (chapterId: string) => editorMode[chapterId] || "write";
  const setChapterMode = (chapterId: string, mode: "write" | "preview") => {
    setEditorMode(prev => ({ ...prev, [chapterId]: mode }));
  };

  const handleExport = async (format: string) => {
    if (!book) return;
    
    toast({ title: `Preparing ${format.toUpperCase()} export...` });
    
    try {
      const response = await fetch(`/api/books/${bookId}/export`, {
        credentials: 'include',
      });
      const exportData = await response.json();
      const safeFilename = exportData.title.replace(/[^a-z0-9]/gi, '_');
      
      const templateConfig = styleTemplates.find(t => t.value === exportData.styleTemplate) || styleTemplates[1];
      const sizeConfig = textSizes.find(s => s.value === exportData.textSize) || textSizes[1];
      const sizeMultiplier = sizeConfig.multiplier;
      
      if (format === 'txt') {
        let content = `${exportData.title}\n`;
        content += `by ${exportData.author}\n\n`;
        content += `${'='.repeat(50)}\n\n`;
        
        for (const chapter of exportData.chapters) {
          content += `Chapter ${chapter.number}: ${chapter.title}\n\n`;
          content += `${stripMarkdown(chapter.content)}\n\n`;
          content += `${'-'.repeat(30)}\n\n`;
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
        
        toast({ title: `Book exported as TXT successfully!` });
      } else if (format === 'html') {
        const h1Size = baseFontSizes.h1 * sizeMultiplier;
        const h2Size = baseFontSizes.h2 * sizeMultiplier;
        const bodySize = baseFontSizes.body * sizeMultiplier;
        
        let html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${exportData.title}</title>
  <style>
    body { 
      font-family: ${templateConfig.font}; 
      max-width: 800px; 
      margin: 0 auto; 
      padding: 40px; 
      line-height: ${baseFontSizes.lineHeight}; 
      font-size: ${bodySize}pt;
      color: ${templateConfig.textColor};
    }
    h1 { 
      text-align: center; 
      margin-bottom: 10px; 
      font-family: ${templateConfig.headingFont};
      font-size: ${h1Size}pt;
      font-weight: bold;
    }
    .author { text-align: center; color: #666; margin-bottom: 40px; }
    h2 { 
      margin-top: 40px; 
      border-bottom: 1px solid #ddd; 
      padding-bottom: 10px;
      font-family: ${templateConfig.headingFont};
      font-size: ${h2Size}pt;
      font-weight: bold;
    }
    h3 { font-size: ${baseFontSizes.h3 * sizeMultiplier}pt; font-weight: bold; }
    p { margin: 0 0 1em 0; }
    strong { font-weight: bold; }
    em { font-style: italic; }
    blockquote { 
      border-left: 3px solid #ddd; 
      padding-left: 1em; 
      margin: 1em 0; 
      font-style: italic; 
      color: #555;
    }
    ul, ol { margin: 1em 0; padding-left: 2em; }
    li { margin: 0.5em 0; }
  </style>
</head>
<body>
  <h1>${exportData.title}</h1>
  <p class="author">by ${exportData.author}</p>
`;
        
        for (const chapter of exportData.chapters) {
          html += `  <h2>Chapter ${chapter.number}: ${chapter.title}</h2>\n`;
          html += `  ${markdownToHtml(chapter.content)}\n`;
        }
        
        html += `</body>\n</html>`;
        
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFilename}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ title: `Book exported as HTML successfully!` });
      } else if (format === 'pdf') {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 20;
        const bodySize = Math.round(baseFontSizes.body * sizeMultiplier);
        const lineHeight = Math.round(7 * sizeMultiplier);
        let yPos = 30;
        
        doc.setFont(templateConfig.pdfFont);
        
        const hexToRgb = (hex: string) => {
          const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
          return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
          } : { r: 0, g: 0, b: 0 };
        };
        const textColor = hexToRgb(templateConfig.textColor);
        
        doc.setFontSize(Math.round(baseFontSizes.h1 * sizeMultiplier));
        doc.setTextColor(textColor.r, textColor.g, textColor.b);
        doc.text(exportData.title, pageWidth / 2, yPos, { align: 'center' });
        yPos += 15;
        
        doc.setFontSize(14);
        doc.setTextColor(100);
        doc.text(`by ${exportData.author}`, pageWidth / 2, yPos, { align: 'center' });
        doc.setTextColor(textColor.r, textColor.g, textColor.b);
        yPos += 30;
        
        for (const chapter of exportData.chapters) {
          if (yPos > 250) {
            doc.addPage();
            yPos = 30;
          }
          
          doc.setFontSize(Math.round(baseFontSizes.h2 * sizeMultiplier));
          doc.setFont(templateConfig.pdfFont, 'bold');
          doc.text(`Chapter ${chapter.number}: ${chapter.title}`, margin, yPos);
          yPos += 15;
          
          doc.setFont(templateConfig.pdfFont, 'normal');
          doc.setFontSize(bodySize);
          
          const cleanContent = stripMarkdown(chapter.content);
          const lines = doc.splitTextToSize(cleanContent, pageWidth - margin * 2);
          
          for (const line of lines) {
            if (yPos > 280) {
              doc.addPage();
              yPos = 30;
            }
            doc.text(line, margin, yPos);
            yPos += lineHeight;
          }
          yPos += 15;
        }
        
        doc.save(`${safeFilename}.pdf`);
        toast({ title: `Book exported as PDF successfully!` });
      } else if (format === 'doc') {
        const children: Paragraph[] = [];
        const bodySize = Math.round(baseFontSizes.body * sizeMultiplier);
        const h1Size = Math.round(baseFontSizes.h1 * sizeMultiplier);
        const templateColor = templateConfig.textColor;
        
        children.push(
          new Paragraph({
            children: [new TextRun({ 
              text: exportData.title, 
              bold: true, 
              size: h1Size * 2,
              color: templateColor.replace('#', '')
            })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [new TextRun({ text: `by ${exportData.author}`, color: "666666", size: 24 })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),
          new Paragraph({ text: "" })
        );
        
        for (const chapter of exportData.chapters) {
          children.push(
            new Paragraph({
              children: [new TextRun({ 
                text: `Chapter ${chapter.number}: ${chapter.title}`,
                bold: true,
                size: Math.round(baseFontSizes.h2 * sizeMultiplier) * 2,
                color: templateColor.replace('#', '')
              })],
              spacing: { before: 400, after: 200 },
            })
          );
          
          const parsedParagraphs = parseMarkdownForDocx(chapter.content, templateColor, bodySize, sizeMultiplier);
          children.push(...parsedParagraphs);
          children.push(new Paragraph({ text: "" }));
        }
        
        const docFile = new Document({
          sections: [{ children }],
        });
        
        const blob = await Packer.toBlob(docFile);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFilename}.docx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ title: `Book exported as DOCX successfully!` });
      } else if (format === 'epub') {
        const zip = new JSZip();
        const bodySize = baseFontSizes.body * sizeMultiplier;
        const h1Size = baseFontSizes.h1 * sizeMultiplier;
        const h2Size = baseFontSizes.h2 * sizeMultiplier;
        
        zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
        
        const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
        zip.folder("META-INF")?.file("container.xml", containerXml);
        
        const epubCss = `
body {
  font-family: ${templateConfig.font};
  font-size: 1em;
  color: ${templateConfig.textColor};
  line-height: ${baseFontSizes.lineHeight};
}
h1 {
  font-family: ${templateConfig.headingFont};
  font-size: ${h1Size / bodySize}em;
  font-weight: bold;
  color: ${templateConfig.textColor};
  margin-bottom: 1em;
}
h2 {
  font-family: ${templateConfig.headingFont};
  font-size: ${h2Size / bodySize}em;
  font-weight: bold;
}
h3 {
  font-size: ${baseFontSizes.h3 / bodySize}em;
  font-weight: bold;
}
p { margin: 0 0 1em 0; }
strong { font-weight: bold; }
em { font-style: italic; }
blockquote { 
  border-left: 3px solid #ddd; 
  padding-left: 1em; 
  margin: 1em 0; 
  font-style: italic; 
}
ul, ol { margin: 1em 0; padding-left: 2em; }
li { margin: 0.5em 0; }
`;
        zip.folder("OEBPS")?.file("styles.css", epubCss);
        
        let manifest = '    <item id="css" href="styles.css" media-type="text/css"/>\n';
        let spine = '';
        let tocItems = '';
        
        for (let i = 0; i < exportData.chapters.length; i++) {
          const chapter = exportData.chapters[i];
          const chapterHtml = markdownToHtml(chapter.content);
          const chapterContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>Chapter ${chapter.number}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <h1>Chapter ${chapter.number}: ${chapter.title}</h1>
  ${chapterHtml}
</body>
</html>`;
          zip.folder("OEBPS")?.file(`chapter${i + 1}.xhtml`, chapterContent);
          manifest += `    <item id="chapter${i + 1}" href="chapter${i + 1}.xhtml" media-type="application/xhtml+xml"/>\n`;
          spine += `    <itemref idref="chapter${i + 1}"/>\n`;
          tocItems += `      <li><a href="chapter${i + 1}.xhtml">Chapter ${chapter.number}: ${chapter.title}</a></li>\n`;
        }
        
        const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:uuid:${crypto.randomUUID()}</dc:identifier>
    <dc:title>${exportData.title}</dc:title>
    <dc:creator>${exportData.author}</dc:creator>
    <dc:language>en</dc:language>
    <meta property="dcterms:modified">${new Date().toISOString().split('.')[0]}Z</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
${manifest}  </manifest>
  <spine>
${spine}  </spine>
</package>`;
        zip.folder("OEBPS")?.file("content.opf", contentOpf);
        
        const navXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head>
  <title>Table of Contents</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <nav epub:type="toc">
    <h1>Table of Contents</h1>
    <ol>
${tocItems}    </ol>
  </nav>
</body>
</html>`;
        zip.folder("OEBPS")?.file("nav.xhtml", navXhtml);
        
        const blob = await zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFilename}.epub`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ title: `Book exported as EPUB successfully!` });
      }
    } catch (error) {
      console.error("Export error:", error);
      toast({ 
        title: "Export failed", 
        description: "Please try again",
        variant: "destructive" 
      });
    }
  };

  if (bookLoading) {
    return (
      <div className="flex h-screen">
        <div className="w-64 border-r p-4 space-y-4">
          <Skeleton className="aspect-[2/3] w-full" />
          <Skeleton className="h-6 w-3/4" />
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
        <div className="flex-1 p-8">
          <Skeleton className="h-10 w-full mb-4" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Book not found</h2>
          <Link href="/bookle">
            <Button>Back to Library</Button>
          </Link>
        </div>
      </div>
    );
  }

  const completedChapters = book.chapters.filter(ch => ch.status === "complete");
  const generatingChapter = book.chapters.find(ch => ch.status === "generating");
  const pendingChapters = book.chapters.filter(ch => ch.status === "pending");

  return (
    <div className="flex overflow-hidden" style={{ height: 'calc(100vh - 3.5rem)' }}>
      {/* Left Sidebar - Chapter Navigation */}
      <div className="w-72 border-r border-border/60 flex flex-col bg-card shrink-0">
        <div className="p-5">
          <Link href="/bookle">
            <Button variant="ghost" size="sm" className="mb-5 -ml-2 text-muted-foreground hover:text-foreground" data-testid="button-back-to-library">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Library
            </Button>
          </Link>
          
          {/* Cover thumbnail */}
          <div 
            className="aspect-[2/3] rounded-xl overflow-hidden bg-gradient-to-br from-primary/15 via-violet-500/10 to-purple-500/10 mb-4 cursor-pointer border border-border transition-all shadow-sm hover-elevate"
            onClick={() => setShowCoverModal(true)}
          >
            {book.coverImageUrl ? (
              <img src={book.coverImageUrl} alt={book.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-14 h-14 rounded-xl bg-card/80 backdrop-blur flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-primary/60" />
                </div>
              </div>
            )}
          </div>
          
          <h2 className="font-semibold text-[15px] truncate" title={book.title}>{book.title}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{book.authorName || "Anonymous"}</p>
        </div>
        
        <Separator />
        
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-1">
            {book.chapters.map((chapter) => (
              <button
                key={chapter.id}
                onClick={() => chapter.status === "complete" && scrollToChapter(chapter.id)}
                disabled={chapter.status !== "complete"}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center gap-2 ${
                  chapter.status === "complete"
                    ? "hover:bg-muted cursor-pointer"
                    : chapter.status === "generating"
                    ? "text-primary"
                    : "text-muted-foreground cursor-not-allowed"
                }`}
                data-testid={`button-chapter-nav-${chapter.chapterNumber}`}
              >
                {chapter.status === "generating" && (
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                )}
                {chapter.status === "complete" && (
                  <Check className="w-3 h-3 shrink-0 text-emerald-500" />
                )}
                <span className="truncate">
                  Ch. {chapter.chapterNumber}: {chapter.title}
                </span>
              </button>
            ))}
          </div>
        </ScrollArea>

        {book.status === "generating" && (
          <div className="p-5 border-t border-border/60 bg-primary/5">
            <div className="flex items-center gap-2.5 text-sm font-medium text-primary mb-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating chapters...</span>
            </div>
            <div className="h-1.5 bg-primary/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${(completedChapters.length / book.chapters.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {completedChapters.length} of {book.chapters.length} chapters complete
            </p>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Toolbar */}
        <div className="border-b border-border/60 px-6 py-4 bg-card">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            {/* Left side - Formatting controls with labels */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">Font:</span>
                <Select value={styleTemplate} onValueChange={handleStyleChange}>
                  <SelectTrigger className="w-28" data-testid="select-style">
                    <SelectValue placeholder="Style" />
                  </SelectTrigger>
                  <SelectContent>
                    {styleTemplates.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">Size:</span>
                <Select value={textSize} onValueChange={handleSizeChange}>
                  <SelectTrigger className="w-24" data-testid="select-size">
                    <SelectValue placeholder="Size" />
                  </SelectTrigger>
                  <SelectContent>
                    {textSizes.map(s => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Right side - Actions */}
            <div className="flex items-center gap-3">
              {/* Save status indicator */}
              <div className="flex items-center gap-2">
                {saveStatus === "saved" && (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600">
                    <Check className="w-3.5 h-3.5" />
                    <span>All changes saved</span>
                  </div>
                )}
                {saveStatus === "saving" && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </div>
                )}
                {saveStatus === "unsaved" && (
                  <div className="flex items-center gap-1.5 text-xs text-amber-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>Unsaved changes</span>
                  </div>
                )}
              </div>

              <Separator orientation="vertical" className="h-6" />

              {/* Save button - Primary action when unsaved */}
              <Button 
                variant={saveStatus === "unsaved" ? "default" : "outline"}
                size="sm" 
                onClick={handleSave}
                disabled={saveStatus !== "unsaved" || updateChapterMutation.isPending}
                data-testid="button-save"
              >
                {updateChapterMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Changes
              </Button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="icon"
                    onClick={() => setShowCoverModal(true)}
                    data-testid="button-change-cover"
                  >
                    <Image className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Change Book Cover</TooltipContent>
              </Tooltip>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" data-testid="button-export">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                    <ChevronDown className="w-4 h-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleExport("pdf")} data-testid="menu-export-pdf">
                    <span className="flex flex-col">
                      <span>PDF Document</span>
                      <span className="text-xs text-muted-foreground">Portable, print-ready</span>
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport("epub")} data-testid="menu-export-epub">
                    <span className="flex flex-col">
                      <span>EPUB Ebook</span>
                      <span className="text-xs text-muted-foreground">For e-readers like Kindle</span>
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport("doc")} data-testid="menu-export-doc">
                    <span className="flex flex-col">
                      <span>Word Document (.docx)</span>
                      <span className="text-xs text-muted-foreground">Editable in Microsoft Word</span>
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport("txt")} data-testid="menu-export-txt">
                    <span className="flex flex-col">
                      <span>Text File (.txt)</span>
                      <span className="text-xs text-muted-foreground">Plain text, no formatting</span>
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport("html")} data-testid="menu-export-html">
                    <span className="flex flex-col">
                      <span>HTML File</span>
                      <span className="text-xs text-muted-foreground">Web-ready with styling</span>
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          
          {/* Helpful hint for new users */}
          {book.status === "complete" && !editingChapterId && (
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Click on any chapter text below to start editing. Use Markdown for formatting.
            </p>
          )}
        </div>

        {/* Book Content */}
        <ScrollArea className="flex-1">
          <div 
            className="max-w-3xl mx-auto p-8"
            style={{ fontFamily: template.font }}
          >
            {/* Cover Image */}
            {book.coverImageUrl && (
              <div className="mb-12">
                <img 
                  src={book.coverImageUrl} 
                  alt={book.title}
                  className="w-full max-w-md mx-auto rounded-lg shadow-lg"
                />
              </div>
            )}

            {/* Title Page */}
            <div className="text-center mb-16 py-12">
              <h1 
                className="font-bold mb-4"
                style={{ 
                  fontFamily: template.headingFont,
                  fontSize: `${2.5 * size.multiplier}rem`,
                }}
              >
                {book.title}
              </h1>
              <p 
                className="text-muted-foreground"
                style={{ fontSize: `${1.25 * size.multiplier}rem` }}
              >
                by {book.authorName || "Anonymous"}
              </p>
            </div>

            <Separator className="my-12" />

            {/* Chapters */}
            {book.chapters.map((chapter) => (
              <div key={chapter.id} id={`chapter-${chapter.id}`} className="mb-16">
                <div className="flex items-center justify-between mb-6">
                  <h2 
                    className="font-bold"
                    style={{ 
                      fontFamily: template.headingFont,
                      fontSize: `${1.75 * size.multiplier}rem`,
                    }}
                  >
                    Chapter {chapter.chapterNumber}: {chapter.title}
                  </h2>
                  {chapter.status === "complete" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => regenerateChapterMutation.mutate(chapter.id)}
                      disabled={regenerateChapterMutation.isPending}
                    >
                      <RefreshCw className={`w-4 h-4 ${regenerateChapterMutation.isPending ? 'animate-spin' : ''}`} />
                    </Button>
                  )}
                </div>

                {chapter.status === "complete" ? (
                  <div className="space-y-3">
                    {/* Markdown Toolbar */}
                    {editingChapterId === chapter.id && (
                      <div className="flex items-center gap-1 p-2 bg-muted/50 rounded-lg border">
                        <div className="flex items-center gap-0.5 mr-2">
                          <Button
                            variant={getChapterMode(chapter.id) === "write" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setChapterMode(chapter.id, "write")}
                            data-testid={`button-mode-write-${chapter.id}`}
                          >
                            <Edit3 className="w-4 h-4 mr-1" />
                            Write
                          </Button>
                          <Button
                            variant={getChapterMode(chapter.id) === "preview" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setChapterMode(chapter.id, "preview")}
                            data-testid={`button-mode-preview-${chapter.id}`}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            Preview
                          </Button>
                        </div>
                        
                        <Separator orientation="vertical" className="h-6" />
                        
                        <div className="flex items-center gap-0.5 ml-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => insertMarkdown(chapter.id, "**", "**")}
                                data-testid={`button-format-bold-${chapter.id}`}
                              >
                                <Bold className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Bold</TooltipContent>
                          </Tooltip>
                          
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => insertMarkdown(chapter.id, "*", "*")}
                                data-testid={`button-format-italic-${chapter.id}`}
                              >
                                <Italic className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Italic</TooltipContent>
                          </Tooltip>
                          
                          <Separator orientation="vertical" className="h-6 mx-1" />
                          
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => insertMarkdown(chapter.id, "# ", "")}
                                data-testid={`button-format-h1-${chapter.id}`}
                              >
                                <Heading1 className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Heading 1</TooltipContent>
                          </Tooltip>
                          
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => insertMarkdown(chapter.id, "## ", "")}
                                data-testid={`button-format-h2-${chapter.id}`}
                              >
                                <Heading2 className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Heading 2</TooltipContent>
                          </Tooltip>
                          
                          <Separator orientation="vertical" className="h-6 mx-1" />
                          
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => insertMarkdown(chapter.id, "- ", "")}
                                data-testid={`button-format-list-${chapter.id}`}
                              >
                                <List className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Bullet List</TooltipContent>
                          </Tooltip>
                          
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => insertMarkdown(chapter.id, "1. ", "")}
                                data-testid={`button-format-numbered-list-${chapter.id}`}
                              >
                                <ListOrdered className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Numbered List</TooltipContent>
                          </Tooltip>
                          
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => insertMarkdown(chapter.id, "> ", "")}
                                data-testid={`button-format-quote-${chapter.id}`}
                              >
                                <Quote className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Quote</TooltipContent>
                          </Tooltip>
                        </div>
                        
                        <div className="flex-1" />
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingChapterId(null)}
                          className="text-muted-foreground"
                        >
                          Done Editing
                        </Button>
                      </div>
                    )}
                    
                    <div 
                      className="prose prose-lg max-w-none dark:prose-invert"
                      style={{ 
                        fontSize: `${1 * size.multiplier}rem`,
                        lineHeight: 1.8,
                      }}
                    >
                      {editingChapterId === chapter.id ? (
                        getChapterMode(chapter.id) === "preview" ? (
                          <div className="p-4 border border-input rounded-lg min-h-[400px] bg-background text-foreground">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {editedContent[chapter.id] ?? chapter.generatedContent ?? "No content yet."}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <textarea
                            ref={(el) => { textareaRefs[chapter.id] = el; }}
                            value={editedContent[chapter.id] ?? chapter.generatedContent ?? ""}
                            onChange={(e) => handleContentEdit(chapter.id, e.target.value)}
                            className="w-full min-h-[400px] p-4 border border-input rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm bg-background text-foreground placeholder:text-muted-foreground selection:bg-primary/20 caret-foreground"
                            style={{ fontFamily: "monospace" }}
                            placeholder="Start writing... Use Markdown for formatting (e.g., **bold**, *italic*, ## Heading)"
                            data-testid={`textarea-chapter-content-${chapter.id}`}
                          />
                        )
                      ) : (
                        <div 
                          onClick={() => {
                            setEditingChapterId(chapter.id);
                            if (!editedContent[chapter.id] && chapter.generatedContent) {
                              setEditedContent(prev => ({ ...prev, [chapter.id]: chapter.generatedContent || "" }));
                            }
                          }}
                          className="cursor-text p-4 border border-transparent hover:border-muted rounded-lg transition-colors"
                        >
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {editedContent[chapter.id] ?? chapter.generatedContent ?? "No content yet. Click to start editing."}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                ) : chapter.status === "generating" ? (
                  <div className="flex items-center gap-3 py-8 text-primary">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Generating Chapter {chapter.chapterNumber}...</span>
                  </div>
                ) : (
                  <div className="py-8 text-muted-foreground">
                    Waiting to generate...
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Change Cover Modal */}
      <Dialog open={showCoverModal} onOpenChange={setShowCoverModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Change Book Cover</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-4 py-4">
            {covers?.map((cover) => (
              <button
                key={cover.id}
                onClick={() => setSelectedCoverOption(cover.optionNumber)}
                className={`relative aspect-[2/3] rounded-lg overflow-hidden border-2 transition-all ${
                  selectedCoverOption === cover.optionNumber
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-muted hover:border-muted-foreground/50'
                }`}
              >
                {cover.imageData ? (
                  <img 
                    src={cover.imageData} 
                    alt={`Cover option ${cover.optionNumber}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <BookOpen className="w-8 h-8 text-primary/40" />
                  </div>
                )}
                {selectedCoverOption === cover.optionNumber && (
                  <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-4 h-4 text-primary-foreground" />
                  </div>
                )}
                {book.selectedCoverOption === cover.optionNumber && (
                  <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                    Current
                  </div>
                )}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowCoverModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => selectedCoverOption && selectCoverMutation.mutate(selectedCoverOption)}
              disabled={!selectedCoverOption || selectedCoverOption === book.selectedCoverOption || selectCoverMutation.isPending}
            >
              {selectCoverMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Use This Cover
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
