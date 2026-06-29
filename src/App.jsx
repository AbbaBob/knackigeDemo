import React, { useState } from 'react';
import {
  Mail, ShieldCheck, Users, FileText, Check, X, RotateCcw, Clock,
  Database, Ban, CheckCircle2, AlertTriangle, Lock, Send
} from 'lucide-react';

const REVIEWERS = [
  { name: 'Anna Berger',  role: 'Kälte- & Klimatechnik', color: 'bg-indigo-500' },
  { name: 'Tomas Klein',  role: 'Lüftungstechnik',       color: 'bg-emerald-500' },
  { name: 'Sofia Reuter', role: 'Anlagenbau / Montage',  color: 'bg-rose-500' },
  { name: 'Jan Velten',   role: 'Projektleitung Klima',  color: 'bg-amber-500' },
  { name: 'Mara Dorn',    role: 'Service & Wartung',     color: 'bg-sky-500' },
];

const SUMMARY =
  'Büropark Rheinau GmbH bittet um ein Angebot für eine VRF-Klimaanlage über 3 Etagen (ca. 1.800 m²), inkl. Lüftung, Montage und Inbetriebnahme. Gewünschte Fertigstellung bis Ende Q3.';

const initials = (n) => n.split(' ').map(w => w[0]).join('');
const now = () => new Date().toLocaleTimeString('de-DE');

const STATUS = {
  inbox:      { label: 'Wartet auf Eingang', cls: 'bg-slate-100 text-slate-600' },
  archived:   { label: 'Archiviert',         cls: 'bg-slate-100 text-slate-600' },
  review:     { label: 'In Prüfung (5 Reviewer)', cls: 'bg-indigo-50 text-indigo-700' },
  claimed:    { label: 'Übernommen — in Bearbeitung', cls: 'bg-amber-50 text-amber-700' },
  completed:  { label: 'Angebot erstellt',   cls: 'bg-emerald-50 text-emerald-700' },
  rejectedAll:{ label: 'Abgelehnt',          cls: 'bg-red-50 text-red-700' },
  withdrawn:  { label: 'Widerrufen — abgelehnt', cls: 'bg-red-50 text-red-700' },
};

const STEPS = ['Eingang', 'KI-Check', 'Review', 'Abschluss'];
const stepOf = (s) =>
  s === 'inbox' ? 0 : s === 'archived' ? 1 : (s === 'review' || s === 'claimed') ? 2 : 3;

