import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, FileText, CheckSquare, BarChart3, Users, LogIn, LogOut,
  Download, Plus, CheckCircle2, AlertTriangle, Clock, Newspaper, FolderOpen,
  Building2, Send, Sparkles, Archive
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import api from './api';

type Tab = 'portal' | 'documentos' | 'plan' | 'analitica' | 'roles';

export function App() {
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('integridad_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState<Tab>('portal');
  const [showLoginModal, setShowLoginModal] = useState(false);

  const [email, setEmail] = useState('admin.integridad@quindio.gov.co');
  const [password, setPassword] = useState('AdminQuindio2026*');
  const [loginError, setLoginError] = useState('');

  const [news, setNews] = useState<any[]>([]);
  const [repoDocs, setRepoDocs] = useState<any[]>([]);
  const [catalogs, setCatalogs] = useState<{ templates: any[]; staff: any[] }>({ templates: [], staff: [] });
  const [programs, setPrograms] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<{ activities: any[]; alerts: any[] }>({ activities: [], alerts: [] });
  const [roles, setRoles] = useState<any[]>([]);

  const [docType, setDocType] = useState<'asistencia' | 'acta' | 'circular'>('asistencia');

  const [attForm, setAttForm] = useState({
    dependency: 'SecretarÃ­a Administrativa - DirecciÃ³n Administrativa de Talento Humano',
    eventDate: new Date().toISOString().split('T')[0],
    eventTime: '09:00 AM',
    topic: '',
    attendees: [{ fullName: '', documentId: '', entity: 'GobernaciÃ³n del QuindÃ­o', position: '', phone: '', email: '' }],
  });
  const [lastGeneratedDoc, setLastGeneratedDoc] = useState<{ docxUrl?: string; pdfUrl?: string; code?: string } | null>(null);

  const [minForm, setMinForm] = useState({
    meetingDate: new Date().toISOString().split('T')[0],
    startTime: '08:30 AM',
    endTime: '10:30 AM',
    location: 'Sala de Juntas Piso 16 - GobernaciÃ³n del QuindÃ­o',
    objective: '',
    thematicContent: '',
    conclusions: '',
    responsibleName: 'Yerson Camilo Piedrahita Artunduaga',
    responsibleRole: 'Equipo CÃ³digo de Integridad y GESCO+I',
    elaboratedBy: 'JosÃ© Duvan Lizarazo Cubillos',
    elaboratedRole: 'Jefe de Oficina OCIG',
  });

  const [circForm, setCircForm] = useState({
    recipient: 'SECRETARIOS DE DESPACHO, DIRECTORES DE DEPARTAMENTO, JEFES DE OFICINA Y SERVIDORES PÃšBLICOS',
    subject: 'JORNADA DE APROPIACIÃ“N DEL CÃ“DIGO DE INTEGRIDAD Y VALORES DEL SERVICIO PÃšBLICO',
    introText: 'En el marco de la implementaciÃ³n de la Sexta DimensiÃ³n del Modelo Integrado de PlaneaciÃ³n y GestiÃ³n (MIPG) y el fortalecimiento de la cultura de integridad en la GobernaciÃ³n del QuindÃ­o, se convoca a participar activamente en las siguientes jornadas institucionales:',
    closingText: 'Agradecemos su compromiso y puntual asistencia para seguir consolidando una gestiÃ³n pÃºblica transparente al servicio de los quindianos.',
    projectedBy: 'Yerson Camilo Piedrahita Artunduaga',
    reviewedBy: 'Jhonny AndrÃ©s GarzÃ³n Ocampo',
  });

  const [newProgName, setNewProgName] = useState('');
  const [actForm, setActForm] = useState({
    programId: '',
    name: '',
    responsibleRoleId: '3',
    targetQuantity: 4,
    weightPercentage: 25,
    deadlineDate: '2026-11-30',
  });

  const [evForm, setEvForm] = useState({
    activityId: '',
    executionNumber: 1,
    executionDate: new Date().toISOString().split('T')[0],
    videoLinks: '',
  });
  const [minuteFile, setMinuteFile] = useState<File | null>(null);
  const [attendanceFile, setAttendanceFile] = useState<File | null>(null);
  const [photoFiles, setPhotoFiles] = useState<FileList | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    loadPublicData();
  }, []);

  useEffect(() => {
    if (user) {
      loadPrivateData();
    }
  }, [user, activeTab]);

  const loadPublicData = async () => {
    try {
      const [newsRes, repoRes] = await Promise.all([
        api.get('/tracking/public/news'),
        api.get('/tracking/public/repository'),
      ]);
      setNews(newsRes.data);
      setRepoDocs(repoRes.data);
    } catch (err) {
      console.error('Error cargando portal pÃºblico:', err);
    }
  };

  const loadPrivateData = async () => {
    try {
      if (activeTab === 'documentos') {
        const res = await api.get('/docs/catalogs');
        setCatalogs(res.data);
      } else if (activeTab === 'plan') {
        const [progRes, rolesRes] = await Promise.all([
          api.get('/tracking/programs?year=2026'),
          api.get('/auth/roles').catch(() => ({ data: [] })),
        ]);
        setPrograms(progRes.data);
        if (rolesRes.data.length) setRoles(rolesRes.data);
      } else if (activeTab === 'analitica') {
        const res = await api.get('/tracking/analytics/summary?year=2026');
        setAnalytics(res.data);
      } else if (activeTab === 'roles') {
        const res = await api.get('/auth/roles');
        setRoles(res.data);
      }
    } catch (err) {
      console.error('Error cargando datos privados:', err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('integridad_token', res.data.token);
      localStorage.setItem('integridad_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      setShowLoginModal(false);
      setActiveTab('plan');
    } catch (err: any) {
      setLoginError(err.response?.data?.error || 'Error al iniciar sesiÃ³n');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('integridad_token');
    localStorage.removeItem('integridad_user');
    setUser(null);
    setActiveTab('portal');
  };

  const submitAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/docs/attendance', attForm);
      setLastGeneratedDoc({ ...res.data.files, code: res.data.sheet.code });
      setStatusMsg(`Listado ${res.data.sheet.code} registrado exitosamente.`);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Error generando listado');
    }
  };

  const submitMinute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/docs/minutes', minForm);
      setLastGeneratedDoc({ ...res.data.files, code: `Acta ${res.data.minute.consecutiveNumber}` });
      setStatusMsg(`Acta ${res.data.minute.consecutiveNumber} generada exitosamente.`);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Error generando acta');
    }
  };

  const submitCircular = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/docs/circulars', circForm);
      setLastGeneratedDoc({ ...res.data.files, code: `Circular ${res.data.circular.circularNumber}` });
      setStatusMsg(`Circular ${res.data.circular.circularNumber} generada exitosamente.`);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Error generando circular');
    }
  };

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProgName.trim()) return;
    await api.post('/tracking/programs', { name: newProgName, year: 2026 });
    setNewProgName('');
    loadPrivateData();
  };

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/tracking/activities', actForm);
    setActForm({ ...actForm, name: '' });
    loadPrivateData();
  };

  const handleUploadEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evForm.activityId) return alert('Seleccione una actividad');
    const fd = new FormData();
    fd.append('activityId', evForm.activityId);
    fd.append('executionNumber', String(evForm.executionNumber));
    fd.append('executionDate', evForm.executionDate);
    if (evForm.videoLinks) {
      fd.append('videoLinks', JSON.stringify(evForm.videoLinks.split(',').map((s) => s.trim())));
    }
    if (minuteFile) fd.append('minuteFile', minuteFile);
    if (attendanceFile) fd.append('attendanceFile', attendanceFile);
    if (photoFiles) {
      Array.from(photoFiles).forEach((file) => fd.append('photos', file));
    }

    await api.post('/tracking/evidences', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    setStatusMsg('Evidencia cargada y verificada en el Checklist de 3 soportes.');
    setMinuteFile(null);
    setAttendanceFile(null);
    setPhotoFiles(null);
    loadPrivateData();
  };

  const handleApproveEvidence = async (evidenceId: number, status: 'APROBADO' | 'DEVUELTO') => {
    await api.patch(`/tracking/evidences/${evidenceId}/validate`, {
      validationStatus: status,
      reviewerNotes: status === 'APROBADO' ? 'Cumple con los 3 soportes institucionales.' : 'Revisar soportes adjuntos.',
    });
    loadPrivateData();
  };

  const handleDownloadZip = async () => {
    try {
      const res = await api.get('/tracking/export-zip?year=2026', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Evidencias_Integridad_Quindio_2026.zip');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      alert('No tiene permisos o no hay evidencias para exportar.');
    }
  };

  const togglePermission = async (perm: any, field: string) => {
    const updated = { ...perm, [field]: !perm[field] };
    await api.put(`/auth/roles/permissions/${perm.id}`, updated);
    loadPrivateData();
  };

  const chartData = analytics.activities.map((a) => {
    const approved = a.executions.filter((e: any) => e.validationStatus === 'APROBADO').length;
    const pct = a.targetQuantity > 0 ? Math.min(100, Math.round((approved / a.targetQuantity) * 100)) : 0;
    return { name: a.name.substring(0, 22), avance: pct };
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      <header className="bg-emerald-900 text-white shadow-lg border-b-4 border-amber-400">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-amber-400 text-emerald-950 p-2.5 rounded-xl shadow">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-emerald-200 font-semibold">
                GobernaciÃ³n del QuindÃ­o Â· DirecciÃ³n Administrativa de Talento Humano
              </p>
              <h1 className="text-xl font-bold tracking-tight">
                Sistema de GestiÃ³n del CÃ³digo de Integridad (MIPG)
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3 bg-emerald-800/80 px-3.5 py-2 rounded-xl border border-emerald-700">
                <div className="text-right">
                  <p className="text-sm font-semibold leading-tight">{user.fullName}</p>
                  <p className="text-xs text-amber-300">{user.role?.name}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 bg-red-600/90 hover:bg-red-600 rounded-lg text-white transition"
                  title="Cerrar sesiÃ³n"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-bold px-4 py-2 rounded-xl shadow transition"
              >
                <LogIn className="w-4 h-4" /> Acceso Institucional
              </button>
            )}
          </div>
        </div>

        <nav className="bg-emerald-950/70 border-t border-emerald-800">
          <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 py-2">
            <button
              onClick={() => setActiveTab('portal')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'portal' ? 'bg-emerald-700 text-white shadow' : 'text-emerald-200 hover:bg-emerald-900'
              }`}
            >
              <Building2 className="w-4 h-4" /> Portal Ciudadano
            </button>

            {user && (
              <>
                <button
                  onClick={() => setActiveTab('documentos')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                    activeTab === 'documentos' ? 'bg-emerald-700 text-white shadow' : 'text-emerald-200 hover:bg-emerald-900'
                  }`}
                >
                  <FileText className="w-4 h-4" /> Generador Oficial (F-CIG)
                </button>
                <button
                  onClick={() => setActiveTab('plan')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                    activeTab === 'plan' ? 'bg-emerald-700 text-white shadow' : 'text-emerald-200 hover:bg-emerald-900'
                  }`}
                >
                  <CheckSquare className="w-4 h-4" /> Plan de AcciÃ³n y Evidencias
                </button>
                <button
                  onClick={() => setActiveTab('analitica')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                    activeTab === 'analitica' ? 'bg-emerald-700 text-white shadow' : 'text-emerald-200 hover:bg-emerald-900'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" /> AnalÃ­tica e Informes ZIP
                </button>
                {user.role?.code === 'ADMINISTRADOR' && (
                  <button
                    onClick={() => setActiveTab('roles')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                      activeTab === 'roles' ? 'bg-emerald-700 text-white shadow' : 'text-emerald-200 hover:bg-emerald-900'
                    }`}
                  >
                    <Users className="w-4 h-4" /> Roles y Permisos RBAC
                  </button>
                )}
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        {statusMsg && (
          <div className="mb-6 bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" /> {statusMsg}
            </span>
            <button onClick={() => setStatusMsg('')} className="text-xs underline">Cerrar</button>
          </div>
        )}

        {activeTab === 'portal' && (
          <div className="space-y-8">
            <section className="bg-gradient-to-r from-emerald-800 to-emerald-950 text-white rounded-2xl p-8 shadow-md">
              <span className="bg-amber-400 text-emerald-950 text-xs font-bold px-3 py-1 rounded-full uppercase">
                Sexta DimensiÃ³n MIPG Â· GestiÃ³n del Conocimiento e Integridad
              </span>
              <h2 className="text-3xl font-extrabold mt-3">
                Valores del Servicio PÃºblico en el Departamento del QuindÃ­o
              </h2>
              <p className="text-emerald-100 mt-2 max-w-3xl">
                Promovemos la apropiaciÃ³n de los valores institucionales (Honestidad, Respeto, Compromiso, Diligencia y Justicia)
                mediante transparencia, control social y seguimiento riguroso a nuestras jornadas departamentales.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
                {[
                  { val: 'Honestidad', desc: 'Actuar siempre con fundamento en la verdad y transparencia.' },
                  { val: 'Respeto', desc: 'Reconocer, valorar y tratar de manera digna a todas las personas.' },
                  { val: 'Compromiso', desc: 'Ser consciente de la importancia del rol como servidor pÃºblico.' },
                  { val: 'Diligencia', desc: 'Cumplir los deberes y responsabilidades con atenciÃ³n y prontitud.' },
                  { val: 'Justicia', desc: 'Actuar con imparcialidad garantizando los derechos ciudadanos.' },
                ].map((item) => (
                  <div key={item.val} className="bg-white/10 backdrop-blur p-4 rounded-xl border border-white/15">
                    <h3 className="font-bold text-amber-300">{item.val}</h3>
                    <p className="text-xs text-emerald-50 mt-1">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-emerald-900 flex items-center gap-2 mb-4">
                  <Newspaper className="w-5 h-5 text-emerald-600" /> Cartelera de Jornadas y Noticias
                </h3>
                {news.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    AÃºn no hay boletines publicados. Inicie sesiÃ³n con su rol institucional para publicar jornadas.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {news.map((n) => (
                      <article key={n.id} className="border-b border-slate-100 pb-3">
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          {n.category}
                        </span>
                        <h4 className="font-bold text-slate-900 mt-1">{n.title}</h4>
                        <p className="text-sm text-slate-600 mt-1">{n.summary}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-emerald-900 flex items-center gap-2 mb-4">
                  <FolderOpen className="w-5 h-5 text-amber-600" /> Repositorio Normativo y PedagÃ³gico
                </h3>
                {repoDocs.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    El repositorio pÃºblico estÃ¡ listo para publicar guÃ­as, decretos y piezas pedagÃ³gicas del CÃ³digo de Integridad.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {repoDocs.map((d) => (
                      <div key={d.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border">
                        <div>
                          <p className="font-semibold text-sm">{d.title}</p>
                          <p className="text-xs text-slate-500">{d.category} Â· {d.fileType}</p>
                        </div>
                        <a href={d.fileUrl} target="_blank" rel="noreferrer" className="text-emerald-700 hover:text-emerald-900">
                          <Download className="w-5 h-5" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'documentos' && user && (
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-xl font-bold text-emerald-950 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" /> Generador Automatizado de Formatos de Calidad
                </h2>
                <p className="text-sm text-slate-500">
                  Diligencie los datos institucionales para inyectar automÃ¡ticamente en las plantillas oficiales .DOCX y .PDF
                </p>
              </div>
              <div className="flex gap-2">
                {[
                  { id: 'asistencia', label: 'Asistencia (F-CIG-04)' },
                  { id: 'acta', label: 'Acta de ReuniÃ³n (F-CIG-03)' },
                  { id: 'circular', label: 'Circular Institucional' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setDocType(t.id as any); setLastGeneratedDoc(null); }}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                      docType === t.id ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {lastGeneratedDoc && (
              <div className="bg-amber-50 border border-amber-300 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-amber-950">Documento {lastGeneratedDoc.code} listo para descarga</p>
                  <p className="text-xs text-amber-800">Si la plantilla .docx estÃ¡ cargada en server/templates/, ya puedes descargarlo:</p>
                </div>
                <div className="flex gap-3">
                  {lastGeneratedDoc.docxUrl && (
                    <a href={lastGeneratedDoc.docxUrl} download className="bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                      <Download className="w-4 h-4" /> Descargar Word (.DOCX)
                    </a>
                  )}
                  {lastGeneratedDoc.pdfUrl && (
                    <a href={lastGeneratedDoc.pdfUrl} target="_blank" rel="noreferrer" className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                      <FileText className="w-4 h-4" /> Ver PDF
                    </a>
                  )}
                </div>
              </div>
            )}

            {docType === 'asistencia' && (
              <form onSubmit={submitAttendance} className="space-y-4">
                <div className="grid md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Dependencia Convocante</label>
                    <select
                      value={attForm.dependency}
                      onChange={(e) => setAttForm({ ...attForm, dependency: e.target.value })}
                      className="w-full border rounded-xl px-3 py-2 text-sm"
                    >
                      {catalogs.templates.filter((t) => t.category === 'DEPENDENCIA').map((d) => (
                        <option key={d.id} value={d.content}>{d.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Fecha</label>
                    <input
                      type="date"
                      value={attForm.eventDate}
                      onChange={(e) => setAttForm({ ...attForm, eventDate: e.target.value })}
                      className="w-full border rounded-xl px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Hora</label>
                    <input
                      type="text"
                      value={attForm.eventTime}
                      onChange={(e) => setAttForm({ ...attForm, eventTime: e.target.value })}
                      className="w-full border rounded-xl px-3 py-2 text-sm"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Tema o Jornada Desarrollada</label>
                  <input
                    type="text"
                    placeholder="Ej: Taller de apropiaciÃ³n del CÃ³digo de Integridad - Valor de la Diligencia"
                    value={attForm.topic}
                    onChange={(e) => setAttForm({ ...attForm, topic: e.target.value })}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-600">Listado de Asistentes</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttForm({
                          ...attForm,
                          attendees: [...attForm.attendees, { fullName: '', documentId: '', entity: 'GobernaciÃ³n del QuindÃ­o', position: '', phone: '', email: '' }],
                        })
                      }
                      className="text-xs bg-emerald-100 text-emerald-900 font-bold px-3 py-1 rounded-lg flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar Fila
                    </button>
                  </div>

                  {attForm.attendees.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-xl border">
                      <input
                        placeholder="Nombres y Apellidos"
                        value={row.fullName}
                        onChange={(e) => {
                          const list = [...attForm.attendees];
                          list[idx].fullName = e.target.value;
                          setAttForm({ ...attForm, attendees: list });
                        }}
                        className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        required
                      />
                      <input
                        placeholder="CÃ©dula"
                        value={row.documentId}
                        onChange={(e) => {
                          const list = [...attForm.attendees];
                          list[idx].documentId = e.target.value;
                          setAttForm({ ...attForm, attendees: list });
                        }}
                        className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        required
                      />
                      <input
                        placeholder="Cargo"
                        value={row.position}
                        onChange={(e) => {
                          const list = [...attForm.attendees];
                          list[idx].position = e.target.value;
                          setAttForm({ ...attForm, attendees: list });
                        }}
                        className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        required
                      />
                      <input
                        placeholder="TelÃ©fono"
                        value={row.phone}
                        onChange={(e) => {
                          const list = [...attForm.attendees];
                          list[idx].phone = e.target.value;
                          setAttForm({ ...attForm, attendees: list });
                        }}
                        className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                      />
                      <input
                        placeholder="Correo institucional"
                        value={row.email}
                        onChange={(e) => {
                          const list = [...attForm.attendees];
                          list[idx].email = e.target.value;
                          setAttForm({ ...attForm, attendees: list });
                        }}
                        className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                      />
                    </div>
                  ))}
                </div>

                <button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-2">
                  <Send className="w-4 h-4" /> Guardar y Generar Formato F-CIG-04
                </button>
              </form>
            )}

            {docType === 'acta' && (
              <form onSubmit={submitMinute} className="space-y-4">
                <div className="grid md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Fecha ReuniÃ³n</label>
                    <input type="date" value={minForm.meetingDate} onChange={(e) => setMinForm({ ...minForm, meetingDate: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Hora Inicio</label>
                    <input type="text" value={minForm.startTime} onChange={(e) => setMinForm({ ...minForm, startTime: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Hora Fin</label>
                    <input type="text" value={minForm.endTime} onChange={(e) => setMinForm({ ...minForm, endTime: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Lugar</label>
                    <input type="text" value={minForm.location} onChange={(e) => setMinForm({ ...minForm, location: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Objetivo de la ReuniÃ³n</label>
                  <textarea rows={2} value={minForm.objective} onChange={(e) => setMinForm({ ...minForm, objective: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Desarrollo TemÃ¡tico</label>
                  <textarea rows={4} value={minForm.thematicContent} onChange={(e) => setMinForm({ ...minForm, thematicContent: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Conclusiones y Compromisos</label>
                  <textarea rows={3} value={minForm.conclusions} onChange={(e) => setMinForm({ ...minForm, conclusions: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                </div>

                <button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-2">
                  <Send className="w-4 h-4" /> Guardar y Generar Acta F-CIG-03
                </button>
              </form>
            )}

            {docType === 'circular' && (
              <form onSubmit={submitCircular} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">PARA (Destinatarios)</label>
                  <input type="text" value={circForm.recipient} onChange={(e) => setCircForm({ ...circForm, recipient: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">ASUNTO</label>
                  <input type="text" value={circForm.subject} onChange={(e) => setCircForm({ ...circForm, subject: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Cuerpo / IntroducciÃ³n</label>
                  <textarea rows={3} value={circForm.introText} onChange={(e) => setCircForm({ ...circForm, introText: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Cierre Institucional</label>
                  <textarea rows={2} value={circForm.closingText} onChange={(e) => setCircForm({ ...circForm, closingText: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm" required />
                </div>
                <button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-2">
                  <Send className="w-4 h-4" /> Generar Circular Oficial
                </button>
              </form>
            )}
          </div>
        )}

        {activeTab === 'plan' && user && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <form onSubmit={handleCreateProgram} className="bg-white p-5 rounded-2xl border shadow-sm space-y-3">
                <h3 className="font-bold text-emerald-900">1. Nuevo Programa EstratÃ©gico (2026)</h3>
                <div className="flex gap-2">
                  <input
                    placeholder="Ej: ApropiaciÃ³n de Valores y Cultura de Integridad"
                    value={newProgName}
                    onChange={(e) => setNewProgName(e.target.value)}
                    className="flex-1 border rounded-xl px-3 py-2 text-sm"
                    required
                  />
                  <button type="submit" className="bg-emerald-800 text-white px-4 py-2 rounded-xl text-sm font-bold">
                    Crear
                  </button>
                </div>
              </form>

              <form onSubmit={handleCreateActivity} className="bg-white p-5 rounded-2xl border shadow-sm space-y-3">
                <h3 className="font-bold text-emerald-900">2. Programar Actividad en el Plan</h3>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={actForm.programId}
                    onChange={(e) => setActForm({ ...actForm, programId: e.target.value })}
                    className="border rounded-xl px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Seleccione Programa...</option>
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <select
                    value={actForm.responsibleRoleId}
                    onChange={(e) => setActForm({ ...actForm, responsibleRoleId: e.target.value })}
                    className="border rounded-xl px-3 py-2 text-sm"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    placeholder="Nombre de la actividad"
                    value={actForm.name}
                    onChange={(e) => setActForm({ ...actForm, name: e.target.value })}
                    className="col-span-2 border rounded-xl px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Meta"
                    value={actForm.targetQuantity}
                    onChange={(e) => setActForm({ ...actForm, targetQuantity: Number(e.target.value) })}
                    className="border rounded-xl px-3 py-2 text-sm"
                    required
                  />
                </div>
                <button type="submit" className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2 rounded-xl text-sm">
                  + Agregar Actividad
                </button>
              </form>
            </div>

            <form onSubmit={handleUploadEvidence} className="bg-white p-6 rounded-2xl border-2 border-emerald-200 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-emerald-950">
                3. Cargar Evidencia de EjecuciÃ³n (Checklist Obligatorio de 3 Soportes)
              </h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Actividad Ejecutada</label>
                  <select
                    value={evForm.activityId}
                    onChange={(e) => setEvForm({ ...evForm, activityId: e.target.value })}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Seleccione actividad...</option>
                    {programs.flatMap((p) =>
                      p.activities.map((a: any) => (
                        <option key={a.id} value={a.id}>{p.name} â†’ {a.name}</option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">NÂ° EjecuciÃ³n</label>
                  <input
                    type="number"
                    min={1}
                    value={evForm.executionNumber}
                    onChange={(e) => setEvForm({ ...evForm, executionNumber: Number(e.target.value) })}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Fecha EjecuciÃ³n</label>
                  <input
                    type="date"
                    value={evForm.executionDate}
                    onChange={(e) => setEvForm({ ...evForm, executionDate: e.target.value })}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border">
                <div>
                  <label className="block text-xs font-bold text-emerald-900 mb-1">Paso 1: Acta Oficial (F-CIG-03)</label>
                  <input type="file" onChange={(e) => setMinuteFile(e.target.files?.[0] || null)} className="text-xs w-full" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-emerald-900 mb-1">Paso 2: Asistencia (F-CIG-04)</label>
                  <input type="file" onChange={(e) => setAttendanceFile(e.target.files?.[0] || null)} className="text-xs w-full" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-emerald-900 mb-1">Paso 3: Registro FotogrÃ¡fico / Video</label>
                  <input type="file" multiple accept="image/*" onChange={(e) => setPhotoFiles(e.target.files)} className="text-xs w-full mb-1" />
                  <input
                    placeholder="O enlaces de video separados por coma"
                    value={evForm.videoLinks}
                    onChange={(e) => setEvForm({ ...evForm, videoLinks: e.target.value })}
                    className="w-full border rounded-lg px-2 py-1 text-xs bg-white"
                  />
                </div>
              </div>

              <button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-6 py-2.5 rounded-xl text-sm">
                Registrar EjecuciÃ³n en el Sistema
              </button>
            </form>

            {programs.map((prog) => (
              <div key={prog.id} className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
                <h4 className="text-lg font-bold text-emerald-950 border-b pb-2">{prog.name}</h4>
                {prog.activities.map((act: any) => (
                  <div key={act.id} className="p-4 bg-slate-50 rounded-xl border space-y-3">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{act.name}</p>
                        <p className="text-xs text-slate-500">Responsable: {act.responsibleRole?.name} Â· Meta: {act.targetQuantity}</p>
                      </div>
                      <span className="text-xs font-bold bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full">
                        {act.executions.filter((e: any) => e.validationStatus === 'APROBADO').length} / {act.targetQuantity} Aprobadas
                      </span>
                    </div>

                    {act.executions.map((ev: any) => (
                      <div key={ev.id} className="bg-white p-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-3">
                          <span className="font-bold">EjecuciÃ³n #{ev.executionNumber}</span>
                          <span className={ev.hasMinute ? 'text-emerald-700 font-semibold' : 'text-red-500'}>
                            {ev.hasMinute ? 'âœ” Acta' : 'âœ˜ Sin Acta'}
                          </span>
                          <span className={ev.hasAttendance ? 'text-emerald-700 font-semibold' : 'text-red-500'}>
                            {ev.hasAttendance ? 'âœ” Asistencia' : 'âœ˜ Sin Asistencia'}
                          </span>
                          <span className={ev.hasVisualMedia ? 'text-emerald-700 font-semibold' : 'text-red-500'}>
                            {ev.hasVisualMedia ? 'âœ” Fotos/Video' : 'âœ˜ Sin Visual'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-full font-bold ${
                            ev.validationStatus === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' :
                            ev.validationStatus === 'INCOMPLETO' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ev.validationStatus}
                          </span>
                          {(user.role?.code === 'ADMINISTRADOR' || user.role?.code === 'GESTOR_INTEGRIDAD') && ev.validationStatus !== 'APROBADO' && (
                            <button
                              onClick={() => handleApproveEvidence(ev.id, 'APROBADO')}
                              className="bg-emerald-700 text-white px-2.5 py-1 rounded font-semibold hover:bg-emerald-800"
                            >
                              Aprobar
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'analitica' && user && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-emerald-950">Tablero de Cumplimiento FURAG / MIPG 2026</h2>
                <p className="text-sm text-slate-500">Descargue el paquete jerarquizado de evidencias listo para auditorÃ­a</p>
              </div>
              <button
                onClick={handleDownloadZip}
                className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-5 py-3 rounded-xl flex items-center gap-2 shadow"
              >
                <Archive className="w-5 h-5 text-amber-300" /> Descargar Paquete Evidencias (.ZIP)
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                            {(() => {
                const detailedChartData = (analytics?.activities || []).map((a: any, idx: number) => ({
                  code: `Act. ${idx + 1}`,
                  name: a.activityName || chartData[idx]?.name || `Actividad ${idx + 1}`,
                  responsible: a.responsibleRole || 'Equipo de Integridad',
                  avance: Math.round(Number(a.percentage ?? chartData[idx]?.avance ?? 0)),
                  labelPct: `${Math.round(Number(a.percentage ?? chartData[idx]?.avance ?? 0))}%`,
                }));
                return (
                  <div className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h3 className="font-bold text-slate-800">Porcentaje de Cumplimiento por Actividad</h3>
                        <div className="flex items-center gap-3 text-[11px] text-slate-600">
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-800 inline-block"></span>100% Cumplida</span>
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block"></span>En proceso</span>
                          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-slate-300 inline-block"></span>0% Pendiente</span>
                        </div>
                      </div>
                      <div style={{ height: Math.max(240, detailedChartData.length * 46) }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={detailedChartData} layout="vertical" margin={{ top: 4, right: 44, left: 4, bottom: 4 }}>
                            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                            <YAxis type="category" dataKey="code" width={54} tick={{ fontSize: 12, fontWeight: 700, fill: '#1e293b' }} />
                            <Tooltip
                              cursor={{ fill: '#f8fafc' }}
                              content={({ active, payload }) => {
                                if (!active || !payload || !payload.length) return null;
                                const item = payload[0].payload;
                                return (
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-lg max-w-xs text-xs space-y-1">
                                    <p className="font-bold text-emerald-900">{item.code} — {item.avance}% de cumplimiento</p>
                                    <p className="text-slate-700 leading-snug">{item.name}</p>
                                    <p className="text-slate-400 pt-1">Responsable: {item.responsible}</p>
                                  </div>
                                );
                              }}
                            />
                            <Bar dataKey="avance" radius={[0, 6, 6, 0]} barSize={22} background={{ fill: '#f1f5f9', radius: 6 }}>
                              {detailedChartData.map((entry, idx) => (
                                <Cell
                                  key={idx}
                                  fill={entry.avance >= 100 ? '#065f46' : entry.avance > 0 ? '#f59e0b' : '#cbd5e1'}
                                />
                              ))}
                              <LabelList dataKey="labelPct" position="right" style={{ fontSize: 11, fontWeight: 700, fill: '#334155' }} />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 max-h-40 overflow-y-auto">
                      {detailedChartData.map((item) => (
                        <div key={item.code} className="flex items-start justify-between gap-2 text-xs">
                          <p className="text-slate-600 leading-tight">
                            <span className="font-bold text-slate-800">{item.code}:</span> {item.name}
                          </p>
                          <span className={`shrink-0 font-bold px-2 py-0.5 rounded-full text-[11px] ${
                            item.avance >= 100 ? 'bg-emerald-100 text-emerald-800' :
                            item.avance > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {item.avance}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-3">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" /> SemÃ¡foro de Alertas de Vencimiento
                </h3>
                {analytics.alerts.length === 0 ? (
                  <p className="text-sm text-slate-500">No hay alertas pendientes en este periodo.</p>
                ) : (
                  analytics.alerts.map((al) => (
                    <div key={al.activityId} className="p-3 rounded-xl border flex items-center justify-between text-sm">
                      <div>
                        <p className="font-bold">{al.activityName}</p>
                        <p className="text-xs text-slate-500">{al.responsibleRole}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                        al.severity === 'ROJO' ? 'bg-red-100 text-red-800' :
                        al.severity === 'AMARILLO' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        <Clock className="w-3.5 h-3.5" /> {al.daysLeft} dÃ­as
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'roles' && user?.role?.code === 'ADMINISTRADOR' && (
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-6">
            <div>
              <h2 className="text-xl font-bold text-emerald-950">Matriz Editable de Permisos por Rol (RBAC)</h2>
              <p className="text-sm text-slate-500">Active o desactive permisos en tiempo real para los 5 equipos institucionales</p>
            </div>
            <div className="space-y-6">
              {roles.map((r) => (
                <div key={r.id} className="border rounded-xl p-4">
                  <h3 className="font-bold text-emerald-900 mb-3">{r.name} ({r.code})</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700">
                          <th className="p-2">MÃ³dulo</th>
                          <th className="p-2 text-center">Ver</th>
                          <th className="p-2 text-center">Crear</th>
                          <th className="p-2 text-center">Editar</th>
                          <th className="p-2 text-center">Aprobar</th>
                          <th className="p-2 text-center">Eliminar</th>
                          <th className="p-2 text-center">Exportar ZIP</th>
                        </tr>
                      </thead>
                      <tbody>
                        {r.permissions.map((p: any) => (
                          <tr key={p.id} className="border-t">
                            <td className="p-2 font-semibold uppercase">{p.module}</td>
                            {['canView', 'canCreate', 'canEdit', 'canApprove', 'canDelete', 'canExportZip'].map((f) => (
                              <td key={f} className="p-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={Boolean(p[f])}
                                  onChange={() => togglePermission(p, f)}
                                  className="w-4 h-4 accent-emerald-700 cursor-pointer"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-emerald-950">Acceso Institucional</h3>
              <button onClick={() => setShowLoginModal(false)} className="text-slate-400 hover:text-slate-700">âœ•</button>
            </div>
            {loginError && <p className="bg-red-50 text-red-700 text-xs p-3 rounded-lg">{loginError}</p>}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Correo Institucional</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">ContraseÃ±a</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  required
                />
              </div>
              <button type="submit" className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-2.5 rounded-xl">
                Ingresar al Sistema
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="bg-slate-900 text-slate-400 text-xs py-6 text-center">
        GobernaciÃ³n del QuindÃ­o Â· SecretarÃ­a Administrativa Â· DirecciÃ³n Administrativa de Talento Humano (GESCO+I e Integridad)
      </footer>
    </div>
  );
}

export default App;
