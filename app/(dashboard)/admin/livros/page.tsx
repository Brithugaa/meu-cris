'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/db/supabase';
import { Book } from '@/types/rpg';
import { Button } from '@/components/ui/button';
import { BookOpen, ChevronRight, Plus } from 'lucide-react';

export default function LivrosAdminPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isOfficial, setIsOfficial] = useState(false);
  const [loading, setLoading] = useState(false);

  async function fetchBooks() {
    const { data } = await supabase
      .from('books')
      .select('*')
      .order('created_at', { ascending: true });
    if (data) setBooks(data);
  }

  useEffect(() => {
    fetchBooks();
  }, []);

  async function handleCreateBook(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);

    const slug = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const { error } = await supabase.from('books').insert({
      title,
      slug: `${slug}-${Date.now().toString().slice(-4)}`,
      description,
      is_official: isOfficial,
    });

    setLoading(false);

    if (!error) {
      setTitle('');
      setDescription('');
      setIsOfficial(false);
      fetchBooks();
    } else {
      alert('Erro ao salvar: ' + error.message);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catálogo de Livros & Suplementos</h1>
          <p className="text-sm text-zinc-400">
            Clique em um livro para gerenciar suas Origens, Classes, Poderes e Rituais.
          </p>
        </div>

        <form
          onSubmit={handleCreateBook}
          className="border border-zinc-800 bg-zinc-900/40 p-5 rounded-xl space-y-4"
        >
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Adicionar Novo Livro
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-zinc-300">Título do Livro</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Sobrevivendo ao Horror"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-300">Descrição curta</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Regras opcionais de medo e novas trilhas"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isOfficial}
                onChange={(e) => setIsOfficial(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-900"
              />
              Material Oficial
            </label>

            <Button type="submit" disabled={loading} className="gap-2">
              <Plus className="w-4 h-4" />
              {loading ? 'Salvando...' : 'Cadastrar Livro'}
            </Button>
          </div>
        </form>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Livros Disponíveis ({books.length})
          </h2>

          <div className="grid gap-3 md:grid-cols-2">
            {books.map((book) => (
              <Link
                key={book.id}
                href={`/admin/livros/${book.id}`}
                className="group border border-zinc-800 bg-zinc-900/20 hover:bg-zinc-900/60 hover:border-zinc-700 transition-all p-4 rounded-xl flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-zinc-400 group-hover:text-zinc-200" />
                    <h3 className="font-semibold text-zinc-100">{book.title}</h3>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        book.is_official
                          ? 'border-emerald-800 bg-emerald-950/50 text-emerald-400'
                          : 'border-amber-800 bg-amber-950/50 text-amber-400'
                      }`}
                    >
                      {book.is_official ? 'Oficial' : 'Homebrew'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {book.description || 'Sem descrição.'}
                  </p>
                </div>

                <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-300 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