export default function App() {
  const [scenario, setScenario] = useState('anfrage');
  const [stage, setStage] = useState('inbox');
  const [cards, setCards] = useState([]);
  const [winner, setWinner] = useState(null);
  const [log, setLog] = useState([]);

  const addLog = (text, kind = 'info') => setLog(l => [...l, { t: now(), text, kind }]);

  const process = () => {
    addLog('Mail empfangen von verwaltung@bueropark-rheinau.de');
    if (scenario === 'spam') {
      addLog('KI-Klassifizierung: keine Angebotsanfrage (Newsletter)', 'muted');
      addLog('Archiviert — kein Vorgang angelegt (trotzdem protokolliert)', 'muted');
      setStage('archived');
      return;
    }
    addLog('KI-Klassifizierung: Angebotsanfrage erkannt — Konfidenz 0,92', 'ok');
    addLog('Vorgang #4711 angelegt');
    addLog('Adaptive Cards an 5 Reviewer gesendet');
    setCards(REVIEWERS.map(r => ({ ...r, state: 'open' })));
    setStage('review');
  };

  const decline = (i) => {
    const next = cards.map((c, idx) => idx === i ? { ...c, state: 'declined' } : c);
    const declined = next.filter(c => c.state === 'declined').length;
    setCards(next);
    addLog(`${cards[i].name} hat abgelehnt (${declined}/5)`, 'muted');
    if (declined === 5) {
      addLog('Alle 5 haben abgelehnt → Standard-Absage an Kunden', 'bad');
      setStage('rejectedAll');
    }
  };

  const accept = (i) => {
    const name = cards[i].name;
    const next = cards.map((c, idx) =>
      idx === i ? { ...c, state: 'accepted' }
      : c.state === 'declined' ? c : { ...c, state: 'locked' });
    setCards(next);
    setWinner(name);
    addLog(`${name} hat angenommen → Vorgang gesperrt`, 'ok');
    addLog('Cards der übrigen Reviewer auf „übernommen" aktualisiert');
    setStage('claimed');
  };

  const createOffer = () => {
    addLog(`${winner} hat das Angebot erstellt`, 'ok');
    addLog('Vorgang #4711 abgeschlossen', 'ok');
    setStage('completed');
  };

  const withdraw = () => {
    addLog(`${winner} hat widerrufen`, 'bad');
    addLog('Widerruf = endgültige Absage → Standard-Absage an Kunden', 'bad');
    setStage('withdrawn');
  };

  const reset = () => {
    setStage('inbox'); setCards([]); setWinner(null); setLog([]);
  };

  const counts = {
    declined: cards.filter(c => c.state === 'declined').length,
    accepted: winner ? 1 : 0,
    open: cards.filter(c => c.state === 'open').length,
  };
  const curStep = stepOf(stage);

  const logColor = (k) =>
    k === 'ok' ? 'text-emerald-400' : k === 'bad' ? 'text-rose-400'
    : k === 'muted' ? 'text-slate-500' : 'text-slate-300';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <header className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
              <Mail size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">Angebots-Router</h1>
              <p className="text-xs text-slate-500">Prototyp · Mail → KI → 5 Reviewer → Abschluss</p>
            </div>
          </div>
          <button onClick={reset}
            className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 transition">
            <RotateCcw size={15} /> Zurücksetzen
          </button>
        </header>

        {/* Pipeline */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap
                ${i === curStep ? 'bg-indigo-600 text-white'
                  : i < curStep ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-400 border border-slate-200'}`}>
                {i < curStep ? <Check size={13} /> : <span className="font-mono">{i + 1}</span>} {s}
              </div>
              {i < STEPS.length - 1 && <div className={`h-px w-5 ${i < curStep ? 'bg-indigo-300' : 'bg-slate-200'}`} />}
            </React.Fragment>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-5">

          {/* Main */}
          <div className="lg:col-span-2 space-y-5">

            {stage === 'inbox' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex gap-2 mb-4">
                  {[['anfrage', 'Angebotsanfrage'], ['spam', 'Newsletter (Spam)']].map(([v, l]) => (
                    <button key={v} onClick={() => setScenario(v)}
                      className={`text-sm px-3 py-1.5 rounded-lg border transition
                        ${scenario === v ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                      {l}
                    </button>
                  ))}
                </div>
                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                    <Mail size={14} /> Posteingang (O365)
                  </div>
                  <div className="p-4 text-sm">
                    <p className="font-medium">
                      {scenario === 'anfrage' ? 'Anfrage Klimaanlage — Bürogebäude Rheinau' : 'Fachnewsletter Kältetechnik — neue F-Gase-Verordnung'}
                    </p>
                    <p className="text-slate-500 text-xs mt-0.5">verwaltung@bueropark-rheinau.de · 1 Anhang (PDF)</p>
                    <p className="text-slate-600 mt-3 leading-relaxed">
                      {scenario === 'anfrage'
                        ? 'Sehr geehrte Damen und Herren, für unser Bürogebäude benötigen wir ein Angebot für eine VRF-Klimaanlage inkl. Lüftung über 3 Etagen …'
                        : 'In unserer aktuellen Ausgabe: alles zur neuen F-Gase-Verordnung und zu Kältemittel-Alternativen …'}
                    </p>
                  </div>
                </div>
                <button onClick={process}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition">
                  <ShieldCheck size={16} /> Mail verarbeiten
                </button>
              </div>
            )}

            {stage === 'archived' && (
              <Banner icon={<Ban size={18} />} tone="slate"
                title="Keine Anfrage — archiviert"
                text="Die KI hat am Postfach entschieden: kein Vorgang. Die Mail wurde trotzdem protokolliert, damit nichts spurlos verschwindet." />
            )}

            {(stage === 'review' || stage === 'claimed') && (
              <>
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                    <FileText size={14} /> KI-Zusammenfassung (Inhalt der Cards)
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{SUMMARY}</p>
                </div>

                {stage === 'claimed' && (
                  <div className="flex items-center gap-2 text-sm bg-amber-50 text-amber-800 border border-amber-200 rounded-lg px-4 py-2.5">
                    <Clock size={16} /> Frist: 7 Tage für die Angebotserstellung — danach automatische Erinnerung.
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  {cards.map((c, i) => (
                    <ReviewerCard key={c.name} c={c} i={i} winner={winner}
                      onAccept={() => accept(i)} onDecline={() => decline(i)}
                      onOffer={createOffer} onWithdraw={withdraw} />
                  ))}
                </div>
              </>
            )}

            {stage === 'completed' && (
              <Banner icon={<CheckCircle2 size={18} />} tone="emerald"
                title="Angebot erstellt — Vorgang abgeschlossen"
                text={`${winner} hat den Auftrag übernommen und das Angebot erstellt. Der gesamte Verlauf liegt im Protokoll.`} />
            )}

            {(stage === 'rejectedAll' || stage === 'withdrawn') && (
              <>
                <Banner icon={<AlertTriangle size={18} />} tone="red"
                  title={stage === 'withdrawn' ? 'Widerrufen — endgültige Absage' : 'Abgelehnt — Absage an Kunden'}
                  text={stage === 'withdrawn'
                    ? `${winner} hat nach der Annahme widerrufen. Laut Festlegung gilt der Vorgang damit als endgültig abgelehnt.`
                    : 'Alle 5 Reviewer haben abgelehnt. Es wird automatisch eine höfliche Standard-Absage versendet.'} />
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                    <Send size={14} /> Standard-Absage an verwaltung@bueropark-rheinau.de
                  </div>
                  <p className="p-4 text-sm text-slate-600 leading-relaxed">
                    Sehr geehrte Damen und Herren, vielen Dank für Ihre Anfrage. Leider können wir Ihnen
                    aktuell kein passendes Angebot unterbreiten. Wir würden uns freuen, Sie bei einer
                    künftigen Gelegenheit zu unterstützen. Mit freundlichen Grüßen
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold">Vorgang #4711</h2>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS[stage].cls}`}>
                  {STATUS[stage].label}
                </span>
              </div>
              {cards.length > 0 && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[['Angenommen', counts.accepted, 'text-emerald-600'],
                    ['Abgelehnt', counts.declined, 'text-rose-600'],
                    ['Offen', counts.open, 'text-slate-500']].map(([l, v, cls]) => (
                    <div key={l} className="rounded-lg bg-slate-50 py-2">
                      <div className={`text-xl font-semibold ${cls}`}>{v}</div>
                      <div className="text-[11px] text-slate-500">{l}</div>
                    </div>
                  ))}
                </div>
              )}
              {stage === 'review' && (
                <p className="text-[11px] text-slate-400 mt-3 leading-snug flex items-start gap-1.5">
                  <Users size={13} className="mt-px shrink-0" />
                  Der Erste, der annimmt, gewinnt — die übrigen Cards sperren automatisch.
                </p>
              )}
            </div>

            <div className="bg-slate-900 rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-700 text-xs text-slate-300 flex items-center gap-2">
                <Database size={14} /> Protokoll · SQL Server
              </div>
              <div className="p-3 font-mono text-[11px] leading-relaxed max-h-80 overflow-y-auto space-y-1">
                {log.length === 0 && <p className="text-slate-600">— noch keine Ereignisse —</p>}
                {log.map((e, i) => (
                  <div key={i} className="flex gap-2">
                    <span className="text-slate-600 shrink-0">{e.t}</span>
                    <span className={logColor(e.kind)}>{e.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReviewerCard({ c, i, winner, onAccept, onDecline, onOffer, onWithdraw }) {
  const dim = c.state === 'locked' || c.state === 'declined';
  return (
    <div className={`rounded-xl border bg-white shadow-sm p-4 transition ${dim ? 'opacity-70 border-slate-200' : 'border-slate-200'}`}>
      <div className="flex items-center gap-2.5 mb-3">
        <div className={`h-9 w-9 rounded-full ${c.color} text-white text-xs font-semibold flex items-center justify-center`}>
          {initials(c.name)}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{c.name}</p>
          <p className="text-[11px] text-slate-500 truncate">{c.role}</p>
        </div>
      </div>

      {c.state === 'open' && (
        <div className="flex gap-2">
          <button onClick={onAccept}
            className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium py-2 rounded-lg transition">
            <Check size={15} /> Annehmen
          </button>
          <button onClick={onDecline}
            className="flex-1 inline-flex items-center justify-center gap-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm font-medium py-2 rounded-lg transition">
            <X size={15} /> Ablehnen
          </button>
        </div>
      )}

      {c.state === 'declined' && (
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1.5 rounded-lg">
          <X size={13} /> Abgelehnt
        </div>
      )}

      {c.state === 'locked' && (
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
          <Lock size={13} /> Übernommen von {winner}
        </div>
      )}

      {c.state === 'accepted' && (
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg mb-2.5">
            <Check size={13} /> Angenommen
          </div>
          <div className="flex gap-2">
            <button onClick={onOffer}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 rounded-lg transition">
              <FileText size={15} /> Angebot erstellt
            </button>
            <button onClick={onWithdraw}
              className="flex-1 inline-flex items-center justify-center gap-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-medium py-2 rounded-lg transition">
              <RotateCcw size={15} /> Widerruf
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Banner({ icon, tone, title, text }) {
  const tones = {
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    red: 'bg-red-50 border-red-200 text-red-800',
    slate: 'bg-slate-100 border-slate-200 text-slate-700',
  };
  return (
    <div className={`rounded-xl border p-5 ${tones[tone]}`}>
      <div className="flex items-center gap-2 font-semibold text-sm mb-1">{icon} {title}</div>
      <p className="text-sm opacity-90 leading-relaxed">{text}</p>
    </div>
  );
}
