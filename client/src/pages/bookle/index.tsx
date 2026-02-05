import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Plus, BookOpen, Search, Clock, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Book } from "@shared/schema";

const sortOptions = [
  { value: "updated", label: "Latest Update" },
  { value: "name-asc", label: "Book Name (A-Z)" },
  { value: "name-desc", label: "Book Name (Z-A)" },
  { value: "created-desc", label: "Date Created (Newest)" },
  { value: "created-asc", label: "Date Created (Oldest)" },
];

function BookCard({ book }: { book: Book }) {
  const statusColors = {
    creating: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
    draft: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    generating: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    complete: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  };

  // All existing books should go to the editor page
  const bookLink = `/bookle/edit/${book.id}`;

  return (
    <Link href={bookLink}>
      <Card className="group cursor-pointer hover-elevate transition-all-smooth h-full" data-testid={`card-book-${book.id}`}>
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
            className={`absolute top-2 right-2 ${statusColors[book.status as keyof typeof statusColors] || statusColors.draft}`}
          >
            {book.status}
          </Badge>
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold truncate group-hover:text-primary transition-colors" data-testid="text-book-title">
            {book.title}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {new Date(book.updatedAt).toLocaleDateString()}
          </p>
        </CardContent>
      </Card>
    </Link>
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
              <SelectItem key={option.value} value={option.value}>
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
