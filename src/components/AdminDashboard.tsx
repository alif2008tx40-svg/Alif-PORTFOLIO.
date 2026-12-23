import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  PORTFOLIO_CATEGORIES,
  getCategoryMeta,
  isSafeHttpUrl,
  isSafeImageUrl,
  type PortfolioCategoryId,
  type PortfolioConfig,
  type ProjectRecord,
  type SpecificCategoryId,
} from '../data/portfolioData';
import {
  changeAdminPassword,
  createProject,
  createProjectsBatch,
  deleteProject,
  resetAdminProjects,
  toggleProjectFeatured,
  toggleProjectStatus,
  updatePortfolioConfig,
  updateProject,
  uploadAdminImage,
  type ProjectInput,
} from '../lib/api';

type DashboardTab = 'projects' | 'upload' | 'settings';

interface QueuedUploadItem {
  localId: string;
  fileName: string;
  title: string;
  category: SpecificCategoryId;
  description: string;
  year: string;
  imageUrl: string;
  externalUrl: string;
  featured: boolean;
  status: 'published' | 'draft';
  uploading: boolean;
  error?: string;
}

interface AdminDashboardProps {
  isOpen: boolean;
  token: string;
  ownerEmail: string;
  envOverride: boolean;
  config: PortfolioConfig;
  projects: ProjectRecord[];
  onClose: () => void;
  onLogout: () => void;
  onSyncAll: (projects: ProjectRecord[], config?: PortfolioConfig) => void;
  onAuthExpired: () => void;
}

const ACCEPTED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

function titleFromFilename(fileName: string): string {
  const base = fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
  if (!base) return 'Untitled Design';
  return base.replace(/\b\w/g, (char) => char.toUpperCase()).slice(0, 80);
}

