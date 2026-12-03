'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/db/supabase';
import { Book, RuleCategory, RuleContent } from '@/types/rpg';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckSquare, Plus, Shield, Sparkles, Square, Trash2 } from 'lucide-react';

const TABS: { value: RuleCategory; label: string }[] = [
  { value: 'origem', label: 'Origens' },
  { value: 'classe', label: 'Classes' },
  { value: 'trilha', label: 'Trilhas' },
  { value: 'poder', label: 'Poderes' },
  { value: 'ritual', label: 'Rituais' },
  { value: 'item', label: 'Itens' },
];

const ALL_SKILLS = [
  'Acrobacia',
  'Adestramento',
  'Artes',
  'Atletismo',
  'Atualidades',
  'Ciências',
  'Crime',
  'Diplomacia',
  'Enganação',
  'Fortitude',
  'Furtividade',
  'Iniciativa',
  'Intimidação',
  'Intuição',
  'Investigação',
  'Luta',
  'Medicina',
  'Ocultismo',
  'Percepção',
  'Pilotagem',
  'Pontaria',
  'Profissão',
  'Reflexos',
  'Religião',
  'Sobrevivência',
  'Tática',
  'Tecnologia',
  'Vontade',
];

const NEX_OPTIONS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99];

function calculateSkillLimitByNex(nex: number, intelecto: number, isCombatente: boolean): number {
  const safeInt = Number.isFinite(intelecto) ? Math.max(0, intelecto) : 0;

  // Base inicial de perícias treinadas:
  // Combatente: 1 (Fortitude/Reflexos) + 1 (Luta/Pontaria) + (1 + Intelecto) = 3 + Intelecto
  // Outras classes base: 2 + Intelecto
  const baseSkills = isCombatente ? 3 + safeInt : 2 + safeInt;

  // Graus de treinamento adicionais por NEX (NEX 35% e NEX 70% concedem 5 + Intelecto perícias cada)
  let extraGraus = 0;
  if (nex >= 35) extraGraus += 5 + safeInt;
  if (nex >= 70) extraGraus += 5 + safeInt;

  return baseSkills + extraGraus;
}

