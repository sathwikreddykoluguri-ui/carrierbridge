import React, { useState } from 'react';
import { Check, FileUp, ShieldAlert, Upload } from 'lucide-react';
import { useCareerBridge } from '../../app/CareerBridgeContext';
import { apiPost, ApiError } from '../../services/api/aiClient';
import { Button, ErrorBanner, Panel, inputClass, labelClass } from '../ui/primitives';
import type { SkillProficiency } from '../../types/career';

interface ExtractedResume {
  fullName?: string;
  educationLevel?: string;
  degree?: string;
  graduationYear?: string;
  summary: string;
  skills: Array<{
    name: string;
    suggestedLevel: number;
    confidence: 'low' | 'medium' | 'high';
    evidenceSnippet: string;
  }>;
  projects: Array<{
    title: string;
    description: string;
    skills: string[];
  }>;
  certifications: Array<{
    title: string;
    issuer: string;
    year?: string;
  }>;
  extractionNotes: string;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const ResumeImportPanel: React.FC<{ onApplied?: () => void }> = ({ onApplied }) => {
  const { state, updateProfile, upsertSkill, addProject, addCertification, updateSettings, toast } =
    useCareerBridge();

  const [mode, setMode] = useState<'paste' | 'file'>('paste');
  const [resumeText, setResumeText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(state.settings.resumeAiConsentGiven);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedResume | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<Record<number, boolean>>({});
  const [selectedProjects, setSelectedProjects] = useState<Record<number, boolean>>({});
  const [selectedCerts, setSelectedCerts] = useState<Record<number, boolean>>({});

  const readFileAsBase64 = (f: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve(comma >= 0 ? res.slice(comma + 1) : res);
      };
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(f);
    });

  const handleFileChange = (f: File | null) => {
    setError(null);
    if (!f) {
      setFile(null);
      return;
    }
    const lower = f.name.toLowerCase();
    const validExt = lower.endsWith('.pdf') || lower.endsWith('.txt') || lower.endsWith('.md');
    if (!validExt) {
      setError('Supported formats: PDF, TXT, or MD. For DOCX files, please paste the resume text below.');
      setFile(null);
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      setError('File exceeds the 5 MB limit. Please upload a smaller file or paste text.');
      setFile(null);
      return;
    }
    setFile(f);
  };

