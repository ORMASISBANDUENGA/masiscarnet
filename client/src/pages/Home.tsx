import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarClock,
  Check,
  ChevronRight,
  CircleHelp,
  CreditCard,
  LogOut,
  Plus,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";

type FormKind = "income" | "expense" | "debt" | "payment";
type Currency = "XAF" | "XOF" | "CDF" | "USD" | "EUR";
const currencyNames: Record<Currency, string> = {
  XAF: "FCFA (XAF)",
  XOF: "FCFA (XOF)",
  CDF: "Franc congolais (CDF)",
  USD: "Dollar US (USD)",
  EUR: "Euro (EUR)",
};
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const formatMoney = (cents: number, currency: Currency) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(cents / 100);
const shortDate = (date: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));

function Brand({ small = false }: { small?: boolean }) {
  return (
    <div className="brand">
      <span className="brand-mark">M</span>
      <span>
        <strong>MASIS</strong>
        {!small && <small>carnet de dépenses</small>}
      </span>
    </div>
  );
}
function LoginScreen() {
  return (
    <main className="login-screen">
      <div className="login-art">
        <div className="login-top">
          <Brand />
          <span className="secure-label">
            <ShieldCheck size={15} /> Espace privé
          </span>
        </div>
        <div className="login-copy">
          <span className="eyebrow">VOTRE ARGENT, EN CLAIR</span>
          <h1>
            Un carnet simple.
            <br />
            <em>Des choix plus sereins.</em>
          </h1>
          <p>
            Vos revenus, vos besoins et vos échéances réunis au même endroit.
          </p>
          <div className="login-note">
            <BookOpen size={18} />
            <span>
              Chaque montant garde sa juste place : reçu, dépensé ou encore dû.
            </span>
          </div>
        </div>
        <div className="login-footer">
          Confidentiel par conception <span>•</span> Vos données restent à vous
        </div>
      </div>
      <section className="login-panel">
        <div className="login-panel-inner">
          <span className="eyebrow">VOTRE CARNET PERSONNEL</span>
          <h2>Connectez-vous à votre espace</h2>
          <p>
            Utilisez votre compte Manus pour retrouver vos données financières
            en toute sécurité.
          </p>
          <Button
            className="login-button"
            onClick={() => {
              try {
                startLogin();
              } catch {
                toast.error("La connexion n’est pas encore configurée.");
              }
            }}
          >
            Continuer avec Manus <ChevronRight size={17} />
          </Button>
          <div className="login-privacy">
            <ShieldCheck size={16} />
            <span>
              Connexion sécurisée. Aucun accès à vos comptes bancaires.
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function Home() {
  const auth = useAuth();
  const utils = trpc.useUtils();
  const [currency, setCurrency] = useState<Currency>(() => {
    const saved =
      typeof window !== "undefined"
        ? localStorage.getItem("masis-currency")
        : null;
    return saved && saved in currencyNames ? (saved as Currency) : "XAF";
  });
  const [form, setForm] = useState<FormKind | null>(null);
  const [paymentDebtId, setPaymentDebtId] = useState<number | null>(null);
  const [proposal, setProposal] = useState<{
    reserve: number;
    spendable: number;
    newIncome: number;
    needs: number;
    debts: Array<{
      label: string;
      creditor: string;
      dueDate: string;
      amount: number;
    }>;
  } | null>(null);
  const dashboard = trpc.finance.dashboard.useQuery(undefined, {
    enabled: auth.isAuthenticated,
    retry: false,
  });
  const addIncome = trpc.finance.addIncome.useMutation({
    onSuccess: async result => {
      await utils.finance.dashboard.invalidate();
      if (result.proposal) {
        setProposal({
          reserve: result.proposal.protectedReserveCents,
          spendable: result.proposal.availableWithinLimitCents,
          newIncome: result.proposal.newIncomeCents,
          needs: result.proposal.needsSuggestionCents,
          debts: result.proposal.debtSuggestions.map(debt => ({
            label: debt.label,
            creditor: debt.creditor,
            dueDate: debt.dueDate,
            amount: debt.suggestedPaymentCents,
          })),
        });
      } else {
        toast.info(
          "Revenu antérieur enregistré. La proposition mensuelle s’applique aux revenus du mois en cours."
        );
      }
      setForm(null);
      toast.success("Revenu enregistré dans votre carnet.");
    },
  });
  const addExpense = trpc.finance.addExpense.useMutation({
    onSuccess: async () => {
      await utils.finance.dashboard.invalidate();
      setForm(null);
      toast.success("Dépense enregistrée.");
    },
  });
  const addDebt = trpc.finance.addDebt.useMutation({
    onSuccess: async () => {
      await utils.finance.dashboard.invalidate();
      setForm(null);
      toast.success("Dette ajoutée au suivi.");
    },
  });
  const payDebt = trpc.finance.payDebt.useMutation({
    onSuccess: async () => {
      await utils.finance.dashboard.invalidate();
      setForm(null);
      setPaymentDebtId(null);
      toast.success("Remboursement enregistré.");
    },
  });
  const busy =
    addIncome.isPending ||
    addExpense.isPending ||
    addDebt.isPending ||
    payDebt.isPending;
  const data = dashboard.data;
  const reminders = data?.reminders ?? [];
  const monthlyUsed = data?.budget.spentCents ?? 0;
  const monthlyCap = data?.budget.capCents ?? 0;
  const progress =
    monthlyCap > 0 ? Math.min(100, (monthlyUsed / monthlyCap) * 100) : 0;
  const greetingsName = auth.user?.name?.trim().split(" ")[0];
  const sortedEntries = useMemo(
    () => data?.entries.slice(0, 12) ?? [],
    [data?.entries]
  );

  const submitForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const label = String(values.get("label") ?? "").trim();
    const amount = Number(values.get("amount"));
    const date = String(values.get("date") ?? localToday());
    if (!label || !Number.isFinite(amount) || amount <= 0) {
      toast.error("Vérifiez le libellé et le montant saisi.");
      return;
    }
    if (form === "income") addIncome.mutate({ label, amount, date });
    if (form === "expense") addExpense.mutate({ label, amount, date });
    if (form === "debt") {
      const creditor = String(values.get("creditor") ?? "").trim();
      const dueDate = String(values.get("dueDate") ?? "");
      if (!creditor || !dueDate) {
        toast.error("Indiquez le créancier et la date d’échéance.");
        return;
      }
      addDebt.mutate({ label, creditor, amount, dueDate });
    }
    if (form === "payment" && paymentDebtId)
      payDebt.mutate({ debtId: paymentDebtId, label, amount, date });
  };
  const openPayment = (debtId: number) => {
    setPaymentDebtId(debtId);
    setForm("payment");
  };

  if (auth.loading)
    return (
      <div className="loading-screen">
        <Brand />
        <div className="loading-line" />
        <p>Ouverture de votre carnet…</p>
      </div>
    );
  if (!auth.isAuthenticated) return <LoginScreen />;
  if (dashboard.isLoading)
    return (
      <div className="loading-screen">
        <Brand />
        <div className="loading-line" />
        <p>Chargement de vos comptes…</p>
      </div>
    );
  if (dashboard.error)
    return (
      <div className="loading-screen">
        <Brand />
        <div className="error-card">
          <h2>Votre carnet n’est pas accessible pour le moment</h2>
          <p>{dashboard.error.message}</p>
          <Button onClick={() => dashboard.refetch()}>Réessayer</Button>
        </div>
      </div>
    );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav">
          <span className="nav-caption">MON ESPACE</span>
          <a href="#resume" className="nav-link active">
            <Wallet size={18} /> Vue d’ensemble
          </a>
          <a href="#operations" className="nav-link">
            <BookOpen size={18} /> Mes opérations
          </a>
          <a href="#dettes" className="nav-link">
            <CreditCard size={18} /> Mes dettes
            {reminders.length > 0 && (
              <span className="nav-count">{reminders.length}</span>
            )}
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon">
              <ShieldCheck size={18} />
            </span>
            <strong>Une règle, votre rythme.</strong>
            <p>Avant la fin du mois, protégez au moins 30 % de vos revenus.</p>
          </div>
          <button className="profile-button" onClick={() => auth.logout()}>
            <span className="avatar">
              {(auth.user?.name?.[0] ?? "M").toUpperCase()}
            </span>
            <span className="profile-info">
              <strong>{auth.user?.name || "Mon compte"}</strong>
              <small>Compte privé</small>
            </span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand small />
          </div>
          <div className="breadcrumb">
            Mon espace <span>/</span> Vue d’ensemble
          </div>
          <div className="top-actions">
            <label className="currency-select" aria-label="Monnaie d’affichage">
              <span>Monnaie</span>
              <select
                value={currency}
                onChange={event => {
                  const value = event.target.value as Currency;
                  setCurrency(value);
                  localStorage.setItem("masis-currency", value);
                }}
                aria-label="Choisir la monnaie"
              >
                {Object.entries(currencyNames).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <span className="top-separator" />
            <a
              className="top-reminder"
              href="#echeances"
              aria-label="Échéances"
            >
              <Bell size={18} />
              {reminders.length > 0 && <i />}
            </a>
            <button
              className="mobile-logout"
              onClick={() => auth.logout()}
              aria-label="Se déconnecter"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <div className="page-wrap">
          <section className="welcome-row" id="resume">
            <div>
              <span className="eyebrow">
                {new Intl.DateTimeFormat("fr-FR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                }).format(new Date())}
              </span>
              <h1>
                {greetingsName ? `Bonjour, ${greetingsName}.` : "Bonjour."}
              </h1>
              <p>Voici où en sont vos finances aujourd’hui.</p>
            </div>
            <Button className="add-main" onClick={() => setForm("income")}>
              <Plus size={18} /> Ajouter une entrée
            </Button>
          </section>

          <section className="overview-grid">
            <article className="balance-card">
              <div className="balance-card-head">
                <span>Solde de trésorerie estimé</span>
                <span className="balance-icon">
                  <Wallet size={19} />
                </span>
              </div>
              <strong className="balance-amount">
                {formatMoney(data?.totals.cashCents ?? 0, currency)}
              </strong>
              <div className="balance-foot">
                <span>
                  <span className="status-dot" />À partir des opérations
                  enregistrées
                </span>
                <span className="balance-rule">Pas le solde bancaire</span>
              </div>
              <div className="balance-decoration" />
            </article>
            <article className="metric-card">
              <div className="metric-label">
                Revenus ce mois-ci{" "}
                <span className="metric-icon income-icon">
                  <ArrowDownLeft size={18} />
                </span>
              </div>
              <strong>
                {formatMoney(data?.budget.incomeCents ?? 0, currency)}
              </strong>
              <small>Entrées enregistrées</small>
            </article>
            <article className="metric-card">
              <div className="metric-label">
                Sorties ce mois-ci{" "}
                <span className="metric-icon expense-icon">
                  <ArrowUpRight size={18} />
                </span>
              </div>
              <strong>{formatMoney(monthlyUsed, currency)}</strong>
              <small>Dépenses et remboursements payés</small>
            </article>
            <article className="metric-card debt-metric">
              <div className="metric-label">
                Dettes restantes{" "}
                <span className="metric-icon debt-icon">
                  <CreditCard size={18} />
                </span>
              </div>
              <strong>
                {formatMoney(data?.totals.debtCents ?? 0, currency)}
              </strong>
              <small>Passif restant à rembourser</small>
            </article>
          </section>

          <section className="content-grid">
            <div className="left-column">
              <article className="panel budget-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">VOTRE GARDE-FOU DU MOIS</span>
                    <h2>Règle des 70 %</h2>
                  </div>
                  <span className="shield-badge">
                    <ShieldCheck size={16} /> Réserve protégée
                  </span>
                </div>
                <div className="budget-numbers">
                  <div>
                    <span>Plafond de sorties</span>
                    <strong>{formatMoney(monthlyCap, currency)}</strong>
                  </div>
                  <div>
                    <span>Encore disponible</span>
                    <strong className="available-amount">
                      {formatMoney(data?.budget.spendableCents ?? 0, currency)}
                    </strong>
                  </div>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="progress-label">
                  <span>{formatMoney(monthlyUsed, currency)} utilisés</span>
                  <span>
                    {data?.budget.isMonthEnd
                      ? "Dernier jour du mois"
                      : `${Math.max(0, 100 - progress).toFixed(0)} % du plafond restant`}
                  </span>
                </div>
                <div className="reserve-note">
                  <div className="reserve-symbol">↗</div>
                  <p>
                    {data?.budget.isMonthEnd ? (
                      "La règle préventive du mois est terminée aujourd’hui. Vos opérations restent visibles dans le carnet."
                    ) : (
                      <>
                        Au moins{" "}
                        <strong>
                          {formatMoney(
                            data?.budget.protectedCents ?? 0,
                            currency
                          )}
                        </strong>{" "}
                        reste protégé jusqu’à la fin du mois.
                      </>
                    )}
                  </p>
                  <CircleHelp
                    size={16}
                    className="help-icon"
                    aria-label="Calculé comme 30 % des revenus du mois. Les sorties comprennent dépenses et remboursements réellement payés."
                  />
                </div>
              </article>
              <article className="panel transactions-panel" id="operations">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">LE JOURNAL</span>
                    <h2>Opérations récentes</h2>
                  </div>
                  <a className="text-link" href="#operations">
                    Voir le carnet <ChevronRight size={15} />
                  </a>
                </div>
                {sortedEntries.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <BookOpen size={21} />
                    </div>
                    <strong>Votre carnet commence ici</strong>
                    <p>
                      Ajoutez un revenu, un besoin payé ou un remboursement pour
                      voir vos opérations.
                    </p>
                    <button onClick={() => setForm("income")}>
                      Enregistrer mon premier revenu <ChevronRight size={15} />
                    </button>
                  </div>
                ) : (
                  <div className="transaction-list">
                    {sortedEntries.map(entry => {
                      const isIncome = entry.kind === "income";
                      const isPayment = entry.kind === "debt_payment";
                      return (
                        <div className="transaction-row" key={entry.id}>
                          <span
                            className={`transaction-icon ${isIncome ? "tx-income" : isPayment ? "tx-debt" : "tx-expense"}`}
                          >
                            {isIncome ? (
                              <ArrowDownLeft size={17} />
                            ) : isPayment ? (
                              <CreditCard size={16} />
                            ) : (
                              <ArrowUpRight size={17} />
                            )}
                          </span>
                          <span className="transaction-title">
                            <strong>{entry.label}</strong>
                            <small>
                              {isIncome
                                ? "Revenu"
                                : isPayment
                                  ? "Remboursement de dette"
                                  : "Besoin / dépense"}
                            </small>
                          </span>
                          <span className="transaction-date">
                            {shortDate(entry.entryDate)}
                          </span>
                          <strong
                            className={`transaction-amount ${isIncome ? "amount-positive" : ""}`}
                          >
                            {isIncome ? "+" : "−"}
                            {formatMoney(entry.amountCents, currency)}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            </div>

            <div className="right-column">
              <article className="panel reminders-panel" id="echeances">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">À NE PAS OUBLIER</span>
                    <h2>Échéances</h2>
                  </div>
                  <span className="reminder-count">{reminders.length}</span>
                </div>
                {reminders.length === 0 ? (
                  <div className="no-reminders">
                    <div className="calendar-icon">
                      <CalendarClock size={20} />
                    </div>
                    <strong>Rien d’urgent à signaler</strong>
                    <p>Les dettes dues sous 7 jours apparaîtront ici.</p>
                  </div>
                ) : (
                  <div className="reminder-list">
                    {reminders.map(debt => (
                      <div
                        className={`reminder-item ${debt.overdue ? "overdue" : ""}`}
                        key={debt.id}
                      >
                        <div className="reminder-date">
                          <strong>
                            {new Date(`${debt.dueDate}T12:00:00`).getDate()}
                          </strong>
                          <small>
                            {new Intl.DateTimeFormat("fr-FR", {
                              month: "short",
                            }).format(new Date(`${debt.dueDate}T12:00:00`))}
                          </small>
                        </div>
                        <div className="reminder-info">
                          <strong>{debt.label}</strong>
                          <small>
                            {debt.overdue
                              ? "En retard"
                              : debt.dueToday
                                ? "Échéance aujourd’hui"
                                : `Chez ${debt.creditor}`}
                          </small>
                        </div>
                        <span className="reminder-amount">
                          {formatMoney(debt.remainingCents, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
              <article className="panel debts-panel" id="dettes">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">SUIVI DES PASSIFS</span>
                    <h2>Mes dettes</h2>
                  </div>
                  <button
                    className="icon-add"
                    onClick={() => setForm("debt")}
                    aria-label="Ajouter une dette"
                  >
                    <Plus size={18} />
                  </button>
                </div>
                {(data?.debts.length ?? 0) === 0 ? (
                  <div className="debt-empty">
                    Aucune dette enregistrée.
                    <button onClick={() => setForm("debt")}>
                      Ajouter une dette <ChevronRight size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="debt-list">
                    {data?.debts
                      .filter(debt => debt.remainingCents > 0)
                      .slice(0, 5)
                      .map(debt => (
                        <div className="debt-row" key={debt.id}>
                          <div className="debt-row-top">
                            <div>
                              <strong>{debt.label}</strong>
                              <small>
                                {debt.creditor} · dû le{" "}
                                {shortDate(debt.dueDate)}
                              </small>
                            </div>
                            <span>
                              {formatMoney(debt.remainingCents, currency)}
                            </span>
                          </div>
                          <button onClick={() => openPayment(debt.id)}>
                            Enregistrer un remboursement{" "}
                            <ArrowUpRight size={14} />
                          </button>
                        </div>
                      ))}
                  </div>
                )}
                {data?.debts.some(debt => debt.remainingCents === 0) && (
                  <p className="paid-note">
                    <Check size={14} /> Une dette est entièrement remboursée.
                  </p>
                )}
              </article>
              <article className="suggestion-card">
                <span className="suggestion-icon">
                  <Wallet size={18} />
                </span>
                <div>
                  <span className="eyebrow">UN REPÈRE</span>
                  <h3>Une dette n’est pas une dépense payée.</h3>
                  <p>
                    Le solde emprunté est un passif. Seul le remboursement
                    enregistré compte dans vos sorties du mois.
                  </p>
                </div>
              </article>
            </div>
          </section>
          <footer className="page-footer">
            <span>MASIS carnet de dépenses</span>
            <span>
              Suivi manuel · {currency} · Changer la monnaie ne convertit pas
              les montants
            </span>
            <span>Un outil de suivi, pas un conseil financier.</span>
          </footer>
        </div>
      </main>

      {form && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setForm(null);
              setPaymentDebtId(null);
            }
          }}
        >
          <section
            className="form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="form-title"
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">
                  {form === "income"
                    ? "NOUVELLE ENTRÉE"
                    : form === "expense"
                      ? "SORTIE DE TRÉSORERIE"
                      : form === "debt"
                        ? "NOUVEAU PASSIF"
                        : "PAIEMENT EFFECTUÉ"}
                </span>
                <h2 id="form-title">
                  {form === "income"
                    ? "Enregistrer un revenu"
                    : form === "expense"
                      ? "Enregistrer un besoin payé"
                      : form === "debt"
                        ? "Ajouter une dette"
                        : "Enregistrer un remboursement"}
                </h2>
              </div>
              <button
                className="close-modal"
                onClick={() => {
                  setForm(null);
                  setPaymentDebtId(null);
                }}
                aria-label="Fermer"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={submitForm}>
              <label className="field-label">
                {form === "debt"
                  ? "Nom de la dette"
                  : form === "payment"
                    ? "Libellé du remboursement"
                    : form === "income"
                      ? "Source du revenu"
                      : "Libellé du besoin"}
                <input
                  name="label"
                  required
                  maxLength={160}
                  placeholder={
                    form === "income"
                      ? "Ex. Salaire de décembre"
                      : form === "debt"
                        ? "Ex. Prêt équipement"
                        : form === "payment"
                          ? "Ex. Échéance de décembre"
                          : "Ex. Courses alimentaires"
                  }
                />
              </label>
              {form === "debt" && (
                <label className="field-label">
                  Créancier
                  <input
                    name="creditor"
                    required
                    maxLength={160}
                    placeholder="Ex. Banque, proche…"
                  />
                </label>
              )}
              <label className="field-label">
                {form === "debt" ? "Montant initial" : "Montant"}
                <div className="money-input">
                  <input
                    name="amount"
                    required
                    type="number"
                    min="0.01"
                    max="10000000"
                    step="0.01"
                    placeholder="0,00"
                  />
                  <span>{currency}</span>
                </div>
              </label>
              {form === "debt" ? (
                <label className="field-label">
                  Date d’échéance
                  <input
                    name="dueDate"
                    required
                    type="date"
                    defaultValue={localToday()}
                  />
                </label>
              ) : (
                <label className="field-label">
                  Date de l’opération
                  <input
                    name="date"
                    required
                    type="date"
                    max={localToday()}
                    defaultValue={localToday()}
                  />
                </label>
              )}
              {form === "payment" && paymentDebtId && (
                <div className="modal-budget-note">
                  <CreditCard size={17} />
                  <span>
                    Dette sélectionnée :{" "}
                    <strong>
                      {
                        data?.debts.find(debt => debt.id === paymentDebtId)
                          ?.label
                      }
                    </strong>{" "}
                    · Solde restant :{" "}
                    <strong>
                      {formatMoney(
                        data?.debts.find(debt => debt.id === paymentDebtId)
                          ?.remainingCents ?? 0,
                        currency
                      )}
                    </strong>
                    .
                  </span>
                </div>
              )}
              {(form === "expense" || form === "payment") &&
                !data?.budget.isMonthEnd && (
                  <div className="modal-budget-note">
                    <ShieldCheck size={17} />
                    <span>
                      Disponible avant la fin du mois :{" "}
                      <strong>
                        {formatMoney(
                          data?.budget.spendableCents ?? 0,
                          currency
                        )}
                      </strong>
                      . Ce montant doit respecter la limite de 70 %.
                    </span>
                  </div>
                )}
              {form === "debt" && (
                <div className="modal-budget-note">
                  <CircleHelp size={17} />
                  <span>
                    Inscrire une dette n’est pas une dépense. Seul un
                    remboursement réellement payé réduira votre plafond mensuel.
                  </span>
                </div>
              )}
              <div className="modal-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setForm(null);
                    setPaymentDebtId(null);
                  }}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy
                    ? "Enregistrement…"
                    : form === "income"
                      ? "Enregistrer le revenu"
                      : form === "expense"
                        ? "Enregistrer la dépense"
                        : form === "debt"
                          ? "Ajouter la dette"
                          : "Enregistrer le paiement"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {proposal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setProposal(null);
          }}
        >
          <section
            className="form-modal proposal-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="proposal-title"
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">
                  REVENU AJOUTÉ · {formatMoney(proposal.newIncome, currency)}
                </span>
                <h2 id="proposal-title">Comment garder le cap ?</h2>
              </div>
              <button
                className="close-modal"
                onClick={() => setProposal(null)}
                aria-label="Fermer"
              >
                <X size={20} />
              </button>
            </div>
            <p className="proposal-intro">
              Après les sorties déjà enregistrées, voici une répartition
              indicative du disponible autorisé. Rien ne sera payé sans votre
              action.
            </p>
            <div className="proposal-total">
              <span>Disponible total à répartir dans la limite des 70 %</span>
              <strong>{formatMoney(proposal.spendable, currency)}</strong>
            </div>
            <div className="proposal-row">
              <span>
                <span className="proposal-dot sage" />
                Réserve à protéger jusqu’à la fin du mois
              </span>
              <strong>{formatMoney(proposal.reserve, currency)}</strong>
            </div>
            {proposal.debts.length > 0 && (
              <>
                <div className="proposal-row">
                  <span>
                    <span className="proposal-dot amber" />
                    Échéances proches (maximum suggéré)
                  </span>
                  <strong>
                    {formatMoney(
                      proposal.debts.reduce(
                        (sum, debt) => sum + debt.amount,
                        0
                      ),
                      currency
                    )}
                  </strong>
                </div>
                {proposal.debts.map((debt, index) => (
                  <div
                    className="proposal-debt-item"
                    key={`${debt.label}-${index}`}
                  >
                    <span>
                      {debt.label} · {shortDate(debt.dueDate)} · {debt.creditor}
                    </span>
                    <strong>{formatMoney(debt.amount, currency)}</strong>
                  </div>
                ))}
              </>
            )}
            <div className="proposal-row">
              <span>
                <span className="proposal-dot blue" />
                Besoins essentiels / autres dettes
              </span>
              <strong>{formatMoney(proposal.needs, currency)}</strong>
            </div>
            {reminders.length > 0 && proposal.debts.length === 0 && (
              <div className="proposal-priority">
                <Bell size={16} />
                <span>
                  {reminders.length} échéance(s) à examiner; aucune somme ne
                  reste autorisée au plafond pour en suggérer le règlement.
                </span>
              </div>
            )}
            <p className="proposal-footnote">
              Les affectations sont indicatives et basées sur les dettes dues
              sous 7 jours et sur le plafond de 70 %. Elles ne remplacent pas
              une liste de besoins futurs que vous n’avez pas encore saisie.
            </p>
            <Button
              className="proposal-close"
              onClick={() => setProposal(null)}
            >
              J’ai compris
            </Button>
          </section>
        </div>
      )}
    </div>
  );
}