export default function BookDetailPage() {
  const params = useParams<{ id: string }>();
  const bookId = params.id;

  const [book, setBook] = useState<Book | null>(null);
  const [activeTab, setActiveTab] = useState<RuleCategory>('origem');
  const [items, setItems] = useState<RuleContent[]>([]);
  const [loading, setLoading] = useState(false);

  // Campos gerais e de Origem
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pericias, setPericias] = useState('');
  const [poderNome, setPoderNome] = useState('');
  const [poderDescricao, setPoderDescricao] = useState('');

  // Campos de Classe / Combatente
  const [nexLevel, setNexLevel] = useState<number>(5);
  const [intelectoRef, setIntelectoRef] = useState<number>(0);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  const [pvInicial, setPvInicial] = useState('20 + Vigor (+12 PV se transicionar de Mundano)');
  const [pvPorNex, setPvPorNex] = useState('+4 PV (+ Vigor por NEX)');
  const [peInicial, setPeInicial] = useState('2 + Presença (+1 PE se transicionar de Mundano)');
  const [pePorNex, setPePorNex] = useState('+2 PE (+ Presença por NEX)');
  const [sanInicial, setSanInicial] = useState('12 SAN (+4 SAN se transicionar de Mundano)');
  const [sanPorNex, setSanPorNex] = useState('+3 SAN por nível (+5% NEX)');

  const [proficiencias, setProficiencias] = useState('Armas Simples, Armas Táticas e Proteções Leves');
  const [habilidadePrincipal, setHabilidadePrincipal] = useState(
    'Ataque Especial: Gasta 2 PE para +5 no ataque ou dano; +1 PE por +5 extra (limitado ao limite de PE por turno do NEX).'
  );
  const [combateRegras, setCombateRegras] = useState(
    'Ataque: d20 (Agi/For) + Treino (+5/+10/+15) + Bônus | Defesa: 10 + Agi + Proteções | Bloqueio (Fortitude) / Esquiva (Reflexos) | DT: 10 + Limite PE + Atributo.'
  );
  const [progressaoNex, setProgressaoNex] = useState(
    'NEX 10%: 1 Trilha (novos poderes em 40%, 65%, 99%) | NEX 15% e a cada 15%: Poder de Classe | NEX 20%, 50%, 80%, 95%: +1 Atributo | NEX 35% e 70%: Grau de Treinamento | NEX 50%: Versatilidade.'
  );

  const isCombatenteClass =
    activeTab === 'classe' && name.trim().toLowerCase().includes('combatente');

  const maxSelectableSkills = useMemo(
    () => calculateSkillLimitByNex(nexLevel, intelectoRef, isCombatenteClass),
    [nexLevel, intelectoRef, isCombatenteClass]
  );

  useEffect(() => {
    if (selectedSkills.length > maxSelectableSkills) {
      setSelectedSkills((prev) => prev.slice(0, maxSelectableSkills));
    }
  }, [maxSelectableSkills, selectedSkills.length]);

  function toggleSkill(skill: string) {
    setSelectedSkills((prev) => {
      if (prev.includes(skill)) {
        return prev.filter((s) => s !== skill);
      }
      if (prev.length >= maxSelectableSkills) {
        return prev;
      }
      return [...prev, skill];
    });
  }

  async function loadBookAndRules() {
    if (!bookId) return;

    const [{ data: bookData }, { data: rulesData }] = await Promise.all([
      supabase.from('books').select('*').eq('id', bookId).single(),
      supabase
        .from('rules_content')
        .select('*')
        .eq('book_id', bookId)
        .eq('type', activeTab)
        .order('name', { ascending: true }),
    ]);

    if (bookData) setBook(bookData);
    if (rulesData) setItems(rulesData);
  }

  useEffect(() => {
    loadBookAndRules();
  }, [bookId, activeTab]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !bookId) return;

    setLoading(true);

    let modifiers: Array<{ target: string; key?: string; value: number }> = [];
    let metadata: Record<string, unknown> = {};

    if (activeTab === 'origem') {
      const periciasList = pericias
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);

      modifiers = periciasList.map((pericia) => ({
        target: 'pericia',
        key: pericia,
        value: 5,
      }));

      metadata = {
        pericias_treinadas: periciasList,
        poder_origem: {
          nome: poderNome,
          descricao: poderDescricao,
        },
      };
    } else if (activeTab === 'classe') {
      modifiers = selectedSkills.map((skill) => ({
        target: 'pericia',
        key: skill,
        value: 5,
      }));

      metadata = {
        nex_referencia: nexLevel,
        intelecto_referencia: intelectoRef,
        limite_pericias_nex: maxSelectableSkills,
        pericias_selecionadas: selectedSkills,
        estatisticas_base: {
          pv_inicial: pvInicial,
          pv_por_nex: pvPorNex,
          pe_inicial: peInicial,
          pe_por_nex: pePorNex,
          san_inicial: sanInicial,
          san_por_nex: sanPorNex,
        },
        proficiencias,
        habilidade_principal: habilidadePrincipal,
        combate: combateRegras,
        progressao_nex: progressaoNex,
      };
    }

    const { error } = await supabase.from('rules_content').insert({
      book_id: bookId,
      type: activeTab,
      name,
      description,
      modifiers,
      metadata,
    });

    setLoading(false);

    if (error) {
      alert('Erro ao salvar: ' + error.message);
      return;
    }

    setName('');
    setDescription('');
    setPericias('');
    setPoderNome('');
    setPoderDescricao('');
    setSelectedSkills([]);
    loadBookAndRules();
  }

  async function handleDelete(id: string) {
    if (!confirm('Remover este item?')) return;
    await supabase.from('rules_content').delete().eq('id', id);
    loadBookAndRules();
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="space-y-2">
          <Link
            href="/admin/livros"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Livros
          </Link>

          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {book ? book.title : 'Carregando livro...'}
            </h1>
            {book && (
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full border ${
                  book.is_official
                    ? 'border-emerald-800 bg-emerald-950/50 text-emerald-400'
                    : 'border-amber-800 bg-amber-950/50 text-amber-400'
                }`}
              >
                {book.is_official ? 'Oficial' : 'Homebrew'}
              </span>
            )}
          </div>
          {book?.description && <p className="text-sm text-zinc-400">{book.description}</p>}
        </div>

        <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === tab.value
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSave}
          className="border border-zinc-800 bg-zinc-900/40 p-5 rounded-xl space-y-5"
        >
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Cadastrar {TABS.find((t) => t.value === activeTab)?.label.slice(0, -1)}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-zinc-300">Nome</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  activeTab === 'origem'
                    ? 'Ex: Acadêmico'
                    : activeTab === 'classe'
                    ? 'Ex: Combatente'
                    : 'Nome do item'
                }
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>

            {activeTab === 'origem' && (
              <div className="space-y-1">
                <label className="text-xs text-zinc-300">
                  Perícias Treinadas (separadas por vírgula)
                </label>
                <input
                  value={pericias}
                  onChange={(e) => setPericias(e.target.value)}
                  placeholder="Ex: Ciências, Investigação"
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            )}

            {activeTab === 'classe' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-300">Nível de Exposição (NEX)</label>
                  <select
                    value={nexLevel}
                    onChange={(e) => setNexLevel(Number(e.target.value))}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  >
                    {NEX_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        NEX {n}%
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-300">Intelecto (INT)</label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={intelectoRef}
                    onChange={(e) => setIntelectoRef(Number(e.target.value))}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs text-zinc-300">Descrição</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Histórico ou regras gerais..."
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>

          {activeTab === 'origem' && (
            <div className="border-t border-zinc-800/80 pt-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Poder de Origem
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <input
                  value={poderNome}
                  onChange={(e) => setPoderNome(e.target.value)}
                  placeholder="Ex: Saber é Poder"
                  className="rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
                <input
                  value={poderDescricao}
                  onChange={(e) => setPoderDescricao(e.target.value)}
                  placeholder="Ex: Gasta 2 PE para receber +5 em testes de Intelecto"
                  className="md:col-span-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {activeTab === 'classe' && (
            <div className="border-t border-zinc-800/80 pt-4 space-y-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                Estatísticas Base, Combate e Progressão da Classe
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">PV Inicial (NEX 5%)</label>
                  <input
                    value={pvInicial}
                    onChange={(e) => setPvInicial(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">PV por NEX (+5%)</label>
                  <input
                    value={pvPorNex}
                    onChange={(e) => setPvPorNex(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">PE Inicial (NEX 5%)</label>
                  <input
                    value={peInicial}
                    onChange={(e) => setPeInicial(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">PE por NEX (+5%)</label>
                  <input
                    value={pePorNex}
                    onChange={(e) => setPePorNex(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">SAN Inicial (NEX 5%)</label>
                  <input
                    value={sanInicial}
                    onChange={(e) => setSanInicial(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">SAN por NEX (+5%)</label>
                  <input
                    value={sanPorNex}
                    onChange={(e) => setSanPorNex(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Proficiências</label>
                  <input
                    value={proficiencias}
                    onChange={(e) => setProficiencias(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Habilidade Principal (Ex: Ataque Especial)</label>
                  <input
                    value={habilidadePrincipal}
                    onChange={(e) => setHabilidadePrincipal(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Cálculos de Combate & Defesa</label>
                  <textarea
                    rows={2}
                    value={combateRegras}
                    onChange={(e) => setCombateRegras(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Progressão por NEX</label>
                  <textarea
                    rows={2}
                    value={progressaoNex}
                    onChange={(e) => setProgressaoNex(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Seleção de Perícias Baseada no NEX */}
              <div className="border border-zinc-800 bg-zinc-950/70 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                      Seleção de Perícias Treinadas (NEX {nexLevel}%)
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Limite calculado pelo NEX ({nexLevel}%) e INT ({intelectoRef}):{' '}
                      <span className="text-zinc-100 font-semibold">
                        {selectedSkills.length} / {maxSelectableSkills}
                      </span>{' '}
                      selecionadas
                    </p>
                  </div>

                  {selectedSkills.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSkills([])}
                      className="text-xs text-zinc-400 hover:text-zinc-200 underline"
                    >
                      Limpar seleção
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {ALL_SKILLS.map((skill) => {
                    const isSelected = selectedSkills.includes(skill);
                    const isDisabled = !isSelected && selectedSkills.length >= maxSelectableSkills;

                    return (
                      <button
                        key={skill}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => toggleSkill(skill)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                          isSelected
                            ? 'border-emerald-700 bg-emerald-950/40 text-emerald-200'
                            : isDisabled
                            ? 'border-zinc-900 bg-zinc-950/40 text-zinc-600 cursor-not-allowed'
                            : 'border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        )}
                        <span className="truncate">{skill}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={loading} className="gap-2">
              <Plus className="w-4 h-4" />
              {loading ? 'Salvando...' : 'Adicionar'}
            </Button>
          </div>
        </form>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Cadastrados em {book?.title} ({items.length})
          </h2>

          {items.length === 0 ? (
            <p className="text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl p-6 text-center">
              Nenhum registro nesta categoria ainda.
            </p>
          ) : (
            <div className="grid gap-3">
              {items.map((item) => {
                const meta = item.metadata as {
                  pericias_treinadas?: string[];
                  poder_origem?: { nome?: string; descricao?: string };
                  nex_referencia?: number;
                  limite_pericias_nex?: number;
                  pericias_selecionadas?: string[];
                  estatisticas_base?: {
                    pv_inicial?: string;
                    pv_por_nex?: string;
                    pe_inicial?: string;
                    pe_por_nex?: string;
                    san_inicial?: string;
                    san_por_nex?: string;
                  };
                  proficiencias?: string;
                  habilidade_principal?: string;
                  combate?: string;
                  progressao_nex?: string;
                };

                return (
                  <div
                    key={item.id}
                    className="border border-zinc-800 bg-zinc-900/20 p-4 rounded-xl flex items-start justify-between gap-4"
                  >
                    <div className="space-y-2 w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-zinc-100">{item.name}</h3>

                        {typeof meta?.nex_referencia === 'number' && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/70 text-emerald-300">
                            NEX {meta.nex_referencia}%
                          </span>
                        )}

                        {meta?.pericias_treinadas?.map((p) => (
                          <span
                            key={p}
                            className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300"
                          >
                            {p} (+5)
                          </span>
                        ))}

                        {meta?.pericias_selecionadas?.map((p) => (
                          <span
                            key={p}
                            className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-200"
                          >
                            {p}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-zinc-400">{item.description}</p>

                      {meta?.poder_origem?.nome && (
                        <div className="text-xs bg-zinc-950/80 border border-zinc-800/80 rounded-lg p-2.5">
                          <span className="font-semibold text-amber-400">
                            {meta.poder_origem.nome}:{' '}
                          </span>
                          <span className="text-zinc-300">{meta.poder_origem.descricao}</span>
                        </div>
                      )}

                      {meta?.estatisticas_base && (
                        <div className="grid gap-2 sm:grid-cols-3 text-xs bg-zinc-950/80 border border-zinc-800/80 rounded-lg p-3">
                          <div>
                            <span className="text-zinc-500 block">PV</span>
                            <span className="text-zinc-200">
                              {meta.estatisticas_base.pv_inicial} | {meta.estatisticas_base.pv_por_nex}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-500 block">PE</span>
                            <span className="text-zinc-200">
                              {meta.estatisticas_base.pe_inicial} | {meta.estatisticas_base.pe_por_nex}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-500 block">SAN</span>
                            <span className="text-zinc-200">
                              {meta.estatisticas_base.san_inicial} | {meta.estatisticas_base.san_por_nex}
                            </span>
                          </div>
                        </div>
                      )}

                      {meta?.habilidade_principal && (
                        <p className="text-xs text-zinc-300">
                          <strong className="text-zinc-100">Habilidade Principal:</strong>{' '}
                          {meta.habilidade_principal}
                        </p>
                      )}

                      {meta?.proficiencias && (
                        <p className="text-xs text-zinc-300">
                          <strong className="text-zinc-100">Proficiências:</strong>{' '}
                          {meta.proficiencias}
                        </p>
                      )}

                      {meta?.combate && (
                        <p className="text-xs text-zinc-300">
                          <strong className="text-zinc-100">Combate:</strong> {meta.combate}
                        </p>
                      )}

                      {meta?.progressao_nex && (
                        <p className="text-xs text-zinc-300">
                          <strong className="text-zinc-100">Progressão NEX:</strong>{' '}
                          {meta.progressao_nex}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-zinc-600 hover:text-red-400 p-1 shrink-0"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