  const handleExtract = async () => {
    setError(null);
    if (!consent) {
      setError('Please confirm consent before sending resume content to the server AI extraction service.');
      return;
    }
    setLoading(true);
    try {
      let body: Record<string, unknown>;
      if (mode === 'file') {
        if (!file) {
          setError('Please select a PDF, TXT, or MD file before extracting.');
          setLoading(false);
          return;
        }
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.pdf')) {
          const base64 = await readFileAsBase64(file);
          body = { fileBase64: base64, mimeType: 'application/pdf', fileName: file.name, consent: true };
        } else {
          const text = (await file.text()).trim();
          if (text.length < 20) {
            setError('Uploaded text file is too short. Please provide a complete resume.');
            setLoading(false);
            return;
          }
          if (text.length > 60000) {
            setError('Uploaded text exceeds the 60,000-character limit. Please trim older content and retry.');
            setLoading(false);
            return;
          }
          body = { text, fileName: file.name, consent: true };
        }
      } else {
        const trimmed = resumeText.trim();
        if (trimmed.length < 20) {
          setError('Please paste at least a short resume summary or skills list.');
          setLoading(false);
          return;
        }
        if (trimmed.length > 60000) {
          setError('Pasted resume text exceeds the 60,000-character limit. Please shorten it and retry.');
          setLoading(false);
          return;
        }
        body = { text: trimmed, consent: true };
      }

      updateSettings({ resumeAiConsentGiven: true });
      const { data } = await apiPost<ExtractedResume>('/api/ai/extract-resume', body);
      setExtracted(data);
      const skSel: Record<number, boolean> = {};
      data.skills.forEach((_, i) => (skSel[i] = true));
      const pSel: Record<number, boolean> = {};
      data.projects.forEach((_, i) => (pSel[i] = true));
      const cSel: Record<number, boolean> = {};
      data.certifications.forEach((_, i) => (cSel[i] = true));
      setSelectedSkills(skSel);
      setSelectedProjects(pSel);
      setSelectedCerts(cSel);
      toast('Resume parsed. Review extracted items before saving.', 'info');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to parse resume right now.');
    } finally {
      setLoading(false);
    }
  };

  const applyExtracted = () => {
    if (!extracted) return;
    const patch: Record<string, string> = {
      resumeParsedAt: new Date().toISOString(),
    };
    if (file?.name) patch.resumeFileName = file.name;
    if (!state.profile.fullName && extracted.fullName) patch.fullName = extracted.fullName;
    if (!state.profile.degree && extracted.degree) patch.degree = extracted.degree;
    if (!state.profile.graduationYear && extracted.graduationYear) {
      patch.graduationYear = extracted.graduationYear;
    }
    if (!state.profile.educationLevel && extracted.educationLevel) {
      patch.educationLevel = extracted.educationLevel;
    }
    updateProfile(patch, 'Reviewed and imported selected items from resume');

    extracted.skills.forEach((sk, idx) => {
      if (!selectedSkills[idx]) return;
      const lvl = Math.max(1, Math.min(4, Math.round(sk.suggestedLevel))) as SkillProficiency;
      upsertSkill(sk.name, lvl, 'self_reported', 'resume', `Extracted from resume: ${sk.evidenceSnippet}`);
    });

    const existingProjectTitles = new Set(state.profile.projects.map((x) => x.title.trim().toLowerCase()));
    extracted.projects.forEach((p, idx) => {
      if (!selectedProjects[idx]) return;
      if (existingProjectTitles.has(p.title.trim().toLowerCase())) return;
      existingProjectTitles.add(p.title.trim().toLowerCase());
      addProject({
        title: p.title,
        description: p.description,
        status: 'completed',
        skills: p.skills,
      });
    });

    const existingCertTitles = new Set(
      state.profile.certifications.map((x) => `${x.title.trim().toLowerCase()}|${x.issuer.trim().toLowerCase()}`)
    );
    extracted.certifications.forEach((c, idx) => {
      if (!selectedCerts[idx]) return;
      const key = `${c.title.trim().toLowerCase()}|${c.issuer.trim().toLowerCase()}`;
      if (existingCertTitles.has(key)) return;
      existingCertTitles.add(key);
      addCertification({
        title: c.title,
        issuer: c.issuer,
        year: c.year || '',
        skills: [],
      });
    });

    toast('Selected resume items added to your profile.');
    setExtracted(null);
    onApplied?.();
  };

  return (
    <Panel subtle className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Optional resume extraction</h3>
          <p className="text-xs text-slate-400">
            Nothing is overwritten silently—you review every extracted item before saving.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
          <button
            type="button"
            onClick={() => setMode('paste')}
            className={`px-3 py-1 text-xs rounded-lg cursor-pointer ${
              mode === 'paste' ? 'bg-blue-500/20 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Paste text
          </button>
          <button
            type="button"
            onClick={() => setMode('file')}
            className={`px-3 py-1 text-xs rounded-lg cursor-pointer ${
              mode === 'file' ? 'bg-blue-500/20 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Upload PDF / TXT
          </button>
        </div>
      </div>

      {!extracted ? (
        <>
          {mode === 'paste' ? (
            <div>
              <label htmlFor="resume-paste" className={labelClass}>
                Resume text (DOCX users can paste here)
              </label>
              <textarea
                id="resume-paste"
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste education, skills, projects, and certifications..."
                className={inputClass}
              />
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 hover:border-blue-500/50 bg-slate-900/50 p-6 cursor-pointer transition-colors">
              <FileUp className="h-6 w-6 text-cyan-300 mb-2" />
              <span className="text-sm text-slate-200">
                {file ? file.name : 'Choose a PDF, TXT, or MD file (max 5 MB)'}
              </span>
              <span className="text-xs text-slate-500 mt-1">
                DOCX parsing is not native here—paste text for Word documents.
              </span>
              <input
                type="file"
                accept=".pdf,.txt,.md"
                className="sr-only"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              />
            </label>
          )}

          <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 rounded border-slate-600 bg-slate-900"
            />
            <span>
              I consent to sending this resume content to the server-side Gemini API strictly to extract structured profile fields. Embedded instructions inside the document are ignored.
            </span>
          </label>

          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

          <div className="flex items-center gap-3">
            <Button onClick={handleExtract} loading={loading} size="sm">
              <Upload className="h-3.5 w-3.5" />
              Extract for review
            </Button>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-3 flex items-start gap-2.5 text-xs text-amber-100">
            <ShieldAlert className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <p>
              Provisional extraction: review and uncheck anything inaccurate. {extracted.extractionNotes}
            </p>
          </div>

          {extracted.skills.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">
                Extracted skills ({Object.values(selectedSkills).filter(Boolean).length} selected)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {extracted.skills.map((sk, idx) => (
                  <label
                    key={`${sk.name}-${idx}`}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selectedSkills[idx])}
                      onChange={(e) =>
                        setSelectedSkills((prev) => ({ ...prev, [idx]: e.target.checked }))
                      }
                      className="mt-0.5"
                    />
                    <div className="min-w-0">
                      <p className="text-slate-100 font-medium">
                        {sk.name} · Level {sk.suggestedLevel}/5 · {sk.confidence} confidence
                      </p>
                      <p className="text-slate-400 mt-0.5 line-clamp-2">{sk.evidenceSnippet}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {extracted.projects.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">Extracted projects</p>
              {extracted.projects.map((p, idx) => (
                <label
                  key={`${p.title}-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(selectedProjects[idx])}
                    onChange={(e) =>
                      setSelectedProjects((prev) => ({ ...prev, [idx]: e.target.checked }))
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <p className="text-slate-100 font-medium">{p.title}</p>
                    <p className="text-slate-400 mt-0.5">{p.description}</p>
                  </div>
                </label>
              ))}
            </div>
          )}

          {extracted.certifications.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">Extracted certifications</p>
              {extracted.certifications.map((c, idx) => (
                <label
                  key={`${c.title}-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(selectedCerts[idx])}
                    onChange={(e) =>
                      setSelectedCerts((prev) => ({ ...prev, [idx]: e.target.checked }))
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <p className="text-slate-100 font-medium">{c.title}</p>
                    <p className="text-slate-400">
                      {c.issuer} {c.year ? `· ${c.year}` : ''}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <Button size="sm" onClick={applyExtracted}>
              <Check className="h-3.5 w-3.5" />
              Import selected items
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setExtracted(null)}>
              Discard
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
};
