import { useEffect, useMemo, useState, type FormEvent } from "react";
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
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Wallet,
  X,
  Globe2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useTheme } from "@/contexts/ThemeContext";
import { useMasisLanguage } from "@/lib/masis-i18n";

type FormKind = "income" | "expense" | "debt" | "payment";
type WorkspaceWindow =
  | "budget"
  | "expenses"
  | "due"
  | "notifications"
  | "settings"
  | "operations"
  | "debts";
type BudgetDraftItem = {
  kind: "need" | "debt";
  label: string;
  amount: string;
  debtId: number | null;
};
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
const nextMonthKey = () => {
  const next = new Date();
  next.setDate(1);
  next.setMonth(next.getMonth() + 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
};
const appLocale = () =>
  typeof window !== "undefined" &&
  localStorage.getItem("masis-language") === "en"
    ? "en-US"
    : "fr-FR";
const formatMoney = (cents: number, currency: Currency) =>
  new Intl.NumberFormat(appLocale(), {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(cents / 100);
const shortDate = (date: string) =>
  new Intl.DateTimeFormat(appLocale(), {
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
type LoginScreenProps = {
  t: (text: string) => string;
  busy: boolean;
  onLogin: (email: string, password: string) => void;
  onSignup: (name: string, email: string, password: string) => void;
};

function LoginScreen({ t, busy, onLogin, onSignup }: LoginScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [passwordError, setPasswordError] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError("");
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    if (mode === "signup") {
      const confirm = String(values.get("confirmPassword") ?? "");
      if (password !== confirm) {
        setPasswordError(t("Les mots de passe ne correspondent pas."));
        return;
      }
      onSignup(String(values.get("name") ?? "").trim(), email, password);
    } else onLogin(email, password);
  };
  return (
    <main className="login-screen">
      <div className="login-art">
        <div className="login-top">
          <Brand />
          <span className="secure-label">
            <ShieldCheck size={15} /> {t("Espace privé")}
          </span>
        </div>
        <div className="login-copy">
          <span className="eyebrow">{t("VOTRE ARGENT, EN CLAIR")}</span>
          <h1>
            {t("Un carnet simple.")}
            <br />
            <em>{t("Des choix plus sereins.")}</em>
          </h1>
          <p>
            {t(
              "Vos revenus, vos besoins et vos échéances réunis au même endroit."
            )}
          </p>
          <div className="login-note">
            <BookOpen size={18} />
            <span>
              {t(
                "Chaque montant garde sa juste place : reçu, dépensé ou encore dû."
              )}
            </span>
          </div>
        </div>
        <div className="login-footer">
          {t("Confidentiel par conception")} <span>•</span>{" "}
          {t("Vos données restent à vous")}
        </div>
      </div>
      <section className="login-panel">
        <div className="login-panel-inner">
          <span className="eyebrow">{t("VOTRE CARNET PERSONNEL")}</span>
          <h2>
            {t(
              mode === "login"
                ? "Connectez-vous à votre espace"
                : "Créez votre espace personnel"
            )}
          </h2>
          <p>
            {t(
              mode === "login"
                ? "Connectez-vous avec votre e-mail et votre mot de passe MASIS."
                : "Créez un compte MASIS avec une adresse e-mail et un mot de passe."
            )}
          </p>
          <form className="login-form" onSubmit={submit}>
            {mode === "signup" && (
              <label className="field-label">
                {t("Nom complet")}
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={120}
                />
              </label>
            )}
            <label className="field-label">
              {t("Adresse e-mail")}
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={320}
              />
            </label>
            <label className="field-label">
              {t(
                mode === "signup"
                  ? "Mot de passe (10 caractères minimum)"
                  : "Mot de passe"
              )}
              <input
                name="password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "signup" ? 10 : 1}
                maxLength={256}
                required
              />
            </label>
            {mode === "signup" && (
              <label className="field-label">
                {t("Confirmation du mot de passe")}
                <input
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={10}
                  maxLength={256}
                  required
                />
              </label>
            )}
            {passwordError && (
              <p className="form-error" role="alert">
                {passwordError}
              </p>
            )}
            <Button className="login-button" type="submit" disabled={busy}>
              {t(
                mode === "login"
                  ? "Accéder à l’espace personnel"
                  : "Créer mon compte MASIS"
              )}{" "}
              <ChevronRight size={17} />
            </Button>
          </form>
          <button
            className="auth-mode-toggle"
            type="button"
            onClick={() => {
              setPasswordError("");
              setMode(mode === "login" ? "signup" : "login");
            }}
          >
            {t(
              mode === "login"
                ? "Pas encore de compte ? Créer un compte"
                : "Déjà un compte ? Se connecter"
            )}
          </button>
          <div className="login-privacy">
            <ShieldCheck size={16} />
            <span>
              {t("Connexion sécurisée. Aucun accès à vos comptes bancaires.")}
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
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useMasisLanguage();
  const [readReminderIds, setReadReminderIds] = useState<number[]>([]);
  useEffect(() => {
    if (!auth.user?.id) return;
    const saved = localStorage.getItem(`masis-read-reminders-${auth.user.id}`);
    try {
      setReadReminderIds(saved ? JSON.parse(saved) as number[] : []);
    } catch {
      setReadReminderIds([]);
    }
  }, [auth.user?.id]);
  const markReminderRead = (id: number) => {
    setReadReminderIds(current => {
      const next = current.includes(id) ? current : [...current, id];
      if (auth.user?.id) localStorage.setItem(`masis-read-reminders-${auth.user.id}`, JSON.stringify(next));
      return next;
    });
  };
  const [activeWindow, setActiveWindow] = useState<WorkspaceWindow | null>(
    null
  );
  const [actionsOpen, setActionsOpen] = useState(false);
  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success("Connexion réussie.");
    },
    onError: error => toast.error(error.message),
  });
  const signupMutation = trpc.auth.signup.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success("Votre espace MASIS est prêt.");
    },
    onError: error => toast.error(error.message),
  });
  const changePasswordMutation = trpc.auth.changePassword.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success(
        t(
          "Votre mot de passe a été modifié. Les autres sessions ont été déconnectées."
        )
      );
      setActiveWindow(null);
    },
    onError: error => toast.error(error.message),
  });
  const [currency, setCurrency] = useState<Currency>(() => {
    const saved =
      typeof window !== "undefined"
        ? localStorage.getItem("masis-currency")
        : null;
    return saved && saved in currencyNames ? (saved as Currency) : "XAF";
  });
  const [form, setForm] = useState<FormKind | null>(null);
  const [paymentDebtId, setPaymentDebtId] = useState<number | null>(null);
  const planMonth = nextMonthKey();
  const budgetPlanQuery = trpc.finance.getBudgetPlan.useQuery(
    { month: planMonth },
    { enabled: auth.isAuthenticated }
  );
  const [budgetDraft, setBudgetDraft] = useState<BudgetDraftItem[]>([]);
  const [expectedIncome, setExpectedIncome] = useState("");
  const [selectedBudgetItem, setSelectedBudgetItem] = useState<BudgetDraftItem | null>(null);
  useEffect(() => {
    const savedPlan = budgetPlanQuery.data;
    if (savedPlan) {
      setExpectedIncome((savedPlan.expectedIncomeCents / 100).toFixed(2));
      setBudgetDraft(savedPlan.items.map(item => ({
        kind: item.kind,
        label: item.label,
        amount: (item.amountCents / 100).toFixed(2),
        debtId: item.debtId,
      })));
    } else if (budgetPlanQuery.data === null) {
      setExpectedIncome("");
      setBudgetDraft([]);
    }
  }, [budgetPlanQuery.data]);
  const saveBudgetPlan = trpc.finance.saveBudgetPlan.useMutation({
    onSuccess: async () => {
      await budgetPlanQuery.refetch();
      toast.success(t("Budget prévisionnel enregistré."));
    },
    onError: error => toast.error(t(error.message)),
  });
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
    planItems: Array<{ kind: "need" | "debt"; label: string; amount: number; debtId: number | null }>;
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
          planItems: result.proposal.plannedItems.map(item => ({
            kind: item.kind,
            label: item.label,
            amount: item.amountCents,
            debtId: item.debtId,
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
      setSelectedBudgetItem(null);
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
      setSelectedBudgetItem(null);
      toast.success("Remboursement enregistré.");
    },
  });
  const busy =
    addIncome.isPending ||
    addExpense.isPending ||
    addDebt.isPending ||
    payDebt.isPending;
  const data = dashboard.data;
  const authBusy = loginMutation.isPending || signupMutation.isPending;
  const reminders = data?.reminders ?? [];
  const unreadReminderCount = reminders.filter(reminder => !readReminderIds.includes(reminder.id)).length;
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
  const submitBudgetPlan = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const income = Number(expectedIncome);
    const items = budgetDraft.map(item => ({
      kind: item.kind,
      label: item.label.trim(),
      amount: Number(item.amount),
      debtId: item.kind === "debt" ? item.debtId : null,
    }));
    if (!Number.isFinite(income) || income <= 0 || items.some(item => !item.label || !Number.isFinite(item.amount) || item.amount <= 0)) {
      toast.error(t("Vérifiez le salaire prévu et chaque montant du budget."));
      return;
    }
    saveBudgetPlan.mutate({ month: planMonth, expectedIncome: income, items });
  };
  const openPayment = (debtId: number) => {
    setActiveWindow(null);
    setPaymentDebtId(debtId);
    setForm("payment");
  };

  const changePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const currentPassword = String(values.get("currentPassword") ?? "");
    const newPassword = String(values.get("newPassword") ?? "");
    const confirmation = String(values.get("confirmNewPassword") ?? "");
    if (newPassword.length < 10) {
      toast.error(
        "Le nouveau mot de passe doit contenir au moins 10 caractères."
      );
      return;
    }
    if (newPassword !== confirmation) {
      toast.error(t("Les mots de passe ne correspondent pas."));
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  if (auth.loading)
    return (
      <div className="loading-screen">
        <Brand />
        <div className="loading-line" />
        <p>{t("Ouverture de votre carnet…")}</p>
      </div>
    );
  if (!auth.isAuthenticated)
    return (
      <LoginScreen
        t={t}
        busy={authBusy}
        onLogin={(email, password) => loginMutation.mutate({ email, password })}
        onSignup={(name, email, password) =>
          signupMutation.mutate({ name, email, password })
        }
      />
    );
  if (dashboard.isLoading)
    return (
      <div className="loading-screen">
        <Brand />
        <div className="loading-line" />
        <p>{t("Chargement de vos comptes…")}</p>
      </div>
    );
  if (dashboard.error)
    return (
      <div className="loading-screen">
        <Brand />
        <div className="error-card">
          <h2>{t("Votre carnet n’est pas accessible pour le moment")}</h2>
          <p>{dashboard.error.message}</p>
          <Button onClick={() => dashboard.refetch()}>{t("Réessayer")}</Button>
        </div>
      </div>
    );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav">
          <span className="nav-caption">{t("MON ESPACE")}</span>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("resume")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="nav-link active"
          >
            <Wallet size={18} /> {t("Vue d’ensemble")}
          </button>
          <button
            type="button"
            onClick={() => setActiveWindow("operations")}
            className="nav-link"
          >
            <BookOpen size={18} /> {t("Mes opérations")}
          </button>
          <button
            type="button"
            onClick={() => setActiveWindow("debts")}
            className="nav-link"
          >
            <CreditCard size={18} /> {t("Mes dettes")}
            {reminders.length > 0 && (
              <span className="nav-count">{reminders.length}</span>
            )}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon">
              <ShieldCheck size={18} />
            </span>
            <strong>{t("Une règle, votre rythme.")}</strong>
            <p>
              {t(
                "Avant la fin du mois, protégez au moins 30 % de vos revenus."
              )}
            </p>
          </div>
          <button className="profile-button" onClick={() => auth.logout()}>
            <span className="avatar">
              {(auth.user?.name?.[0] ?? "M").toUpperCase()}
            </span>
            <span className="profile-info">
              <strong>{auth.user?.name || t("Mon compte")}</strong>
              <small>{t("Compte privé")}</small>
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
            {t("Mon espace")} <span>/</span> {t("Vue d’ensemble")}
          </div>
          <div className="top-actions">
            <div
              className="quick-menu"
              onMouseEnter={() => setActionsOpen(true)}
              onMouseLeave={() => setActionsOpen(false)}
            >
              <button
                type="button"
                className="quick-menu-trigger"
                aria-label={t("Ouvrir les onglets MASIS")}
                aria-expanded={actionsOpen}
                onClick={() => setActionsOpen(value => !value)}
              >
                <Plus size={17} />
                <span>{t("Onglets")}</span>
              </button>
              {actionsOpen && (
                <div className="quick-menu-items" role="menu">
                  <button
                    role="menuitem"
                    onClick={() => {
                      document
                        .getElementById("resume")
                        ?.scrollIntoView({ behavior: "smooth" });
                      setActionsOpen(false);
                    }}
                  >
                    <Wallet size={15} />
                    {t("Vue d’ensemble")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setActiveWindow("budget");
                      setActionsOpen(false);
                    }}
                  >
                    <Wallet size={15} />
                    {t("Budget du prochain mois")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setActiveWindow("operations");
                      setActionsOpen(false);
                    }}
                  >
                    <BookOpen size={15} />
                    {t("Mes opérations")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setActiveWindow("expenses");
                      setActionsOpen(false);
                    }}
                  >
                    <ArrowUpRight size={15} />
                    {t("Dépenses")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setActiveWindow("debts");
                      setActionsOpen(false);
                    }}
                  >
                    <CreditCard size={15} />
                    {t("Mes dettes")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setActiveWindow("due");
                      setActionsOpen(false);
                    }}
                  >
                    <CalendarClock size={15} />
                    {t("Échéances")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setActiveWindow("notifications");
                      setActionsOpen(false);
                    }}
                  >
                    <Bell size={15} />
                    {t("Notifications")}
                    {unreadReminderCount > 0 && <i>{unreadReminderCount}</i>}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setActiveWindow("settings");
                      setActionsOpen(false);
                    }}
                  >
                    <Settings size={15} />
                    {t("Paramètres")}
                  </button>
                  <span className="quick-menu-divider" />
                  <button
                    role="menuitem"
                    onClick={() => {
                      setForm("income");
                      setActionsOpen(false);
                    }}
                  >
                    <Plus size={15} />
                    {t("Entrée d’argent")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setForm("expense");
                      setActionsOpen(false);
                    }}
                  >
                    <ArrowUpRight size={15} />
                    {t("Besoin payé")}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setForm("debt");
                      setActionsOpen(false);
                    }}
                  >
                    <CreditCard size={15} />
                    {t("Nouvelle dette")}
                  </button>
                </div>
              )}
            </div>
            <label className="currency-select" aria-label="Monnaie d’affichage">
              <span>{t("Monnaie")}</span>
              <select
                value={currency}
                onChange={event => {
                  const value = event.target.value as Currency;
                  setCurrency(value);
                  localStorage.setItem("masis-currency", value);
                }}
                aria-label={t("Choisir la monnaie")}
              >
                {Object.entries(currencyNames).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <span className="top-separator" />
            <button
              type="button"
              className="top-reminder"
              onClick={() => setActiveWindow("notifications")}
              aria-label={t("Échéances")}
            >
              <Bell size={18} />
              {unreadReminderCount > 0 && <i />}
            </button>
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
                {new Intl.DateTimeFormat(appLocale(), {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                }).format(new Date())}
              </span>
              <h1>
                {language === "en"
                  ? greetingsName
                    ? `Hello, ${greetingsName}.`
                    : "Hello."
                  : greetingsName
                    ? `Bonjour, ${greetingsName}.`
                    : "Bonjour."}
              </h1>
              <p>{t("Voici où en sont vos finances aujourd’hui.")}</p>
            </div>
            <Button className="add-main" onClick={() => setForm("income")}>
              <Plus size={18} /> {t("Ajouter une entrée")}
            </Button>
          </section>

          <section className="overview-grid">
            <article className="balance-card">
              <div className="balance-card-head">
                <span>{t("Solde de trésorerie estimé")}</span>
                <span className="balance-icon">
                  <Wallet size={19} />
                </span>
              </div>
              <strong className="balance-amount">
                {formatMoney(data?.totals.cashCents ?? 0, currency)}
              </strong>
              <div className="balance-foot">
                <span>
                  <span className="status-dot" />
                  {t("À partir des opérations enregistrées")}
                </span>
                <span className="balance-rule">
                  {t("Pas le solde bancaire")}
                </span>
              </div>
              <div className="balance-decoration" />
            </article>
            <article className="metric-card">
              <div className="metric-label">
                {t("Revenus ce mois-ci")}{" "}
                <span className="metric-icon income-icon">
                  <ArrowDownLeft size={18} />
                </span>
              </div>
              <strong>
                {formatMoney(data?.budget.incomeCents ?? 0, currency)}
              </strong>
              <small>{t("Entrées enregistrées")}</small>
            </article>
            <article className="metric-card">
              <div className="metric-label">
                {t("Sorties ce mois-ci")}{" "}
                <span className="metric-icon expense-icon">
                  <ArrowUpRight size={18} />
                </span>
              </div>
              <strong>{formatMoney(monthlyUsed, currency)}</strong>
              <small>{t("Dépenses et remboursements payés")}</small>
            </article>
            <article className="metric-card debt-metric">
              <div className="metric-label">
                {t("Dettes restantes")}{" "}
                <span className="metric-icon debt-icon">
                  <CreditCard size={18} />
                </span>
              </div>
              <strong>
                {formatMoney(data?.totals.debtCents ?? 0, currency)}
              </strong>
              <small>{t("Passif restant à rembourser")}</small>
            </article>
          </section>

          <section className="content-grid">
            <div className="left-column">
              <article className="panel budget-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">
                      {t("VOTRE GARDE-FOU DU MOIS")}
                    </span>
                    <h2>{t("Règle des 70 %")}</h2>
                  </div>
                  <span className="shield-badge">
                    <ShieldCheck size={16} /> {t("Réserve protégée")}
                  </span>
                </div>
                <div className="budget-numbers">
                  <div>
                    <span>{t("Plafond de sorties")}</span>
                    <strong>{formatMoney(monthlyCap, currency)}</strong>
                  </div>
                  <div>
                    <span>{t("Encore disponible")}</span>
                    <strong className="available-amount">
                      {formatMoney(data?.budget.spendableCents ?? 0, currency)}
                    </strong>
                  </div>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="progress-label">
                  <span>{formatMoney(monthlyUsed, currency)} {t("utilisés")}</span>
                  <span>
                    {data?.budget.isMonthEnd
                      ? t("Dernier jour du mois")
                      : language === "en"
                        ? `${Math.max(0, 100 - progress).toFixed(0)}% of the limit remaining`
                        : `${Math.max(0, 100 - progress).toFixed(0)} % du plafond restant`}
                  </span>
                </div>
                <div className="reserve-note">
                  <div className="reserve-symbol">↗</div>
                  <p>
                    {data?.budget.isMonthEnd ? (
                      t(
                        "La règle préventive du mois est terminée aujourd’hui. Vos opérations restent visibles dans le carnet."
                      )
                    ) : (
                      <>
                        {t("Au moins")}{" "}
                        <strong>
                          {formatMoney(
                            data?.budget.protectedCents ?? 0,
                            currency
                          )}
                        </strong>{" "}
                        {t("reste protégé jusqu’à la fin du mois.")}
                      </>
                    )}
                  </p>
                  <CircleHelp
                    size={16}
                    className="help-icon"
                    aria-label={t(
                      "Calculé comme 30 % des revenus du mois. Les sorties comprennent dépenses et remboursements réellement payés."
                    )}
                  />
                </div>
              </article>
              <article className="panel transactions-panel" id="operations">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">{t("LE JOURNAL")}</span>
                    <h2>{t("Opérations récentes")}</h2>
                  </div>
                  <button type="button" className="text-link" onClick={() => setActiveWindow("operations")}>
                    {t("Voir le carnet")} <ChevronRight size={15} />
                  </button>
                </div>
                {sortedEntries.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <BookOpen size={21} />
                    </div>
                    <strong>{t("Votre carnet commence ici")}</strong>
                    <p>
                      {t(
                        "Ajoutez un revenu, un besoin payé ou un remboursement pour voir vos opérations."
                      )}
                    </p>
                    <button onClick={() => setForm("income")}>
                      {t("Enregistrer mon premier revenu")}{" "}
                      <ChevronRight size={15} />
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
                                ? t("Revenu")
                                : isPayment
                                  ? t("Remboursement de dette")
                                  : t("Besoin / dépense")}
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
                    <span className="eyebrow">{t("À NE PAS OUBLIER")}</span>
                    <h2>{t("Échéances")}</h2>
                  </div>
                  <span className="reminder-count">{reminders.length}</span>
                </div>
                {reminders.length === 0 ? (
                  <div className="no-reminders">
                    <div className="calendar-icon">
                      <CalendarClock size={20} />
                    </div>
                    <strong>{t("Rien d’urgent à signaler")}</strong>
                    <p>{t("Les dettes dues sous 7 jours apparaîtront ici.")}</p>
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
                            {new Intl.DateTimeFormat(appLocale(), {
                              month: "short",
                            }).format(new Date(`${debt.dueDate}T12:00:00`))}
                          </small>
                        </div>
                        <div className="reminder-info">
                          <strong>{debt.label}</strong>
                          <small>
                            {debt.overdue
                              ? t("En retard")
                              : debt.dueToday
                                ? t("Échéance aujourd’hui")
                                : `${language === "en" ? "With" : "Chez"} ${debt.creditor}`}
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
                    <span className="eyebrow">{t("SUIVI DES PASSIFS")}</span>
                    <h2>{t("Mes dettes")}</h2>
                  </div>
                  <button
                    className="icon-add"
                    onClick={() => setForm("debt")}
                    aria-label={t("Ajouter une dette")}
                  >
                    <Plus size={18} />
                  </button>
                </div>
                {(data?.debts.length ?? 0) === 0 ? (
                  <div className="debt-empty">
                    {t("Aucune dette enregistrée.")}
                    <button onClick={() => setForm("debt")}>
                      {t("Ajouter une dette")} <ChevronRight size={14} />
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
                                {debt.creditor} · {t("dû le")}{" "}
                                {shortDate(debt.dueDate)}
                              </small>
                            </div>
                            <span>
                              {formatMoney(debt.remainingCents, currency)}
                            </span>
                          </div>
                          <button onClick={() => openPayment(debt.id)}>
                            {t("Enregistrer un remboursement")}{" "}
                            <ArrowUpRight size={14} />
                          </button>
                        </div>
                      ))}
                  </div>
                )}
                {data?.debts.some(debt => debt.remainingCents === 0) && (
                  <p className="paid-note">
                    <Check size={14} />{" "}
                    {t("Une dette est entièrement remboursée.")}
                  </p>
                )}
              </article>
              <article className="suggestion-card">
                <span className="suggestion-icon">
                  <Wallet size={18} />
                </span>
                <div>
                  <span className="eyebrow">{t("UN REPÈRE")}</span>
                  <h3>{t("Une dette n’est pas une dépense payée.")}</h3>
                  <p>
                    {t(
                      "Le solde emprunté est un passif. Seul le remboursement enregistré compte dans vos sorties du mois."
                    )}
                  </p>
                </div>
              </article>
            </div>
          </section>
          <footer className="page-footer">
            <span>MASIS carnet de dépenses</span>
            <span>
              {t("Suivi manuel")} · {currency} ·{" "}
              {t("Changer la monnaie ne convertit pas les montants")}
            </span>
            <span>{t("Un outil de suivi, pas un conseil financier.")}</span>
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
                    ? t("NOUVELLE ENTRÉE")
                    : form === "expense"
                      ? t("SORTIE DE TRÉSORERIE")
                      : form === "debt"
                        ? t("NOUVEAU PASSIF")
                        : t("PAIEMENT EFFECTUÉ")}
                </span>
                <h2 id="form-title">
                  {form === "income"
                    ? t("Enregistrer un revenu")
                    : form === "expense"
                      ? t("Enregistrer un besoin payé")
                      : form === "debt"
                        ? t("Ajouter une dette")
                        : t("Enregistrer un remboursement")}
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
                  ? t("Nom de la dette")
                  : form === "payment"
                    ? t("Libellé du remboursement")
                    : form === "income"
                      ? t("Source du revenu")
                      : t("Libellé du besoin")}
                <input
                  name="label"
                  required
                  maxLength={160}
                  defaultValue={selectedBudgetItem?.label ?? ""}
                  placeholder={
                    form === "income"
                      ? t("Ex. Salaire de décembre")
                      : form === "debt"
                        ? t("Ex. Prêt équipement")
                        : form === "payment"
                          ? t("Ex. Échéance de décembre")
                          : t("Ex. Courses alimentaires")
                  }
                />
              </label>
              {form === "debt" && (
                <label className="field-label">
                  {t("Créancier")}
                  <input
                    name="creditor"
                    required
                    maxLength={160}
                    placeholder={t("Ex. Banque, proche…")}
                  />
                </label>
              )}
              <label className="field-label">
                {form === "debt" ? t("Montant initial") : t("Montant")}
                <div className="money-input">
                  <input
                    name="amount"
                    required
                    type="number"
                    min="0.01"
                    max="10000000"
                    step="0.01"
                    defaultValue={selectedBudgetItem?.amount ?? ""}
                    placeholder="0,00"
                  />
                  <span>{currency}</span>
                </div>
              </label>
              {form === "debt" ? (
                <label className="field-label">
                  {t("Date d’échéance")}
                  <input
                    name="dueDate"
                    required
                    type="date"
                    defaultValue={localToday()}
                  />
                </label>
              ) : (
                <label className="field-label">
                  {t("Date de l’opération")}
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
                    {t("Dette sélectionnée :")} {" "}
                    <strong>
                      {
                        data?.debts.find(debt => debt.id === paymentDebtId)
                          ?.label
                      }
                    </strong>{" "}
                    · {t("Solde restant :")} {" "}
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
                      {t("Disponible avant la fin du mois :")} {" "}
                      <strong>
                        {formatMoney(
                          data?.budget.spendableCents ?? 0,
                          currency
                        )}
                      </strong>
                      . {t("Ce montant doit respecter la limite de 70 %.")}
                    </span>
                  </div>
                )}
              {form === "debt" && (
                <div className="modal-budget-note">
                  <CircleHelp size={17} />
                  <span>
                    {t("Inscrire une dette n’est pas une dépense. Seul un remboursement réellement payé réduira votre plafond mensuel.")}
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
                  {t("Annuler")}
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy
                    ? t("Enregistrement…")
                    : form === "income"
                      ? t("Enregistrer le revenu")
                      : form === "expense"
                        ? t("Confirmer la sortie")
                        : form === "debt"
                          ? t("Ajouter la dette")
                          : t("Enregistrer le paiement")}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {activeWindow && (
        <div
          className="modal-backdrop workspace-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setActiveWindow(null);
          }}
        >
          <section
            className="form-modal workspace-window"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workspace-title"
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">{t("Fenêtre MASIS")}</span>
                <h2 id="workspace-title">
                  {t(
                    (
                      {
                        budget: "Budget du prochain mois",
                        expenses: "Dépenses",
                        due: "Échéances",
                        notifications: "Notifications",
                        settings: "Paramètres",
                        operations: "Toutes les opérations",
                        debts: "Mes dettes",
                      } as const
                    )[activeWindow]
                  )}
                </h2>
              </div>
              <button
                className="close-modal"
                onClick={() => setActiveWindow(null)}
                aria-label={t("Fermer")}
              >
                <X size={20} />
              </button>
            </div>

            {activeWindow === "budget" && (
              <div className="budget-planner">
                <p className="window-disclaimer">
                  {t("Préparez le salaire prévu pour")} {planMonth}. {t("Le budget enregistré est une prévision : aucune somme ne sort avant de valider une sortie.")}
                </p>
                <form onSubmit={submitBudgetPlan} className="budget-plan-form">
                  <label className="field-label">
                    {t("Salaire mensuel estimé")}
                    <div className="money-input">
                      <input type="number" min="0.01" step="0.01" required value={expectedIncome} onChange={event => setExpectedIncome(event.target.value)} />
                      <span>{currency}</span>
                    </div>
                  </label>
                  <div className="reserve-note">
                    <ShieldCheck size={17} />
                    <span>{t("Réserve protégée (30 %)")} : <strong>{formatMoney(Math.max(0, Math.round((Number(expectedIncome) || 0) * 100 * 0.3)), currency)}</strong> · {t("Plafond planifiable (70 %)")} : <strong>{formatMoney(Math.floor((Number(expectedIncome) || 0) * 100 * 0.7), currency)}</strong></span>
                  </div>
                  <div className="budget-plan-items">
                    {budgetDraft.map((item, index) => (
                      <div className="budget-plan-row" key={index}>
                        <select aria-label={t("Type de poste")} value={item.kind} onChange={event => setBudgetDraft(rows => rows.map((row, i) => i === index ? { ...row, kind: event.target.value as "need" | "debt", debtId: null } : row))}>
                          <option value="need">{t("Besoin")}</option><option value="debt">{t("Remboursement de dette")}</option>
                        </select>
                        {item.kind === "debt" ? (
                          <select aria-label={t("Choisir une dette")} value={item.debtId ?? ""} onChange={event => { const debtId = Number(event.target.value) || null; const debt = data?.debts.find(entry => entry.id === debtId); setBudgetDraft(rows => rows.map((row, i) => i === index ? { ...row, debtId, label: debt?.label ?? row.label } : row)); }}>
                            <option value="">{t("Choisir une dette")}</option>{data?.debts.filter(debt => debt.remainingCents > 0).map(debt => <option key={debt.id} value={debt.id}>{debt.label} · {debt.creditor}</option>)}
                          </select>
                        ) : (
                          <input aria-label={t("Nom du besoin")} placeholder={t("Ex. Loyer, nourriture…")} value={item.label} onChange={event => setBudgetDraft(rows => rows.map((row, i) => i === index ? { ...row, label: event.target.value } : row))} />
                        )}
                        <input aria-label={t("Montant prévu")} type="number" min="0.01" step="0.01" placeholder="0,00" value={item.amount} onChange={event => setBudgetDraft(rows => rows.map((row, i) => i === index ? { ...row, amount: event.target.value } : row))} />
                        <button type="button" className="window-action" onClick={() => setBudgetDraft(rows => rows.filter((_, i) => i !== index))}>{t("Retirer")}</button>
                      </div>
                    ))}
                  </div>
                  <div className="modal-actions">
                    <Button type="button" variant="outline" onClick={() => setBudgetDraft(rows => [...rows, { kind: "need", label: "", amount: "", debtId: null }])}>{t("Ajouter un besoin")}</Button>
                    <Button type="button" variant="outline" onClick={() => setBudgetDraft(rows => [...rows, { kind: "debt", label: "", amount: "", debtId: null }])}>{t("Ajouter une dette")}</Button>
                    <Button type="submit" disabled={saveBudgetPlan.isPending}>{saveBudgetPlan.isPending ? t("Enregistrement…") : t("Enregistrer le budget")}</Button>
                  </div>
                </form>
                <h3>{t("Sorties à enregistrer")}</h3>
                <p className="window-disclaimer">{t("Choisissez un élément et confirmez son paiement. Il ne sera comptabilisé qu’après validation de la fenêtre Sortie.")}</p>
                {budgetDraft.length === 0 && <p className="window-empty">{t("Ajoutez des besoins ou remboursements au budget pour les retrouver ici.")}</p>}
                {budgetDraft.map((item, index) => (
                  <div className="workspace-row" key={`spend-${index}`}>
                    <div><strong>{item.label || t("Poste sans libellé")}</strong><small>{item.kind === "debt" ? t("Dette planifiée") : t("Besoin planifié")}</small></div>
                    <b>{formatMoney(Math.round((Number(item.amount) || 0) * 100), currency)}</b>
                    <Button type="button" onClick={() => { setSelectedBudgetItem(item); if (item.kind === "debt" && item.debtId) openPayment(item.debtId); else { setForm("expense"); setActiveWindow(null); } }}>{t("Sortie")}</Button>
                  </div>
                ))}
                {data?.debts
                  .filter(debt => debt.remainingCents > 0 && !budgetDraft.some(item => item.debtId === debt.id))
                  .map(debt => (
                    <div className="workspace-row" key={`available-debt-${debt.id}`}>
                      <div><strong>{debt.label}</strong><small>{debt.creditor} · {t("dû le")} {shortDate(debt.dueDate)} · {t("Dette enregistrée")}</small></div>
                      <b>{formatMoney(debt.remainingCents, currency)}</b>
                      <Button type="button" variant="outline" onClick={() => {
                        const item = { kind: "debt" as const, label: debt.label, amount: (Math.min(debt.remainingCents, data.budget.spendableCents) / 100).toFixed(2), debtId: debt.id };
                        setSelectedBudgetItem(item);
                        openPayment(debt.id);
                      }}>{t("Sortie")}</Button>
                    </div>
                  ))}
              </div>
            )}

            {(activeWindow === "expenses" || activeWindow === "operations") && (
              <div className="workspace-list">
                {(activeWindow === "expenses"
                  ? (data?.entries.filter(entry => entry.kind === "expense") ??
                    [])
                  : (data?.entries ?? [])
                ).map(entry => (
                  <div className="workspace-row" key={entry.id}>
                    <div>
                      <strong>{entry.label}</strong>
                      <small>
                        {entry.kind === "income"
                          ? t("Revenu")
                          : entry.kind === "debt_payment"
                            ? t("Remboursement de dette")
                            : t("Besoin / dépense")}{" "}
                        · {shortDate(entry.entryDate)}
                      </small>
                    </div>
                    <b
                      className={
                        entry.kind === "income" ? "amount-positive" : ""
                      }
                    >
                      {entry.kind === "income" ? "+" : "−"}
                      {formatMoney(entry.amountCents, currency)}
                    </b>
                  </div>
                ))}
                {(activeWindow === "expenses"
                  ? (data?.entries.filter(entry => entry.kind === "expense")
                      .length ?? 0)
                  : (data?.entries.length ?? 0)) === 0 && (
                  <p className="window-empty">
                    {t(
                      "Cette fenêtre ne contient aucun élément pour le moment."
                    )}
                  </p>
                )}
              </div>
            )}

            {(activeWindow === "due" || activeWindow === "debts") && (
              <div className="workspace-list">
                {(activeWindow === "due"
                  ? (data?.debts.filter(debt => debt.remainingCents > 0) ?? [])
                  : (data?.debts ?? [])
                ).map(debt => (
                  <div className="workspace-row" key={debt.id}>
                    <div>
                      <strong>{debt.label}</strong>
                      <small>
                        {debt.creditor} · {t("Prochaine échéance")} :{" "}
                        {shortDate(debt.dueDate)}
                        {debt.remainingCents === 0
                          ? ` · ${t("Une dette est entièrement remboursée.")}`
                          : ""}
                      </small>
                    </div>
                    <div className="window-row-action">
                      <b>{formatMoney(debt.remainingCents, currency)}</b>
                      {debt.remainingCents > 0 && (
                        <button
                          type="button"
                          className="window-action"
                          onClick={() => openPayment(debt.id)}
                        >
                          {t("Enregistrer un remboursement")}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {(activeWindow === "due"
                  ? (data?.debts.filter(debt => debt.remainingCents > 0)
                      .length ?? 0)
                  : (data?.debts.length ?? 0)) === 0 && (
                  <p className="window-empty">
                    {t(
                      "Cette fenêtre ne contient aucun élément pour le moment."
                    )}
                  </p>
                )}
              </div>
            )}

            {activeWindow === "notifications" && (
              <div className="workspace-list">
                {reminders.length === 0 ? (
                  <p className="window-empty">
                    {t("Aucune notification pour le moment.")}
                  </p>
                ) : (
                  reminders.map(debt => (
                    <div
                      className={`workspace-row notification-row ${debt.overdue ? "overdue" : ""} ${readReminderIds.includes(debt.id) ? "is-read" : "is-unread"}`}
                      key={debt.id}
                    >
                      <span className="notification-icon">
                        <Bell size={17} />
                      </span>
                      <div>
                        <strong>
                          {debt.overdue
                            ? t("En retard")
                            : debt.dueToday
                              ? t("Échéance aujourd’hui")
                              : t("Prochaine échéance")}
                          : {debt.label}
                        </strong>
                        <small>
                          {debt.creditor} · {shortDate(debt.dueDate)}
                        </small>
                      </div>
                      <b>{formatMoney(debt.remainingCents, currency)}</b>
                      {!readReminderIds.includes(debt.id) && (
                        <button type="button" className="window-action" onClick={() => markReminderRead(debt.id)}>{t("Marquer comme lue")}</button>
                      )}
                    </div>
                  ))
                )}
                <p className="window-disclaimer">
                  {t(
                    "Les rappels sont affichés dans l’application; ils ne déclenchent pas de notification système ou par e-mail."
                  )}
                </p>
              </div>
            )}

            {activeWindow === "settings" && (
              <div className="settings-content">
                <section className="settings-section">
                  <h3>
                    <Globe2 size={17} />
                    {t("Langue de l’application")}
                  </h3>
                  <select
                    className="settings-select"
                    value={language}
                    onChange={event =>
                      setLanguage(event.target.value as "fr" | "en")
                    }
                  >
                    <option value="fr">{t("Français")}</option>
                    <option value="en">{t("Anglais")}</option>
                  </select>
                </section>
                <section className="settings-section">
                  <h3>{t("Apparence")}</h3>
                  <button
                    className="theme-toggle"
                    type="button"
                    onClick={() => toggleTheme?.()}
                  >
                    {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                    {t(theme === "dark" ? "Mode clair" : "Mode sombre")}
                  </button>
                </section>
                <section className="settings-section">
                  <h3>
                    <ShieldCheck size={17} />
                    {t("Changer le mot de passe")}
                  </h3>
                  <form className="settings-form" onSubmit={changePassword}>
                    <label className="field-label">
                      {t("Mot de passe actuel")}
                      <input
                        type="password"
                        name="currentPassword"
                        autoComplete="current-password"
                        required
                        maxLength={256}
                      />
                    </label>
                    <label className="field-label">
                      {t("Nouveau mot de passe")}
                      <input
                        type="password"
                        name="newPassword"
                        autoComplete="new-password"
                        required
                        minLength={10}
                        maxLength={256}
                      />
                    </label>
                    <label className="field-label">
                      {t("Confirmer le nouveau mot de passe")}
                      <input
                        type="password"
                        name="confirmNewPassword"
                        autoComplete="new-password"
                        required
                        minLength={10}
                        maxLength={256}
                      />
                    </label>
                    <Button
                      type="submit"
                      disabled={changePasswordMutation.isPending}
                    >
                      {t("Enregistrer le nouveau mot de passe")}
                    </Button>
                  </form>
                </section>
              </div>
            )}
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
            {proposal.planItems.length > 0 && (
              <section className="proposal-planned-items">
                <h3>{t("Priorités de votre budget prévu")}</h3>
                {proposal.planItems.map((item, index) => (
                  <div className="proposal-debt-item" key={`${item.label}-${index}`}>
                    <span>{item.kind === "debt" ? t("Remboursement de dette") : t("Besoin")} · {item.label} · {formatMoney(item.amount, currency)}</span>
                    <button type="button" className="window-action" onClick={() => {
                      setSelectedBudgetItem({ kind: item.kind, label: item.label, amount: (item.amount / 100).toFixed(2), debtId: item.debtId });
                      setProposal(null);
                      if (item.kind === "debt" && item.debtId) openPayment(item.debtId);
                      else setForm("expense");
                    }}>{t("Préparer la sortie")}</button>
                  </div>
                ))}
              </section>
            )}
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
