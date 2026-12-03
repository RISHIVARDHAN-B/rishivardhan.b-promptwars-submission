import React, { useState } from 'react';
import { Bookmark, ExternalLink, Plus, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { safeExternalUrl } from '../../lib/utils';

export function OpportunitiesModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [onlySaved, setOnlySaved] = useState(false);
  const [trackingId, setTrackingId] = useState<string | null>(null);

  if (!workspace) return null;

  const { opportunities, savedOpportunityIds } = workspace.catalog;
  const savedSet = new Set(savedOpportunityIds);

  const categories = ['All', ...Array.from(new Set(opportunities.map((o) => o.category)))];
  const filtered = opportunities.filter((o) => {
    const matchesSearch =
      !search.trim() ||
      o.title.toLowerCase().includes(search.toLowerCase()) ||
      o.organization.toLowerCase().includes(search.toLowerCase()) ||
      o.description.toLowerCase().includes(search.toLowerCase());
    const matchesCat = category === 'All' || o.category === category;
    const matchesSaved = !onlySaved || savedSet.has(o.id);
    return matchesSearch && matchesCat && matchesSaved;
  });

  const toggleSave = async (id: string) => {
    await apiFetch(`/api/opportunities/${id}/toggle-save`, { method: 'POST' });
    await refreshWorkspace();
  };

  const trackOpportunity = async (opp: (typeof opportunities)[number]) => {
    setTrackingId(opp.id);
    try {
      await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          opportunityId: opp.id,
          companyName: opp.organization,
          roleTitle: opp.title,
          opportunityType: opp.category,
          status: 'Preparing',
          externalUrl: opp.officialUrl,
          notes: `Eligibility: ${opp.eligibility}`,
        }),
      });
      await refreshWorkspace();
    } finally {
      setTrackingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#FFB703]">Module 05 · Opportunities</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white">Verified Student Programs &amp; Events</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Curated hackathons, open-source mentorships, competitions, and student communities strictly from identifiable official sources. Always verify exact deadlines on the official portal.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#13151B] p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6B7280]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search programs, organizations, topics..."
            className="w-full rounded-lg border border-white/10 bg-[#0B0C10] py-2 pr-3.5 pl-9 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs text-white"
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <button
          onClick={() => setOnlySaved((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
            onlySaved
              ? 'border-[#FFB703] bg-[#FFB703]/15 text-[#FFB703]'
              : 'border-white/10 bg-[#0B0C10] text-[#9CA3AF] hover:text-white'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>Bookmarked ({savedOpportunityIds.length})</span>
        </button>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/12 bg-[#13151B]/50 p-10 text-center text-sm text-[#8E95A3]">
          No opportunities match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map((opp) => {
            const isSaved = savedSet.has(opp.id);
            const href = safeExternalUrl(opp.officialUrl);
            return (
              <div key={opp.id} className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#13151B] p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#FFB703]">
                        {opp.category} · {opp.organization}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-bold text-white">{opp.title}</h2>
                    </div>
                    <button
                      onClick={() => toggleSave(opp.id)}
                      className={`rounded-lg border p-2 cursor-pointer transition-colors ${
                        isSaved
                          ? 'border-[#FFB703]/50 bg-[#FFB703]/15 text-[#FFB703]'
                          : 'border-white/10 bg-[#0B0C10] text-[#8E95A3] hover:text-white'
                      }`}
                      title={isSaved ? 'Remove bookmark' : 'Bookmark opportunity'}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#C7CAD3]">{opp.description}</p>

                  <div className="mt-4 space-y-1.5 border-t border-white/8 pt-3 text-xs text-[#9CA3AF]">
                    <p>
                      <span className="font-medium text-white">Eligibility:</span> {opp.eligibility}
                    </p>
                    <p>
                      <span className="font-medium text-white">Timeline:</span> {opp.deadline}
                    </p>
                    <p className="flex items-center gap-1.5 text-[#10B981]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Source: {opp.sourceName} · Verified {opp.lastVerifiedAt}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
                  <button
                    onClick={() => trackOpportunity(opp)}
                    disabled={trackingId === opp.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{trackingId === opp.id ? 'Adding…' : 'Track Application'}</span>
                  </button>

                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#181B23] px-4 py-2 text-xs font-semibold text-[#FFB703] hover:bg-[#1E222C]"
                    >
                      <span>Official Portal</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