function readAndNormalizeImage(file: File): Promise<{ mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const validType = ACCEPTED_MIME.has(file.type)
      ? file.type
      : /\.png$/i.test(file.name)
        ? 'image/png'
        : /\.webp$/i.test(file.name)
          ? 'image/webp'
          : /\.jpe?g$/i.test(file.name)
            ? 'image/jpeg'
            : '';

    if (!validType) {
      reject(new Error('Only JPG, JPEG, PNG, and WEBP files are supported.'));
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Image exceeds the 15 MB limit.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file from your device.'));
    reader.onload = () => {
      const rawUrl = String(reader.result);
      // Keep originals under 3 MB as-is to preserve crisp quality
      if (file.size <= 3 * 1024 * 1024 && rawUrl.startsWith(`data:${validType};base64,`)) {
        resolve({ mimeType: validType, dataUrl: rawUrl });
        return;
      }
      // Resize oversized originals safely while preserving format
      const img = new Image();
      img.onerror = () => reject(new Error('Corrupted or unsupported image file.'));
      img.onload = () => {
        const maxSide = 1800;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const scale = maxSide / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ mimeType: validType, dataUrl: rawUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = validType === 'image/png' ? 'image/png' : 'image/webp';
        const quality = outMime === 'image/png' ? undefined : 0.88;
        resolve({ mimeType: outMime, dataUrl: canvas.toDataURL(outMime, quality) });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({
  isOpen,
  token,
  ownerEmail,
  envOverride,
  config,
  projects,
  onClose,
  onLogout,
  onSyncAll,
  onAuthExpired,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('projects');
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<PortfolioCategoryId>('ALL');
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all');
  const [notice, setNotice] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Edit modal state
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectInput | null>(null);
  const [replacingImage, setReplacingImage] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  // Multi-image upload queue state
  const [queue, setQueue] = useState<QueuedUploadItem[]>([]);
  const [defaultUploadCat, setDefaultUploadCat] = useState<SpecificCategoryId>('GRAPHIC_DESIGN');
  const [dragActive, setDragActive] = useState(false);
  const [publishingQueue, setPublishingQueue] = useState(false);
  const multiFileInputRef = useRef<HTMLInputElement>(null);

  // Manual URL-based single project form
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCat, setManualCat] = useState<SpecificCategoryId>('GRAPHIC_DESIGN');
  const [manualYear, setManualYear] = useState('2026');
  const [manualDesc, setManualDesc] = useState('');
  const [manualImage, setManualImage] = useState('');
  const [manualDrive, setManualDrive] = useState('');
  const [manualFeatured, setManualFeatured] = useState(false);
  const [manualStatus, setManualStatus] = useState<'published' | 'draft'>('published');

  // Pre-publish live preview modal
  const [previewItem, setPreviewItem] = useState<{
    title: string;
    category: SpecificCategoryId;
    description: string;
    year: string;
    image: string;
    externalUrl?: string;
    status?: 'published' | 'draft';
  } | null>(null);

  // Profile & security tab state
  const [cfgDraft, setCfgDraft] = useState<PortfolioConfig>(config);
  const [savingCfg, setSavingCfg] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    setCfgDraft(config);
  }, [config]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (previewItem) setPreviewItem(null);
        else if (editingProject) setEditingProject(null);
        else onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, previewItem, editingProject]);

  const flashNotice = (msg: string) => {
    setErrorBanner('');
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 3200);
  };

  const handleApiError = (err: unknown, fallback: string) => {
    const message = err instanceof Error ? err.message : fallback;
    if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 401) {
      onAuthExpired();
      return;
    }
    setErrorBanner(message);
  };

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesCat = filterCategory === 'ALL' || project.category === filterCategory;
      const projStatus = project.status === 'draft' ? 'draft' : 'published';
      const matchesStatus = filterStatus === 'all' || projStatus === filterStatus;
      const matchesQuery =
        !query ||
        project.title.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query) ||
        getCategoryMeta(project.category).label.toLowerCase().includes(query);
      return matchesCat && matchesStatus && matchesQuery;
    });
  }, [projects, search, filterCategory, filterStatus]);

  const counts = useMemo(() => {
    const published = projects.filter((p) => p.status !== 'draft').length;
    const drafts = projects.length - published;
    const featured = projects.filter((p) => p.featured).length;
    return { total: projects.length, published, drafts, featured };
  }, [projects]);

  /* -------------------------- Multi-File Upload Queue ----------------------- */

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setErrorBanner('');
    const newEntries: QueuedUploadItem[] = [];

    for (const file of files) {
      const localId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (!ACCEPTED_MIME.has(file.type) && !ACCEPTED_EXTENSIONS.test(file.name)) {
        newEntries.push({
          localId,
          fileName: file.name,
          title: titleFromFilename(file.name),
          category: defaultUploadCat,
          description: '',
          year: '2026',
          imageUrl: '',
          externalUrl: '',
          featured: false,
          status: 'published',
          uploading: false,
          error: 'Unsupported format. Use JPG, JPEG, PNG, or WEBP.',
        });
        continue;
      }

      newEntries.push({
        localId,
        fileName: file.name,
        title: titleFromFilename(file.name),
        category: defaultUploadCat,
        description: '',
        year: '2026',
        imageUrl: '',
        externalUrl: '',
        featured: false,
        status: 'published',
        uploading: true,
      });
    }

    setQueue((prev) => [...prev, ...newEntries]);

    await Promise.all(
      files.map(async (file, index) => {
        const entry = newEntries[index];
        if (!entry.uploading) return;
        try {
          const normalized = await readAndNormalizeImage(file);
          const uploaded = await uploadAdminImage(token, {
            filename: file.name,
            mimeType: normalized.mimeType,
            dataUrl: normalized.dataUrl,
          });
          setQueue((prev) =>
            prev.map((item) =>
              item.localId === entry.localId
                ? { ...item, imageUrl: uploaded.url, uploading: false, error: undefined }
                : item
            )
          );
        } catch (err) {
          if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 401) {
            onAuthExpired();
            return;
          }
          setQueue((prev) =>
            prev.map((item) =>
              item.localId === entry.localId
                ? {
                    ...item,
                    uploading: false,
                    error: err instanceof Error ? err.message : 'Upload failed.',
                  }
                : item
            )
          );
        }
      })
    );
  };

  const updateQueueItem = (localId: string, patch: Partial<QueuedUploadItem>) => {
    setQueue((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
    );
  };

  const removeQueueItem = (localId: string) => {
    setQueue((prev) => prev.filter((item) => item.localId !== localId));
  };

  const publishQueueItems = async (overrideStatus?: 'published' | 'draft') => {
    const ready = queue.filter((item) => !item.uploading && !item.error && item.imageUrl);
    if (ready.length === 0) {
      setErrorBanner('Please wait for images to finish uploading before publishing.');
      return;
    }

    for (const item of ready) {
      if (!item.title.trim()) {
        setErrorBanner('Every queued project needs a title.');
        return;
      }
      if (item.externalUrl.trim() && !isSafeHttpUrl(item.externalUrl.trim())) {
        setErrorBanner(`Invalid link on "${item.title}". Links must start with https:// or http://.`);
        return;
      }
    }

    setPublishingQueue(true);
    setErrorBanner('');
    try {
      const payload: ProjectInput[] = ready.map((item) => ({
        title: item.title.trim(),
        category: item.category,
        description:
          item.description.trim() || 'Original graphic design artwork crafted by Alif.',
        year: item.year.trim() || '2026',
        image: item.imageUrl,
        externalUrl: item.externalUrl.trim() || undefined,
        featured: item.featured,
        status: overrideStatus || item.status,
      }));

      const res = await createProjectsBatch(token, payload);
      const next = [...res.projects, ...projects].map((p, idx) => ({
        ...p,
        number: String(idx + 1).padStart(2, '0'),
      }));
      onSyncAll(next);
      setQueue((prev) => prev.filter((item) => !ready.some((r) => r.localId === item.localId)));
      flashNotice(
        `${res.projects.length} ${res.projects.length === 1 ? 'project' : 'projects'} ${
          overrideStatus === 'draft' ? 'saved as draft' : 'added to your portfolio'
        }.`
      );
      setActiveTab('projects');
    } catch (err) {
      handleApiError(err, 'Could not publish queued projects.');
    } finally {
      setPublishingQueue(false);
    }
  };

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) {
      setErrorBanner('Please enter a project title.');
      return;
    }
    if (!isSafeImageUrl(manualImage)) {
      setErrorBanner('Please enter a valid https:// or /assets/ image URL.');
      return;
    }
    if (manualDrive.trim() && !isSafeHttpUrl(manualDrive.trim())) {
      setErrorBanner('External project link must start with https:// or http://.');
      return;
    }

    try {
      const res = await createProject(token, {
        title: manualTitle.trim(),
        category: manualCat,
        year: manualYear.trim() || '2026',
        description: manualDesc.trim() || 'Original graphic design artwork crafted by Alif.',
        image: manualImage.trim(),
        externalUrl: manualDrive.trim() || undefined,
        featured: manualFeatured,
        status: manualStatus,
      });
      const next = [res.project, ...projects].map((p, idx) => ({
        ...p,
        number: String(idx + 1).padStart(2, '0'),
      }));
      onSyncAll(next);
      setManualTitle('');
      setManualDesc('');
      setManualImage('');
      setManualDrive('');
      setManualFeatured(false);
      setManualOpen(false);
      flashNotice('Project added.');
      setActiveTab('projects');
    } catch (err) {
      handleApiError(err, 'Could not create project.');
    }
  };

  /* --------------------------- Edit & Manage Actions ------------------------ */

  const startEditing = (project: ProjectRecord) => {
    setEditingProject(project);
    setEditDraft({
      title: project.title,
      category: project.category,
      description: project.description,
      year: project.year,
      image: project.image,
      externalUrl: project.externalUrl ?? '',
      featured: project.featured,
      status: project.status === 'draft' ? 'draft' : 'published',
    });
    setErrorBanner('');
  };

  const handleReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editDraft) return;
    setReplacingImage(true);
    setErrorBanner('');
    try {
      const normalized = await readAndNormalizeImage(file);
      const uploaded = await uploadAdminImage(token, {
        filename: file.name,
        mimeType: normalized.mimeType,
        dataUrl: normalized.dataUrl,
      });
      setEditDraft((prev) => (prev ? { ...prev, image: uploaded.url } : null));
      flashNotice('Image replaced. Click Save Changes to apply.');
    } catch (err) {
      handleApiError(err, 'Could not replace image.');
    } finally {
      setReplacingImage(false);
      if (replaceFileInputRef.current) replaceFileInputRef.current.value = '';
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject || !editDraft) return;
    if (!editDraft.title.trim()) {
      setErrorBanner('Project title is required.');
      return;
    }
    if (!isSafeImageUrl(editDraft.image)) {
      setErrorBanner('Image must be a valid uploaded file or https:// URL.');
      return;
    }
    if (editDraft.externalUrl?.trim() && !isSafeHttpUrl(editDraft.externalUrl.trim())) {
      setErrorBanner('External project link must start with https:// or http://.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await updateProject(token, editingProject.id, editDraft);
      const next = projects.map((p) => (p.id === editingProject.id ? res.project : p));
      onSyncAll(next);
      setEditingProject(null);
      setEditDraft(null);
      flashNotice('Project updated.');
    } catch (err) {
      handleApiError(err, 'Could not save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProject(token, id);
      const next = projects
        .filter((p) => p.id !== id)
        .map((p, idx) => ({ ...p, number: String(idx + 1).padStart(2, '0') }));
      onSyncAll(next);
      setConfirmDeleteId(null);
      flashNotice('Project deleted.');
    } catch (err) {
      handleApiError(err, 'Could not delete project.');
    }
  };

  const handleToggleFeaturedClick = async (id: string) => {
    try {
      const res = await toggleProjectFeatured(token, id);
      onSyncAll(projects.map((p) => (p.id === id ? res.project : p)));
    } catch (err) {
      handleApiError(err, 'Could not update featured state.');
    }
  };

  const handleToggleStatusClick = async (id: string) => {
    try {
      const res = await toggleProjectStatus(token, id);
      onSyncAll(projects.map((p) => (p.id === id ? res.project : p)));
      flashNotice(
        res.project.status === 'draft' ? 'Moved to drafts (hidden from visitors).' : 'Project published live.'
      );
    } catch (err) {
      handleApiError(err, 'Could not change project visibility.');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ config, projects }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'alif-portfolio-backup.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = async () => {
    try {
      const res = await resetAdminProjects(token);
      onSyncAll(res.projects, res.config);
      setConfirmReset(false);
      flashNotice('Portfolio reset to original defaults.');
    } catch (err) {
      handleApiError(err, 'Could not reset portfolio.');
    }
  };

  /* --------------------------- Profile & Security --------------------------- */

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    setErrorBanner('');
    try {
      const res = await updatePortfolioConfig(token, cfgDraft);
      onSyncAll(projects, res.config);
      flashNotice('Profile and links saved.');
    } catch (err) {
      handleApiError(err, 'Could not update profile.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      setErrorBanner('New password must be at least 8 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setErrorBanner('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    setErrorBanner('');
    try {
      await changeAdminPassword(token, currentPwd, newPwd);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      flashNotice('Owner password updated.');
    } catch (err) {
      handleApiError(err, 'Could not change password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const readyQueueCount = queue.filter((i) => !i.uploading && !i.error && i.imageUrl).length;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="admin-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#0B0B0B]/70 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            key="admin-shell"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-dashboard-title"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-6xl flex-col bg-white text-[#101010]"
          >
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E5] bg-white px-5 py-4 sm:px-8">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#0B0B0B]" aria-hidden="true" />
                  <h2
                    id="admin-dashboard-title"
                    className="font-[var(--font-display)] text-lg font-semibold uppercase tracking-[-0.02em] sm:text-xl"
                  >
                    Admin Dashboard
                  </h2>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[#666666]">
                  Signed in as <span className="font-medium text-[#101010]">{ownerEmail}</span> ·{' '}
                  <span className="tabular-nums font-medium text-[#101010]">{counts.published}</span> live ·{' '}
                  <span className="tabular-nums font-medium text-[#101010]">{counts.drafts}</span> drafts ·{' '}
                  <span className="tabular-nums font-medium text-[#101010]">{counts.featured}</span> featured
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D5D5D5] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-[#101010] transition-colors hover:border-[#101010] hover:bg-[#101010] hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close admin dashboard"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5D5D5] text-[#101010] transition-colors hover:border-[#101010] hover:bg-[#101010] hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#EAEAEA] bg-[#FAFAFA] px-5 py-3 sm:px-8">
              <button
                type="button"
                onClick={() => setActiveTab('projects')}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors sm:text-[11px] ${
                  activeTab === 'projects'
                    ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
                    : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010]'
                }`}
              >
                Projects ({counts.total})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors sm:text-[11px] ${
                  activeTab === 'upload'
                    ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
                    : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010]'
                }`}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload Images {queue.length > 0 ? `(${queue.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors sm:text-[11px] ${
                  activeTab === 'settings'
                    ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
                    : 'border-[#D5D5D5] bg-white text-[#101010] hover:border-[#101010]'
                }`}
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                Profile &amp; Security
              </button>
            </div>

            {/* Feedback banners */}
            {(notice || errorBanner) && (
              <div className="border-b border-[#EAEAEA] px-5 py-2.5 sm:px-8">
                {notice && (
                  <p className="flex items-center gap-2 text-xs font-medium text-[#101010]">
                    <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    {notice}
                  </p>
                )}
                {errorBanner && (
                  <p role="alert" className="text-xs font-semibold text-[#101010]">
                    {errorBanner}
                  </p>
                )}
              </div>
            )}

            {/* Main Scroll Area */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
              {/* ----------------------- TAB 1: PROJECTS ----------------------- */}
              {activeTab === 'projects' && (
                <div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => setActiveTab('upload')}
                      className="inline-flex w-fit items-center gap-2 rounded-full bg-[#0B0B0B] px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-85"
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      Upload New Projects
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportJson}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D5D5D5] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-[#101010] transition-colors hover:border-[#101010]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Export Backup
                      </button>

                      {confirmReset ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleReset}
                            className="rounded-full bg-[#0B0B0B] px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.07em] text-white"
                          >
                            Confirm Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="rounded-full border border-[#D5D5D5] px-3 py-2 text-[10px] font-medium uppercase text-[#555555]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmReset(true)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#D5D5D5] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-[#555555] transition-colors hover:border-[#101010] hover:text-[#101010]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Reset Defaults
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filters */}
                  <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                      <Search
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#777777]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search projects..."
                        className="w-full rounded-full border border-[#D5D5D5] bg-white py-2 pr-4 pl-10 text-sm text-[#101010] placeholder:text-[#888888]"
                      />
                    </div>
                    <select
                      aria-label="Filter by category"
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value as PortfolioCategoryId)}
                      className="rounded-full border border-[#D5D5D5] bg-white px-4 py-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#101010]"
                    >
                      <option value="ALL">All Categories ({projects.length})</option>
                      {PORTFOLIO_CATEGORIES.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by publish status"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value as 'all' | 'published' | 'draft')}
                      className="rounded-full border border-[#D5D5D5] bg-white px-4 py-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#101010]"
                    >
                      <option value="all">All Status</option>
                      <option value="published">Published ({counts.published})</option>
                      <option value="draft">Drafts ({counts.drafts})</option>
                    </select>
                  </div>

                  {/* List */}
                  <div className="mt-5 divide-y divide-[#EAEAEA] border-y border-[#EAEAEA]">
                    {filteredProjects.length === 0 ? (
                      <p className="py-12 text-center text-sm text-[#777777]">
                        No projects match your current filter.
                      </p>
                    ) : (
                      filteredProjects.map((project) => {
                        const catMeta = getCategoryMeta(project.category);
                        const isDraft = project.status === 'draft';
                        return (
                          <div
                            key={project.id}
                            className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex min-w-0 items-center gap-4">
                              <button
                                type="button"
                                onClick={() => setPreviewItem(project)}
                                aria-label={`Preview ${project.title}`}
                                className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F5F5F5]"
                              >
                                <img
                                  src={project.image}
                                  alt={project.imageAlt}
                                  className="h-full w-full object-contain"
                                />
                              </button>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="truncate font-[var(--font-display)] text-sm font-semibold uppercase tracking-[0.02em] text-[#101010]">
                                    {project.title}
                                  </h4>
                                  {isDraft && (
                                    <span className="rounded-full border border-[#101010] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#101010]">
                                      Draft
                                    </span>
                                  )}
                                  {project.featured && (
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#101010]">
                                      · Featured
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 truncate text-[11px] uppercase tracking-[0.06em] text-[#777777]">
                                  {catMeta.label} <span aria-hidden="true">/</span> {project.year}
                                </p>
                                {project.externalUrl && isSafeHttpUrl(project.externalUrl) && (
                                  <a
                                    href={project.externalUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#555555] underline underline-offset-2 hover:text-[#101010]"
                                  >
                                    External Link
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setPreviewItem(project)}
                                aria-label={`Preview ${project.title}`}
                                title="Preview"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5D5D5] bg-white text-[#101010] transition-colors hover:border-[#101010]"
                              >
                                <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStatusClick(project.id)}
                                aria-label={isDraft ? `Publish ${project.title}` : `Move ${project.title} to draft`}
                                title={isDraft ? 'Publish live' : 'Unpublish to draft'}
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                                  isDraft
                                    ? 'border-[#101010] bg-[#F5F5F5] text-[#101010]'
                                    : 'border-[#D5D5D5] bg-white text-[#555555] hover:border-[#101010] hover:text-[#101010]'
                                }`}
                              >
                                {isDraft ? (
                                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.7} />
                                ) : (
                                  <Check className="h-3.5 w-3.5" strokeWidth={1.7} />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleFeaturedClick(project.id)}
                                aria-label={project.featured ? `Unfeature ${project.title}` : `Feature ${project.title}`}
                                aria-pressed={project.featured}
                                title="Toggle Featured"
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                                  project.featured
                                    ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white'
                                    : 'border-[#D5D5D5] bg-white text-[#555555] hover:border-[#101010] hover:text-[#101010]'
                                }`}
                              >
                                <Star
                                  className="h-3.5 w-3.5"
                                  fill={project.featured ? 'currentColor' : 'none'}
                                  strokeWidth={1.7}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditing(project)}
                                aria-label={`Edit ${project.title}`}
                                title="Edit or replace image"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5D5D5] bg-white text-[#101010] transition-colors hover:border-[#101010]"
                              >
                                <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </button>

                              {confirmDeleteId === project.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(project.id)}
                                    className="rounded-full bg-[#0B0B0B] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.07em] text-white"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-full border border-[#D5D5D5] px-2.5 py-1.5 text-[10px] font-medium uppercase text-[#555555]"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(project.id)}
                                  aria-label={`Delete ${project.title}`}
                                  title="Delete project"
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5D5D5] bg-white text-[#555555] transition-colors hover:border-[#101010] hover:text-[#101010]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* -------------------- TAB 2: MULTI-IMAGE UPLOAD ---------------- */}
              {activeTab === 'upload' && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h3 className="font-[var(--font-display)] text-lg font-semibold uppercase tracking-[-0.02em]">
                        Upload From Your Computer
                      </h3>
                      <p className="mt-0.5 text-xs text-[#666666]">
                        Select one or multiple JPG, JPEG, PNG, or WEBP artworks. Edit details and preview before publishing.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor="default-cat" className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#555555]">
                        Default Category
                      </label>
                      <select
                        id="default-cat"
                        value={defaultUploadCat}
                        onChange={(e) => setDefaultUploadCat(e.target.value as SpecificCategoryId)}
                        className="rounded-full border border-[#D5D5D5] bg-white px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.05em]"
                      >
                        {PORTFOLIO_CATEGORIES.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Drag & Drop Zone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      handleFilesSelected(e.dataTransfer.files);
                    }}
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                      dragActive
                        ? 'border-[#0B0B0B] bg-[#F2F2F2]'
                        : 'border-[#CFCFCF] bg-[#FAFAFA] hover:border-[#101010]'
                    }`}
                  >
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#101010] bg-white text-[#101010]">
                      <ImagePlus className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                    <p className="mt-4 font-[var(--font-display)] text-sm font-semibold uppercase tracking-[0.05em]">
                      Drag &amp; drop multiple images here
                    </p>
                    <p className="mt-1 text-xs text-[#666666]">
                      Supports JPG, JPEG, PNG, and WEBP · Up to 8 MB stored per image
                    </p>
                    <input
                      ref={multiFileInputRef}
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        if (e.target.files) handleFilesSelected(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => multiFileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0B] px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-85"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        Browse Device Files
                      </button>
                      <button
                        type="button"
                        onClick={() => setManualOpen((prev) => !prev)}
                        className="rounded-full border border-[#D5D5D5] bg-white px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#101010] hover:border-[#101010]"
                      >
                        {manualOpen ? 'Hide URL Form' : 'Add By Image URL'}
                      </button>
                    </div>
                  </div>

                  {/* Optional Add by URL Form */}
                  {manualOpen && (
                    <form
                      onSubmit={handleManualCreate}
                      className="rounded-2xl border border-[#D5D5D5] bg-[#F7F7F7] p-5 space-y-3.5"
                    >
                      <h4 className="font-[var(--font-display)] text-sm font-semibold uppercase tracking-[0.06em]">
                        Add Project Using External Image URL
                      </h4>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          value={manualTitle}
                          onChange={(e) => setManualTitle(e.target.value)}
                          placeholder="Project Title *"
                          className="rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm sm:col-span-2"
                        />
                        <input
                          type="text"
                          value={manualYear}
                          onChange={(e) => setManualYear(e.target.value)}
                          placeholder="Year"
                          className="rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm tabular-nums"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <select
                          value={manualCat}
                          onChange={(e) => setManualCat(e.target.value as SpecificCategoryId)}
                          className="rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm"
                        >
                          {PORTFOLIO_CATEGORIES.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={manualStatus}
                          onChange={(e) => setManualStatus(e.target.value as 'published' | 'draft')}
                          className="rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm"
                        >
                          <option value="published">Publish Immediately</option>
                          <option value="draft">Save as Draft</option>
                        </select>
                      </div>
                      <input
                        type="url"
                        value={manualImage}
                        onChange={(e) => setManualImage(e.target.value)}
                        placeholder="Image URL (https://...)"
                        className="w-full rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-xs"
                      />
                      <input
                        type="url"
                        value={manualDrive}
                        onChange={(e) => setManualDrive(e.target.value)}
                        placeholder="Optional Google Drive / external project link (https://...)"
                        className="w-full rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-xs"
                      />
                      <textarea
                        rows={2}
                        value={manualDesc}
                        onChange={(e) => setManualDesc(e.target.value)}
                        placeholder="Short description..."
                        className="w-full resize-none rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-medium">
                          <input
                            type="checkbox"
                            checked={manualFeatured}
                            onChange={(e) => setManualFeatured(e.target.checked)}
                            className="h-4 w-4 accent-[#0B0B0B]"
                          />
                          Feature on homepage
                        </label>
                        <div className="flex gap-2">
                          {manualImage && isSafeImageUrl(manualImage) && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewItem({
                                  title: manualTitle || 'Untitled Preview',
                                  category: manualCat,
                                  description: manualDesc || 'Original graphic design artwork crafted by Alif.',
                                  year: manualYear,
                                  image: manualImage,
                                  externalUrl: manualDrive || undefined,
                                  status: manualStatus,
                                })
                              }
                              className="rounded-full border border-[#101010] bg-white px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em]"
                            >
                              Preview
                            </button>
                          )}
                          <button
                            type="submit"
                            className="rounded-full bg-[#0B0B0B] px-5 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-white"
                          >
                            Save Project
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* Upload Queue Cards */}
                  {queue.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] pb-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.08em]">
                          Upload Queue ({queue.length} {queue.length === 1 ? 'File' : 'Files'})
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={publishingQueue || readyQueueCount === 0}
                            onClick={() => publishQueueItems('draft')}
                            className="rounded-full border border-[#D5D5D5] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-[#101010] hover:border-[#101010] disabled:opacity-40"
                          >
                            Save All as Drafts
                          </button>
                          <button
                            type="button"
                            disabled={publishingQueue || readyQueueCount === 0}
                            onClick={() => publishQueueItems('published')}
                            className="rounded-full bg-[#0B0B0B] px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-white hover:opacity-85 disabled:opacity-40"
                          >
                            {publishingQueue
                              ? 'Publishing...'
                              : `Publish All (${readyQueueCount})`}
                          </button>
                        </div>
                      </div>

                      {queue.map((item) => (
                        <div
                          key={item.localId}
                          className="grid grid-cols-1 gap-4 rounded-2xl border border-[#D5D5D5] bg-white p-4 md:grid-cols-12"
                        >
                          <div className="md:col-span-3">
                            <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-xl border border-[#E5E5E5] bg-[#F5F5F5]">
                              {item.uploading ? (
                                <span className="px-3 text-center text-[11px] text-[#666666]">
                                  Uploading...
                                </span>
                              ) : item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <span className="px-3 text-center text-[11px] text-[#101010]">
                                  {item.error || 'Failed'}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-3 md:col-span-9">
                            <div className="flex items-start justify-between gap-2">
                              <span className="truncate text-[11px] text-[#777777]">
                                {item.fileName}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeQueueItem(item.localId)}
                                aria-label={`Remove ${item.fileName} from queue`}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D5D5D5] text-[#555555] hover:border-[#101010] hover:text-[#101010]"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {item.error ? (
                              <p className="text-xs font-medium text-[#101010]">{item.error}</p>
                            ) : (
                              <>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                  <input
                                    type="text"
                                    value={item.title}
                                    onChange={(e) => updateQueueItem(item.localId, { title: e.target.value })}
                                    placeholder="Project Title"
                                    className="rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm sm:col-span-2"
                                  />
                                  <input
                                    type="text"
                                    value={item.year}
                                    onChange={(e) => updateQueueItem(item.localId, { year: e.target.value })}
                                    placeholder="Year"
                                    className="rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm tabular-nums"
                                  />
                                </div>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                  <select
                                    value={item.category}
                                    onChange={(e) =>
                                      updateQueueItem(item.localId, {
                                        category: e.target.value as SpecificCategoryId,
                                      })
                                    }
                                    className="rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                                  >
                                    {PORTFOLIO_CATEGORIES.map((category) => (
                                      <option key={category.id} value={category.id}>
                                        {category.label}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="url"
                                    value={item.externalUrl}
                                    onChange={(e) =>
                                      updateQueueItem(item.localId, { externalUrl: e.target.value })
                                    }
                                    placeholder="Optional Google Drive / Project URL"
                                    className="rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-xs"
                                  />
                                </div>
                                <textarea
                                  rows={2}
                                  value={item.description}
                                  onChange={(e) =>
                                    updateQueueItem(item.localId, { description: e.target.value })
                                  }
                                  placeholder="Short project description..."
                                  className="w-full resize-none rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-4">
                                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                                      <input
                                        type="checkbox"
                                        checked={item.featured}
                                        onChange={(e) =>
                                          updateQueueItem(item.localId, { featured: e.target.checked })
                                        }
                                        className="h-4 w-4 accent-[#0B0B0B]"
                                      />
                                      Featured
                                    </label>
                                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                                      <input
                                        type="checkbox"
                                        checked={item.status === 'draft'}
                                        onChange={(e) =>
                                          updateQueueItem(item.localId, {
                                            status: e.target.checked ? 'draft' : 'published',
                                          })
                                        }
                                        className="h-4 w-4 accent-[#0B0B0B]"
                                      />
                                      Save as Draft
                                    </label>
                                  </div>

                                  {item.imageUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewItem({
                                          title: item.title || 'Untitled Project',
                                          category: item.category,
                                          description:
                                            item.description ||
                                            'Original graphic design artwork crafted by Alif.',
                                          year: item.year,
                                          image: item.imageUrl,
                                          externalUrl: item.externalUrl || undefined,
                                          status: item.status,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-full border border-[#101010] px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.08em] hover:bg-[#101010] hover:text-white"
                                    >
                                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                      Preview Before Publishing
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ------------------ TAB 3: PROFILE & SECURITY ------------------ */}
              {activeTab === 'settings' && (
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  <form onSubmit={handleSaveConfig} className="space-y-4 lg:col-span-7">
                    <h3 className="font-[var(--font-display)] text-lg font-semibold uppercase tracking-[-0.02em]">
                      Profile &amp; Public Links
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="cfg-name" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                          Designer Name
                        </label>
                        <input
                          id="cfg-name"
                          type="text"
                          value={cfgDraft.designerName}
                          onChange={(e) => setCfgDraft((prev) => ({ ...prev, designerName: e.target.value }))}
                          className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="cfg-brand" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                          Wordmark
                        </label>
                        <input
                          id="cfg-brand"
                          type="text"
                          value={cfgDraft.brandName}
                          onChange={(e) => setCfgDraft((prev) => ({ ...prev, brandName: e.target.value }))}
                          className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="cfg-email" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                        Contact Email
                      </label>
                      <input
                        id="cfg-email"
                        type="email"
                        value={cfgDraft.email}
                        onChange={(e) => setCfgDraft((prev) => ({ ...prev, email: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="cfg-fb" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                          Facebook URL
                        </label>
                        <input
                          id="cfg-fb"
                          type="url"
                          value={cfgDraft.facebookUrl}
                          onChange={(e) => setCfgDraft((prev) => ({ ...prev, facebookUrl: e.target.value }))}
                          className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="cfg-ig" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                          Instagram URL
                        </label>
                        <input
                          id="cfg-ig"
                          type="url"
                          value={cfgDraft.instagramUrl}
                          onChange={(e) => setCfgDraft((prev) => ({ ...prev, instagramUrl: e.target.value }))}
                          className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="cfg-about" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                        About Bio
                      </label>
                      <textarea
                        id="cfg-about"
                        rows={3}
                        value={cfgDraft.aboutIntro}
                        onChange={(e) => setCfgDraft((prev) => ({ ...prev, aboutIntro: e.target.value }))}
                        className="mt-1 w-full resize-none rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-2.5 pt-2">
                      <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                        About Statistics
                      </p>
                      {cfgDraft.stats.map((stat, idx) => (
                        <div key={stat.id} className="grid grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            aria-label={`Stat ${idx + 1} value`}
                            value={stat.value}
                            onChange={(e) =>
                              setCfgDraft((prev) => ({
                                ...prev,
                                stats: prev.stats.map((s, i) =>
                                  i === idx ? { ...s, value: e.target.value } : s
                                ),
                              }))
                            }
                            className="rounded-xl border border-[#D5D5D5] px-3 py-2 text-sm font-medium tabular-nums"
                          />
                          <input
                            type="text"
                            aria-label={`Stat ${idx + 1} label`}
                            value={stat.label}
                            onChange={(e) =>
                              setCfgDraft((prev) => ({
                                ...prev,
                                stats: prev.stats.map((s, i) =>
                                  i === idx ? { ...s, label: e.target.value } : s
                                ),
                              }))
                            }
                            className="col-span-2 rounded-xl border border-[#D5D5D5] px-3 py-2 text-xs uppercase"
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={savingCfg}
                      className="rounded-full bg-[#0B0B0B] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white hover:opacity-85 disabled:opacity-50"
                    >
                      {savingCfg ? 'Saving...' : 'Save Profile Changes'}
                    </button>
                  </form>

                  <div className="lg:col-span-5">
                    <div className="rounded-2xl border border-[#D5D5D5] bg-[#FAFAFA] p-5 sm:p-6">
                      <h3 className="font-[var(--font-display)] text-base font-semibold uppercase tracking-[-0.02em]">
                        Owner Password
                      </h3>
                      {envOverride ? (
                        <p className="mt-3 text-xs leading-relaxed text-[#555555]">
                          Your admin password is managed securely via the server environment secret{' '}
                          <span className="font-semibold text-[#101010]">ADMIN_PASSWORD</span>. To change it,
                          update that secret in your hosting settings.
                        </p>
                      ) : (
                        <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                          <div>
                            <label htmlFor="cur-pwd" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                              Current Password
                            </label>
                            <input
                              id="cur-pwd"
                              type="password"
                              value={currentPwd}
                              onChange={(e) => setCurrentPwd(e.target.value)}
                              className="mt-1 w-full rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm"
                              required
                            />
                          </div>
                          <div>
                            <label htmlFor="new-pwd" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                              New Password (min 8 chars)
                            </label>
                            <input
                              id="new-pwd"
                              type="password"
                              value={newPwd}
                              onChange={(e) => setNewPwd(e.target.value)}
                              className="mt-1 w-full rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm"
                              required
                            />
                          </div>
                          <div>
                            <label htmlFor="cfm-pwd" className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                              Confirm New Password
                            </label>
                            <input
                              id="cfm-pwd"
                              type="password"
                              value={confirmPwd}
                              onChange={(e) => setConfirmPwd(e.target.value)}
                              className="mt-1 w-full rounded-xl border border-[#D5D5D5] bg-white px-3.5 py-2 text-sm"
                              required
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={savingPwd}
                            className="w-full rounded-full bg-[#0B0B0B] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white hover:opacity-85 disabled:opacity-50"
                          >
                            {savingPwd ? 'Updating...' : 'Update Password'}
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Edit Project Sub-Modal */}
          <AnimatePresence>
            {editingProject && editDraft && (
              <motion.div
                key="edit-project-modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0B0B0B]/70 p-4"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingProject(null);
                }}
              >
                <motion.form
                  initial={{ scale: 0.96, y: 12 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.96, y: 12 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleSaveEdit}
                  className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-[#101010]"
                >
                  <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
                    <h3 className="font-[var(--font-display)] text-lg font-semibold uppercase tracking-[-0.02em]">
                      Edit Project
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProject(null)}
                      aria-label="Close edit dialog"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5D5D5]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-xl border border-[#D5D5D5] bg-[#F5F5F5]">
                        <img
                          src={editDraft.image}
                          alt={editDraft.title}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <input
                        ref={replaceFileInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleReplaceImage}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        disabled={replacingImage}
                        onClick={() => replaceFileInputRef.current?.click()}
                        className="mt-2.5 w-full rounded-full border border-[#101010] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.08em] hover:bg-[#101010] hover:text-white disabled:opacity-50"
                      >
                        {replacingImage ? 'Uploading...' : 'Replace Image'}
                      </button>
                    </div>

                    <div className="space-y-3.5 sm:col-span-8">
                      <div>
                        <label className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                          Title
                        </label>
                        <input
                          type="text"
                          value={editDraft.title}
                          onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                            Category
                          </label>
                          <select
                            value={editDraft.category}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                category: e.target.value as SpecificCategoryId,
                              })
                            }
                            className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3 py-2 text-sm"
                          >
                            {PORTFOLIO_CATEGORIES.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                            Year
                          </label>
                          <input
                            type="text"
                            value={editDraft.year}
                            onChange={(e) => setEditDraft({ ...editDraft, year: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm tabular-nums"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                          Google Drive or External Link
                        </label>
                        <input
                          type="url"
                          value={editDraft.externalUrl ?? ''}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, externalUrl: e.target.value })
                          }
                          placeholder="https://drive.google.com/..."
                          className="mt-1 w-full rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]">
                          Description
                        </label>
                        <textarea
                          rows={3}
                          value={editDraft.description}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, description: e.target.value })
                          }
                          className="mt-1 w-full resize-none rounded-xl border border-[#D5D5D5] px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div className="flex flex-wrap gap-5">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                          <input
                            type="checkbox"
                            checked={editDraft.featured}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, featured: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#0B0B0B]"
                          />
                          Featured on Homepage
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                          <input
                            type="checkbox"
                            checked={editDraft.status === 'draft'}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                status: e.target.checked ? 'draft' : 'published',
                              })
                            }
                            className="h-4 w-4 accent-[#0B0B0B]"
                          />
                          Draft (Hidden)
                        </label>
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(editDraft)}
                          className="rounded-full border border-[#101010] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.08em]"
                        >
                          Preview
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="rounded-full bg-[#0B0B0B] px-6 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white disabled:opacity-50"
                        >
                          {savingEdit ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pre-Publish Preview Modal */}
          <AnimatePresence>
            {previewItem && (
              <motion.div
                key="preview-modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0B0B0B]/88 p-4"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewItem(null);
                }}
              >
                <motion.div
                  initial={{ scale: 0.96 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.96 }}
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#0F0F0F] text-white"
                >
                  <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                    <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-white/70">
                      Live Preview · {getCategoryMeta(previewItem.category).label}{' '}
                      {previewItem.status === 'draft' ? '· DRAFT' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewItem(null)}
                      aria-label="Close preview"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white hover:text-[#0B0B0B]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex justify-center bg-[#080808] p-6">
                    <img
                      src={previewItem.image}
                      alt={previewItem.title}
                      className="max-h-[56vh] w-auto rounded-md object-contain"
                    />
                  </div>
                  <div className="border-t border-white/10 px-6 py-5">
                    <h4 className="font-[var(--font-display)] text-lg font-semibold uppercase">
                      {previewItem.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-white/70">
                      {previewItem.description}
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
